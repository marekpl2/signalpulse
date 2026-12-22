(() => {
  "use strict";

  const I18N = {
    pl: {
      kicker: "WYDANIE CODZIENNE · 10:00 & 19:00 CET",
      heroTitle: "Historie, które w 40 sekund dopiero się zaczynają.",
      heroSub: "Konkretne rozwinięcia tematów z naszych YouTube Shorts: sztuczna inteligencja, modele LLM, kosmos i technologia. Czytasz po polsku lub po angielsku, bez lania wody.",
      searchPlaceholder: "Szukaj tematu, tagu...",
      moreStories: "Więcej opracowań",
      emptyMsg: "Brak opracowań pasujących do wyszukiwania.",
      footerNote: "Pogłębione opracowania do codziennych Shortsów AI, Kosmos i Tech. Statyczna strona bez ciasteczek i bez śledzenia.",
      latestLabel: "Najnowsze wydanie",
      readFull: "Czytaj dalej",
      watchShort: "Obejrzyj Short",
      shortBadge: "Short",
      back: "Wszystkie opracowania",
      takeaways: "Najważniejsze wnioski",
      whyMatters: "Dlaczego to ważne",
      source: "Źródło",
      openSource: "Oryginalny materiał",
      copyLink: "Kopiuj link",
      copied: "Link skopiowany",
      minRead: "min",
      updated: "Aktualizacja:",
      watchOnYt: "Otwórz na YouTube",
      related: "Czytaj też",
      countWord: "opracowań",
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
      kicker: "DAILY EDITION · 10:00 & 19:00 CET",
      heroTitle: "Stories that only start in 40 seconds.",
      heroSub: "Sharp written breakdowns expanding our daily YouTube Shorts on AI, LLMs, space exploration, and emerging tech. Read in English or Polish, zero filler.",
      searchPlaceholder: "Search topic, tag...",
      moreStories: "More briefings",
      emptyMsg: "No briefings match your search.",
      footerNote: "In-depth written companions to our daily AI, Space & Tech YouTube Shorts. Pure static site, zero cookies, zero tracking.",
      latestLabel: "Latest edition",
      readFull: "Read briefing",
      watchShort: "Watch Short",
      shortBadge: "Short",
      back: "All briefings",
      takeaways: "Key takeaways",
      whyMatters: "Why it matters",
      source: "Source",
      openSource: "Original source",
      copyLink: "Copy link",
      copied: "Link copied",
      minRead: "min",
      updated: "Updated:",
      watchOnYt: "Open on YouTube",
      related: "Keep reading",
      countWord: "briefings",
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

  const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
  const catLabel = (c) => I18N[state.lang].cats[String(c || "SCIENCE").toUpperCase()] || c;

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

  const showToast = (msg) => {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 1800);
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

  const playIcon = (size = 20) =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;

  const postUrl = (vid) => `posts/${encodeURIComponent(vid)}.html`;

  const renderFilters = () => {
    const wrap = document.getElementById("filterPills");
    if (!wrap) return;
    const present = new Set(state.articles.map((a) => String(a.category || "SCIENCE").toUpperCase()));
    const order = ["ALL", "AI", "SPACE", "TECH", "CURIOSITIES", "SCIENCE"].filter(
      (c) => c === "ALL" || present.has(c)
    );
    wrap.innerHTML = order
      .map((cat) => `<button type="button" class="tab-btn ${state.category === cat ? "active" : ""}" data-cat="${cat}">${esc(catLabel(cat))}</button>`)
      .join("");
    wrap.querySelectorAll(".tab-btn").forEach((btn) => {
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
      const hay = [loc.title, loc.summary, ...(loc.takeaways || []), ...(a.tags || []), a.source_name, cat].join(" ").toLowerCase();
      return hay.includes(q);
    });
  };

  const renderList = () => {
    const listView = document.getElementById("listView");
    const artView = document.getElementById("articleView");
    if (!listView || !artView) return;
    listView.classList.remove("hidden");
    artView.classList.add("hidden");

    renderFilters();
    const list = getFiltered();
    const featuredSlot = document.getElementById("featuredSlot");
    const grid = document.getElementById("articlesGrid");
    const empty = document.getElementById("emptyState");
    const head = document.getElementById("latestHead");
    const countEl = document.getElementById("statCount");

    if (countEl) countEl.textContent = `${list.length} ${t("countWord")}`;
    if (!list.length) {
      featuredSlot.innerHTML = "";
      grid.innerHTML = "";
      head.classList.add("hidden");
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");

    const showLead = state.category === "ALL" && !state.query.trim();
    const lead = showLead ? list[0] : null;
    const rest = showLead ? list.slice(1) : list;
    head.classList.toggle("hidden", !rest.length);

    if (lead) {
      const loc = lead[state.lang] || lead.en || lead.pl || {};
      const vid = esc(lead.youtube_video_id);
      const href = postUrl(lead.youtube_video_id);
      const ytUrl = `https://youtube.com/shorts/${encodeURIComponent(lead.youtube_video_id)}`;
      featuredSlot.innerHTML = `
        <article class="lead-story">
          <div>
            <div class="lead-meta">
              <span class="cat-tag">${esc(catLabel(lead.category))}</span>
              <span>·</span>
              <span>${esc(t("latestLabel"))}</span>
              <span>·</span>
              <span>${esc(formatDate(lead.published_at))}</span>
            </div>
            <h2><a href="${href}">${esc(loc.title)}</a></h2>
            <p class="lead-summary">${esc(loc.summary)}</p>
            <div class="cta-row">
              <a class="btn btn-accent" href="${href}">${esc(t("readFull"))} →</a>
              <a class="btn btn-plain" href="${ytUrl}" target="_blank" rel="noopener noreferrer">${esc(t("watchShort"))}</a>
            </div>
          </div>
          <a class="lead-media" href="${href}" aria-label="${esc(loc.title)}">
            <img src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="${esc(loc.title)}" />
            <div class="media-play"><span class="play-disc">${playIcon(22)}</span></div>
            <span class="media-label">${esc(t("shortBadge"))} · ${esc(loc.read_minutes || 3)} ${esc(t("minRead"))}</span>
          </a>
        </article>
      `;
    } else {
      featuredSlot.innerHTML = "";
    }

    grid.innerHTML = rest
      .map((a) => {
        const loc = a[state.lang] || a.en || a.pl || {};
        const vid = esc(a.youtube_video_id);
        const href = postUrl(a.youtube_video_id);
        return `
          <a class="story-card" href="${href}">
            <div class="card-thumb">
              <img src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="${esc(loc.title)}" loading="lazy" />
              <div class="media-play"><span class="play-disc">${playIcon(16)}</span></div>
            </div>
            <div class="card-kicker">
              <span class="cat-tag">${esc(catLabel(a.category))}</span>
              <span>·</span>
              <span>${esc(formatDate(a.published_at))}</span>
            </div>
            <h3>${esc(loc.title)}</h3>
            <p>${esc(loc.summary)}</p>
            <div class="card-foot">
              <span>${esc(a.source_name || "")}</span>
              <span class="card-arrow">${esc(loc.read_minutes || 3)} ${esc(t("minRead"))} →</span>
            </div>
          </a>
        `;
      })
      .join("");
  };

  // Support legacy #/post/<id> links seamlessly by redirecting to static SEO page
  const route = () => {
    const m = (location.hash || "").match(/^#\/post\/([A-Za-z0-9_-]+)/);
    if (m) {
      location.replace(postUrl(m[1]));
      return;
    }
    renderList();
  };

  const initReadingProgress = () => {
    const bar = document.getElementById("readingProgress");
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      bar.style.width = max > 0 ? `${Math.min(100, (h.scrollTop / max) * 100)}%` : "0%";
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  };

  const initStaticArticlePage = () => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-page-lang")) return;
    const syncStaticLang = () => {
      root.setAttribute("data-page-lang", state.lang);
      document.documentElement.lang = state.lang;
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === state.lang));
    };
    syncStaticLang();
    document.querySelectorAll(".lang-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.lang = b.dataset.lang;
        localStorage.setItem("sp_lang", state.lang);
        syncStaticLang();
      });
    });
    const lazy = document.getElementById("lazyPlayBtn");
    if (lazy) {
      lazy.addEventListener("click", () => {
        const vid = lazy.dataset.videoId;
        const frame = document.getElementById("playerFrame");
        frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?rel=0&modestbranding=1&autoplay=1" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      });
    }
    document.querySelectorAll("[data-copy-link]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          showToast(t("copied"));
        } catch {
          showToast(location.href);
        }
      });
    });
  };

  const bindShared = () => {
    document.getElementById("themeToggle")?.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme();
    });
  };

  const initIndex = async () => {
    if (!document.getElementById("listView")) return;
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lang = btn.dataset.lang;
        localStorage.setItem("sp_lang", state.lang);
        applyStaticI18n();
        renderList();
      });
    });
    document.getElementById("searchInput")?.addEventListener("input", (e) => {
      state.query = e.target.value;
      renderList();
    });
    window.addEventListener("hashchange", route);

    applyStaticI18n();
    try {
      const resp = await fetch("data/articles.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      state.articles = Array.isArray(data.articles) ? data.articles : [];
      state.updatedAt = data.updated_at || null;
      applyStaticI18n();
      route();
    } catch (err) {
      document.getElementById("emptyState")?.classList.remove("hidden");
      console.error(err);
    }
  };

  applyTheme();
  bindShared();
  initReadingProgress();
  initStaticArticlePage();
  initIndex();
})();
