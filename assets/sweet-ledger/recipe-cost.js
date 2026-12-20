/*
 * Recipe cost calculator for mintwavestudio.com.
 *
 * One row per ingredient: what the pack costs, how big it is, and how much the recipe uses.
 * Line cost = pack price × used ÷ pack size, after converting both to the same unit, the same way
 * the Sweet Ledger app costs a recipe line (sweet_ledger/lib/domain/units.dart). Mass and volume
 * are not mixed: grams and millilitres need a density, so a mismatch is flagged instead of guessed.
 *
 * Mount: <div id="recipe-cost"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("recipe-cost");
  if (!host) return;

  const UNITS = {
    g: ["mass", 1], kg: ["mass", 1000], oz: ["mass", 28.349523125], lb: ["mass", 453.59237],
    ml: ["vol", 1], l: ["vol", 1000], "fl oz": ["vol", 29.5735295625], cup: ["vol", 236.5882365],
    pc: ["count", 1], dozen: ["count", 12]
  };
  const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "BRL", "MXN", "INR", "ZAR", "NZD"];
  const REGION_CURRENCY = {
    US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", NZ: "NZD", BR: "BRL", MX: "MXN", IN: "INR", ZA: "ZAR", IE: "EUR",
    DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", FI: "EUR", PT: "EUR"
  };
  const EXAMPLE = [
    { name: "Flour", price: 1.2, size: 1, sizeUnit: "kg", used: 250, usedUnit: "g" },
    { name: "Sugar", price: 1.5, size: 1, sizeUnit: "kg", used: 200, usedUnit: "g" },
    { name: "Butter", price: 3.5, size: 250, sizeUnit: "g", used: 200, usedUnit: "g" },
    { name: "Eggs", price: 4.2, size: 12, sizeUnit: "pc", used: 4, usedUnit: "pc" },
    { name: "Cocoa", price: 3, size: 250, sizeUnit: "g", used: 60, usedUnit: "g" },
    { name: "Milk", price: 1.1, size: 1, sizeUnit: "l", used: 240, usedUnit: "ml" }
  ];

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  /* Words come from <script type="application/json" id="sl-i18n"> (English key -> text), so one file serves every language. */
  const T = (() => { try { return JSON.parse(document.getElementById("sl-i18n").textContent); } catch (e) { return {}; } })();
  const L = (k, vars) => String(T[k] ?? k).replace(/\{(\w+)\}/g, (m, n) => (vars && n in vars ? vars[n] : m));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
  const saved = store.get("recipecost.v1") || {};
  const state = {
    cur: saved.cur || REGION_CURRENCY[region] || "USD",
    servings: saved.servings ?? 12,
    rows: Array.isArray(saved.rows) && saved.rows.length ? saved.rows : EXAMPLE.map(r => ({ ...r, name: L(r.name) }))
  };
  let fmt;
  const setFmt = () => { fmt = new Intl.NumberFormat(navigator.language || "en-US", { style: "currency", currency: state.cur }); };
  setFmt();

  const unitOpts = sel => Object.keys(UNITS).map(u => `<option value="${u}"${u === sel ? " selected" : ""}>${esc(L(u))}</option>`).join("");

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields rc-top">
      <label class="field">${esc(L("Currency"))}
        <select name="cur">${CURRENCIES.map(c => `<option${c === state.cur ? " selected" : ""}>${c}</option>`).join("")}</select>
      </label>
      <label class="field">${esc(L("Servings or pieces"))}
        <input type="number" name="servings" min="1" step="1" inputmode="numeric" value="${esc(state.servings)}">
        <small class="field-hint">${esc(L("How many slices, cupcakes or cookies the recipe makes"))}</small>
      </label>
    </div>
    <div class="table-wrap"><table class="data-table rc-table">
      <thead><tr><th>${esc(L("Ingredient"))}</th><th>${esc(L("Pack price"))}</th><th>${esc(L("Pack size"))}</th><th>${esc(L("Recipe uses"))}</th><th>${esc(L("Cost"))}</th><th><span class="sr-only">${esc(L("Remove"))}</span></th></tr></thead>
      <tbody></tbody>
    </table></div>
    <p class="calc-actions rc-actions"><button type="button" class="btn" data-act="add">+ ${esc(L("Add ingredient"))}</button>
      <button type="button" class="btn ghost" data-act="example">${esc(L("Load the example"))}</button>
      <button type="button" class="btn ghost" data-act="clear">${esc(L("Clear all"))}</button></p>
    <div class="calc-result" aria-live="polite"></div>`;

  const tbody = host.querySelector("tbody");
  const out = host.querySelector(".calc-result");

  function rowHtml(r, i) {
    return `<tr data-i="${i}">
      <td><input type="text" name="name" value="${esc(r.name)}" aria-label="${esc(L("Ingredient name"))}" placeholder="${esc(L("Ingredient"))}"></td>
      <td><input type="number" name="price" min="0" step="0.01" inputmode="decimal" value="${esc(r.price)}" aria-label="${esc(L("Pack price"))}"></td>
      <td><span class="rc-pair"><input type="number" name="size" min="0" step="any" inputmode="decimal" value="${esc(r.size)}" aria-label="${esc(L("Pack size"))}">
        <select name="sizeUnit" aria-label="${esc(L("Pack unit"))}">${unitOpts(r.sizeUnit)}</select></span></td>
      <td><span class="rc-pair"><input type="number" name="used" min="0" step="any" inputmode="decimal" value="${esc(r.used)}" aria-label="${esc(L("Amount used"))}">
        <select name="usedUnit" aria-label="${esc(L("Unit used"))}">${unitOpts(r.usedUnit)}</select></span></td>
      <td class="rc-cost"></td>
      <td><button type="button" class="rc-del" data-act="del" aria-label="${esc(L("Remove {name}", { name: r.name || L("ingredient") }))}">×</button></td>
    </tr>`;
  }

  function drawRows() {
    tbody.innerHTML = state.rows.map(rowHtml).join("");
    render();
  }

  /* null when the units can't be compared (grams vs millilitres) or a number is missing. */
  function lineCost(r) {
    const a = UNITS[r.sizeUnit], b = UNITS[r.usedUnit];
    if (!a || !b || a[0] !== b[0]) return null;
    const size = +r.size * a[1], used = +r.used * b[1];
    if (!(size > 0) || !(used >= 0) || !(+r.price >= 0)) return NaN;
    return +r.price * used / size;
  }

  function render() {
    let total = 0, bad = 0;
    state.rows.forEach((r, i) => {
      const c = lineCost(r);
      const cell = tbody.querySelector(`tr[data-i="${i}"] .rc-cost`);
      if (c === null) { cell.textContent = L("units?"); cell.title = L("Grams and millilitres can't be compared without a density. Use the same kind of unit for the pack and the recipe."); bad++; }
      else if (Number.isNaN(c)) { cell.textContent = "–"; cell.title = ""; }
      else { cell.textContent = fmt.format(c); cell.title = ""; total += c; }
    });
    const n = Math.max(1, Math.round(+state.servings) || 1);
    const per = total / n;
    out.innerHTML = total > 0 ? `
      <div class="result-hero"><span class="label">${esc(L("Ingredient cost per serving"))}</span><span class="date">${esc(fmt.format(per))}</span></div>
      <p class="result-sub">${esc(L("{total} for the whole recipe, {n} servings.", { total: fmt.format(total), n }))}${bad ? " " + esc(L(bad > 1 ? "{n} lines could not be costed: check the units." : "1 line could not be costed: check the units.", { n: bad })) : ""}</p>
      <p class="result-sub">${L("This is ingredients only. Add packaging, your time and overhead in the <a href=\"{calc}\">cake pricing calculator</a> to get a price to charge.", { calc: esc(L("cake-pricing-calculator.html")) })}</p>`
      : `<p class="result-sub">${esc(L("Enter what each pack costs and how much the recipe uses."))}</p>`;
    store.set("recipecost.v1", state);
  }

  host.addEventListener("input", e => {
    const t = e.target, tr = t.closest("tr[data-i]");
    if (tr) state.rows[+tr.dataset.i][t.name] = t.type === "number" ? t.value : t.value;
    else if (t.name === "servings") state.servings = t.value;
    render();
  });
  host.addEventListener("change", e => {
    const t = e.target, tr = t.closest("tr[data-i]");
    if (tr && t.tagName === "SELECT") state.rows[+tr.dataset.i][t.name] = t.value;
    if (t.name === "cur") { state.cur = t.value; setFmt(); }
    render();
  });
  host.addEventListener("click", e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "add") {
      state.rows.push({ name: "", price: "", size: "", sizeUnit: "g", used: "", usedUnit: "g" });
      drawRows();
      tbody.querySelector("tr:last-child input[name=name]").focus();
    } else if (act === "del") {
      state.rows.splice(+b.closest("tr").dataset.i, 1);
      drawRows();
    } else if (act === "example") {
      state.rows = EXAMPLE.map(r => ({ ...r, name: L(r.name) })); state.servings = 12;
      host.querySelector('input[name="servings"]').value = 12;
      drawRows();
    } else if (act === "clear" && confirm(L("Clear every ingredient?"))) {
      state.rows = [{ name: "", price: "", size: "", sizeUnit: "g", used: "", usedUnit: "g" }];
      drawRows();
    }
  });
  drawRows();
})();
