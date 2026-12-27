/*
 * Bonsai winter temperature checker for mintwavestudio.com: is tonight's low safe for this species?
 * Hardiness = the Nebari app's minC (lowest night a potted tree takes without shelter), from
 * window.NEBARI_SPECIES (species.js, written from the app's lib/domain/species.dart).
 *
 * Mount: <div id="bonsai-winter"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("bonsai-winter");
  const DATA = window.NEBARI_SPECIES;
  if (!host || !DATA) return;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
  const s0 = store.get("bonsaiwinter.v1") || {};
  const v = {
    id: DATA.some(s => s.id === s0.id) ? s0.id : "maple_japanese",
    unit: s0.unit || (["US", "LR", "MM"].includes(region) ? "F" : "C"),
    low: s0.low ?? (["US", "LR", "MM"].includes(region) ? 25 : -4)
  };
  const groups = [["conifer", "Conifers"], ["deciduous", "Deciduous"], ["evergreen", "Broadleaf evergreens"], ["tropical", "Indoor and tropical"]];
  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">Species <select name="id">${groups.map(([g, label]) => `<optgroup label="${esc(label)}">${DATA.filter(s => s.group === g)
        .map(s => `<option value="${s.id}">${esc(s.name)}${s.sci ? ` (${esc(s.sci)})` : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <label class="field">Lowest temperature tonight <input type="number" name="low" step="1" inputmode="numeric"></label>
      <label class="field">Unit <select name="unit"><option value="C">°C</option><option value="F">°F</option></select></label>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;
  const $ = q => host.querySelector(q);
  $('select[name="id"]').value = v.id;
  $('select[name="unit"]').value = v.unit;
  $('input[name="low"]').value = v.low;

  const toC = x => v.unit === "F" ? (x - 32) * 5 / 9 : x;
  const show = c => v.unit === "F" ? `${Math.round(c * 9 / 5 + 32)} °F` : `${Math.round(c)} °C`;

  function render() {
    const s = DATA.find(x => x.id === v.id) || DATA[0];
    const raw = parseFloat(v.low);
    let hero, text;
    if (!Number.isFinite(raw)) {
      hero = "Enter tonight's low";
      text = `A potted ${esc(s.name.toLowerCase())} takes about ${show(s.minC)} without shelter.`;
    } else {
      const c = toC(raw);
      const margin = c - s.minC;
      if (s.group === "tropical") {
        if (margin < 0) { hero = "Bring it indoors"; text = `${show(c)} is below the ${show(s.minC)} a ${esc(s.name.toLowerCase())} takes. Move it inside before evening, to the brightest window away from radiators.`; }
        else if (margin < 3) { hero = "Bring it in to be safe"; text = `${show(c)} is close to its limit of ${show(s.minC)}. Forecasts are often a few degrees off, so bring it inside tonight.`; }
        else { hero = "Fine outside tonight"; text = `It takes nights down to about ${show(s.minC)}. Keep it in a bright spot out of strong wind.`; }
      } else {
        const where = s.placement === "outdoor"
          ? "an unheated garage, shed, greenhouse or cold frame that stays near freezing. Don't bring it into a heated room: it needs its winter rest."
          : "an unheated garage, porch or cool bright room. A heated living room is too warm and dry for most of the winter.";
        if (margin < 0) { hero = "Shelter it tonight"; text = `${show(c)} is colder than the ${show(s.minC)} a potted ${esc(s.name.toLowerCase())} takes. Roots in a pot freeze far sooner than in the ground. Move it to ${where}`; }
        else if (margin < 3) { hero = "Borderline: protect the pot"; text = `${show(c)} is close to its limit of ${show(s.minC)}. Set the pot on the ground in a sheltered corner, mulch or wrap it, and keep it out of wind. If it gets colder, move it to ${where}`; }
        else if (c > 0 && s.group !== "evergreen") { hero = "Fine outside"; text = `No frost tonight. ${s.group === "deciduous" || s.group === "conifer" ? "Leave it outside: the cold is what sends it into its winter rest." : "Keep it in its usual spot."}`; }
        else { hero = "Fine outside tonight"; text = `It takes about ${show(s.minC)} in a pot. Keep the pot out of drying wind and water only when the soil starts to dry.`; }
      }
    }
    $(".calc-result").innerHTML = `
      <div class="result-hero"><span class="label">${esc(s.name)}${s.sci ? ` · ${esc(s.sci)}` : ""}</span><span class="date">${esc(hero)}</span></div>
      <p class="result-sub">${text}</p>`;
    store.set("bonsaiwinter.v1", v);
  }
  host.addEventListener("change", e => {
    const t = e.target;
    if (t.name === "unit" && t.value !== v.unit) {
      const n = parseFloat(v.low);
      if (Number.isFinite(n)) v.low = t.value === "F" ? Math.round(n * 9 / 5 + 32) : Math.round((n - 32) * 5 / 9);
      v.unit = t.value;
      $('input[name="low"]').value = v.low;
    } else if (t.name === "id") v.id = t.value;
    render();
  });
  host.addEventListener("input", e => { if (e.target.name === "low") { v.low = e.target.value; render(); } });
  render();
})();
