/*
 * Bonsai soil calculator for mintwavestudio.com: how much soil a pot holds and how much akadama,
 * pumice and lava rock to mix. Starting mixes follow the common guidance (for example Bonsai Empire):
 * deciduous 2:1:1, conifers 1:1:1.
 *
 * Mount: <div id="bonsai-soil"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("bonsai-soil");
  if (!host) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const MIXES = {
    deciduous: ["Deciduous and most tropical trees (2 : 1 : 1)", [2, 1, 1]],
    conifer: ["Conifers, pines, jade and other trees that like it drier (1 : 1 : 1)", [1, 1, 1]],
    custom: ["My own ratio", null]
  };
  const PARTS = ["Akadama", "Pumice", "Lava rock"];
  const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
  const imperial = ["US", "LR", "MM"].includes(region);
  const s0 = store.get("bonsaisoil.v1") || {};
  const v = Object.assign({ shape: "rect", unit: imperial ? "in" : "cm", l: imperial ? 10 : 25, w: imperial ? 7 : 18, d: imperial ? 3 : 7, pots: 1, mix: "deciduous", custom: [2, 1, 1] }, s0);

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">Pot shape <select name="shape"><option value="rect">Rectangle or square</option><option value="oval">Oval</option><option value="round">Round</option></select></label>
      <label class="field">Unit <select name="unit"><option value="cm">Centimetres</option><option value="in">Inches</option></select></label>
      <label class="field" data-f="l"><span class="lbl-l">Inside length</span> <input type="number" name="l" min="0" step="0.5" inputmode="decimal"></label>
      <label class="field" data-f="w">Inside width <input type="number" name="w" min="0" step="0.5" inputmode="decimal"></label>
      <label class="field">Inside depth <input type="number" name="d" min="0" step="0.5" inputmode="decimal"></label>
      <label class="field">Number of pots <input type="number" name="pots" min="1" step="1" inputmode="numeric"></label>
      <label class="field">Mix <select name="mix">${Object.entries(MIXES).map(([k, [l]]) => `<option value="${k}">${esc(l)}</option>`).join("")}</select></label>
      <div class="field soil-custom">${PARTS.map((p, i) => `<label class="field">${esc(p)} parts <input type="number" name="c${i}" min="0" step="0.5" inputmode="decimal"></label>`).join("")}</div>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;
  const $ = q => host.querySelector(q);
  ["shape", "unit", "mix"].forEach(k => { $(`select[name="${k}"]`).value = v[k]; });
  ["l", "w", "d", "pots"].forEach(k => { $(`input[name="${k}"]`).value = v[k]; });
  v.custom.forEach((x, i) => { $(`input[name="c${i}"]`).value = x; });

  const num = x => Math.max(0, parseFloat(x) || 0);
  const fmt = (x, d = 1) => x.toLocaleString(navigator.language || "en-US", { maximumFractionDigits: d, minimumFractionDigits: x < 10 ? d : 0 });

  function render() {
    $(".lbl-l").textContent = v.shape === "round" ? "Inside diameter" : "Inside length";
    host.querySelector('[data-f="w"]').hidden = v.shape === "round";
    host.querySelector(".soil-custom").hidden = v.mix !== "custom";
    const k = v.unit === "in" ? 2.54 : 1;
    const l = num(v.l) * k, w = (v.shape === "round" ? num(v.l) : num(v.w)) * k, d = num(v.d) * k;
    const area = v.shape === "rect" ? l * w : Math.PI / 4 * l * w;
    const litres = area * d / 1000 * Math.max(1, Math.round(num(v.pots)) || 1);
    const ratio = v.mix === "custom" ? v.custom.map(num) : MIXES[v.mix][1];
    const sum = ratio.reduce((a, b) => a + b, 0);
    if (!litres || !sum) {
      $(".calc-result").innerHTML = `<p class="result-sub">Enter the inside size of the pot to see how much soil it takes.</p>`;
      return;
    }
    const buy = litres * 1.15;
    const qt = x => x * 1.05669;
    const rows = PARTS.map((p, i) => ratio[i] ? `<tr><td>${esc(p)}</td><td>${fmt(100 * ratio[i] / sum, 0)} %</td><td>${fmt(buy * ratio[i] / sum)} L</td><td>${fmt(qt(buy * ratio[i] / sum))} qt</td></tr>` : "").join("");
    $(".calc-result").innerHTML = `
      <div class="result-hero"><span class="label">Soil to fill ${Math.round(num(v.pots)) > 1 ? `${Math.round(num(v.pots))} pots` : "the pot"}</span><span class="date">${fmt(litres)} litres</span></div>
      <p class="result-sub">That is ${fmt(qt(litres))} US quarts (${fmt(qt(litres) / 4)} gallons). Mix about 15% more, ${fmt(buy)} litres, because soil settles when you work it in around the roots and some is lost to sieving.</p>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Component</th><th>Share</th><th>Litres</th><th>US quarts</th></tr></thead><tbody>${rows}
      <tr class="total"><td><strong>Total to mix</strong></td><td>100 %</td><td><strong>${fmt(buy)} L</strong></td><td><strong>${fmt(qt(buy))} qt</strong></td></tr></tbody></table></div>`;
    store.set("bonsaisoil.v1", v);
  }
  host.addEventListener("change", e => {
    const t = e.target;
    if (t.name === "shape" || t.name === "mix") v[t.name] = t.value;
    else if (t.name === "unit" && t.value !== v.unit) {
      const f = t.value === "in" ? 1 / 2.54 : 2.54;
      ["l", "w", "d"].forEach(k => { v[k] = Math.round(num(v[k]) * f * 2) / 2; $(`input[name="${k}"]`).value = v[k]; });
      v.unit = t.value;
    }
    render();
  });
  host.addEventListener("input", e => {
    const t = e.target;
    if (/^c\d$/.test(t.name)) v.custom[+t.name[1]] = t.value;
    else if (t.name in v) v[t.name] = t.value;
    render();
  });
  render();
})();
