const $ = s => document.querySelector(s);
const state = { all: [], cat: "All", q: "" };

/* language: English, Simplified Chinese (zh-Hans) or Traditional Chinese (zh-Hant).
   Page text comes from STR; each catalog entry may carry "zh-Hans"/"zh-Hant" objects with its
   title, description and category, and falls back to English for anything missing.
   The choice is saved in this browser and passed to the tutorial as ?lang=. */
const LANGS = [["en", "EN"], ["zh-Hans", "简体"], ["zh-Hant", "繁體"]];
const STR = {
  en: {
    site: "Tutorials", lead: "Pick a tutorial and watch it play step by step.", search: "Search tutorials",
    all: "All", noMatch: "No tutorials match", tryOther: "Try a different word or category.", none: "No tutorials yet",
    footer: "Need a tutorial that isn't here? Ask the IT team.", back: "Back to all tutorials", full: "Full screen", lang: "Language",
  },
  "zh-Hans": {
    site: "教程", lead: "选择一个教程，观看它一步步演示。", search: "搜索教程",
    all: "全部", noMatch: "没有符合的教程", tryOther: "换个关键词或类别试试。", none: "还没有教程",
    footer: "需要的教程不在这里？请联系 IT 团队。", back: "返回所有教程", full: "全屏", lang: "语言",
  },
  "zh-Hant": {
    site: "教學", lead: "選擇一個教學，觀看它逐步示範。", search: "搜尋教學",
    all: "全部", noMatch: "沒有符合的教學", tryOther: "換個關鍵字或類別試試。", none: "還沒有教學",
    footer: "需要的教學不在這裡？請聯絡 IT 團隊。", back: "返回所有教學", full: "全螢幕", lang: "語言",
  },
};
let LANG = (() => {
  const ok = l => LANGS.some(([k]) => k === l) ? l : null;
  let l = ok(new URLSearchParams(location.search).get("lang"));
  if (!l) try { l = ok(localStorage.getItem("lang")); } catch (e) {}
  if (!l) { const n = (navigator.language || "").toLowerCase(); l = /^zh-(tw|hk|mo|hant)/.test(n) ? "zh-Hant" : /^zh/.test(n) ? "zh-Hans" : "en"; }
  return l;
})();
const S = k => STR[LANG][k] ?? STR.en[k];
/* an entry's text in the current language */
const loc = t => ({ title: t.title, description: t.description, category: t.cat, ...(t[LANG] || {}) });

function applyLang() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = S(el.dataset.i18n));
  $("#q").placeholder = S("search"); $("#q").setAttribute("aria-label", S("search"));
  for (const [id, k] of [["#pClose", "back"], ["#pFull", "full"]]) { $(id).title = S(k); $(id).setAttribute("aria-label", S(k)); }
  document.querySelectorAll(".uilang").forEach(box => {
    box.setAttribute("aria-label", S("lang"));
    box.innerHTML = LANGS.map(([k, n]) => `<button lang="${k}" aria-pressed="${k === LANG}">${n}</button>`).join("");
  });
  if (!$("#player").classList.contains("open")) document.title = S("site");
}
function setLang(l) {
  if (l === LANG) return;
  LANG = l;
  try { localStorage.setItem("lang", l); } catch (e) {}
  applyLang(); render();
  if ($("#player").classList.contains("open") && lastSlug) openPlayer(lastSlug, false);   // reload the tutorial in the new language
}
document.addEventListener("click", e => {
  const b = e.target.closest(".uilang button");
  if (!b) return;
  const box = b.parentElement.id;
  setLang(b.lang);
  document.querySelector(`#${box} button[lang="${LANG}"]`)?.focus();   // the buttons were redrawn
});

