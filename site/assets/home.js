const $ = s => document.querySelector(s);
const SITE = document.title;
const state = { all: [], cat: "All", q: "" };

/* helpers */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function hl(text, q) {
  const safe = esc(text);
  if (!q) return safe;
  const re = new RegExp("(" + esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
  return safe.replace(re, "<mark>$1</mark>");
}
function hue(str) { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
/* cover icon picked from the category name; plain play icon if nothing matches */
const ICONS = [
  [/meet|video|zoom|teams|call/i, '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/>'],
  [/phone|wi-?fi|mobile|iphone|android/i, '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>'],
  [/pc|hardware|driver|dell|laptop/i, '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>'],
  [/windows|keyboard|language|chinese/i, '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>'],
];
const icon = c => '<svg viewBox="0 0 24 24">' + ((ICONS.find(([re]) => re.test(c)) || [, '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5 3.5-5 3.5z"/>'])[1]) + '</svg>';
const slug = f => f.replace(/\.html?$/i, "").replace(/-tutorial$/i, "");
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 1800); }

/* list */
function card(t) {
  const h = hue(t.category);
  return `<a class="card" href="#/watch/${encodeURIComponent(t.slug)}" style="--cover:linear-gradient(135deg,hsl(${h} 75% 62%),hsl(${(h + 45) % 360} 80% 55%));--hue-text:hsl(${h} 60% 45%)">
    <div class="cover" aria-hidden="true">${icon(t.category)}<i><svg viewBox="0 0 10 12"><path d="M0 0v12l10-6z"/></svg></i></div>
    <div class="body">
      <span class="cat">${hl(t.category, state.q)}</span>
      <h2>${hl(t.title, state.q)}</h2>
      ${t.description ? `<p>${hl(t.description, state.q)}</p>` : ""}
    </div>
  </a>`;
}

function render() {
  const cats = {};
  state.all.forEach(t => cats[t.category] = (cats[t.category] || 0) + 1);
  if (state.cat !== "All" && !cats[state.cat]) state.cat = "All";
  $("#chips").innerHTML = [["All", state.all.length], ...Object.keys(cats).sort().map(n => [n, cats[n]])]
    .map(([n, c]) => `<button class="chip${state.cat === n ? " on" : ""}" aria-pressed="${state.cat === n}" data-cat="${esc(n)}">${esc(n)} <small>${c}</small></button>`).join("");

  const q = state.q.toLowerCase();
  const squash = s => s.replace(/[^\p{L}\p{N}]+/gu, "");  // "wifi" finds "Wi-Fi"
  const list = state.all.filter(t => {
    if (state.cat !== "All" && t.category !== state.cat) return false;
    if (!q) return true;
    const hay = [t.title, t.description, t.category, t.slug].join(" ").toLowerCase();
    return hay.includes(q) || (squash(q) && squash(hay).includes(squash(q)));
  });
  $("#grid").innerHTML = list.length ? list.map(card).join("") :
    `<div class="empty"><h2>${state.all.length ? "No tutorials match" : "No tutorials yet"}</h2>${state.all.length ? "Try a different word or category." : ""}</div>`;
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
function openPlayer(s) {
  const t = state.all.find(x => x.slug === s);
  if (!t) { history.replaceState(null, "", location.pathname + location.search); return; }
  lastSlug = s;
  $("#pTitle").textContent = t.title;
  $("#pSub").textContent = t.category;
  const src = encodeURIComponent(t.file);
  /* a fresh iframe each time: changing an iframe's src adds browser history, so Back would blank the frame instead of closing */
  if ($("#pFrame")?.getAttribute("src") !== src) {
    $("#pFrame")?.remove();
    const f = document.createElement("iframe");
    f.className = "pframe"; f.id = "pFrame"; f.title = t.title;
    f.setAttribute("sandbox", "allow-scripts allow-popups allow-popups-to-escape-sandbox");
    f.src = src;
    $(".pbox").append(f);
  }
  $("#pNew").href = src;
  $("#player").classList.add("open");
  document.body.style.overflow = "hidden";
  document.title = t.title + " · " + SITE;
  $("#pClose").focus();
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
  document.title = SITE;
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
$("#pShare").onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); toast("Link copied"); }
  catch (e) { prompt("Copy this link:", location.href); }
};

/* start */
try { state.all = JSON.parse($("#catalog").textContent); } catch (e) { state.all = []; }
state.all.forEach(t => { t.slug = slug(t.file); t.category = t.category || "General"; });
state.all.sort((a, b) => (b.added || "").localeCompare(a.added || "") || a.title.localeCompare(b.title));
render(); route();
