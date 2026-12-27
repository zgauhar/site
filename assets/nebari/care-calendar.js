/*
 * Bonsai care calendar for mintwavestudio.com: the Nebari app's species table and season rules
 * (lib/domain/season.dart) in the browser. Species data: window.NEBARI_SPECIES from species.js,
 * which nebari/tools/web/site_pages.py writes from the app's lib/domain/species.dart.
 *
 * Mount: <div id="bonsai-calendar"></div>
 */
(() => {
  "use strict";
  const host = document.getElementById("bonsai-calendar");
  const DATA = window.NEBARI_SPECIES;
  if (!host || !DATA) return;

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const CLIMATES = {
    cold: ["Cold winters", "nights often below −10 °C / 14 °F"],
    temperate: ["Frosty winters", "frost most winters, rarely below −10 °C / 14 °F"],
    mild: ["Mild winters", "light or rare frost"],
    warm: ["No frost", "subtropics and tropics"]
  };
  // Typical coldest night of each month (°C, January first), northern hemisphere: same table as the app
  const NIGHTS = {
    cold: [-14, -13, -8, -2, 3, 8, 10, 9, 5, 0, -5, -11],
    temperate: [-5, -4, -1, 3, 7, 11, 13, 12, 9, 5, 1, -3],
    mild: [3, 3, 5, 8, 11, 15, 18, 18, 15, 11, 7, 4],
    warm: [12, 12, 14, 16, 19, 22, 24, 24, 22, 19, 15, 13]
  };
  const TASKS = [
    ["repot", "Repot", "Repot and root-prune when it is due (every {a}–{b} years)", "Repot and root-prune when it is due (every {a} years)"],
    ["prune", "Structural pruning", "Remove or shorten branches"],
    ["pinch", "Pinch and trim", "Trim new shoots to keep the shape"],
    ["wire", "Wire", "Shape branches with wire; check it does not bite in"],
    ["defoliate", "Defoliate", "Optional: remove leaves on a healthy tree for smaller leaves"],
    ["feed", "Feed", "Fertilise while the tree is growing"],
    ["shelter", "Frost shelter", "Shelter from frost harder than it takes"],
    ["indoors", "Keep indoors", "Too cold outside at night"]
  ];
  const TIPS = {
    conifer: "Conifers live outdoors all year and need a cold winter rest. Water when the top of the soil dries; mist foliage in hot weather.",
    deciduous: "Deciduous trees need a cold winter rest outdoors. Protect the roots from hard frost and the leaves from scorching afternoon sun.",
    evergreen: "Broadleaf evergreens keep their leaves through winter: shelter them from cold wind and hard frost.",
    tropical: "Tropical trees grow indoors in the brightest window, away from radiators. They enjoy a summer outside once nights are warm.",
    succulent: "A succulent: water only when the soil is completely dry, and give it as much sun as you can."
  };
  const PLACE = { outdoor: "Outdoors all year", indoor: "Indoors (outside in summer)", both: "Indoors or outdoors" };
  const LIGHT = { fullSun: "Full sun", partSun: "Sun, shade at midday", bright: "Bright window" };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const wrap = m => (((m - 1) % 12) + 12) % 12 + 1;
  const deg = c => `${c} °C / ${Math.round(c * 9 / 5 + 32)} °F`;

  // Southern hemisphere: guess from the time zone, the keeper can change it
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "");
  const southGuess = /^(Australia|Pacific\/Auckland|America\/(Sao_Paulo|Argentina|Santiago|Montevideo|Asuncion)|Africa\/(Johannesburg|Maputo|Harare|Windhoek))/.test(tz);
  const urlId = new URLSearchParams(location.search).get("species");
  const s0 = store.get("bonsaicalendar.v1") || {};
  const v = {
    id: DATA.some(s => s.id === urlId) ? urlId : (DATA.some(s => s.id === s0.id) ? s0.id : "juniper_chinensis"),
    climate: CLIMATES[s0.climate] ? s0.climate : "temperate",
    south: typeof s0.south === "boolean" ? s0.south : southGuess
  };

  const groups = [["conifer", "Conifers"], ["deciduous", "Deciduous"], ["evergreen", "Broadleaf evergreens"], ["tropical", "Indoor and tropical"]];
  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-fields">
      <label class="field">Species <select name="id">${groups.map(([g, label]) => `<optgroup label="${esc(label)}">${DATA.filter(s => s.group === g)
        .map(s => `<option value="${s.id}">${esc(s.name)}${s.sci ? ` (${esc(s.sci)})` : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>
      <label class="field">Your winters <select name="climate">${Object.entries(CLIMATES).map(([k, [a, b]]) => `<option value="${k}">${esc(a)}: ${esc(b)}</option>`).join("")}</select></label>
      <label class="field">Hemisphere <select name="south"><option value="n">Northern</option><option value="s">Southern</option></select></label>
    </div>
    <div class="calc-result" aria-live="polite"></div>`;
  const $ = q => host.querySelector(q);
  $('select[name="id"]').value = v.id;
  $('select[name="climate"]').value = v.climate;
  $('select[name="south"]').value = v.south ? "s" : "n";

  function plan(s) {
    // Month of the species table that matches each calendar month: south +6, cold −1, mild/warm +1
    const shift = v.climate === "cold" ? -1 : v.climate === "temperate" ? 0 : 1;
    const ref = m => wrap(m + (v.south ? 6 : 0) + shift);
    const night = m => NIGHTS[v.climate][wrap(m + (v.south ? 6 : 0)) - 1];
    const tropical = s.group === "tropical";
    const out = {};
    TASKS.forEach(([k]) => { out[k] = []; });
    for (let m = 1; m <= 12; m++) {
      const r = ref(m);
      if (s.repot.includes(r)) out.repot.push(m);
      if (s.prune.includes(r)) out.prune.push(m);
      if ((tropical && v.climate === "warm" && s.trim.length) || s.trim.includes(r)) out.pinch.push(m);
      if (s.wire.includes(r)) out.wire.push(m);
      if (s.defoliate.includes(r)) out.defoliate.push(m);
      // Tropicals kept warm indoors (or in a frost-free climate) grow slowly all year
      if (!s.feed.length || tropical || s.feed.includes(r)) out.feed.push(m);
      if (night(m) < s.minC) (tropical ? out.indoors : out.shelter).push(m);
    }
    return { out, night };
  }

  // [10, 11, 3] -> "Mar, Oct–Nov" (shown instead of the month grid on small screens)
  function span(ms) {
    if (ms.length === 12) return "All year";
    const runs = [];
    ms.forEach(m => { const r = runs[runs.length - 1]; if (r && r[r.length - 1] === m - 1) r.push(m); else runs.push([m]); });
    if (runs.length > 1 && runs[0][0] === 1 && runs[runs.length - 1].slice(-1)[0] === 12) runs[0] = runs.pop().concat(runs[0]);
    return runs.map(r => r.length === 1 ? MONTHS[r[0] - 1] : `${MONTHS[r[0] - 1]}–${MONTHS[r[r.length - 1] - 1]}`).join(", ");
  }

  function render() {
    const s = DATA.find(x => x.id === v.id) || DATA[0];
    const { out, night } = plan(s);
    const now = new Date().getMonth() + 1;
    const todo = TASKS.filter(([k]) => out[k].includes(now));
    const tip = s.succulent ? TIPS.succulent : TIPS[s.group];
    const coldest = Math.min(...NIGHTS[v.climate]);
    let winter;
    if (s.group === "tropical") {
      winter = out.indoors.length
        ? `Keep it indoors when nights drop below ${deg(s.minC)}. Where you live that means ${esc(out.indoors.map(m => LONG[m - 1]).join(", "))}; it can spend the other months outside.`
        : `Your nights stay above ${deg(s.minC)}, so it can live outside all year in a bright, sheltered spot.`;
    } else {
      winter = out.shelter.length
        ? `It takes about ${deg(s.minC)} in a pot. Typical nights where you live go down to ${deg(coldest)}, so shelter it in ${esc(out.shelter.map(m => LONG[m - 1]).join(", "))}: an unheated garage, shed or cold frame, with the pot protected. ${s.placement === "outdoor" ? "Don't bring it into a heated room: it needs its winter rest." : ""}`
        : `It takes about ${deg(s.minC)} in a pot, colder than your typical winter nights (${deg(coldest)}), so it can stay outside. Keep the pot out of drying wind.`;
    }
    const cell = (k, m) => out[k].includes(m) ? `<td class="on${m === now ? " now" : ""}" title="${esc(LONG[m - 1])}"><span>●</span></td>` : `<td class="${m === now ? "now" : ""}"></td>`;
    const rows = TASKS.filter(([k]) => out[k].length).map(([k, label, hint, hint1]) => {
      const h = k === "repot" ? (s.repotYears[0] === s.repotYears[1] ? hint1 : hint).replace("{a}", s.repotYears[0]).replace("{b}", s.repotYears[1]) : hint;
      return `<tr><th scope="row"><span class="bn-task">${esc(label)}</span><span class="bn-months">${esc(span(out[k]))}</span><span class="bn-hint">${esc(h)}</span></th>${MONTHS.map((_, i) => cell(k, i + 1)).join("")}</tr>`;
    }).join("");
    $(".calc-result").innerHTML = `
      <div class="result-hero"><span class="label">${esc(LONG[now - 1])} for your ${esc(s.name.toLowerCase())}</span>
      <span class="date">${todo.length ? esc(todo.map(([, l]) => l).join(" · ")) : "Rest: just water and watch"}</span></div>
      <p class="result-sub">${esc(PLACE[s.placement])} · ${esc(LIGHT[s.light])} · ${esc(tip)}</p>
      <div class="table-wrap"><table class="data-table bonsai-cal"><thead><tr><th scope="col">Task</th>${MONTHS.map((m, i) => `<th scope="col"${i + 1 === now ? ' class="now"' : ""}>${m}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
      <p class="result-sub"><strong>Winter:</strong> ${winter}</p>`;
    store.set("bonsaicalendar.v1", v);
  }
  host.addEventListener("change", e => {
    const t = e.target;
    if (t.name === "id") v.id = t.value;
    else if (t.name === "climate") v.climate = t.value;
    else if (t.name === "south") v.south = t.value === "s";
    render();
  });
  render();
})();
