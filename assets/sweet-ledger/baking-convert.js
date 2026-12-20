/*
 * Baking conversion calculator (cups ↔ grams by ingredient) for mintwavestudio.com.
 * Grams per US cup follow King Arthur Baking's ingredient weight chart (flour spooned and levelled).
 * 1 US cup = 236.6 ml = 16 tablespoons = 48 teaspoons.
 *
 * Mount: <div id="baking-convert"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("baking-convert");
  if (!host) return;

  const GRAMS_PER_CUP = [
    ["All-purpose (plain) flour", 120], ["Bread flour", 120], ["Granulated sugar", 198], ["Brown sugar, packed", 213],
    ["Powdered (icing) sugar", 113], ["Cocoa powder", 84], ["Butter", 227], ["Milk", 227], ["Water", 227],
    ["Heavy (double) cream", 227], ["Vegetable oil", 198], ["Honey", 336], ["Rolled oats", 89], ["Chocolate chips", 170]
  ];
  const AMOUNTS = { cup: 1, tbsp: 1 / 16, tsp: 1 / 48 };
  /* Words come from <script type="application/json" id="sl-i18n"> (English key -> text), so one file serves every language. */
  const T = (() => { try { return JSON.parse(document.getElementById("sl-i18n").textContent); } catch (e) { return {}; } })();
  const L = (k, vars) => String(T[k] ?? k).replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? vars[n] : m));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const s0 = store.get("bakingconvert.v1") || {};
  const v = { ing: s0.ing ?? 0, dir: s0.dir || "toGrams", qty: s0.qty ?? 1, unit: s0.unit || "cup" };

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">${esc(L("Ingredient"))} <select name="ing">${GRAMS_PER_CUP.map((r, i) => `<option value="${i}">${esc(L(r[0]))}</option>`).join("")}</select></label>
      <label class="field">${esc(L("Convert"))} <select name="dir"><option value="toGrams">${esc(L("Cups or spoons to grams"))}</option><option value="toCups">${esc(L("Grams to cups"))}</option></select></label>
      <label class="field"><span class="bc-qty-label">${esc(L("Amount"))}</span>
        <span class="bc-pair"><input type="number" name="qty" min="0" step="any" inputmode="decimal">
        <select name="unit"><option value="cup">${esc(L("cup"))}</option><option value="tbsp">${esc(L("tbsp"))}</option><option value="tsp">${esc(L("tsp"))}</option></select></span></label>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;
  const $ = s => host.querySelector(s);
  $('select[name="ing"]').value = String(v.ing);
  $('select[name="dir"]').value = v.dir;
  $('input[name="qty"]').value = v.qty;
  $('select[name="unit"]').value = v.unit;

  const nf = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString(navigator.language || "en-US");
  /* 0.33 cup → "⅓ cup", so the answer reads the way a recipe does */
  function cups(x) {
    const whole = Math.floor(x + 1e-9), frac = x - whole;
    const F = [[0, ""], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1, ""]];
    const [f, sym] = F.reduce((a, b) => (Math.abs(b[0] - frac) < Math.abs(a[0] - frac) ? b : a));
    const w = f === 1 ? whole + 1 : whole;
    const text = `${w || (sym ? "" : "0")}${w && sym ? " " : ""}${sym}`;
    return Math.abs(f - frac) < 0.04 ? L(x > 1.01 ? "about {n} cups" : "about {n} cup", { n: text }) : L("{n} cups", { n: nf(x, 2) });
  }

  function render() {
    const g = GRAMS_PER_CUP[v.ing][1], name = L(GRAMS_PER_CUP[v.ing][0]);
    const q = Math.max(0, parseFloat(v.qty) || 0);
    $('select[name="unit"]').hidden = v.dir === "toCups";
    $(".bc-qty-label").textContent = L(v.dir === "toCups" ? "Grams" : "Amount");
    let hero, sub;
    if (v.dir === "toGrams") {
      const grams = q * AMOUNTS[v.unit] * g;
      hero = `${nf(grams, grams < 20 ? 1 : 0)} g`;
      sub = L("{q} {unit} of {name} weighs about {g} g ({oz} oz).", { q: nf(q, 2), unit: L(v.unit), name: name.toLowerCase(), g: nf(grams, 1), oz: nf(grams / 28.3495, 2) });
    } else {
      const c = q / g;
      hero = cups(c);
      sub = L("{q} g of {name} is {c} cups, or {t} tablespoons.", { q: nf(q, 0), name: name.toLowerCase(), c: nf(c, 2), t: nf(c * 16, 1) }) + " " + L("One cup of {name} is {g} g.", { name: name.toLowerCase(), g });
    }
    $(".calc-result").innerHTML = `<div class="result-hero"><span class="label">${esc(name)}</span><span class="date">${esc(hero)}</span></div>
      <p class="result-sub">${esc(sub)}</p>`;
    store.set("bakingconvert.v1", v);
  }
  host.addEventListener("change", e => { if (e.target.name) v[e.target.name] = e.target.name === "ing" ? +e.target.value : e.target.value; render(); });
  host.addEventListener("input", e => { if (e.target.name === "qty") { v.qty = e.target.value; render(); } });
  render();
})();
