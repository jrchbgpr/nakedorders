(function () {
"use strict";
const URL_ = "https://bllkjqmeprctxdrmekbj.supabase.co";
const KEY = "sb_publishable_zpr6FRswsqoJJZn7aq1wMg_ezQCwEhg";
const sb = window.supabase.createClient(URL_, KEY);
const root = document.getElementById("root");

/* ---------- helpers ---------- */
const h = (tag, props, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null) continue;
    if (k.startsWith("on")) n[k] = v;
    else if (k in n && typeof v !== "string") n[k] = v;
    else if (k === "class") n.className = v;
    else n.setAttribute(k, v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) n.append(k);
  return n;
};
const ICONS = {
  po: "M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM13 3v6h6M9 14h6M9 17h4",
  labels: "M4 6v12M7 6v12M11 6v12M13 6v12M17 6v12M20 6v12",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6", flask: "M10 4h4M10.5 4v6L5.5 19h13l-5-9V4M8 15h8", at: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM15.5 8.5v5c0 3 4.500 2.500 4.500-1.500a8 8 0 1 0-3 6.200", shield: "M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6zM9 12l2 2 4-4", tag: "M4 12V4h8l8 8-8 8zM8 8v.01", key: "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l8-8M16 7l3 3", chip: "M7 7h10v10H7zM10 4v3M14 4v3M10 17v3M14 17v3M4 10h3M4 14h3M17 10h3M17 14h3", bot: "M5 9h14v10H5zM12 5v4M12 4v.01M9 13v1M15 13v1", bolt: "M13 3L5 14h6l-1 7 8-11h-6z", chev: "M9 6l6 6-6 6", copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  cal: "M5 6h14v14H5zM5 10h14M9 3.500v4M15 3.500v4", truck: "M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.800 1.800 0 1 0 0-3.600A1.800 1.800 0 0 0 7 19zM17.500 19a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600z", hash: "M10 4L8 20M16 4l-2 16M5 9h15M4 15h15", bill: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", funnel: "M4 7h16M7 12h10M10 17h4", down: "M7 10l5 5 5-5", grip: "M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01",
  check: "M5 12.500l4.500 4.500L19 7.500", ring: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM20 20l-4.500-4.500",
  up: "M12 16V5M7.500 9.500L12 5l4.500 4.500M5 19h14",
  gear: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  orders: "M8 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-2M9 3h6v3H9zM9 11h6M9 15h4",
  box: "M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3 3-5 6-5s6 2 6 5M16 4.5a3.5 3.5 0 0 1 0 6.5M17 15c2.4.5 4 2.3 4 5",
  out: "M10 5H6v14h4M15 8l4 4-4 4M19 12H9", side: "M4 5h16v14H4zM10 5v14", plus: "M12 5v14M5 12h14", back: "M14 6l-6 6 6 6",
  more: "M12 5.5v.01M12 12v.01M12 18.5v.01", x: "M6 6l12 12M18 6L6 18", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", sync: "M5 9a7 7 0 0 1 12-3l2 2M19 4v4h-4M19 15a7 7 0 0 1-12 3l-2-2M5 20v-4h4",
};
const icon = (name) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICONS[name]); if (name === "more" || name === "grip") p.setAttribute("stroke-width", "3"); s.append(p); return s;
};
const iconBtn = (name, label, onclick, cls) => h("button", { class: "icon " + (cls || ""), type: "button", title: label, "aria-label": label, onclick }, icon(name));
const toast = (text) => { const t = h("div", { class: "toast" }, text); document.getElementById("toasts").append(t); const ms = text.length > 40 ? 6000 : 2600; setTimeout(() => (t.style.opacity = "0"), ms); setTimeout(() => t.remove(), ms + 600); };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("no." + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem("no." + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const num = (v) => { const n = Number(String(v ?? "").replace(/[$,\s]/g, "")); return String(v ?? "").trim() && Number.isFinite(n) ? n : null; };
const money = (n) => (n == null ? "" : "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const T = (v) => String(v ?? "").trim();
const unq = (v) => T(v).replace(/^'/, "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const todayVan = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const day = (s) => (s ? new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
const pill = (s) => h("span", { class: "pill " + s }, s);
function confirmBox(title, yes, danger, text, no) {
  return new Promise((res) => {
    const done = (v) => { wrap.remove(); document.removeEventListener("keydown", esc); res(v); };
    const esc = (e) => e.key === "Escape" && done(false);
    const wrap = h("div", { class: "scrim", onclick: (e) => e.target === wrap && done(false) },
      h("div", { class: "dialog", role: "dialog", "aria-modal": "true" }, h("h3", null, title), text && h("p", null, text),
        h("div", null, h("button", { type: "button", onclick: () => done(false) }, no || "Cancel"), h("button", { type: "button", class: danger ? "danger" : "primary", onclick: () => done(true) }, yes))));
    document.body.append(wrap); document.addEventListener("keydown", esc); wrap.querySelector("button").focus();
  });
}
let menuEl = null;
const closeMenu = () => { menuEl?.remove(); menuEl = null; };
// a small panel under the control that opened it
function openPop(anchor, el, right) {
  const again = menuEl?.anchor === anchor; closeMenu(); if (again) return null;
  const r = anchor.getBoundingClientRect(); menuEl = el; el.anchor = anchor; document.body.append(el);
  const w = el.offsetWidth; el.style.top = r.bottom + 8 + "px"; el.style.left = Math.max(12, Math.min(right ? r.right - w : r.left, innerWidth - w - 12)) + "px";
  el.style.maxHeight = innerHeight - r.bottom - 24 + "px";
  return el;
}
function openMenu(anchor, items, left) {
  closeMenu();
  const r = anchor.getBoundingClientRect();
  menuEl = h("div", { class: "menu" }, items.map((it) => h("button", { type: "button", class: it.danger ? "danger" : "", onclick: () => { closeMenu(); it.run(); } }, icon(it.icon), it.label)));
  document.body.append(menuEl);
  menuEl.style.top = r.bottom + 6 + "px"; menuEl.style.left = Math.max(8, left ? r.left : r.right - menuEl.offsetWidth) + "px";
}
document.addEventListener("pointerdown", (e) => { if (menuEl && !menuEl.contains(e.target) && !menuEl.anchor?.contains(e.target)) closeMenu(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

/* ---------- login ---------- */
function showLogin() {
  const input = h("input", { type: "password", inputmode: "numeric", autocomplete: "current-password", placeholder: "Passcode", "aria-label": "Passcode", required: "" });
  const btn = h("button", { class: "primary", type: "submit" }, "Sign In");
  const form = h("form", { onsubmit: async (e) => {
    e.preventDefault(); if (btn.disabled) return; btn.disabled = true; btn.textContent = "Signing In…"; let msg = "";
    try {
      const r = await fetch(URL_ + "/functions/v1/login", { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY }, body: JSON.stringify({ passcode: input.value }) });
      const j = await r.json();
      if (!r.ok) msg = j.error === "locked" ? "Try Again Later" : j.error === "wrong" ? "Wrong Passcode" : "Sign In Failed";
      else { const v = await sb.auth.verifyOtp({ token_hash: j.token_hash, type: "email" }); if (v.error) msg = "Sign In Failed"; else return start(); }
    } catch { msg = "No Connection"; }
    btn.disabled = false; btn.textContent = "Sign In"; input.value = ""; toast(msg); form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake"); input.focus();
  } }, h("h1", null, "NakedOrders"), input, btn);
  root.replaceChildren(h("div", { class: "login" }, form)); input.focus();
}

/* ---------- server ---------- */
async function api(body) {
  const { data } = await sb.auth.getSession();
  let r;
  try { r = await fetch(URL_ + "/functions/v1/api", { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + (data.session?.access_token || "") }, body: JSON.stringify(body) }); }
  catch { throw Object.assign(new Error("No Connection"), { code: "server_unavailable" }); }
  const j = await r.json().catch(() => ({ error: "server" }));
  return r.ok ? j : { ...j, error: j.error || "server" };
}
const must = (r) => { if (r.error) throw r.error; return r.data; };
const sheet = (book, tab, cols) => sb.from("sheet_rows").select(cols || "row_no,cells").eq("book", book).eq("tab", tab).order("row_no");
async function allRows(book, tab, cols) {
  const out = [];
  for (let at = 0; ; at += 1000) { const page = must(await sheet(book, tab, cols).range(at, at + 999)); out.push(...page); if (page.length < 1000) return out; }
}

/* what the NakedOrders screens use from the app around them */
window.NO_APP = { toast: (t) => toast(t), leave: () => leave(), confirm: (...a) => confirmBox(...a), incomingDone: (id) => closeIncoming(id, "done"),
  sb, api,
  changed() { if (current === "orders" || inOrder(current)) showOrders(true); },
  // the open order: its key once saved, or what a new one holds so far
  openKey(k, d) { const t = d ? d.join("|") : ""; if (k !== openKey || t !== draftNow) { openKey = k; draftNow = t; draft = d; redrawPanel?.(true); } }, listOpen: () => main.classList.contains("paneled"),
  // ask the server to send a queued email; if it can't be reached, say so instead of leaving it waiting
  async send(id) {
    for (let i = 0; i < 3; i++) {
      try { if ((await api({ action: "mail", id })).ok) return; } catch { /* try again */ }
      await sleep(3000 * (i + 1));
    }
    const r = await sb.from("sheet_rows").select("row_no,cells").eq("book", "legend").eq("tab", "NO Outbox").eq("cells->>0", id).maybeSingle();
    if (!r.data || r.data.cells[3] !== "NEW") return;
    const cells = [...r.data.cells];
    cells[3] = "ERROR"; cells[4] = new Date().toISOString(); cells[5] = "Couldn't reach the server. Nothing was sent";
    await sb.from("sheet_rows").update({ cells }).eq("book", "legend").eq("tab", "NO Outbox").eq("row_no", r.data.row_no).eq("cells->>3", "NEW");
  },
};

/* ---------- shell and routing ---------- */
let main, view, frameBox, frame = null, navBtns = {}, current = "", wired = false;
// the order screen (Purchase Orders and Labels) has no tab of its own: it opens from New Order or from an order
const PAGES = [["orders", "Orders", "orders"], ["products", "Products", "box"], ["customers", "Customers", "users"]];
const inOrder = (p) => p === "po" || p === "labels";
function buildShell() {
  const shell = h("div", { class: "shell" + (store.get("mini", false) ? " mini" : "") });
  navBtns = {}; frame = null; current = "";
  const nav = ([id, label, ic, short], cls) => (navBtns[id] = h("button", { class: "nav " + (cls || ""), type: "button", title: label, onclick: () => (location.hash = "#/" + id) },
    icon(ic), h("span", { "data-short": short || label }, label)));
  const side = h("aside", null,
    h("div", { class: "brand" }, iconBtn("side", "Collapse", () => { shell.classList.toggle("mini"); store.set("mini", shell.classList.contains("mini")); }, "collapse")),
    h("button", { class: "nav new", type: "button", title: "New Order", onclick: newOrder }, icon("plus"), h("span", null, "New Order")),
    PAGES.map((p) => nav(p)), h("div", { class: "spacer" }), nav(["settings", "Settings", "gear"], "onphone"),
    h("button", { class: "nav account", type: "button", title: "NakedOrders", "aria-haspopup": "menu", onclick: (e) => accountMenu(e.currentTarget) }, h("i", { class: "mono", "aria-hidden": "true" }, "N"), h("span", null, "NakedOrders"), icon("down")));
  view = h("div", { class: "view", onscroll: () => { view.classList.toggle("scrolled", view.scrollTop > 4); view.querySelector(".top")?.classList.toggle("scrolled", view.scrollTop > 4); } });
  frameBox = h("div", { class: "framebox off" });
  listPanel = h("section", { class: "listpanel", "aria-label": "Orders" });
  main = h("main", null, view, listPanel, frameBox); redrawPanel = null; openKey = ""; new ResizeObserver(() => main.isConnected && placePanel()).observe(main);
  shell.append(side, main); root.replaceChildren(shell);
}
function accountMenu(btn) {
  const item = (label, ic, run) => h("button", { type: "button", role: "menuitem", onclick: () => { closeMenu(); run(); } }, icon(ic), label);
  const el = h("div", { class: "menu up", role: "menu" }, item("Settings", "gear", () => (location.hash = "#/settings")), item("Log Out", "out", signOut));
  if (!openPop(btn, el)) return;
  const at = btn.getBoundingClientRect(); el.style.maxHeight = ""; el.style.top = at.top - el.offsetHeight - 6 + "px"; el.style.minWidth = Math.min(at.width, 200) + "px";
}
async function signOut() { settings = null; await sb.auth.signOut(); location.hash = ""; frame = null; showLogin(); }

let listPanel, redrawPanel = null, openKey = "", draft = null, draftNow = "";
// the list stays beside an open order for as long as both fit
function placePanel() {
  const on = current === "po" && !phone.matches && main.clientWidth >= 947;
  if (on && !listPanel.firstChild) buildPanel();
  main.classList.toggle("paneled", on); if (listPanel.inert === !on) return; listPanel.inert = !on; if (on) redrawPanel?.(true);
}
/* the NakedOrders screens stay loaded, so switching pages never loses the PO in progress */
function ensureFrame(section) {
  if (frame) return;
  try { localStorage.setItem("no.section", section); } catch { /* opens on the default */ }
  frame = h("iframe", { src: "no/", title: "NakedOrders", allow: "clipboard-read; clipboard-write" });
  frame.addEventListener("load", () => {
    const card = frame.contentDocument?.querySelector(".appCard");
    if (!card) return;
    // its own section switcher moves the sidebar highlight too
    new MutationObserver(() => {
      if (!inOrder(current)) return;
      const now = card.classList.contains("lbMode") ? "labels" : "po";
      if (now === current) return;
      current = now; history.replaceState(null, "", "#/" + now); mark(); placePanel();
    }).observe(card, { attributes: true, attributeFilter: ["class"] });
  });
  frameBox.append(frame);
}
const mark = () => { for (const [k, b] of Object.entries(navBtns)) b.classList.toggle("on", k === (inOrder(current) ? "orders" : current)); };
/* unsaved work on the order screen: Save, Discard, or click outside to stay */
function askSave(saved) {
  return new Promise((resolve) => {
    const done = (v) => { scrim.remove(); resolve(v); };
    const scrim = h("div", { class: "scrim", onclick: (e) => e.target === scrim && done("") },
      h("div", { class: "dialog", role: "dialog" }, h("h3", null, saved ? "Save Changes?" : "Save Order?"),
        h("div", null, h("button", { type: "button", class: "danger", onclick: () => done("discard") }, "Discard"),
          h("button", { type: "button", class: "primary", onclick: () => done("save") }, "Save"))));
    document.body.append(scrim);
  });
}
// a background refresh never redraws the list in the middle of a click
let pressed = false;
const letGo = () => setTimeout(() => { pressed = false; }, 30);
addEventListener("pointerdown", () => { pressed = true; }, true);
addEventListener("pointerup", letGo, true); addEventListener("pointercancel", letGo, true); addEventListener("dragend", letGo, true); addEventListener("blur", letGo);
async function released() { while (pressed) await new Promise((r) => setTimeout(r, 50)); }
let asking = null;
function leave() {
  const w = frame?.contentWindow;
  if (!w?.__noDirty?.()) return Promise.resolve(true);
  return (asking ||= (async () => {
    const choice = await askSave(w.__noSaved());
    if (choice === "discard") { w.__noNew(); return true; }
    if (choice !== "save") return false;
    const res = await w.__noSave();
    if (res !== "stay") toast(res === "ok" ? "Saved" : res === "need" ? "Add a Customer and PO # or SO # First" : "Couldn't Save");
    return res === "ok";
  })().finally(() => (asking = null)));
}
function route() {
  if (!main?.isConnected) return;
  closeMenu();
  const page = (location.hash.split("/")[1] || "orders");
  const next = navBtns[page] || inOrder(page) ? page : "orders";
  if (inOrder(current) && !inOrder(next) && frame?.contentWindow?.__noReading?.()) { history.replaceState(null, "", "#/" + current); toast("Still Reading the PO"); return; }
  if (inOrder(current) && !inOrder(next) && frame?.contentWindow?.__noDirty?.()) {
    // stay on the order until she chooses
    history.replaceState(null, "", "#/" + current);
    leave().then((ok) => { if (ok) location.hash = "#/" + next; });
    return;
  }
  current = next;
  mark();
  const inFrame = inOrder(current);
  frameBox.classList.toggle("off", !inFrame); main.classList.toggle("inorder", inFrame); view.inert = inFrame; placePanel();
  if (inFrame) {
    ensureFrame(current);
    frame.contentDocument?.querySelector('#secMenu [data-sec="' + current + '"]')?.click();
    return;
  }
  if (current === "orders" && view.querySelector(".orders") && redraw) { redraw(); showOrders(true); return; } // back to the list as it was left
  view.scrollTop = 0; view.replaceChildren();
  if (current === "products") return showCatalog("Products", "Products", [["SKU", "SKU", "strong"], ["Product", "ProductName", "grow"], ["Market", "Market"], ["Case Pack", "CasePack", "num"], ["Ti", "Ti", "num"], ["Hi", "Hi", "num"], ["UPC", "UnitUPC"]]);
  if (current === "customers") return showCatalog("Customers", "Customers", [["Customer", "InflowName", "strong grow"], ["Warehouse", "Warehouse"], ["DC", "DC"], ["Delivery", "DeliveryMethod"], ["Ship Date Rule", "ShipDateRule"]]);
  if (current === "settings") return showSettings();
  return showOrders();
}
async function whenReady(run) {
  for (let i = 0; i < 100; i++) {
    const w = frame?.contentWindow;
    if (w?.__noReady?.()) return run(w);
    await sleep(200);
  }
  toast("Still Loading, Try Again");
}
// another order can take the screen once nothing on it would be lost
async function canSwitch() {
  if (frame?.contentWindow?.__noReading?.()) { toast("Still Reading the PO"); return false; }
  return leave();
}
let opening = 0;
async function openOrder(rowNo) {
  if (!(await canSwitch())) return;
  const mine = ++opening;
  frameBox.classList.add("loading"); location.hash = "#/po";
  try {
    const cells = must(await sb.from("sheet_rows").select("cells").eq("book", "legend").eq("tab", "NakedOrders Log").eq("row_no", rowNo).single()).cells;
    await whenReady((w) => { if (mine === opening && !w.__noOpen(cells)) toast("Couldn't Open"); });
  } catch { toast("Couldn't Open"); }
  if (mine === opening) frameBox.classList.remove("loading");
}
/* New Order: choose what to load first, then the order screen slides in and reads it */
let newTab = "PO PDF";
function newOrder() {
  if (document.querySelector(".upload")) return;
  const close = () => { scrim.remove(); removeEventListener("keydown", esc); }, esc = (e) => e.key === "Escape" && close();
  const go = async (run) => {
    if (!(await canSwitch())) return;
    close(); opening++; frameBox.classList.add("loading"); location.hash = "#/po";
    await whenReady(run); frameBox.classList.remove("loading");
  };
  const file = h("input", { type: "file", accept: "application/pdf", hidden: true });
  const take = (list) => { const f = [...list].find((x) => /pdf/i.test(x.type) || /\.pdf$/i.test(x.name)); if (!f) return list.length ? toast("Choose a PDF") : 0; go((w) => (newTab === "PO PDF" ? w.__noPdf(f) : w.__noPick(f))); };
  file.onchange = () => { take(file.files); file.value = ""; };
  const drop = h("button", { type: "button", class: "drop", onclick: () => file.click() }, icon("up"), h("b"), h("span", null, "or drop it here"));
  drop.ondragover = drop.ondragenter = (e) => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove("over"); take(e.dataTransfer.files); };
  const text = h("textarea", { "aria-label": "Order Email", placeholder: "Order Email" }), sample = h("input", { type: "checkbox", class: "switch" }); sample.checked = true;
  const paste = h("div", { class: "pastebox" }, text, h("label", { class: "line" }, "Sample Order", sample));
  const read = h("button", { type: "button", class: "primary teal", onclick: async () => {
    const t = text.value.trim(); if (!t) return text.focus();
    if (!frame?.contentWindow?.__noPaste) return toast("Still Loading, Try Again");
    const start = (pick) => go((w) => w.__noPaste(t, sample.checked, pick));
    const both = /amazon|sku/i.test(t) && frame.contentWindow.__noMarkets(t);
    if (both?.length > 1) openPop(read, h("div", { class: "menu", role: "menu" }, both.map((k) => h("button", { type: "button", role: "menuitem", onclick: () => { closeMenu(); start(k); } }, "Amazon " + k))), true);
    else start();
  } }, "Read Order");
  const marker = h("i"), tabs = ["PO PDF", "inFlow Picklist", "Paste Order"].map((t) => h("button", { type: "button", role: "tab", onclick: () => { newTab = t; paint(); if (t === "Paste Order") text.focus(); } }, t));
  const paint = () => {
    tabs.forEach((b, i) => { const on = b.textContent === newTab; b.setAttribute("aria-selected", String(on)); if (on) marker.style.transform = `translateX(${i * 100}%)`; });
    const p = newTab === "Paste Order"; paste.hidden = read.hidden = !p; drop.hidden = p; drop.children[1].textContent = newTab === "PO PDF" ? "Choose PO PDF" : "Choose Picklist PDF";
  };
  const scrim = h("div", { class: "scrim", onclick: (e) => e.target === scrim && close() }, h("div", { class: "dialog upload", role: "dialog", "aria-modal": "true", "aria-label": "New Order" },
    h("header", null, h("h3", null, "New Order"), iconBtn("x", "Close", close)), h("div", { class: "seg3", role: "tablist" }, marker, tabs), drop, paste, file,
    h("footer", null, h("button", { type: "button", class: "plain", onclick: () => go((w) => w.__noNew()) }, "Blank Order"), h("span"), h("button", { type: "button", onclick: close }, "Cancel"), read)));
  document.body.append(scrim); addEventListener("keydown", esc); paint(); ensureFrame("po");
}

/* ---------- POs sent in by Grok Bot ---------- */
let incoming = [], reader = null, readBusy = false;
async function closeIncoming(id, status) {
  const row = incoming.find((r) => r.id === id);
  await sb.from("incoming_pos").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (row) await sb.storage.from("pdfs").remove([row.path]);
  await loadIncoming(); await released(); redraw?.(); redrawPanel?.();
}
async function loadIncoming() {
  const r = await sb.from("incoming_pos").select("id,name,path,status,note,tries,created_at,updated_at").in("status", ["new", "reading", "review"]).order("created_at").limit(100);
  if (!r.error) incoming = r.data;
}
async function incomingFile(row) {
  const r = await sb.storage.from("pdfs").download(row.path);
  if (r.error) throw new Error("Couldn't Open the PDF");
  return new File([r.data], row.name, { type: "application/pdf" });
}
// a second, hidden copy of the order screen reads each PDF, so the order being worked on is never touched
async function readIncoming() {
  if (readBusy || document.hidden || !main?.isConnected) return;
  readBusy = true;
  try {
    await loadIncoming();
    for (;;) {
      const old = Date.now() - 4 * 60000;
      const row = incoming.find((r) => r.status === "new" || (r.status === "reading" && new Date(r.updated_at).getTime() < old));
      if (!row) break;
      const set = (v) => sb.from("incoming_pos").update({ ...v, updated_at: new Date().toISOString() }).eq("id", row.id);
      // take it, so another open window doesn't read the same PDF
      const claim = await set({ status: "reading", tries: row.tries + 1 }).eq("status", row.status).eq("updated_at", row.updated_at).select("id");
      if (claim.error || !claim.data?.length) { await loadIncoming(); if (incoming.some((r) => r.id === row.id && r.status === "new" && r.updated_at === row.updated_at)) break; continue; }
      await loadIncoming(); await released(); redraw?.(); redrawPanel?.();
      let out;
      try {
        if (!reader) { reader = h("iframe", { src: "no/?reader", title: "Reader", class: "reader", tabindex: "-1", "aria-hidden": "true" }); document.body.append(reader); }
        for (let i = 0; i < 150 && !reader.contentWindow?.__noReady?.(); i++) await sleep(200);
        out = await Promise.race([reader.contentWindow.__noDraft(await incomingFile(row), row.id), sleep(3 * 60000).then(() => ({ ok: false, why: "Took Too Long" }))]);
      } catch (e) { out = { ok: false, why: e.message || "Couldn't Read" }; }
      if (out.ok) { await closeIncoming(row.id, "done"); toast(`New PO · ${out.customer} ${out.po}`); await showOrders(true); }
      else await set({ status: out.look || row.tries >= 1 ? "review" : "new", note: out.look ? [out.why, out.customer, out.po].filter(Boolean).join(" · ") : out.why });
      if (out.why === "Took Too Long") { reader.remove(); reader = null; }
      await loadIncoming(); await released(); redraw?.(); redrawPanel?.();
    }
  } catch (e) { console.warn(e); }
  readBusy = false;
}
async function openIncoming(row) {
  if (row.status !== "review") return toast("Still Reading");
  if (!(await canSwitch())) return;
  opening++; location.hash = "#/po";
  try {
    const file = await incomingFile(row);
    await whenReady(async (w) => { const r = await w.__noReadFile(file, row.id); if (!r.ok) toast(r.why); });
  } catch (e) { toast(e.message); }
}
async function removeIncoming(row) {
  if (await confirmBox("Delete PO?", "Delete", true)) { await closeIncoming(row.id, "dismissed"); toast("Deleted"); }
}

/* ---------- list pages ---------- */
function topBar(title, ...actions) { return h("div", { class: "top" }, h("h2", null, title), actions); }
/* Columns fit their content, and the space left over is shared evenly. Drag the edge of a title to set a
   width by hand; double-click it to fit the content again. */
let sizing = false;
function naturals(list) {
  const probe = h("div", { class: "probe" }, list.map(({ head, cls, texts }) => h("div", null, h("b", null, head + " ↓"), [...new Set(texts)].sort((a, b) => b.length - a.length).slice(0, 6).map((t) => h("span", { class: cls }, t)))));
  document.body.append(probe); const out = [...probe.children].map((d) => Math.ceil(d.getBoundingClientRect().width)); probe.remove(); return out;
}
function columnSizer(box, name, last, soft) {
  let keys = [], nat = {};
  const key = "colw." + name, table = () => box.querySelector("table");
  let saved = store.get(key, {});
  const layout = () => {
    const t = table(), els = t?.querySelectorAll("col"); if (!els?.length || !box.clientWidth) return;
    const byHand = keys.some((k) => saved[k]), sum = keys.reduce((n, k) => n + (saved[k] || nat[k]), 0), free = byHand ? 0 : box.clientWidth - last - sum, extra = Math.max(0, free) / keys.length;
    // when space runs short, long customer names give way first
    const give = free < 0 && nat[soft] > 160 ? Math.min(-free, nat[soft] - 160) : 0;
    keys.forEach((k, i) => (els[i].style.width = (saved[k] || nat[k] + extra - (k === soft ? give : 0)) + "px")); t.style.minWidth = sum + last - give + "px";
  };
  new ResizeObserver(layout).observe(box);
  const freeze = () => { const ths = table().querySelectorAll("thead th"); saved = Object.fromEntries(keys.map((k, i) => [k, Math.round(ths[i].getBoundingClientRect().width)])); };
  return {
    layout, reset() { saved = {}; store.set(key, saved); },
    set(k, widths) { keys = k; nat = widths; },
    cols: () => h("colgroup", null, keys.map(() => h("col")), h("col")),
    edge: (k) => {
      const el = h("i", { class: "edge", title: "Resize", onclick: (e) => e.stopPropagation(), ondblclick: (e) => { e.stopPropagation(); freeze(); saved[k] = nat[k]; store.set(key, saved); layout(); } });
      el.onpointerdown = (e) => {
        if (e.button) return; e.preventDefault();
        const from = e.clientX, was = el.parentElement.getBoundingClientRect().width; let moved = false;
        const move = (m) => { if (!moved) { if (Math.abs(m.clientX - from) < 3) return; moved = sizing = true; freeze(); el.classList.add("on"); document.documentElement.classList.add("sizing"); } saved[k] = Math.max(56, Math.round(was + m.clientX - from)); layout(); };
        const end = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); el.classList.remove("on"); document.documentElement.classList.remove("sizing"); if (moved) store.set(key, saved); setTimeout(() => (sizing = false), 0); };
        addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
      };
      return el;
    },
  };
}
const searchBox = (value) => { const s = h("input", { class: "search", type: "search", placeholder: "Search", "aria-label": "Search" }); s.value = value || ""; return s; };
async function showCatalog(title, tab, cols) {
  const page = current, search = searchBox(), box = h("div", { class: "card table rowscroll", onscroll: (e) => e.currentTarget.classList.toggle("under", e.currentTarget.scrollTop > 2) });
  view.replaceChildren(h("div", { class: "opage free" }, topBar(title, search), box));
  const sizer = columnSizer(box, tab, 0, cols.find((c) => /grow/.test(c[2] || ""))?.[1]);
  let rows = [];
  try {
    const all = await allRows("db", tab);
    const head = (all[0]?.cells || []).map(T);
    rows = all.slice(1).filter((r) => T(r.cells[0])).map((r) => Object.fromEntries(head.map((k, i) => [k, T(r.cells[i])])));
  } catch { toast("Couldn't Load"); }
  if (current !== page) return;
  rows.sort((a, b) => a[cols[0][1]].localeCompare(b[cols[0][1]], undefined, { numeric: true }));
  sizer.set(cols.map((c) => c[1]), Object.fromEntries(naturals(cols.map(([n, k, c]) => ({ head: n, cls: (c || "").replace("grow", ""), texts: rows.map((r) => r[k] || "") }))).map((w, i) => [cols[i][1], Math.min(w, /grow/.test(cols[i][2] || "") ? 340 : 170) + 30])));
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const list = rows.filter((r) => !q || cols.some(([, k]) => (r[k] || "").toLowerCase().includes(q)));
    box.replaceChildren(h("div", { class: "shade" }), list.length ? h("table", { class: "sized" }, sizer.cols(), h("thead", null, h("tr", null, cols.map(([n, k, c]) => h("th", { class: c === "num" ? "num" : "" }, n, sizer.edge(k))), h("th"))),
      h("tbody", null, list.map((r) => h("tr", { class: "still" }, cols.map(([, k, c]) => h("td", { class: c || "", title: r[k] || null }, r[k] || "")), h("td"))))) : h("div", { class: "empty" }, "—"));
    sizer.layout();
  };
  search.oninput = draw; draw();
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n) => String(n).padStart(2, "0");
function isoDate(v) {
  let s = T(v), m;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if ((m = /([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(s))) { const i = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()); if (i >= 0) return `${m[3]}-${pad(i + 1)}-${pad(m[2])}`; }
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  return "";
}
const stampValue = (v) => { const m = /(\d{1,2}):(\d{2})\s*([AP])M/i.exec(T(v)); return isoDate(v) + (m ? " " + pad((+m[1] % 12) + (/p/i.test(m[3]) ? 12 : 0)) + m[2] : ""); };
const KEEP_RE = /logged to nsi|sent \(nsi not logged\)|sent \(no nsi\)|sample sent/i;
// one order per PO: the latest log row wins, removed ones stay hidden (same rule as Recent POs)
function ordersFrom(rows) {
  const seen = new Map();
  for (const r of rows) {
    const c = (i) => r["c" + i];
    if (!(T(c(2)) || T(c(3))) || /removed from recent/i.test(T(c(1)))) continue;
    const emailed = [...T(c(1)).split(/\s*→\s*/)].reverse().map((s) => /^Emailed (.+)$/.exec(s)?.[1]).find(Boolean);
    const ship = isoDate(c(6)), sent = KEEP_RE.test(T(c(1)));
    seen.set(T(c(2)).toLowerCase() + "|" + (unq(c(3)) || unq(c(4))).toUpperCase(), {
      row: r.row_no, at: stampValue(c(0)), steps: T(c(1)), so: unq(c(4)), po: unq(c(3)), customer: T(c(2)), ship_date: ship, warehouse: emailed || "",
      order_date: isoDate(c(5)), inv_date: isoDate(c(7)), dc: unq(c(8)), delivery: T(c(9)), cases: num(c(13)),
      total: num(c(14)), status: /(^|→\s*)Cancelled(\s*→|$)/.test(T(c(1))) ? "Cancelled" : !sent ? "Draft" : ship && ship < todayVan() ? "Done" : "Open", text: T(c(11)),
    });
  }
  return [...seen.values()];
}
// every column the list can show: name, value, class, share of the width, least width
const COLS = { so: ["SO #", "c-so strong"], po: ["PO #", "c-po"], customer: ["Customer", "c-cust"], order_date: ["Order Date", "c-date"], ship_date: ["Ship Date", "c-ship"], inv_date: ["Invoice Date", "c-date"],
  dc: ["DC", "c-dc"], delivery: ["Delivery Method", "c-del"], warehouse: ["Warehouse", "c-wh"], cases: ["Cases", "c-cases num"], total: ["Total", "c-total num"], status: ["Status", "c-status"] };
const COLS_START = ["so", "po", "customer", "ship_date", "warehouse", "total", "status"];
const TABS = ["All", "Draft", "Open", "Done", "Cancelled"];
const FILTERS = [["customer", "Customer", "users"], ["order_date", "Order Date", "cal"], ["ship_date", "Ship Date", "truck"], ["po", "PO #", "hash"], ["inv_date", "Invoice Date", "bill"]];
const phone = matchMedia("(max-width:720px)");
let orders = [], query = "", listFilter = store.get("filter", { tab: "All", sort: "at", dir: -1 }), redraw = null;
let orderSizer = null;
let cols = store.get("cols", COLS_START).filter((k) => COLS[k]); if (!cols.includes("so")) cols.unshift("so");
async function loadOrders() {
  const cols = "row_no," + Array.from({ length: 16 }, (_, i) => `c${i}:cells->>${i}`).join(",");
  const [rows] = await Promise.all([allRows("legend", "NakedOrders Log", cols), loadIncoming()]);
  orders = ordersFrom(rows.filter((r) => r.row_no > 1));
}
const short = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const filterText = (k) => { const v = listFilter[k]; if (!v) return ""; if (typeof v === "string") return v; return v.from && v.to ? (v.from === v.to ? short(v.from) : short(v.from) + " – " + short(v.to)) : v.from ? "From " + short(v.from) : v.to ? "To " + short(v.to) : ""; };
const passes = (o) => FILTERS.every(([k]) => { const v = listFilter[k]; if (!v) return true; if (typeof v === "string") return (o[k] || "").toLowerCase().includes(v.toLowerCase()); return !!o[k] && (!v.from || o[k] >= v.from) && (!v.to || o[k] <= v.to); });
const span = (name) => {
  const d = new Date(todayVan() + "T12:00:00Z"), iso = (x) => x.toISOString().slice(0, 10), plus = (n) => { const x = new Date(d); x.setUTCDate(x.getUTCDate() + n); return x; };
  if (name === "This Month") return { from: iso(d).slice(0, 8) + "01", to: iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12))) };
  const mon = -((d.getUTCDay() + 6) % 7) + (name === "Next Week" ? 7 : 0);
  return { from: iso(plus(mon)), to: iso(plus(mon + 6)) };
};
function openFilter(anchor, [key, name], done) {
  const el = h("div", { class: "menu pop", role: "dialog", "aria-label": name });
  let read;
  const apply = () => { const v = read(); if (v) listFilter[key] = v; else delete listFilter[key]; closeMenu(); done(); };
  if (key.endsWith("_date")) {
    const cur = listFilter[key] || {}, from = h("input", { type: "date" }), to = h("input", { type: "date" });
    from.value = cur.from || ""; to.value = cur.to || "";
    read = () => { let a = from.value, b = to.value; if (a && b && a > b) [a, b] = [b, a]; return a || b ? { from: a, to: b } : null; };
    el.append(h("div", { class: "quick" }, ["This Week", "Next Week", "This Month"].map((n) => h("button", { type: "button", onclick: () => { const s = span(n); from.value = s.from; to.value = s.to; apply(); } }, n))),
      h("div", { class: "two" }, h("label", null, "From", from), h("label", null, "To", to)));
  } else {
    const names = [...new Set(orders.map((o) => o[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const input = h("input", { type: "text", placeholder: name, "aria-label": name, autocomplete: "off", spellcheck: "false" }); input.value = listFilter[key] || "";
    const list = h("div", { class: "options", role: "listbox", hidden: true });
    const show = (all) => {
      const q = all ? "" : input.value.trim().toLowerCase(), hits = names.filter((n) => n.toLowerCase().includes(q));
      list.replaceChildren(...(hits.length ? hits.map((n) => h("button", { type: "button", role: "option", class: n === input.value ? "on" : "", title: n, onclick: () => { input.value = n; list.hidden = true; input.focus(); } }, n)) : [h("div", { class: "none" }, "—")]));
      list.hidden = false;
    };
    input.oninput = () => show(false);
    const arrow = h("button", { type: "button", class: "arrow", title: "Show All", "aria-label": "Show All", onclick: () => { if (list.hidden) show(true); else list.hidden = true; } }, icon("down"));
    read = () => input.value.trim();
    el.append(h("div", { class: "combo" }, input, arrow), list);
    setTimeout(() => input.focus(), 0);
  }
  el.append(h("div", { class: "actions" }, h("button", { type: "button", onclick: () => { delete listFilter[key]; closeMenu(); done(); } }, "Clear"), h("button", { type: "button", class: "primary", onclick: apply }, "Apply")));
  el.onkeydown = (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); apply(); } };
  openPop(anchor, el);
}
function openColumns(anchor, done) {
  const el = h("div", { class: "menu pop columns", role: "dialog", "aria-label": "Columns" });
  const save = () => { store.set("cols", cols); done(); };
  const paint = (focus) => {
    const row = (k) => {
      const grip = h("button", { type: "button", class: "grip", title: "Move", "aria-label": "Move " + COLS[k][0] }, icon("grip"));
      const line = h("div", { class: "cline" }, grip, h("span", null, COLS[k][0]), k !== "so" && iconBtn("x", "Hide", () => { cols = cols.filter((c) => c !== k); save(); paint(); }, "small"));
      line.key = k;
      grip.onkeydown = (e) => { const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0, i = cols.indexOf(k); if (!d || !cols[i + d]) return; e.preventDefault(); [cols[i], cols[i + d]] = [cols[i + d], cols[i]]; save(); paint(k); };
      grip.onpointerdown = (e) => {
        e.preventDefault(); line.classList.add("drag");
        // listen on the window: moving the row in the page would drop a listener tied to the row itself
        const move = (m) => { const other = [...shown.children].find((x) => { if (x === line) return false; const r = x.getBoundingClientRect(); return m.clientY > r.top && m.clientY < r.bottom; }); if (!other) return; const all = [...shown.children]; if (all.indexOf(other) > all.indexOf(line)) other.after(line); else other.before(line); };
        const end = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); line.classList.remove("drag"); cols = [...shown.children].map((x) => x.key); save(); };
        addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
      };
      if (k === focus) setTimeout(() => grip.focus(), 0);
      return line;
    };
    const shown = h("div", null, cols.map(row)), rest = Object.keys(COLS).filter((k) => !cols.includes(k));
    el.replaceChildren(shown, ...(rest.length ? [h("hr"), h("div", null, rest.map((k) => h("button", { type: "button", class: "cline add", onclick: () => { cols.push(k); save(); paint(); } }, h("i", null, icon("plus")), h("span", null, COLS[k][0]))))] : []),
      h("hr"), h("button", { type: "button", class: "cline", onclick: () => { cols = [...COLS_START]; orderSizer?.reset(); save(); paint(); } }, h("span", null, "Reset")));
  };
  paint(); openPop(anchor, el, true);
}
function matching() {
  const q = query.trim().toLowerCase(), k = listFilter.sort;
  return orders.filter((o) => (listFilter.tab === "All" || o.status === listFilter.tab) && passes(o) && (!q || [o.so, o.po, o.customer, o.warehouse, o.dc, o.text].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => (k === "total" || k === "cases" ? (a[k] || 0) - (b[k] || 0) : String(a[k] ?? "").localeCompare(String(b[k] ?? ""), undefined, { numeric: true })) * listFilter.dir || b.row - a.row);
}
const waitingPos = () => { const q = query.trim().toLowerCase(); return FILTERS.some(([k]) => filterText(k)) ? [] : incoming.filter((r) => ["All", "Draft"].includes(listFilter.tab) && (!q || (r.name + " " + r.note).toLowerCase().includes(q))); };
function statusChip(pick) {
  const b = h("button", { type: "button", class: "chip status", "aria-haspopup": "menu", onclick: () => openPop(b, h("div", { class: "menu", role: "menu" }, TABS.map((t) => h("button", { type: "button", role: "menuitemradio", "aria-checked": String(t === listFilter.tab), class: t === listFilter.tab ? "sel" : "", onclick: () => { closeMenu(); listFilter.tab = t; pick(); } }, h("span", null, t), icon("check"))))) }, icon("ring"), h("span"), icon("down"));
  b.paint = () => { const any = listFilter.tab === "All"; b.classList.toggle("on", !any); b.children[1].textContent = any ? "Status" : listFilter.tab; b.title = any ? "Status" : "Status: " + listFilter.tab; };
  return b;
}
function funnelBtn(pick, inPanel) {
  const rows = () => FILTERS.map((f) => h("button", { type: "button", onclick: () => { closeMenu(); openFilter(b, f, pick); } }, icon(f[2]), f[1] + (filterText(f[0]) ? " · " + filterText(f[0]) : "")));
  // beside an open order, Status is the first line and drops down in place
  const status = () => {
    const now = h("b", null, listFilter.tab), list = h("div", { class: "drops" }, h("div", null, TABS.map((t) => h("button", { type: "button", role: "menuitemradio", "aria-checked": String(t === listFilter.tab), class: t === listFilter.tab ? "sel" : "", onclick: () => { closeMenu(); listFilter.tab = t; pick(); } }, h("span", null, t), icon("check")))));
    const head = h("button", { type: "button", class: "drophead", "aria-expanded": "false", onclick: () => { const on = list.classList.toggle("open"); head.setAttribute("aria-expanded", String(on)); list.inert = !on; } }, icon("ring"), h("span", null, "Status"), now, icon("down"));
    list.inert = true; return [head, list];
  };
  const b = iconBtn("funnel", "Filter", () => openPop(b, h("div", { class: "menu", role: "menu" }, inPanel ? status() : [], rows()), !inPanel), "funnel");
  b.paint = () => b.classList.toggle("on", FILTERS.some(([k]) => filterText(k)) || (!!inPanel && listFilter.tab !== "All"));
  return b;
}
/* the slim list beside an open order */
function buildPanel() {
  const pick = () => { box.scrollTop = 0; draw(); }, funnel = funnelBtn(pick, true), search = searchBox(query);
  const box = h("div", { class: "prows", onscroll: () => listPanel.classList.toggle("under", box.scrollTop > 2) });
  search.oninput = () => { query = search.value; pick(); };
  const draw = (follow) => {
    store.set("filter", listFilter); funnel.paint(); if (document.activeElement !== search) search.value = query;
    const at = box.scrollTop, rows = matching(), wait = waitingPos().filter((r) => !draft || r.id !== draft[2]);
    box.replaceChildren(...(draft ? [h("div", { class: "prow on", "aria-current": "true", title: draft[1] }, h("b", null, draft[0]), h("span", null, draft[1] || "\u00a0"))] : []), ...wait.map((r) => h("button", { type: "button", class: "prow", title: r.name, onclick: () => openIncoming(r) }, h("b", null, r.status === "review" ? "Needs Review" : "Reading…"), h("span", null, r.name))),
      ...rows.map((o) => { const key = o.customer.toLowerCase() + "|" + (o.po || o.so || "").toUpperCase(), on = key === openKey; return h("button", { type: "button", class: "prow" + (on ? " on" : ""), "aria-current": on ? "true" : "false", title: o.customer + " " + (o.po || ""), onclick: () => !on && openOrder(o.row) }, h("b", null, o.so || "—"), h("span", null, o.customer + (o.po ? " " + o.po : ""))); }),
      ...(rows.length || wait.length || draft ? [] : [h("div", { class: "empty" }, "—")]));
    box.scrollTop = at; if (follow === true) box.querySelector(".on")?.scrollIntoView({ block: "nearest" });
  };
  listPanel.replaceChildren(h("div", { class: "phead" }, search, funnel, h("button", { type: "button", class: "icon add", "aria-label": "New Order", "data-tip": "New Order", onclick: newOrder }, icon("plus"))), box);
  redrawPanel = draw;
}
async function showOrders(quiet) {
  if (quiet) { try { await loadOrders(); await released(); redraw?.(); redrawPanel?.(); } catch { /* next time */ } return; }
  const search = searchBox(query);
  if (!TABS.includes(listFilter.tab)) listFilter.tab = "All";
  const pick = () => { box.scrollTop = 0; draw(); }, status = statusChip(pick);
  const chips = FILTERS.map((f) => { const b = h("button", { type: "button", class: "chip", "aria-haspopup": "dialog", onclick: () => openFilter(b, f, draw) }, icon(f[2]), h("span")); return b; });
  const funnel = funnelBtn(pick);
  const bar = h("div", { class: "pillbar" }, search, status, h("div", { class: "chips" }, chips), funnel);
  // filters keep their names for as long as there is room, then turn into icons from the right
  const fit = () => { chips.forEach((b) => b.classList.remove("small")); for (let i = chips.length - 1; i >= 0 && bar.scrollWidth > bar.clientWidth; i--) chips[i].classList.add("small"); };
  new ResizeObserver(fit).observe(bar); document.fonts?.ready.then(fit);
  const box = h("div", { class: "card orders rowscroll", onscroll: (e) => e.currentTarget.classList.toggle("under", e.currentTarget.scrollTop > 2) });
  const sizer = (orderSizer = columnSizer(box, "orders", 52, "customer")); let fitted = null, fittedFor = "";
  const more = (items) => h("td", { class: "c-more" }, iconBtn("more", "More", (e) => { e.stopPropagation(); openMenu(e.currentTarget, items); }));
  const draw = () => {
    store.set("filter", listFilter);
    status.paint(); funnel.paint(); if (document.activeElement !== search) search.value = query;
    chips.forEach((b, i) => { const [k, name] = FILTERS[i], t = filterText(k); b.classList.toggle("on", !!t); b.lastChild.textContent = t || name; b.title = t ? name + ": " + t : name; }); fit();
    const show = phone.matches ? COLS_START : cols;
    const text = (o, k) => (k === "status" ? o.status : k === "total" ? money(o.total) || "—" : k.endsWith("_date") ? day(o[k]) || "—" : String(o[k] || "—"));
    box.classList.toggle("tight", show.length > 8);
    if (fitted !== orders || fittedFor !== show.join()) {
      fitted = orders; fittedFor = show.join();
      sizer.set(show, Object.fromEntries(naturals(show.map((k) => ({ head: COLS[k][0], cls: COLS[k][1].replace(/c-\S+ ?/, ""), texts: orders.map((o) => text(o, k)) }))).map((w, i) => [show[i], Math.min(w, 200) + (show[i] === "status" ? 44 : 32)])));
    }
    const sort = (k) => { if (sizing) return; listFilter.dir = listFilter.sort === k ? -listFilter.dir : 1; listFilter.sort = k; draw(); };
    const gear = iconBtn("gear", "Columns", () => openColumns(gear, draw), "small");
    const open = menuEl?.classList.contains("columns"), at = box.scrollTop;
    const heads = () => h("thead", null, h("tr", null, show.map((k) => h("th", { class: COLS[k][1].includes("num") ? "num" : "", title: COLS[k][0], onclick: () => sort(k) }, COLS[k][0] + (listFilter.sort === k ? (listFilter.dir > 0 ? " ↑" : " ↓") : ""), sizer.edge(k))), h("th", { class: "c-more" }, gear)));
    if (open) menuEl.anchor = gear;
    const waiting = waitingPos(), rows = matching();
    const cell = (o, k) => (k === "status" ? pill(o.status) : text(o, k));
    box.replaceChildren(h("div", { class: "shade" }), h("table", { class: phone.matches ? "" : "sized" }, !phone.matches && sizer.cols(), heads(), h("tbody", null, !rows.length && !waiting.length && h("tr", { class: "still" }, h("td", { colspan: String(show.length + 1) }, h("div", { class: "empty" }, "—"))),
      waiting.map((r) => h("tr", { tabindex: "0", class: "waiting", onclick: () => openIncoming(r), onkeydown: (e) => e.key === "Enter" && openIncoming(r) },
        h("td", { class: "c-wait", colspan: String(show.length) }, h("div", null, h("span", { title: r.name }, r.name + (r.status === "review" && r.note && r.note !== "Needs Review" ? " · " + r.note : "")), h("span", { class: "pill " + (r.status === "review" ? "Review" : "Draft") }, r.status === "review" ? "Needs Review" : "Reading…"))),
        more([{ label: "Delete", icon: "trash", danger: true, run: () => removeIncoming(r) }]))),
      rows.map((o) => h("tr", { tabindex: "0", onclick: () => openOrder(o.row), onkeydown: (e) => e.key === "Enter" && openOrder(o.row) },
        show.map((k) => h("td", { class: COLS[k][1], title: typeof o[k] === "string" && !k.endsWith("_date") ? o[k] : null }, cell(o, k))), more([{ label: "Delete", icon: "trash", danger: true, run: () => removeOrder(o) }]))))));
    sizer.layout(); box.scrollTop = at;
  };
  search.oninput = () => { query = search.value; box.scrollTop = 0; draw(); };
  const top = topBar("Orders");
  const page = h("div", { class: "opage" }, top, bar, box);
  view.replaceChildren(page, iconBtn("plus", "New Order", newOrder, "fab primary teal"));
  redraw = () => { if (box.isConnected) draw(); };
  draw();
  try { await loadOrders(); redraw(); } catch { toast("Couldn't Load"); }
}
phone.addEventListener("change", () => redraw?.());
async function removeOrder(o) {
  if (!(await confirmBox("Delete Order?", "Delete", true))) return;
  const r = await sb.from("sheet_rows").select("cells").eq("book", "legend").eq("tab", "NakedOrders Log").eq("row_no", o.row).single();
  if (r.error) return toast("Not Deleted");
  const cells = [...r.data.cells];
  cells[1] = (o.steps ? o.steps + " → " : "") + "Removed from Recent";
  const u = await sb.from("sheet_rows").update({ cells }).eq("book", "legend").eq("tab", "NakedOrders Log").eq("row_no", o.row);
  if (u.error) return toast("Not Deleted");
  toast("Deleted"); showOrders(true);
}

/* ---------- settings ---------- */
const MAIL_KEYS = { test: "Test mode", testEmail: "Test email", allowed: "Allowed recipients", sender: "Sender name" };
const MODEL_NAMES = { "claude-haiku-5-5": "Haiku 5.5", "claude-sonnet-5-6": "Sonnet 5.6" };
const ago = (iso) => { const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 1 ? "Just Now" : m < 60 ? m + " Min Ago" : m < 1440 ? Math.round(m / 60) + " Hr Ago" : day(new Date(iso).toLocaleDateString("en-CA")); };
// fetched ahead of time and kept while the app is open, so the page opens right away
let settings = null, settingsJob = null;
function loadSettings() {
  return (settingsJob ||= Promise.all([api({ action: "settings" }), api({ action: "grok_settings" }), allRows("legend", "NO Settings")])
    .then((r) => { if (r[0].error || r[1].error) throw new Error("Couldn't Load"); return r; }).finally(() => (settingsJob = null)));
}
const SETTING_ROWS = [["Email", [["mail", "blue", "Email Script"], ["flask", "orange", "Test Mode"], ["at", "orange", "Test Email"], ["shield", "green", "Recipients"], ["tag", "gray", "Sender Name"]]], ["AI", [["key", "purple", "Claude API"], ["chip", "purple", "Model"]]], ["Automation", [["bot", "gray", "Grok Connector"], ["bolt", "blue", "Generate SO#"]]], ["Account", [["out", "red", "Sign Out"]]]];
async function showSettings() {
  if (settings) paintSettings(...settings);
  else view.replaceChildren(topBar("Settings"), h("div", { class: "page settings waitload" }, SETTING_ROWS.map(([title, items]) => h("section", { class: "sgroup" }, h("h3", null, title), h("div", { class: "card slist" }, items.map(([ic, color, name]) => h("div", { class: "sitem" }, h("div", { class: "srow" }, h("i", { class: "tile " + color }, icon(ic)), h("span", { class: "name" }, name), h("span", { class: "val" }, name === "Sign Out" ? "" : "…")))))))));
  const before = JSON.stringify(settings), was = settings;
  let fresh;
  try { fresh = await loadSettings(); } catch { if (!settings) toast("Couldn't Load"); return; }
  // leave the page alone if something on it is open, being typed in or was just saved
  const busy = was && (JSON.stringify(was) !== before || view.querySelector(".sitem.open") || view.contains(document.activeElement));
  if (!busy) settings = fresh;
  if (current === "settings" && !busy && JSON.stringify(fresh) !== before) paintSettings(...settings);
}
function paintSettings(s, g, rows) {
  const map = Object.fromEntries(rows.map((r) => [T(r.cells[0]), r]));
  const val = (k) => T(map[MAIL_KEYS[k]]?.cells[1]);

  // one click at a time; the result appears as a notice
  const act = (label, busy, run, cls) => {
    const b = h("button", { type: "button", class: cls || "" }, label);
    b.onclick = async () => {
      b.disabled = true; b.textContent = busy;
      try { await run(); } catch (e) { toast(e.message || "Didn't Work"); }
      b.disabled = false; b.textContent = label;
    };
    return b;
  };
  const call = async (body) => { const r = await api(body); if (r.error) throw new Error(r.message || "Didn't Work"); return r; };
  const input = (type, value, ph) => { const el = h("input", { type, autocomplete: type === "password" ? "new-password" : "off", spellcheck: "false", placeholder: ph || "" }); el.value = value || ""; return el; };
  const lab = (text, el) => h("label", null, text, el);
  const actions = (...b) => h("div", { class: "actions" }, b);
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast("Copied"); return true; } catch { return false; } };

  /* a row shows its name and status; clicking it opens the details under it, one at a time */
  const all = [];
  const row = (ic, color, name, status, ...body) => {
    const value = h("span", { class: "val" }, status());
    const inner = h("div", { class: "fold" }, h("div", { class: "foldin" }, h("div", { class: "stack tight" }, body)));
    inner.inert = true;
    const head = h("button", { type: "button", class: "srow", "aria-expanded": "false" }, h("i", { class: "tile " + color }, icon(ic)), h("span", { class: "name" }, name), value, icon("chev"));
    const el = h("div", { class: "sitem" }, head, inner);
    const set = (on) => { el.classList.toggle("open", on); head.setAttribute("aria-expanded", String(on)); inner.inert = !on; };
    head.onclick = () => { const on = !el.classList.contains("open"); all.forEach((x) => x.set(false)); set(on); };
    const it = { el, set, refresh: () => (value.textContent = status()) };
    all.push(it);
    return it;
  };
  const group = (title, ...items) => h("section", { class: "sgroup" }, h("h3", null, title), h("div", { class: "card slist" }, items));

  /* email script */
  const url = input("url", s.scriptUrl);
  const saveUrl = async () => { await call({ action: "save", scriptUrl: url.value }); s.scriptUrl = url.value.trim(); script.refresh(); };
  const copyScript = act("Copy Script", "Copying…", async () => {
    const [tpl, sec] = await Promise.all([fetch("mailer.txt").then((r) => { if (!r.ok) throw new Error("Couldn't Copy"); return r.text(); }), call({ action: "script_secret" })]);
    const code = tpl.replace("__SECRET__", sec.secret);
    if (!(await copy(code))) { const a = h("a", { href: URL.createObjectURL(new Blob([code], { type: "text/plain" })), download: "NakedOrders-Mailer.gs" }); a.click(); toast("Downloaded"); }
  });
  const script = row("mail", "blue", "Email Script", () => (s.scriptUrl ? "Added" : "Not Set"), lab("Web App Link", url), actions(copyScript,
    act("Test", "Testing…", async () => { await saveUrl(); const r = await call({ action: "script_test" }); toast("Connected · " + r.account + " · " + String(r.version || "").split(" ")[0]); }),
    act("Save", "Saving…", async () => { await saveUrl(); toast("Saved"); }, "primary")));

  /* email rules */
  const saveRule = async (k, v) => {
    const r = map[MAIL_KEYS[k]];
    if (!r) throw new Error("Not Saved");
    const cells = [r.cells[0], v, r.cells[2] || ""];
    must(await sb.from("sheet_rows").update({ cells }).eq("book", "legend").eq("tab", "NO Settings").eq("row_no", r.row_no)); r.cells = cells;
  };
  const rule = (ic, color, name, k, el, status) => {
    el.value = val(k);
    const it = row(ic, color, name, status || (() => val(k) || "Not Set"), lab(name, el), actions(act("Save", "Saving…", async () => { await saveRule(k, el.value.trim()); it.refresh(); toast("Saved"); }, "primary")));
    return it;
  };
  const testMode = h("input", { type: "checkbox", class: "switch", "aria-label": "Test Mode" }); testMode.checked = val("test").toUpperCase() !== "FALSE";
  testMode.onchange = async () => {
    const on = testMode.checked;
    if (!on && !(await confirmBox("Turn Off Test Mode?", "Turn Off", true, "Emails will go to the real recipients, and orders will be logged to SALES NSI."))) { testMode.checked = true; return; }
    testMode.disabled = true;
    try { await saveRule("test", on ? "TRUE" : "FALSE"); toast(on ? "Test Mode On" : "Test Mode Off"); } catch { testMode.checked = !on; toast("Not Saved"); }
    testMode.disabled = false;
  };
  const testRow = h("div", { class: "sitem" }, h("label", { class: "srow" }, h("i", { class: "tile orange" }, icon("flask")), h("span", { class: "name" }, "Test Mode"), testMode));
  const count = (v) => v.split(/[,;\n]/).filter((x) => x.trim()).length;
  const testEmail = rule("at", "orange", "Test Email", "testEmail", input("email"));
  const allowed = rule("shield", "green", "Recipients", "allowed", h("textarea", { spellcheck: "false" }), () => count(val("allowed")) + " Allowed");
  const sender = rule("tag", "gray", "Sender Name", "sender", input("text"));

  /* claude */
  const keyIn = input("password", "", s.keyEnd ? "•••• " + s.keyEnd : "");
  const saveKey = async () => {
    const key = keyIn.value.trim(); if (!key) return;
    await call({ action: "save", apiKey: key }); s.keyEnd = key.slice(-4); keyIn.placeholder = "•••• " + s.keyEnd; keyIn.value = ""; claude.refresh();
  };
  const claude = row("key", "purple", "Claude API", () => (s.keyEnd ? "•••• " + s.keyEnd : "Not Set"), lab("API Key", keyIn), actions(
    act("Test", "Testing…", async () => { await saveKey(); await call({ action: "key_test" }); toast("Connected"); }),
    act("Save", "Saving…", async () => { await saveKey(); toast("Saved"); }, "primary")));
  const model = h("select", null, Object.entries(MODEL_NAMES).map(([v, n]) => h("option", { value: v }, n))); model.value = s.model;
  const modelRow = row("chip", "purple", "Model", () => MODEL_NAMES[s.model] || s.model, lab("Model", model), actions(act("Save", "Saving…", async () => { await call({ action: "save", model: model.value }); s.model = model.value; modelRow.refresh(); toast("Saved"); }, "primary")));

  /* grok bot */
  const field = (name, get, secret) => {
    const show = () => (secret ? "•".repeat(12) + get().slice(-4) : get());
    const text = h("span", { class: "cval" }, show());
    const b = h("button", { type: "button", class: "crow", title: "Copy", onclick: async () => { if (!(await copy(get()))) toast("Couldn't Copy"); } }, h("span", { class: "clab" }, name), text, icon("copy"));
    b.refresh = () => (text.textContent = show());
    return b;
  };
  const keyField = field("Header Value", () => g.key, true);
  const connector = row("bot", "gray", "Grok Connector", () => (g.seen ? "Used " + ago(g.seen) : "Not Used Yet"),
    h("div", { class: "copies" }, field("Name", () => "NakedOrders"), field("Server URL", () => g.url), field("Header Key", () => "X-NakedOrders-Key"), keyField),
    actions(act("New Key", "Changing…", async () => { if (!(await confirmBox("Change Key?", "Change", true, "Grok Bot stops working until you paste the new key into its connector."))) return; g.key = (await call({ action: "grok_new_key" })).key; g.seen = ""; keyField.refresh(); connector.refresh(); toast("Changed"); }),
      act("Copy Instructions", "Copying…", async () => { const t = await fetch("grok.txt").then((r) => { if (!r.ok) throw new Error("Couldn't Copy"); return r.text(); }); if (!(await copy(t))) throw new Error("Couldn't Copy"); }, "primary")));
  const hook = input("url", g.hook), hookKey = input("password", "", g.hookKeyEnd ? "•••• " + g.hookKeyEnd : "");
  const saveHook = async () => {
    const key = hookKey.value.trim(), link = hook.value.trim();
    await call({ action: "grok_save", hook: link, hookKey: key });
    g.hook = link; if (!link) g.hookKeyEnd = ""; else if (key) g.hookKeyEnd = key.slice(-4);
    hookKey.value = ""; hookKey.placeholder = g.hookKeyEnd ? "•••• " + g.hookKeyEnd : ""; soRow.refresh();
  };
  const soRow = row("bolt", "blue", "Generate SO#", () => (g.hook && g.hookKeyEnd ? "Added" : "Not Set"), lab("Webhook Link", hook), lab("Webhook Key", hookKey), actions(
    act("Test", "Testing…", async () => {
      await saveHook(); const before = g.seen; await call({ action: "grok_test" }); toast("Grok Bot Started");
      // the test is complete once the bot calls back through the connector
      for (let i = 0; i < 36 && main?.isConnected && current === "settings"; i++) { await sleep(5000); const n = await api({ action: "grok_settings" }).catch(() => ({})); if (n.seen && n.seen !== before) { g.seen = n.seen; connector.refresh(); toast("Grok Bot Connected"); return; } }
      if (current === "settings") toast("Grok Bot Hasn't Answered");
    }),
    act("Save", "Saving…", async () => { await saveHook(); toast("Saved"); }, "primary")));

  const out = h("div", { class: "sitem" }, h("button", { type: "button", class: "srow", onclick: signOut }, h("i", { class: "tile red" }, icon("out")), h("span", { class: "name" }, "Sign Out")));
  view.replaceChildren(topBar("Settings"), h("div", { class: "page settings" },
    group("Email", script.el, testRow, testEmail.el, allowed.el, sender.el),
    group("AI", claude.el, modelRow.el),
    group("Automation", connector.el, soRow.el),
    group("Account", out)));
}

/* ---------- start ---------- */
let started = false;
function start() {
  // a reload starts on the Orders list
  if (location.hash.split("/")[1] === "po") history.replaceState(null, "", "#/orders");
  buildShell(); route();
  if (started) return; started = true;
  window.addEventListener("hashchange", route);
  const refresh = () => { if (!document.hidden && main?.isConnected && (current === "orders" || inOrder(current))) showOrders(true); };
  setTimeout(() => main?.isConnected && ensureFrame("po"), 1500); // ready before the first order is opened
  setInterval(refresh, 60000); setInterval(readIncoming, 20000); setTimeout(readIncoming, 3000);
  setTimeout(() => loadSettings().then((r) => (settings ||= r)).catch(() => {}), 800); window.addEventListener("focus", refresh);
}
sb.auth.getSession().then(({ data }) => (data.session ? start() : showLogin()));
})();
