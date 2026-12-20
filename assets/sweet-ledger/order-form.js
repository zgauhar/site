/*
 * Printable cake order form: keeps what is typed in this browser only (localStorage), prints, clears.
 * Mount: <form class="order-form" id="order-form"> with named fields, plus buttons data-act="print|clear".
 */
(() => {
  "use strict";
  const form = document.getElementById("order-form");
  if (!form) return;
  /* Words come from <script type="application/json" id="sl-i18n"> (English key -> text), so one file serves every language. */
  const T = (() => { try { return JSON.parse(document.getElementById("sl-i18n").textContent); } catch (e) { return {}; } })();
  const L = (k, vars) => String(T[k] ?? k).replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? vars[n] : m));
  const KEY = "cakeorderform.v1";
  const fields = () => [...form.querySelectorAll("input[name], textarea[name]")];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const f of fields()) {
      if (!(f.name in saved)) continue;
      if (f.type === "checkbox") f.checked = !!saved[f.name]; else f.value = saved[f.name];
    }
  } catch (e) { /* nothing saved yet or private mode */ }
  const save = () => {
    const data = {};
    for (const f of fields()) data[f.name] = f.type === "checkbox" ? f.checked : f.value;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode */ }
  };
  form.addEventListener("input", save);
  form.addEventListener("change", save);
  form.addEventListener("submit", e => e.preventDefault());
  document.addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    if (b.dataset.act === "print") window.print();
    if (b.dataset.act === "clear" && confirm(L("Clear every field on this order form?"))) {
      for (const f of fields()) { if (f.type === "checkbox") f.checked = false; else f.value = ""; }
      save();
    }
  });
})();
