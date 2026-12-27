/*
 * Shared header and footer for every page on the site.
 *
 * - index.html: app.js calls MintWaveChrome.header() / footer().
 * - Every other page: include this script with `defer`. It fills
 *   <div id="site-header"></div> and <div id="site-footer"></div>.
 *
 * Links are resolved against the folder this script lives in, so pages
 * in sub-folders (pt/, de/) work without changes.
 *
 * Pages that exist in several languages list them as <link rel="alternate" hreflang> (and noindexed
 * versions as <link rel="x-lang-menu" data-lang>)
 * in <head> (tools/i18n_pages.py keeps those links in sync). The header then shows a
 * language menu with exactly those languages.
 */
(() => {
  const script = document.currentScript;
  const root = script ? new URL("./", script.src).href : "./";

  const NAV = [
    ["Home", "#home"],
    ["Apps", "apps.html"],
    ["Blog", "blog/"],
    ["About Us", "#about"],
    ["Features", "#features"],
    ["Our Journey", "#journey"],
    ["Contact", "#contact"]
  ];

  const FOOTER_LINKS = [
    ["About us", "about.html"],
    ["Contact", "about.html#contact"],
    ["All apps", "apps.html"],
    ["Blog", "blog/"],
    ["Hatch Day app", "hatch-day.html"],
    ["Hatch date calculator", "hatch-date-calculator.html"],
    ["Incubation chart", "incubation-chart.html"],
    ["Voltage drop calculator", "voltage-drop-calculator.html"],
    ["Daily budget calculator", "daily-budget-calculator.html"],
    ["Privacy Policy", "privacy-policy.html"],
    ["Terms & Conditions", "terms-and-conditions.html"]
  ];

  /* Language names in their own language, keyed by hreflang. */
  const LANG_NAMES = {
    en: "English", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", nl: "Nederlands",
    pl: "Polski", "pt-BR": "Português (BR)", "pt-PT": "Português (PT)", pt: "Português",
    tr: "Türkçe", id: "Bahasa Indonesia", cs: "Čeština", hu: "Magyar", sv: "Svenska", da: "Dansk",
    lt: "Lietuvių", fi: "Suomi", ja: "日本語", ko: "한국어", ru: "Русский"
  };

  const esc = s =>
    String(s ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[ch]));

  const rootPath = new URL(root).pathname;
  const onHome =
    location.pathname === rootPath ||
    location.pathname === rootPath + "index.html";

  /* "#about" stays in-page on the home page and points home elsewhere. */
  const href = link =>
    link.startsWith("#")
      ? (onHome ? link : root + link)
      : root + link;

  /* [{lang, url, current}] from the page's hreflang links; empty when there is only one language. */
  function languages() {
    if (typeof document.querySelectorAll !== "function") return [];
    /* Indexable versions are hreflang links; versions kept out of Google (noindex) are
       <link rel="x-lang-menu" data-lang> so the menu still offers them. DOM order = menu order. */
    const links = [...document.querySelectorAll('link[rel="alternate"][hreflang], link[rel="x-lang-menu"][data-lang]')]
      .map(l => ({ lang: l.getAttribute("hreflang") || l.getAttribute("data-lang"), url: l.href }))
      .filter(l => l.lang && l.lang !== "x-default" && l.url);
    if (links.length < 2) return [];
    const here = (document.documentElement.lang || "en").toLowerCase();
    const best = links.find(l => l.lang.toLowerCase() === here) ||
      links.find(l => l.lang.toLowerCase().slice(0, 2) === here.slice(0, 2));
    return links.map(l => ({ lang: l.lang, url: l.url, current: l === best }));
  }

  function langMenu() {
    const list = languages();
    if (!list.length) return "";
    return `
        <label class="lang-switch">
          <span class="lang-switch-icon" aria-hidden="true">🌐</span>
          <span class="visually-hidden">Language</span>
          <select aria-label="Language">
            ${list.map(l => `<option value="${esc(l.url)}" lang="${esc(l.lang)}"${l.current ? " selected" : ""}>${esc(LANG_NAMES[l.lang] || l.lang)}</option>`).join("")}
          </select>
        </label>`;
  }

  function setupLangMenu() {
    const sel = document.querySelector(".lang-switch select");
    if (!sel) return;
    sel.addEventListener("change", () => { if (sel.value) location.href = sel.value; });
    if (document.getElementById("lang-switch-css")) return;
    const st = document.createElement("style");
    st.id = "lang-switch-css";
    st.textContent = `
      .lang-switch{display:inline-flex;align-items:center;gap:6px;margin-left:24px;font-size:13px;flex-shrink:0}
      .lang-switch select{font:inherit;color:#172018;background:transparent;border:1px solid #c9d2c5;border-radius:999px;padding:5px 8px;cursor:pointer;max-width:11em}
      .lang-switch select:focus-visible{outline:2px solid #236a63;outline-offset:2px}
      .lang-switch .visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
      @media (max-width:1150px){.lang-switch-icon{display:none}.lang-switch{margin-left:16px}}
      @media (max-width:900px){.lang-switch{margin-left:auto;margin-right:14px;order:1}.menu-toggle{order:2}}`;
    document.head.appendChild(st);
  }

  function header() {
    return `
      <header class="site-header">
        <a class="logo" href="${esc(href("#home"))}" aria-label="MintWave Studio home">
          MintWave Studio
        </a>
        <button class="menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false">
          ☰
        </button>
        <nav class="site-nav" aria-label="Primary navigation">
          ${NAV.map(([label, link]) => `
            <a href="${esc(href(link))}">${esc(label)}</a>
          `).join("")}
        </nav>
        ${langMenu()}
      </header>
    `;
  }

  function footer() {
    return `
      <footer class="footer">
        <div class="footer-top">
          <a class="logo" href="${esc(href("#home"))}">
            MintWave Studio
          </a>
          <div class="footer-contact">
            <p>Tel: +358 449193442</p>
            <p>Email: support@mintwavestudio.com</p>
          </div>
          <div class="footer-links">
            ${FOOTER_LINKS.map(([label, link]) => `
              <a href="${esc(href(link))}">${esc(label)}</a>
            `).join("")}
          </div>
        </div>
        <div class="footer-bottom">
          © 2026 by MintWave Studio
        </div>
      </footer>
    `;
  }

  function setupNavigation() {
    const menu = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".site-nav");
    if (!menu || !nav) return;

    const close = () => {
      nav.classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
      menu.setAttribute("aria-label", "Open navigation");
    };

    menu.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });

    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", close));
  }

  /* Standalone pages: fill the placeholders. */
  function mount() {
    const h = document.getElementById("site-header");
    const f = document.getElementById("site-footer");
    if (h) h.outerHTML = header();
    if (f) f.outerHTML = footer();
    if (h) { setupNavigation(); setupLangMenu(); }
  }

  window.MintWaveChrome = { header, footer, setupNavigation };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
