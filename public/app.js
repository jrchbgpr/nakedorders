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
  orders: "M8 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-2M9 3h6v3H9zM9 11h6M9 15h4",
  box: "M12 3l8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3 3-5 6-5s6 2 6 5M16 4.5a3.5 3.5 0 0 1 0 6.5M17 15c2.4.5 4 2.3 4 5",
  out: "M10 5H6v14h4M15 8l4 4-4 4M19 12H9", side: "M4 5h16v14H4zM10 5v14", plus: "M12 5v14M5 12h14", back: "M14 6l-6 6 6 6",
  more: "M12 5.5v.01M12 12v.01M12 18.5v.01", x: "M6 6l12 12M18 6L6 18", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", sync: "M5 9a7 7 0 0 1 12-3l2 2M19 4v4h-4M19 15a7 7 0 0 1-12 3l-2-2M5 20v-4h4",
};
const icon = (name) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICONS[name]); if (name === "more") p.setAttribute("stroke-width", "3"); s.append(p); return s;
};
const iconBtn = (name, label, onclick, cls) => h("button", { class: "icon " + (cls || ""), type: "button", title: label, "aria-label": label, onclick }, icon(name));
const toast = (text) => { const t = h("div", { class: "toast" }, text); document.getElementById("toasts").append(t); setTimeout(() => (t.style.opacity = "0"), 2600); setTimeout(() => t.remove(), 3200); };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem("no." + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem("no." + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const num = (v) => (v === "" || v == null || isNaN(+v) ? null : +v);
const money = (n) => (n == null ? "" : "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const todayVan = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Vancouver", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const day = (s) => (s ? new Date(s + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
const stamp = (s) => new Date(s).toLocaleString("en-US", { timeZone: "America/Vancouver", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const autoStatus = (o) => (!o.sent ? "Draft" : o.ship_date && o.ship_date < todayVan() ? "Done" : "Open");
const statusOf = (o) => o.status || autoStatus(o);
const pill = (s) => h("span", { class: "pill " + s }, s);
const amount = (l) => (l.price != null && l.ea != null ? (l.pack ? l.ea / l.pack : l.ea) * l.price : null);
const sum = (a, f) => a.reduce((t, x) => t + (f(x) || 0), 0);
const totalOf = (o) => (o.po_total != null ? +o.po_total : o.lines.some((l) => amount(l) != null) ? sum(o.lines, amount) : null);

function confirmBox(title, yes, danger) {
  return new Promise((res) => {
    const done = (v) => { wrap.remove(); document.removeEventListener("keydown", esc); res(v); };
    const esc = (e) => e.key === "Escape" && done(false);
    const wrap = h("div", { class: "scrim", onclick: (e) => e.target === wrap && done(false) },
      h("div", { class: "dialog", role: "dialog", "aria-modal": "true" }, h("h3", null, title),
        h("div", null, h("button", { type: "button", onclick: () => done(false) }, "Cancel"), h("button", { type: "button", class: danger ? "danger" : "primary", onclick: () => done(true) }, yes))));
    document.body.append(wrap); document.addEventListener("keydown", esc); wrap.querySelector("button").focus();
  });
}
let menuEl = null;
const closeMenu = () => { menuEl?.remove(); menuEl = null; };
function openMenu(anchor, items) {
  closeMenu();
  const r = anchor.getBoundingClientRect();
  menuEl = h("div", { class: "menu" }, items.map((it) => h("button", { type: "button", class: it.danger ? "danger" : "", onclick: () => { closeMenu(); it.run(); } }, icon(it.icon), it.label)));
  document.body.append(menuEl);
  menuEl.style.top = r.bottom + 6 + "px"; menuEl.style.left = Math.max(8, r.right - menuEl.offsetWidth) + "px";
}
document.addEventListener("pointerdown", (e) => { if (menuEl && !menuEl.contains(e.target)) closeMenu(); });

/* ---------- data ---------- */
let orders = [], products = [], customers = [], shipTos = [];
const must = (r) => { if (r.error) throw r.error; return r.data; };
async function loadAll() {
  const [o, p, c, s] = await Promise.all([
    sb.from("orders").select("*").is("deleted_at", null).order("processed_at", { ascending: false }).limit(1000),
    sb.from("products").select("*").order("sku"),
    sb.from("customers").select("*").order("name"),
    sb.from("ship_tos").select("*"),
  ]);
  orders = must(o); products = must(p); customers = must(c); shipTos = must(s);
}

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

/* ---------- shell and routing ---------- */
let main, navBtns = {}, dirty = false, lastHash = "";
function buildShell() {
  const shell = h("div", { class: "shell" + (store.get("mini", false) ? " mini" : "") });
  const nav = (id, label, ic) => (navBtns[id] = h("button", { class: "nav", type: "button", title: label, onclick: () => (location.hash = "#/" + id) }, icon(ic), h("span", null, label)));
  const side = h("aside", null,
    h("div", { class: "brand" }, h("span", null, "NakedOrders"), iconBtn("side", "Collapse", () => { shell.classList.toggle("mini"); store.set("mini", shell.classList.contains("mini")); }, "collapse")),
    nav("orders", "Orders", "orders"), nav("products", "Products", "box"), nav("customers", "Customers", "users"), h("div", { class: "spacer" }),
    h("button", { class: "nav", type: "button", title: "Sign Out", onclick: async () => { if (dirty && !(await confirmBox("Discard Changes?", "Discard", true))) return; dirty = false; await sb.auth.signOut(); location.hash = ""; showLogin(); } }, icon("out"), h("span", null, "Sign Out")));
  main = h("main", { onscroll: () => main.querySelector(".top")?.classList.toggle("scrolled", main.scrollTop > 4) });
  shell.append(side, main); root.replaceChildren(shell);
}
async function route() {
  if (!main?.isConnected) return;
  const hash = location.hash || "#/orders";
  if (dirty && hash !== lastHash) {
    const go = await confirmBox("Discard Changes?", "Discard", true);
    if (!go) { history.replaceState(null, "", lastHash); return; }
    dirty = false;
  }
  lastHash = hash; closeMenu();
  const [, page, id] = hash.split("/");
  const section = page === "order" ? "orders" : navBtns[page] ? page : "orders";
  for (const [k, b] of Object.entries(navBtns)) b.classList.toggle("on", k === section);
  main.scrollTop = 0;
  if (page === "order") return showOrder(id);
  if (page === "products") return showCatalog("Products", products, [["SKU", (p) => p.sku, "strong"], ["Product", (p) => p.data.ProductName, "grow"], ["Market", (p) => p.data.Market], ["Case Pack", (p) => p.data.CasePack, "num"], ["Ti", (p) => p.data.Ti, "num"], ["Hi", (p) => p.data.Hi, "num"], ["UPC", (p) => p.data.UnitUPC]]);
  if (page === "customers") return showCatalog("Customers", customers, [["Customer", (c) => c.name, "strong grow"], ["Warehouse", (c) => c.data.Warehouse], ["DC", (c) => c.data.DC], ["Delivery", (c) => c.data.DeliveryMethod], ["Ship Date Rule", (c) => c.data.ShipDateRule]]);
  return showOrders();
}

/* ---------- list pages ---------- */
function topBar(title, ...actions) { return h("div", { class: "top" }, h("h2", null, title), actions); }
function showCatalog(title, rows, cols) {
  const search = h("input", { class: "search", type: "search", placeholder: "Search", "aria-label": "Search" });
  const box = h("div", { class: "card table" });
  const draw = () => {
    const q = search.value.trim().toLowerCase();
    const list = rows.filter((r) => !q || cols.some(([, f]) => String(f(r) ?? "").toLowerCase().includes(q)));
    box.replaceChildren(list.length ? h("table", null, h("thead", null, h("tr", null, cols.map(([n, , c]) => h("th", { class: c === "num" ? "num" : "" }, n)))),
      h("tbody", null, list.map((r) => h("tr", { style: "cursor:default" }, cols.map(([, f, c]) => h("td", { class: c || "" }, String(f(r) ?? ""))))))) : h("div", { class: "empty" }, "—"));
  };
  search.oninput = draw; main.replaceChildren(topBar(title, search), h("div", { class: "page" }, box)); draw();
}

const COLS = [["SO #", "so", "c-so strong"], ["PO #", "po", "c-po"], ["Customer", "customer", "c-cust grow"], ["Ship Date", "ship_date", "c-ship"], ["Warehouse", "warehouse", "c-wh"], ["Total", "total", "c-total num"], ["Status", "status", "c-status"]];
let listFilter = store.get("filter", { tab: "All", customer: "", sort: "processed_at", dir: -1 }), query = "", redrawList = null;
function showOrders() {
  const search = h("input", { class: "search", type: "search", placeholder: "Search", "aria-label": "Search", value: query });
  search.value = query;
  const names = [...new Set(orders.map((o) => o.customer).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const pick = h("select", { "aria-label": "Customer", title: "Customer" }, h("option", { value: "" }, "All Customers"), names.map((n) => h("option", { value: n }, n)));
  pick.value = names.includes(listFilter.customer) ? listFilter.customer : "";
  const marker = h("i");
  const tabs = ["All", "Draft", "Open", "Done", "Cancelled"].map((t) => h("button", { type: "button", onclick: () => { listFilter.tab = t; draw(); } }, t));
  const seg = h("div", { class: "seg" }, marker, tabs);
  const box = h("div", { class: "card table orders" });
  const neu = () => (location.hash = "#/order/new");
  const val = (o, k) => (k === "total" ? totalOf(o) : k === "status" ? statusOf(o) : o[k]) ?? "";
  const draw = () => {
    store.set("filter", listFilter);
    for (const b of tabs) b.classList.toggle("on", b.textContent === listFilter.tab);
    const on = tabs.find((b) => b.classList.contains("on")) || tabs[0];
    marker.style.width = on.offsetWidth + "px"; marker.style.transform = `translateX(${on.offsetLeft}px)`;
    const q = query.trim().toLowerCase();
    const list = orders.filter((o) => (listFilter.tab === "All" || statusOf(o) === listFilter.tab) && (!pick.value || o.customer === pick.value) &&
      (!q || [o.so, o.po, o.customer, o.dc, o.warehouse, ...o.lines.map((l) => l.sku)].join(" ").toLowerCase().includes(q)));
    const k = listFilter.sort;
    list.sort((a, b) => { const x = val(a, k), y = val(b, k); return (typeof x === "number" || typeof y === "number" ? (+x || 0) - (+y || 0) : String(x).localeCompare(String(y), undefined, { numeric: true })) * listFilter.dir; });
    box.replaceChildren(list.length ? h("table", null,
      h("thead", null, h("tr", null, COLS.map(([n, key, c]) => h("th", { class: c.includes("num") ? "num" : "", onclick: () => { listFilter.dir = listFilter.sort === key ? -listFilter.dir : 1; listFilter.sort = key; draw(); } }, n + (listFilter.sort === key ? (listFilter.dir > 0 ? " ↑" : " ↓") : ""))))),
      h("tbody", null, list.map((o) => h("tr", { tabindex: "0", onclick: () => (location.hash = "#/order/" + o.id), onkeydown: (e) => e.key === "Enter" && (location.hash = "#/order/" + o.id) },
        COLS.map(([, key, c]) => h("td", { class: c }, key === "status" ? pill(statusOf(o)) : key === "total" ? money(totalOf(o)) : key === "ship_date" ? day(o.ship_date) : o[key] || "—")))))) : h("div", { class: "empty" }, "—"));
  };
  search.oninput = () => { query = search.value; draw(); };
  pick.onchange = () => { listFilter.customer = pick.value; draw(); };
  main.replaceChildren(topBar("Orders", h("button", { class: "primary newbtn", type: "button", onclick: neu }, "New Order"), pick, search),
    h("div", { class: "page" }, seg, box), iconBtn("plus", "New Order", neu, "fab primary"));
  redrawList = () => box.isConnected && draw(); draw();
}

/* ---------- one order ---------- */
const FIELDS = ["customer", "po", "so", "status", "order_date", "ship_date", "inv_date", "dc", "delivery_method", "warehouse", "ship_to", "lines", "po_total", "notes"];
const blankOrder = () => ({ customer: "", po: "", so: "", status: null, sent: false, order_date: todayVan(), ship_date: null, inv_date: null, dc: "", delivery_method: "", warehouse: "", ship_to: {}, lines: [], po_total: null, notes: "" });

async function showOrder(id) {
  const isNew = id === "new";
  let saved = isNew ? blankOrder() : orders.find((o) => o.id === id);
  if (!saved) { location.hash = "#/orders"; return; }
  const o = structuredClone(saved);
  dirty = false;
  const save = h("button", { class: "primary", type: "button", disabled: true }, "Save");
  const touch = () => { dirty = true; save.disabled = false; };
  const field = (label, key, type, obj = o, cls) => {
    const el = h("input", { type: type || "text", oninput: () => { obj[key] = type === "date" ? el.value || null : el.value; touch(); sync(); } });
    el.value = obj[key] ?? ""; return h("label", { class: cls || "" }, label, el);
  };
  const choose = (label, key, values, first, onpick) => {
    const all = [...new Set([...values, o[key]].filter(Boolean))];
    const el = h("select", { onchange: () => { o[key] = el.value || (key === "status" ? null : ""); touch(); onpick?.(); sync(); } }, h("option", { value: "" }, first), all.map((v) => h("option", { value: v }, v)));
    el.value = o[key] || ""; return h("label", null, label, el);
  };

  const title = h("h2"), badge = h("span"), totalEl = h("div", { class: "total" }), casesEl = h("b"), eaEl = h("b");
  function sync() {
    title.textContent = isNew ? "New Order" : [o.so, o.po && "PO " + o.po].filter(Boolean).join(" · ") || o.customer || "Order";
    badge.replaceChildren(pill(statusOf(o)));
    totalEl.textContent = money(totalOf(o)) || "$0.00";
    casesEl.textContent = (Math.round(sum(o.lines, (l) => (l.pack ? l.ea / l.pack : 0)) * 100) / 100).toLocaleString("en-US");
    eaEl.textContent = Math.round(sum(o.lines, (l) => +l.ea)).toLocaleString("en-US");
  }

  /* lines */
  const skuList = h("datalist", { id: "skus" }, products.map((p) => h("option", { value: p.sku }, p.data.ProductName || "")));
  const body = h("tbody");
  const changedLines = () => { o.po_total = null; touch(); sync(); };
  function lineRow(l) {
    const name = h("td", { class: "l-name grow" }, l.name || "");
    const amt = h("td", { class: "l-amt num" });
    const inp = (cls, type, label, value, oninput) => { const el = h("input", { class: cls, type, step: "any", min: "0", "aria-label": label, title: label, placeholder: label, oninput }); el.value = value ?? ""; return el; };
    const cases = () => (l.pack ? Math.round((l.ea / l.pack) * 100) / 100 : "");
    const cs = inp("qty", "number", "Cases", cases(), () => { if (!l.pack) return; l.ea = (num(cs.value) || 0) * l.pack; ea.value = l.ea; upd(); changedLines(); });
    const ea = inp("qty", "number", "Eaches", l.ea, () => { l.ea = num(ea.value) || 0; cs.value = cases(); upd(); changedLines(); });
    const price = inp("prc", "number", "Price", l.price, () => { l.price = num(price.value); upd(); changedLines(); });
    const sku = inp("sku", "text", "SKU", l.sku, () => {
      l.sku = sku.value.trim();
      const p = products.find((x) => x.sku.toLowerCase() === l.sku.toLowerCase());
      if (p) { l.sku = p.sku; l.name = p.data.ProductName || ""; l.pack = num(p.data.CasePack); name.textContent = l.name; cs.value = cases(); }
      cs.disabled = !l.pack; upd(); changedLines();
    });
    sku.setAttribute("list", "skus"); cs.disabled = !l.pack;
    const upd = () => (amt.textContent = money(amount(l)));
    upd();
    const tr = h("tr", null, h("td", { class: "l-sku" }, sku), name, h("td", null, cs), h("td", null, ea), h("td", null, price), amt,
      h("td", { class: "l-x" }, iconBtn("x", "Remove", () => { o.lines.splice(o.lines.indexOf(l), 1); tr.remove(); changedLines(); })));
    return tr;
  }
  body.append(...o.lines.map(lineRow));

  /* ship to */
  const shipBox = h("div", { class: "grid" });
  const drawShip = () => shipBox.replaceChildren(field("Name", "name", "text", o.ship_to, "wide"), field("Address", "a1", "text", o.ship_to, "wide"), field("Address 2", "a2", "text", o.ship_to), field("City", "city", "text", o.ship_to), field("Province", "state", "text", o.ship_to), field("Postal Code", "postal", "text", o.ship_to), field("Country", "country", "text", o.ship_to));
  drawShip();
  const saveTo = h("select", { "aria-label": "Saved Address" });
  const drawSaved = () => {
    const list = shipTos.filter((s) => s.customer === o.customer);
    saveTo.replaceChildren(h("option", { value: "" }, "Saved Address"), ...list.map((s, i) => h("option", { value: String(i) }, [s.data.DC, s.data.ShipToName, s.data.City].filter(Boolean).join(" · "))));
    saveTo.hidden = !list.length;
    saveTo.onchange = () => { const s = list[+saveTo.value]?.data; if (!s || saveTo.value === "") return;
      o.ship_to = { name: s.ShipToName || "", a1: s.Address1 || s.Address || "", a2: s.Address2 || "", city: s.City || "", state: s.State || s.Province || "", postal: s.PostalCode || s.Postal || "", country: s.Country || "" }; drawShip(); touch(); };
  };
  drawSaved();
  const custInput = field("Customer", "customer", "text", o, "wide");
  custInput.lastChild.setAttribute("list", "custs"); custInput.lastChild.addEventListener("change", () => { const c = customers.find((x) => x.name === o.customer); if (c && isNew) { o.warehouse = c.data.Warehouse || ""; o.delivery_method = c.data.DeliveryMethod || ""; drawDetails(); } drawSaved(); });
  const details = h("div", { class: "grid" });
  function drawDetails() {
    details.replaceChildren(custInput, field("PO #", "po"), field("SO #", "so"), field("DC", "dc"),
      choose("Warehouse", "warehouse", ["DWS", "Apps Cargo", "Freeport", "Progressive"], "—"),
      choose("Delivery", "delivery_method", ["Delivery", "CPU - Customer Pickup", "CPU/SHIP TO"], "—"),
      choose("Status", "status", ["Draft", "Open", "Done", "Cancelled"], "Auto"));
  }
  drawDetails();

  const history_ = h("div", { class: "hist" });
  const notes = h("textarea", { "aria-label": "Notes", oninput: () => { o.notes = notes.value; touch(); } }); notes.value = o.notes || "";

  save.onclick = async () => {
    if (save.disabled) return; save.disabled = true; save.textContent = "Saving…";
    const row = Object.fromEntries(FIELDS.map((k) => [k, o[k]]));
    row.lines = o.lines.filter((l) => l.sku || l.ea);
    row.edited = true; row.src_changed = false;
    let r;
    if (isNew) { row.key = row.po ? row.customer.toLowerCase() + "|" + row.po.toUpperCase() : "web:" + crypto.randomUUID(); r = await sb.from("orders").insert(row).select(); }
    else r = await sb.from("orders").update(row).eq("id", saved.id).eq("updated_at", saved.updated_at).select();
    save.textContent = "Save";
    if (r.error || !r.data.length) { save.disabled = false; toast(r.error?.code === "23505" ? "PO Already Exists" : r.error ? "Not Saved" : "Changed Elsewhere, Reload"); return; }
    const now = r.data[0], i = orders.findIndex((x) => x.id === now.id);
    if (i >= 0) orders[i] = now; else orders.unshift(now);
    dirty = false; toast("Saved");
    if (isNew) location.hash = "#/order/" + now.id; else showOrder(now.id);
  };

  async function useLatest() {
    if (!(await confirmBox("Replace With NakedOrders Version?", "Replace", true))) return;
    const { key, processed_at, source, ...rest } = saved.src;
    const r = await sb.from("orders").update({ ...rest, edited: false, src_changed: false }).eq("id", saved.id).select();
    if (r.error || !r.data.length) return toast("Not Saved");
    orders[orders.findIndex((x) => x.id === saved.id)] = r.data[0]; dirty = false; toast("Updated"); showOrder(saved.id);
  }
  async function remove() {
    if (!(await confirmBox("Delete Order?", "Delete", true))) return;
    const r = await sb.from("orders").update({ deleted_at: new Date().toISOString() }).eq("id", saved.id).select();
    if (r.error || !r.data.length) return toast("Not Deleted");
    orders = orders.filter((x) => x.id !== saved.id); dirty = false; toast("Deleted"); location.hash = "#/orders";
  }

  const bar = h("div", { class: "top" }, iconBtn("back", "Back", () => (location.hash = "#/orders")), title, badge,
    saved.src_changed ? h("button", { class: "flag", type: "button", title: "Changed In NakedOrders", onclick: useLatest }, "Updated In NakedOrders") : null,
    save, isNew ? null : iconBtn("more", "More", (e) => openMenu(e.currentTarget, [...(saved.src ? [{ label: "Use Latest", icon: "sync", run: useLatest }] : []), { label: "Delete", icon: "trash", danger: true, run: remove }])));

  const sec = (name, ...kids) => h("section", { class: "card sec" }, name ? h("h3", null, name) : null, kids);
  main.replaceChildren(bar, h("div", { class: "page" }, h("div", { class: "cols" },
    h("div", { class: "stack" },
      sec("Order", details),
      sec("Lines", skuList, h("table", { class: "lines" }, h("thead", null, h("tr", null, ["SKU", "Product", "Cases", "Eaches", "Price", "Amount", ""].map((n) => h("th", { class: n === "Amount" ? "num" : "" }, n)))), body),
        h("button", { type: "button", onclick: () => { const l = { sku: "", name: "", ea: 0, pack: null, price: null }; o.lines.push(l); body.append(lineRow(l)); changedLines(); body.lastChild.querySelector("input").focus(); } }, icon("plus"), " Add Line")),
      sec("Ship To", saveTo, h("div", { style: "height:12px" }), shipBox),
      sec("Notes", notes)),
    h("div", { class: "stack rail" },
      sec(null, h("div", { class: "muted" }, "Total"), totalEl, h("div", { class: "kv" }, h("span", null, "Cases"), casesEl), h("div", { class: "kv" }, h("span", null, "Eaches"), eaEl)),
      sec("Dates", h("div", { class: "stack" }, field("Order Date", "order_date", "date"), field("Ship Date", "ship_date", "date"), field("Invoice Date", "inv_date", "date"))),
      isNew ? null : sec("History", history_)))),
    h("datalist", { id: "custs" }, customers.map((c) => h("option", { value: c.name }))));
  sync();
  if (!isNew) {
    const r = await sb.from("order_events").select("*").eq("order_id", saved.id).order("at", { ascending: false }).limit(30);
    const events = (r.data || []).map((e) => h("div", null, e.action, h("small", null, stamp(e.at) + " · " + e.detail)));
    if (saved.steps?.length) events.push(h("div", null, saved.steps.join(" → "), h("small", null, stamp(saved.processed_at) + " · NakedOrders")));
    history_.replaceChildren(...events);
  }
}

/* ---------- start ---------- */
let started = false;
async function start() {
  buildShell();
  try { await loadAll(); } catch { toast("Couldn't Load"); }
  lastHash = location.hash || "#/orders"; route();
  if (started) return; started = true;
  window.addEventListener("hashchange", route);
  window.addEventListener("beforeunload", (e) => { if (dirty) e.preventDefault(); });
  const refresh = async () => { if (document.hidden || dirty || !main?.isConnected || (location.hash && !location.hash.startsWith("#/orders"))) return; try { await loadAll(); redrawList?.(); } catch { /* next time */ } };
  setInterval(refresh, 60000); window.addEventListener("focus", refresh);
}
sb.auth.getSession().then(({ data }) => (data.session ? start() : showLogin()));
})();
