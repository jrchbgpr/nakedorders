// Connector for Grok Bot (MCP over HTTPS). It can do four things: pick up an inFlow import, return the SO#, report a problem,
// and send in PO PDFs. It can't list, change or delete orders, send email or log to the NSI.
import { createClient } from "npm:@supabase/supabase-js@2";

const BASE = Deno.env.get("SUPABASE_URL")! + "/functions/v1/grok";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const T = (s: unknown) => String(s ?? "").trim();
const now = () => new Date().toISOString();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const must = <R extends { data: unknown; error: { message: string } | null }>(r: R): NonNullable<R["data"]> => { if (r.error) throw new Error(r.error.message); return r.data as NonNullable<R["data"]>; };
const setSecret = async (key: string, value: string) => { must(await db.from("secrets").upsert({ key, value })); };

async function allowed(req: Request) {
  const given = T(req.headers.get("x-nakedorders-key")) || T(req.headers.get("authorization")).replace(/^Bearer\s+/i, "");
  if (!given) return false;
  const { data } = await db.from("secrets").select("value").eq("key", "grok_key").maybeSingle();
  return !!data?.value && (await sha(given)) === (await sha(data.value));
}

/* ---------- tools ---------- */
const TOOLS = [
  {
    name: "get_import_job", title: "Get Import Job",
    description: "Get the sales order import you were asked to run in inFlow. Returns the order's customer, PO number, lines and total, and a link to download the exact CSV file. Use the job_id from the webhook. Never edit the CSV.",
    inputSchema: { type: "object", properties: { job_id: { type: "string", description: "The job_id from the webhook. Use \"test\" for a connection test." } }, required: ["job_id"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "report_so_number", title: "Return SO Number",
    description: "Give NakedOrders the sales order number inFlow created for this job. Only call it after opening the order in inFlow and checking that its PO number and customer match the job.",
    inputSchema: { type: "object", properties: { job_id: { type: "string" }, so_number: { type: "string", description: "Exactly as shown in inFlow, for example SO-001234" }, already_existed: { type: "boolean", description: "True if the PO was already in inFlow and nothing was imported" } }, required: ["job_id", "so_number"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "report_import_problem", title: "Report Import Problem",
    description: "Tell NakedOrders the import could not be finished or something didn't match. Say plainly whether Import was already clicked in inFlow.",
    inputSchema: { type: "object", properties: { job_id: { type: "string" }, message: { type: "string", description: "One or two short sentences" } }, required: ["job_id", "message"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: "create_po_upload", title: "Send PO PDF",
    description: "Get a one-time link for sending customer purchase order PDFs to NakedOrders. Give one file name per PDF. Then upload each original file, unchanged, to its own link with an HTTP PUT. Each PDF becomes a draft order for a person to review.",
    inputSchema: { type: "object", properties: { file_names: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 10 } }, required: ["file_names"], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  },
];
class Refused extends Error {}
type Job = { id: string; order_key: string; po: string; customer: string; filename: string; csv: string; expected: Record<string, unknown>; status: string; so: string; message: string };
async function findJob(id: unknown): Promise<Job> {
  const s = T(id);
  if (!UUID.test(s)) throw new Refused("That job_id isn't valid. Use the job_id from the webhook.");
  const r = await db.from("import_jobs").select("*").eq("id", s).maybeSingle();
  if (r.error) throw new Error(r.error.message);
  if (!r.data) throw new Refused("No import has that job_id. Don't import anything.");
  return r.data as Job;
}
async function orderRow(job: Job) {
  // the order record carries the job id, so it is found even if its PO # was edited meanwhile
  const r = must(await db.from("sheet_rows").select("row_no,cells").eq("book", "legend").eq("tab", "NakedOrders Log").like("cells->>16", `%${job.id}%`).order("row_no", { ascending: false }).limit(1)) as { row_no: number; cells: string[] }[];
  return r[0] || null;
}

const run: Record<string, (a: Record<string, unknown>) => Promise<Record<string, unknown>>> = {
  async get_import_job(a) {
    if (T(a.job_id).toLowerCase() === "test") return { ok: true, message: "Connected to NakedOrders. This was only a test: don't open inFlow and don't import anything." };
    const job = await findJob(a.job_id);
    if (job.status === "done") return { status: "done", so_number: job.so, message: "This order already has its SO number. Don't import it." };
    if (job.status === "error") return { status: "stopped", message: "This import was stopped. Don't import it." };
    const token = newToken();
    must(await db.from("upload_links").insert({ token_hash: await sha(token), name: "job:" + job.id, expires_at: new Date(Date.now() + 60 * 60000).toISOString() }).select("name"));
    await db.from("import_jobs").update({ status: "working", updated_at: now() }).eq("id", job.id).in("status", ["queued", "working"]);
    return { status: "ready", job_id: job.id, customer: job.customer, po_number: job.po, expected: job.expected, csv_file_name: job.filename, csv_url: `${BASE}/file/${token}`,
      first: `Search inFlow sales orders for PO number ${job.po}. If it's already there for ${job.customer}, don't import: return that SO number with already_existed set to true.` };
  },
  async report_so_number(a) {
    const job = await findJob(a.job_id);
    const so = T(a.so_number).toUpperCase();
    if (!/^SO-\d{6}$/.test(so)) throw new Refused("The SO number must look like SO-001234. Copy it exactly from inFlow.");
    if (job.status === "done") {
      if (job.so === so) return { ok: true, message: "Already recorded." };
      throw new Refused(`This order was already recorded as ${job.so}. Nothing was changed.`);
    }
    const others = must(await db.from("sheet_rows").select("cells").eq("book", "legend").eq("tab", "NakedOrders Log").eq("cells->>4", so)) as { cells: string[] }[];
    const clash = others.find((r) => !/removed from recent/i.test(T(r.cells[1])) && !T(r.cells[16]).includes(job.id));
    if (clash) throw new Refused(`${so} already belongs to PO ${T(clash.cells[3])} in NakedOrders. Open the order in inFlow and check its PO number is ${job.po}.`);
    const row = await orderRow(job);
    if (row) {
      const cells = [...row.cells];
      if (T(cells[4]) && T(cells[4]).toUpperCase() !== so) throw new Refused(`Someone already entered ${T(cells[4])} for this order. Nothing was changed.`);
      cells[4] = so;
      try { cells[16] = JSON.stringify({ ...JSON.parse(cells[16]), dwsSO: so, soLocked: true }); } catch { /* the SO # column still has it */ }
      must(await db.from("sheet_rows").update({ cells, updated_at: now() }).eq("book", "legend").eq("tab", "NakedOrders Log").eq("row_no", row.row_no).select("row_no"));
    }
    must(await db.from("import_jobs").update({ status: "done", so, message: a.already_existed ? "Already in inFlow" : "", updated_at: now() }).eq("id", job.id).select("id"));
    return { ok: true, message: `${so} is now on PO ${job.po} in NakedOrders.` };
  },
  async report_import_problem(a) {
    const job = await findJob(a.job_id);
    if (job.status === "done") return { ok: true, message: `This order already has ${job.so}.` };
    must(await db.from("import_jobs").update({ status: "error", message: T(a.message).slice(0, 300) || "Grok Bot couldn't finish", updated_at: now() }).eq("id", job.id).select("id"));
    return { ok: true, message: "Recorded. Stop here; a person will check it." };
  },
  async create_po_upload(a) {
    const names = (Array.isArray(a.file_names) ? a.file_names : []).map((n) => T(n).replace(/[\\/\u0000-\u001f]/g, " ").slice(0, 120)).filter(Boolean).slice(0, 10);
    if (!names.length) throw new Refused("Give the file name of each PDF.");
    const waiting = await db.from("incoming_pos").select("id", { count: "exact", head: true }).in("status", ["new", "reading", "review"]);
    if ((waiting.count || 0) + names.length > 60) throw new Refused("Too many POs are waiting for review in NakedOrders. Try again after some are reviewed.");
    await db.from("upload_links").delete().lt("expires_at", new Date(Date.now() - 864e5).toISOString());
    const uploads = [];
    for (const name of names) {
      const token = newToken();
      must(await db.from("upload_links").insert({ token_hash: await sha(token), name: "po:" + name, expires_at: new Date(Date.now() + 20 * 60000).toISOString() }).select("name"));
      const url = `${BASE}/upload/${token}`;
      uploads.push({ file_name: name, upload_url: url, command: `curl -sS -X PUT -H "Content-Type: application/pdf" --data-binary @"<path to ${name.replace(/["`$\\]/g, "")}>" "${url}"` });
    }
    return { uploads, note: "Each link works once and expires in 20 minutes. PDF only, up to 10 MB." };
  },
};

/* ---------- one-time links ---------- */
async function link(token: string, kind: "job:" | "po:") {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data } = await db.from("upload_links").select("*").eq("token_hash", await sha(token)).maybeSingle();
  return data && data.name.startsWith(kind) && new Date(data.expires_at) > new Date() ? data : null;
}
async function giveFile(token: string) {
  const l = await link(token, "job:");
  const job = l && ((await db.from("import_jobs").select("*").eq("id", l.name.slice(4)).maybeSingle()).data as Job | null);
  if (!job || !["queued", "working"].includes(job.status)) return json({ error: "This link has expired" }, 404);
  return new Response(job.csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${job.filename.replace(/[^\w. -]/g, "_")}"`, "Cache-Control": "no-store" } });
}
async function takeFile(token: string, req: Request) {
  const l = await link(token, "po:");
  if (!l || l.used_at) return json({ error: "This link has expired or was already used. Ask for a new one" }, 404);
  if (Number(req.headers.get("content-length") || 0) > 10485760) return json({ error: "The PDF is over 10 MB" }, 413);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length > 10485760) return json({ error: "The PDF is over 10 MB" }, 413);
  if (!new TextDecoder("latin1").decode(bytes.slice(0, 1024)).includes("%PDF-")) return json({ error: "That isn't a PDF. Send the original file as the request body" }, 415);
  const claim = must(await db.from("upload_links").update({ used_at: now() }).eq("token_hash", l.token_hash).is("used_at", null).select("name")) as unknown[];
  if (!claim.length) return json({ error: "This link was already used" }, 409);
  const id = crypto.randomUUID(), path = `incoming/${id}.pdf`, name = l.name.slice(3);
  const up = await db.storage.from("pdfs").upload(path, bytes, { contentType: "application/pdf" });
  if (up.error) { await db.from("upload_links").update({ used_at: null }).eq("token_hash", l.token_hash); throw new Error(up.error.message); }
  must(await db.from("incoming_pos").insert({ id, name, path }).select("id"));
  return json({ ok: true, message: `${name} was received. It will show in Orders for review.` });
}

/* ---------- MCP ---------- */
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
async function answer(m: Rpc) {
  if (!m || typeof m !== "object" || typeof m.method !== "string") return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } };
  if (m.id === undefined || m.id === null) return null; // a notification
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id: m.id, result });
  switch (m.method) {
    case "initialize": {
      const want = T(m.params?.protocolVersion);
      return ok({ protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[1], capabilities: { tools: { listChanged: false } }, serverInfo: { name: "NakedOrders", version: "1.0.0" },
        instructions: "NakedOrders is Naked & Saucy's order app. Use it to run one inFlow import when its webhook asks, return the SO number, and send in customer PO PDFs." });
    }
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      const name = T(m.params?.name);
      if (!Object.hasOwn(run, name)) return { jsonrpc: "2.0", id: m.id, error: { code: -32602, message: "Unknown tool" } };
      try {
        const out = await run[name]((m.params?.arguments || {}) as Record<string, unknown>);
        return ok({ content: [{ type: "text", text: JSON.stringify(out) }] });
      } catch (e) {
        if (!(e instanceof Refused)) console.error(name, e);
        return ok({ isError: true, content: [{ type: "text", text: e instanceof Refused ? e.message : "NakedOrders had a problem. Try once more, then stop and tell the user." }] });
      }
    }
    default: return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } };
  }
}

