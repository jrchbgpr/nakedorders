/* Gives the NakedOrders screens the same tools they have inside Claude, backed by the web app's own database.
   Runs inside the frame before NakedOrders' own code. */
(function () {
"use strict";
const app = window.parent && window.parent !== window ? window.parent.NO_APP : null;
if (!app) { location.replace("/"); return; }
const sb = app.sb;
const READER = window.NO_READER = /[?&]reader\b/.test(location.search);
// browsers pause animation frames in hidden pages, and drawing a PDF page waits for one
if (READER) window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 0);

const err = (code, message) => Object.assign(new Error(message || code), { code });
const ok = (r) => { if (r.error) throw err("server_unavailable", r.error.message); return r.data; };

/* ---------- sheets ---------- */
const BOOKS = {
  "1p81e9XtpJNgANZlf8pPehnfn5huCiCMtOfeIb7gN14Q": "db",
  "19TEksbFrpmlfY6CQTzWFoBG7-bQckvM0s0wVYwjmXi4": "legend",
  "19vVNblhSFqKMjj1okHsOGunLPR2BwXMkUNF0HS7OU6M": "dws",
};
const colNum = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
function parseRange(range) {
  const i = range.lastIndexOf("!");
  const tab = range.slice(0, i).replace(/^'|'$/g, "").replace(/''/g, "'");
  const m = /^([A-Z]+)(\d+)?(?::([A-Z]+)(\d+)?)?$/.exec(range.slice(i + 1));
  if (i < 0 || !m) throw err("tool_error", "Bad range " + range);
  const c1 = colNum(m[1]), r1 = +(m[2] || 1);
  return { tab, c1, r1, c2: m[3] ? colNum(m[3]) : c1, r2: m[3] ? +(m[4] || 100000) : r1 };
}
// a leading apostrophe means "keep as text" in Sheets and isn't part of the value
const clean = (v) => { if (v == null) return ""; const s = typeof v === "string" ? v : String(v); return s[0] === "'" ? s.slice(1) : s; };
const rowsOf = (book, tab, from, to, cols) =>
  sb.from("sheet_rows").select(cols || "row_no,cells").eq("book", book).eq("tab", tab).gte("row_no", from).lte("row_no", to).order("row_no");

async function getValues(book, range) {
  const q = parseRange(range), found = [];
  // the outbox only ever needs the first six columns: don't download attachments while waiting for a send
  const slim = q.tab === "NO Outbox" && q.c2 <= 6;
  const cols = slim ? "row_no,c0:cells->>0,c1:cells->>1,c2:cells->>2,c3:cells->>3,c4:cells->>4,c5:cells->>5" : "row_no,cells";
  const from = slim ? Math.max(q.r1, q.r2 - 4999) : q.r1;
  for (let at = 0; ; at += 1000) {
    const page = ok(await rowsOf(book, q.tab, from, q.r2, cols).range(at, at + 999));
    found.push(...page);
    if (page.length < 1000) break;
  }
  const values = [];
  for (const r of found) {
    const cells = slim ? [r.c0, r.c1, r.c2, r.c3, r.c4, r.c5] : r.cells;
    while (values.length < r.row_no - q.r1) values.push([]);
    values.push(cells.slice(q.c1 - 1, q.c2).map((v) => (v == null ? "" : v)));
  }
  return { values };
}
async function appendValues(book, range, rows) {
  const q = parseRange(range);
  const data = rows.map((r) => r.map(clean));
  const first = ok(await sb.rpc("sheet_append", { p_book: book, p_tab: q.tab, p_rows: data }));
  if (book === "legend" && q.tab === "NO Outbox") data.forEach((r) => app.send(r[0]));
  if (book === "legend" && q.tab === "NakedOrders Log") app.changed();
  return { updates: { updatedRange: q.tab + "!A" + first, updatedRows: data.length } };
}
async function updateValues(book, range, rows) {
  const q = parseRange(range);
  for (let i = 0; i < rows.length; i++) {
    const row_no = q.r1 + i;
    const cur = ok(await sb.from("sheet_rows").select("cells").eq("book", book).eq("tab", q.tab).eq("row_no", row_no).maybeSingle());
    const cells = cur ? [...cur.cells] : [];
    while (cells.length < q.c1 - 1) cells.push("");
    rows[i].forEach((v, k) => { cells[q.c1 - 1 + k] = clean(v); });
    ok(await sb.from("sheet_rows").upsert({ book, tab: q.tab, row_no, cells: Array.from(cells, (c) => c ?? ""), updated_at: new Date().toISOString() }));
  }
  if (book === "legend" && q.tab === "NakedOrders Log") app.changed();
  return { updatedRange: q.tab + "!A" + q.r1 };
}
const mcp = {
  async callTool(server, tool, args) {
    const book = BOOKS[args && args.spreadsheetId];
    if (!book) throw err("tool_error", "That sheet isn't part of the web app");
    if (tool === "get_values") return { payload: await getValues(book, args.range) };
    if (tool === "append_values") return { payload: await appendValues(book, args.range, args.values) };
    if (tool === "update_values") return { payload: await updateValues(book, args.range, args.values) };
    throw err("not_in_manifest", tool);
  },
};

/* ---------- saved records ---------- */
const snapOf = (data) => ({ exists: !!data, data: () => data });
const collectionOf = (path) => path.split("/")[0];
const watchers = new Set();
const db = {
  doc(path) {
    if (READER && path === "work/current") { const none = { exists: false, data: () => undefined }; return { get: async () => none, set: async () => {}, delete: async () => {}, onSnapshot(cb) { setTimeout(() => cb(none), 0); return () => {}; } }; }
    return {
      async get() { const r = ok(await sb.from("docs").select("data").eq("path", path).maybeSingle()); return snapOf(r && r.data); },
      async set(obj) { ok(await sb.from("docs").upsert({ path, collection: collectionOf(path), data: JSON.parse(JSON.stringify(obj)) })); poke(path); },
      async delete() { ok(await sb.from("docs").delete().eq("path", path)); poke(path); },
      onSnapshot(cb, fail) {
        const w = { path, cb, fail, version: -1, busy: false };
        watchers.add(w); check(w);
        return () => watchers.delete(w);
      },
    };
  },
  collection(name) {
    return {
      doc: (id) => db.doc(name + "/" + id),
      where(field, op, value) {
        return { limit: (n) => ({ async get() {
          if (op !== "<") throw err("tool_error", "Unsupported filter");
          const r = ok(await sb.from("docs").select("path,data").eq("collection", name).lt("data->>" + field, value).limit(n));
          return { docs: r.map((x) => ({ id: x.path.slice(name.length + 1), data: () => x.data })) };
        } }) };
      },
    };
  },
};
async function check(w) {
  if (w.busy) return;
  w.busy = true;
  try {
    // ask for the version first, so an unchanged record isn't downloaded again and again
    const head = ok(await sb.from("docs").select("version").eq("path", w.path).maybeSingle());
    const version = head ? head.version : 0;
    if (version !== w.version) {
      const full = head ? ok(await sb.from("docs").select("data").eq("path", w.path).maybeSingle()) : null;
      w.version = version; w.cb(snapOf(full && full.data));
    }
  } catch (e) { if (w.version === -1) w.fail && w.fail(e); }
  w.busy = false;
}
const poke = (path) => watchers.forEach((w) => w.path === path && setTimeout(() => check(w), 0));
setInterval(() => { if (!document.hidden) watchers.forEach(check); }, 4000);
window.addEventListener("focus", () => watchers.forEach(check));

/* ---------- saved PO copies ---------- */
const pdfs = () => sb.storage.from("pdfs");
const assets = {
  async upload(file) {
    const id = "P" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const r = await pdfs().upload(id + ".pdf", file, { contentType: "application/pdf" });
    if (r.error) throw err("upload", r.error.message);
    return { id };
  },
  async delete(id) { const r = await pdfs().remove([id + ".pdf"]); if (r.error) throw err("delete", r.error.message); },
};
const plainFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : input && input.url;
  if (typeof url === "string" && url.startsWith("/_blob/")) {
    const r = await pdfs().download(url.slice(7) + ".pdf");
    return r.error ? new Response("", { status: 404 }) : new Response(r.data, { status: 200 });
  }
  return plainFetch(input, init);
};

/* ---------- downloads ---------- */
const downloads = {
  async save({ filename, data }) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: /\.csv$/i.test(filename) ? "text/csv;charset=utf-8" : "application/octet-stream" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  },
};

/* ---------- reading POs with Claude ---------- */
const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
const sample = {
  async limits() { return { images: { maxCount: 4 } }; },
  async json(prompt, opts) {
    const images = [];
    for (const img of (opts && opts.images) || []) images.push({ media_type: img.type || "image/png", data: await b64(img) });
    const out = await app.api({ action: "read", prompt, images });
    if (out.error) {
      const messages = { no_key: "Add your Claude API key in Settings", api: out.message };
      // NakedOrders shows the code when it has no wording of its own, so the fix is put in the code
      throw err(messages[out.error] || out.error, out.message);
    }
    return out.result;
  },
};

const tools = { mcp, db, assets, downloads, sample };
window.claude = { use: async (name) => tools[name] };
})();