/* helpers */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function hl(text, q) {
  const safe = esc(text);
  if (!q) return safe;
  const re = new RegExp("(" + esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
  return safe.replace(re, "<mark>$1</mark>");
}
function hue(str) { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
/* cover icon picked from the (English) category name; plain play icon if nothing matches */
const ICONS = [
  [/meet|video|zoom|teams|call/i, '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/>'],
  [/phone|wi-?fi|mobile|iphone|android/i, '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>'],
  [/pc|hardware|driver|dell|laptop/i, '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>'],
  [/windows|keyboard|language|chinese/i, '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>'],
];
const icon = c => '<svg viewBox="0 0 24 24">' + ((ICONS.find(([re]) => re.test(c)) || [, '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5 3.5-5 3.5z"/>'])[1]) + '</svg>';
const slug = f => f.replace(/\.html?$/i, "").replace(/-tutorial$/i, "");

/* list */
function card(t) {
  const h = hue(t.cat), x = loc(t);
  return `<a class="card" href="#/watch/${encodeURIComponent(t.slug)}" style="--cover:linear-gradient(135deg,hsl(${h} 75% 62%),hsl(${(h + 45) % 360} 80% 55%));--hue-text:hsl(${h} 60% 45%)">
    <div class="cover" aria-hidden="true">${icon(t.cat)}<i><svg viewBox="0 0 10 12"><path d="M0 0v12l10-6z"/></svg></i></div>
    <div class="body">
      <span class="cat">${hl(x.category, state.q)}</span>
      <h2>${hl(x.title, state.q)}</h2>
      ${x.description ? `<p>${hl(x.description, state.q)}</p>` : ""}
    </div>
  </a>`;
}

function render() {
  // chips are keyed by the English category, and labelled in the current language
  const cats = {};
  state.all.forEach(t => { cats[t.cat] = cats[t.cat] || { n: 0, label: loc(t).category }; cats[t.cat].n++; });
  if (state.cat !== "All" && !cats[state.cat]) state.cat = "All";
  const chips = Object.keys(cats).sort((a, b) => cats[a].label.localeCompare(cats[b].label, LANG)).map(k => [k, cats[k].label, cats[k].n]);
  $("#chips").innerHTML = [["All", S("all"), state.all.length], ...chips]
    .map(([k, label, c]) => `<button class="chip${state.cat === k ? " on" : ""}" aria-pressed="${state.cat === k}" data-cat="${esc(k)}">${esc(label)} <small>${c}</small></button>`).join("");

  const q = state.q.toLowerCase();
  const squash = s => s.replace(/[^\p{L}\p{N}]+/gu, "");  // "wifi" finds "Wi-Fi"
  const list = state.all.filter(t => {
    if (state.cat !== "All" && t.cat !== state.cat) return false;
    if (!q) return true;
    const x = loc(t);   // English words still match while reading in Chinese
    const hay = [x.title, x.description, x.category, t.title, t.description, t.cat, t.slug].join(" ").toLowerCase();
    return hay.includes(q) || (squash(q) && squash(hay).includes(squash(q)));
  });
  $("#grid").innerHTML = list.length ? list.map(card).join("") :
    `<div class="empty"><h2>${state.all.length ? S("noMatch") : S("none")}</h2>${state.all.length ? S("tryOther") : ""}</div>`;
}

$("#chips").onclick = e => { const b = e.target.closest(".chip"); if (b) { state.cat = b.dataset.cat; render(); } };
let qt;
$("#q").oninput = e => { clearTimeout(qt); qt = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 120); };
addEventListener("keydown", e => {
  const open = $("#player").classList.contains("open");
  if (e.key === "/" && !open && document.activeElement !== $("#q")) { e.preventDefault(); $("#q").focus(); }
  if (e.key === "Escape" && open) closePlayer();
});

/* player */
let lastSlug = null;
function openPlayer(s, focus = true) {
  const t = state.all.find(x => x.slug === s);
  if (!t) { history.replaceState(null, "", location.pathname + location.search); return; }
  const x = loc(t);
  lastSlug = s;
  $("#pTitle").textContent = x.title;
  $("#pSub").textContent = x.category;
  const src = encodeURIComponent(t.file) + "?lang=" + LANG;
  /* a fresh iframe each time: changing an iframe's src adds browser history, so Back would blank the frame instead of closing */
  if ($("#pFrame")?.getAttribute("src") !== src) {
    $("#pFrame")?.remove();
    const f = document.createElement("iframe");
    f.className = "pframe"; f.id = "pFrame"; f.title = x.title;
    f.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
    f.src = src;
    $(".pbox").append(f);
  }
  $("#player").classList.add("open");
  document.body.style.overflow = "hidden";
  document.title = x.title + " · " + S("site");
  if (focus) $("#pClose").focus();
}
function closePlayer() {
  if (location.hash.startsWith("#/watch/")) history.pushState(null, "", location.pathname + location.search);
  hidePlayer();
}
function hidePlayer() {
  if (!$("#player").classList.contains("open")) return;
  if (document.fullscreenElement) document.exitFullscreen();
  $("#player").classList.remove("open");
  document.body.style.overflow = "";
  document.title = S("site");
  setTimeout(() => { if (!$("#player").classList.contains("open")) $("#pFrame")?.remove(); }, 300);
  if (lastSlug) document.querySelector(`.card[href="#/watch/${CSS.escape(encodeURIComponent(lastSlug))}"]`)?.focus();
}
function route() {
  const m = location.hash.match(/^#\/watch\/([^/?#]+)/);
  if (m) openPlayer(decodeURIComponent(m[1])); else hidePlayer();
}
addEventListener("hashchange", route);
addEventListener("popstate", route);
$("#pClose").onclick = closePlayer;
$("#player").onclick = e => { if (e.target.id === "player") closePlayer(); };
$("#pFull").onclick = () => { const b = $(".pbox"); document.fullscreenElement ? document.exitFullscreen() : b.requestFullscreen?.(); };

/* start */
try { state.all = JSON.parse($("#catalog").textContent); } catch (e) { state.all = []; }
state.all.forEach(t => { t.slug = slug(t.file); t.cat = t.category || "General"; });
state.all.sort((a, b) => (b.added || "").localeCompare(a.added || "") || a.title.localeCompare(b.title));
applyLang(); render(); route();