Deno.serve(async (req) => {
  const path = new URL(req.url).pathname.replace(/^.*?\/grok(?=\/|$)/, "").replace(/\/+$/, "");
  try {
    let m;
    if ((m = /^\/file\/([^/]+)$/.exec(path))) return req.method === "GET" ? await giveFile(m[1]) : json({ error: "method" }, 405);
    if ((m = /^\/upload\/([^/]+)$/.exec(path))) return req.method === "PUT" || req.method === "POST" ? await takeFile(m[1], req) : json({ error: "method" }, 405);
    if (path && path !== "/mcp") return json({ error: "not_found" }, 404);
    // 403, not 401: a 401 makes Grok look for a sign-in page this connector doesn't have
    if (!(await allowed(req))) return json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Wrong or missing key. Copy the X-NakedOrders-Key header again from NakedOrders Settings" } }, 403);
    if (req.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
    const body = await req.json().catch(() => null);
    if (body === null) return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Invalid JSON" } }, 400);
    await setSecret("grok_seen", now()).catch(console.error);
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.slice(0, 20).map(answer))).filter(Boolean);
      return out.length ? json(out) : new Response(null, { status: 202 });
    }
    const out = await answer(body);
    return out ? json(out) : new Response(null, { status: 202 });
  } catch (e) {
    console.error(e);
    return json({ error: "server" }, 500);
  }
});
