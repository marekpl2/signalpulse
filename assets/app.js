(() => {
  "use strict";

  const I18N = {
    pl: {
      heroPill: "Codzienne briefy AI • Kosmos • Tech",
      heroTitle: "Krótkie wideo to dopiero wstęp.",
      heroSub: "Rozwinięte analizy, kontekst i wnioski z naszych YouTube Shorts — po polsku i po angielsku, bez szumu.",
      statBriefs: "artykułów",
      statDaily: "dziennie (10:00 & 19:00 CET)",
      statBilingual: "dwujęzycznie",
      searchPlaceholder: "Szukaj tematu, tagu...",
      emptyMsg: "Brak artykułów pasujących do filtra.",
      footerNote: "Niezależny portal z pogłębionymi opisami do codziennych Shortsów AI, Kosmos i Tech. Generowane statycznie — szybko, bez śledzenia i bez ciasteczek.",
      latestLabel: "Najnowszy brief",
      readFull: "Czytaj artykuł",
      watchShort: "Obejrzyj Short",
      back: "Wróć do listy",
      takeaways: "Najważniejsze wnioski",
      whyMatters: "Dlaczego to ważne",
      source: "Źródło",
      openSource: "Otwórz oryginalny materiał",
      copyLink: "Kopiuj link",
      copied: "Link skopiowany!",
      minRead: "min czytania",
      updated: "Ostatnia aktualizacja:",
      watchOnYt: "Otwórz na YouTube",
      cats: {
        ALL: "Wszystkie",
        AI: "AI & LLM",
        SPACE: "Kosmos",
        TECH: "Tech & IT",
        CURIOSITIES: "Ciekawostki",
        SCIENCE: "Nauka",
      },
    },
    en: {
      heroPill: "Daily AI • Space • Tech Briefings",
      heroTitle: "The Short is just the hook.",
      heroSub: "In-depth breakdowns, context, and takeaways expanding our daily YouTube Shorts — in Polish and English, zero noise.",
      statBriefs: "briefings",
      statDaily: "daily (10:00 & 19:00 CET)",
      statBilingual: "bilingual",
      searchPlaceholder: "Search topic, tag...",
      emptyMsg: "No briefings match your filter.",
      footerNote: "Independent portal expanding our daily AI, Space & Tech YouTube Shorts. Pure static site — fast, zero tracking, zero cookies.",
      latestLabel: "Latest briefing",
      readFull: "Read briefing",
      watchShort: "Watch Short",
      back: "Back to briefings",
      takeaways: "Key takeaways",
      whyMatters: "Why it matters",
      source: "Source",
      openSource: "Open original source",
      copyLink: "Copy link",
      copied: "Link copied!",
      minRead: "min read",
      updated: "Last updated:",
      watchOnYt: "Watch on YouTube",
      cats: {
        ALL: "All",
        AI: "AI & LLM",
        SPACE: "Space",
        TECH: "Tech & IT",
        CURIOSITIES: "Curiosities",
        SCIENCE: "Science",
      },
    },
  };

  let state = {
    lang: localStorage.getItem("sp_lang") || ((navigator.language || "pl").toLowerCase().startsWith("pl") ? "pl" : "en"),
    theme: localStorage.getItem("sp_theme") || "dark",
    category: "ALL",
    query: "",
    articles: [],
    updatedAt: null,
  };

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const safeUrl = (u) => {
    try {
      const parsed = new URL(String(u || ""), location.href);
      return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "#";
    } catch {
      return "#";
    }
  };

  const t = (key) => (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;

  const formatDate = (iso) => {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat(state.lang === "pl" ? "pl-PL" : "en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Warsaw",
      }).format(new Date(iso));
    } catch {
      return String(iso).slice(0, 10);
    }
  };

  const catClass = (cat) => {
    const c = String(cat || "SCIENCE").toUpperCase();
    return ["AI", "SPACE", "TECH", "CURIOSITIES", "SCIENCE"].includes(c) ? `cat-${c}` : "cat-SCIENCE";
  };

  const catLabel = (cat) => {
    const c = String(cat || "SCIENCE").toUpperCase();
    return I18N[state.lang].cats[c] || c;
  };

  const showToast = (msg) => {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2000);
  };

  const applyTheme = () => {
    document.documentElement.setAttribute("data-theme", state.theme);
    localStorage.setItem("sp_theme", state.theme);
  };

  const applyStaticI18n = () => {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === state.lang);
    });
    const upd = document.getElementById("lastUpdated");
    if (upd && state.updatedAt) {
      upd.textContent = `${t("updated")} ${formatDate(state.updatedAt)}`;
    }
  };

  const renderFilters = () => {
    const wrap = document.getElementById("filterPills");
    const present = new Set(state.articles.map((a) => String(a.category || "SCIENCE").toUpperCase()));
    const order = ["ALL", "AI", "SPACE", "TECH", "CURIOSITIES", "SCIENCE"].filter(
      (c) => c === "ALL" || present.has(c)
    );
    wrap.innerHTML = order
      .map(
        (cat) =>
          `<button type="button" class="filter-btn ${state.category === cat ? "active" : ""}" data-cat="${cat}">${esc(
            I18N[state.lang].cats[cat] || cat
          )}</button>`
      )
      .join("");
    wrap.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.cat;
        renderList();
      });
    });
  };

  const getFiltered = () => {
    const q = state.query.trim().toLowerCase();
    return state.articles.filter((a) => {
      const cat = String(a.category || "SCIENCE").toUpperCase();
      if (state.category !== "ALL" && cat !== state.category) return false;
      if (!q) return true;
      const loc = a[state.lang] || a.en || a.pl || {};
      const hay = [
        loc.title,
        loc.summary,
        ...(loc.takeaways || []),
        ...(a.tags || []),
        a.source_name,
        cat,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  };

  const renderList = () => {
    document.getElementById("listView").classList.remove("hidden");
    document.getElementById("articleView").classList.add("hidden");
    document.getElementById("statCount").textContent = state.articles.length;

    renderFilters();
    const list = getFiltered();
    const featuredSlot = document.getElementById("featuredSlot");
    const grid = document.getElementById("articlesGrid");
    const empty = document.getElementById("emptyState");

    if (!list.length) {
      featuredSlot.innerHTML = "";
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");

    const showFeatured = state.category === "ALL" && !state.query.trim();
    const featured = showFeatured ? list[0] : null;
    const rest = showFeatured ? list.slice(1) : list;

    if (featured) {
      const loc = featured[state.lang] || featured.en || featured.pl || {};
      const vid = esc(featured.youtube_video_id);
      const ytUrl = `https://youtube.com/shorts/${encodeURIComponent(featured.youtube_video_id)}`;
      featuredSlot.innerHTML = `
        <div class="featured-card">
          <div>
            <div>
              <span class="cat-badge ${catClass(featured.category)}">${esc(catLabel(featured.category))}</span>
              <span class="featured-label">${esc(t("latestLabel"))}</span>
            </div>
            <h2>${esc(loc.title)}</h2>
            <p>${esc(loc.summary)}</p>
            <div class="meta-row">
              <span>${esc(formatDate(featured.published_at))}</span>
              <span>${esc(loc.read_minutes || 3)} ${esc(t("minRead"))}</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn btn-primary" data-open="${vid}">${esc(t("readFull"))} →</button>
              <a class="btn btn-ghost" href="${ytUrl}" target="_blank" rel="noopener noreferrer">${esc(t("watchShort"))}</a>
            </div>
          </div>
          <div class="short-thumb" data-open="${vid}" role="button" tabindex="0" aria-label="${esc(t("watchShort"))}">
            <img src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="${esc(loc.title)}" loading="lazy" />
            <div class="play-overlay">
              <span class="play-circle" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              </span>
            </div>
          </div>
        </div>
      `;
    } else {
      featuredSlot.innerHTML = "";
    }

    grid.innerHTML = rest
      .map((a) => {
        const loc = a[state.lang] || a.en || a.pl || {};
        return `
          <article class="article-card" data-open="${esc(a.youtube_video_id)}" tabindex="0">
            <div class="card-top">
              <span class="cat-badge ${catClass(a.category)}">${esc(catLabel(a.category))}</span>
              <span class="card-date">${esc(formatDate(a.published_at))}</span>
            </div>
            <h3>${esc(loc.title)}</h3>
            <p>${esc(loc.summary)}</p>
            <div class="card-footer">
              <span>${esc(loc.read_minutes || 3)} ${esc(t("minRead"))}</span>
              <span class="read-link">${esc(t("readFull"))} →</span>
            </div>
          </article>
        `;
      })
      .join("");

    document.querySelectorAll("[data-open]").forEach((el) => {
      const go = () => {
        location.hash = `#/post/${el.dataset.open}`;
      };
      el.addEventListener("click", go);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          go();
        }
      });
    });
  };

  const renderArticle = (videoId) => {
    const a = state.articles.find((item) => item.youtube_video_id === videoId);
    if (!a) {
      location.hash = "#/";
      return;
    }
    const loc = a[state.lang] || a.en || a.pl || {};
    const ytUrl = `https://youtube.com/shorts/${encodeURIComponent(a.youtube_video_id)}`;
    const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(a.youtube_video_id)}?rel=0&modestbranding=1`;

    document.getElementById("listView").classList.add("hidden");
    const view = document.getElementById("articleView");
    view.classList.remove("hidden");

    const sectionsHtml = (loc.sections || [])
      .map(
        (s) => `
        <section class="reader-section">
          <h2>${esc(s.heading)}</h2>
          ${(s.paragraphs || [s.body || ""])
            .filter(Boolean)
            .map((p) => `<p>${esc(p)}</p>`)
            .join("")}
        </section>`
      )
      .join("");

    const takeawaysHtml = (loc.takeaways || []).length
      ? `<div class="takeaways-box">
          <h2>${esc(t("takeaways"))}</h2>
          <ul>${loc.takeaways.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        </div>`
      : "";

    const whyHtml = loc.why_it_matters
      ? `<div class="why-box">
          <strong>${esc(t("whyMatters"))}</strong>
          <div>${esc(loc.why_it_matters)}</div>
        </div>`
      : "";

    const tagsHtml = (a.tags || [])
      .slice(0, 8)
      .map((tag) => `<span class="tag-chip">#${esc(tag)}</span>`)
      .join("");

    view.innerHTML = `
      <button type="button" class="back-btn" id="backBtn">← ${esc(t("back"))}</button>
      <div class="reader-layout">
        <div class="reader-main">
          <span class="cat-badge ${catClass(a.category)}">${esc(catLabel(a.category))}</span>
          <h1>${esc(loc.title)}</h1>
          <div class="meta-row">
            <span>${esc(formatDate(a.published_at))}</span>
            <span>${esc(loc.read_minutes || 3)} ${esc(t("minRead"))}</span>
            <span>${esc(a.source_name || "")}</span>
          </div>
          <p class="reader-lead">${esc(loc.summary)}</p>
          ${takeawaysHtml}
          ${sectionsHtml}
          ${whyHtml}
          <div class="btn-row" style="margin-top:24px;">
            <button type="button" class="btn btn-ghost" id="copyLinkBtn">${esc(t("copyLink"))}</button>
            <a class="btn btn-primary" href="${ytUrl}" target="_blank" rel="noopener noreferrer">${esc(t("watchOnYt"))}</a>
          </div>
          ${tagsHtml ? `<div class="tags-row">${tagsHtml}</div>` : ""}
        </div>

        <aside class="reader-sidebar">
          <div class="player-card">
            <div class="player-frame" id="playerFrame">
              <div class="short-thumb" style="max-width:none;height:100%;border:0;border-radius:0;" id="lazyPlayBtn">
                <img src="https://i.ytimg.com/vi/${esc(a.youtube_video_id)}/hqdefault.jpg" alt="${esc(loc.title)}" />
                <div class="play-overlay">
                  <span class="play-circle" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                  </span>
                </div>
              </div>
            </div>
            <a class="btn btn-ghost" style="width:100%;justify-content:center;" href="${ytUrl}" target="_blank" rel="noopener noreferrer">${esc(t("watchOnYt"))}</a>
          </div>

          ${
            a.source_url
              ? `<div class="source-card">
                  <strong>${esc(t("source"))}</strong>
                  <a href="${safeUrl(a.source_url)}" target="_blank" rel="noopener noreferrer">${esc(a.source_name || t("openSource"))} ↗</a>
                </div>`
              : ""
          }
        </aside>
      </div>
    `;

    document.getElementById("backBtn").addEventListener("click", () => {
      location.hash = "#/";
    });
    document.getElementById("copyLinkBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        showToast(t("copied"));
      } catch {
        showToast(location.href);
      }
    });
    document.getElementById("lazyPlayBtn").addEventListener("click", () => {
      document.getElementById("playerFrame").innerHTML = `<iframe src="${embedUrl}&autoplay=1" title="${esc(loc.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const route = () => {
    const hash = location.hash || "#/";
    const m = hash.match(/^#\/post\/([A-Za-z0-9_-]+)/);
    if (m) renderArticle(m[1]);
    else renderList();
  };

  const bindEvents = () => {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        localStorage.setItem("sp_lang", state.lang);
        applyStaticI18n();
        route();
      });
    });

    document.getElementById("themeToggle").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme();
    });

    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.query = e.target.value;
      if (!location.hash.startsWith("#/post/")) renderList();
    });

    window.addEventListener("hashchange", route);
  };

  const init = async () => {
    applyTheme();
    applyStaticI18n();
    bindEvents();
    try {
      const resp = await fetch("data/articles.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      state.articles = Array.isArray(data.articles) ? data.articles : [];
      state.updatedAt = data.updated_at || null;
      applyStaticI18n();
      route();
    } catch (err) {
      document.getElementById("articlesGrid").innerHTML = "";
      document.getElementById("emptyState").classList.remove("hidden");
      document.getElementById("emptyState").textContent = "Could not load articles.json";
      console.error(err);
    }
  };

  init();
})();
