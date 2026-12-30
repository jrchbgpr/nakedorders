// Receives rows from the NakedOrders Log and Order DB (sent by the Apps Script) and records them.
// Orders edited in the web app are never overwritten: they are flagged instead.
import { createClient } from "npm:@supabase/supabase-js@2";

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const T = (v: unknown) => String(v ?? "").trim();
const unq = (v: unknown) => T(v).replace(/^'/, "");
const MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
function date(v: unknown): string | null {
  const s = T(v); if (!s) return null;
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (m) return s;
  m = /([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(s);
  if (m) { const i = MONTHS.findIndex((x) => x.startsWith(m![1].toLowerCase().slice(0, 3))); if (i >= 0) return `${m[3]}-${String(i + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`; }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : null;
}
// "Dec 29, 2026, 11:43 AM" is Vancouver time
function when(v: unknown): string {
  const m = /([A-Za-z]{3})\w*\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*([AP])M/i.exec(T(v));
  if (!m) return new Date().toISOString();
  const mo = MONTHS.findIndex((x) => x.startsWith(m[1].toLowerCase()));
  const h = (+m[4] % 12) + (/p/i.test(m[6]) ? 12 : 0);
  const guess = Date.UTC(+m[3], mo, +m[2], h, +m[5]);
  const part = new Intl.DateTimeFormat("en-US", { timeZone: "America/Vancouver", timeZoneName: "shortOffset" }).formatToParts(new Date(guess)).find((p) => p.type === "timeZoneName")!.value;
  const off = Number(part.replace("GMT", "") || 0);
  return new Date(guess - off * 3600000).toISOString();
}
const num = (v: unknown) => { const n = Number(T(v).replace(/[$,]/g, "")); return T(v) && Number.isFinite(n) ? n : null; };
const rowObjs = (v: string[][]) => { const h = (v?.[0] || []).map(T); return (v || []).slice(1).filter((r) => T(r[0])).map((r) => Object.fromEntries(h.map((k, i) => [k, T(r[i])]).filter(([k]) => k))); };
const keyOf = (c: string, po: string, so: string) => c.toLowerCase() + "|" + (po || so).toUpperCase();

function parseOrder(r: string[], products: Map<string, Record<string, string>>) {
  let state: any = {}; try { state = JSON.parse(r[16] || "{}"); } catch { /* sheet columns are enough */ }
  const steps = T(r[1]) ? T(r[1]).split(/\s*→\s*/).filter(Boolean) : [];
  const customer = T(r[2]), po = unq(r[3]), so = unq(r[4]);
  const lines = String(r[11] || "").split(/\n|;/).map((raw, i) => {
    const [sku, ea, price] = raw.split("|").map(T);
    if (!sku) return null;
    const p = products.get(sku.toUpperCase());
    const src = (state.lines || [])[i] || {};
    const pack = num(p?.CasePack) || num(src.pack) || null;
    return { sku, name: p?.ProductName || T(src.desc), ea: num((ea || "").replace(/ea/i, "")) || 0, pack, price: num(price) };
  }).filter(Boolean);
  const a = state.addr || {};
  const shipLines = String(r[10] || "").split("\n").map(T).filter(Boolean);
  const ship_to = a.name || a.a1 ? { name: T(a.name), a1: T(a.a1), a2: T(a.a2), city: T(a.city), state: T(a.state), postal: T(a.postal), country: T(a.country) }
    : { name: shipLines[0] || "", a1: shipLines.slice(1).join(", "), a2: "", city: "", state: "", postal: "", country: "" };
  const emailed = [...steps].reverse().map((s) => /^Emailed (.+)$/.exec(s)?.[1]).find(Boolean);
  return {
    key: keyOf(customer, po, so), customer, po, so,
    sent: steps.some((s) => /logged to nsi|sent \(nsi not logged\)|sent \(no nsi\)|sample sent/i.test(s)),
    order_date: date(r[5]), ship_date: date(r[6]), inv_date: date(r[7]),
    dc: unq(r[8]), delivery_method: T(r[9]), warehouse: T(state.wh) || emailed || "",
    ship_to, lines, po_total: num(r[14]), steps, source: "nakedorders", processed_at: when(r[0]),
  };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => null);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const ok = await db.rpc("check_sync", { p: T(body?.secret) });
  if (ok.error || ok.data !== true) return json({ error: "not allowed" }, 401);
  const out = { added: 0, updated: 0, flagged: 0, products: 0, customers: 0, errors: [] as string[] };

  const prods = rowObjs(body.products || []);
  if (prods.length) {
    const rows = [...new Map(prods.filter((p) => p.SKU).map((p) => [p.SKU, { sku: p.SKU, data: p }])).values()];
    const r = await db.from("products").upsert(rows); if (r.error) out.errors.push(r.error.message); else out.products = rows.length;
  }
  const custs = rowObjs(body.customers || []);
  if (custs.length) {
    const rows = [...new Map(custs.filter((c) => c.InflowName).map((c) => [c.InflowName, { name: c.InflowName, data: c }])).values()];
    const r = await db.from("customers").upsert(rows); if (r.error) out.errors.push(r.error.message); else out.customers = rows.length;
  }
  const ships = rowObjs(body.shipTos || []).filter((s) => s.InflowName);
  if (ships.length) {
    await db.from("ship_tos").delete().gt("id", 0);
    const r = await db.from("ship_tos").insert(ships.map((s) => ({ customer: s.InflowName, data: s }))); if (r.error) out.errors.push(r.error.message);
  }

  const pm = await db.from("products").select("sku,data");
  const products = new Map((pm.data || []).map((p: any) => [p.sku.toUpperCase(), p.data]));
  const latest = new Map<string, string[]>();
  for (const r of (body.orders || []).slice(1) as string[][]) {
    if (!(T(r[2]) || T(r[3])) || /removed from recent/i.test(T(r[1]))) continue;
    latest.set(keyOf(T(r[2]), unq(r[3]), unq(r[4])), r);
  }
  if (latest.size) {
    const have = await db.from("orders").select("id,key,src_hash,edited").limit(10000);
    if (have.error) return json({ error: have.error.message }, 500);
    const byKey = new Map((have.data || []).map((o: any) => [o.key, o]));
    for (const [key, r] of latest) {
      const bytes = new TextEncoder().encode(JSON.stringify(r.slice(1, 16)));
      const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const cur: any = byKey.get(key);
      if (cur && cur.src_hash === hash) continue;
      const o = parseOrder(r, products);
      let res;
      if (!cur) { res = await db.from("orders").insert({ ...o, src: o, src_hash: hash }); if (!res.error) out.added++; }
      else if (cur.edited) { res = await db.from("orders").update({ src: o, src_hash: hash, src_changed: true }).eq("id", cur.id); if (!res.error) out.flagged++; }
      else { const { key: _k, ...rest } = o; res = await db.from("orders").update({ ...rest, src: o, src_hash: hash }).eq("id", cur.id); if (!res.error) out.updated++; }
      if (res.error) out.errors.push(`${key}: ${res.error.message}`);
    }
  }
  return json(out);
});
