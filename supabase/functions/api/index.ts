// Server side of the NakedOrders web app: PO reading (Claude), outgoing email (her Apps Script) and private settings.
// Every request must carry the session of a signed-in app user.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const MODELS = ["claude-haiku-5-5", "claude-sonnet-5-6"];
const SCRIPT_URL = /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+\/|a\/[A-Za-z0-9.-]+\/macros\/|macros\/)s\/[A-Za-z0-9_-]+\/exec$/;
const T = (s: unknown) => String(s ?? "").trim();

async function secret(key: string): Promise<string> {
  const { data, error } = await db.from("secrets").select("value").eq("key", key).maybeSingle();
  if (error) throw error;
  return data?.value ?? "";
}
async function setSecret(key: string, value: string) {
  const r = value ? await db.from("secrets").upsert({ key, value }) : await db.from("secrets").delete().eq("key", key);
  if (r.error) throw r.error;
}
async function scriptSecret() {
  let s = await secret("script_secret");
  if (!s) {
    s = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await db.from("secrets").upsert({ key: "script_secret", value: s }, { onConflict: "key", ignoreDuplicates: true });
    s = await secret("script_secret");
  }
  return s;
}

/* ---------- sheet rows ---------- */
type Row = { row_no: number; cells: string[] };
async function rows(tab: string): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const r = await db.from("sheet_rows").select("row_no,cells").eq("book", "legend").eq("tab", tab).order("row_no").range(from, from + 999);
    if (r.error) throw r.error;
    out.push(...(r.data as Row[]));
    if (r.data.length < 1000) return out;
  }
}
async function writeRow(tab: string, row_no: number, cells: string[]) {
  const r = await db.from("sheet_rows").update({ cells, updated_at: new Date().toISOString() }).eq("book", "legend").eq("tab", tab).eq("row_no", row_no);
  if (r.error) throw r.error;
}
async function append(tab: string, cells: string[]): Promise<number> {
  const r = await db.rpc("sheet_append", { p_book: "legend", p_tab: tab, p_rows: [cells] });
  if (r.error) throw r.error;
  return r.data as number;
}
async function mailSettings() {
  const map: Record<string, string> = {};
  for (const r of await rows("NO Settings")) map[T(r.cells[0])] = T(r.cells[1]);
  const list = (v: string) => v.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
  return {
    test: T(map["Test mode"]).toUpperCase() !== "FALSE",
    testEmail: map["Test email"] || "",
    allowed: list(map["Allowed recipients"] || "").map((s) => s.toLowerCase()),
    senderName: map["Sender name"] || "Naked & Saucy",
  };
}

/* ---------- the app's own NSI copy (SALES NSI itself is written by the email script) ---------- */
type Nsi = { po: string; so: string; customer: string; invDate: string; gross: number; dueDays?: number; dc?: string; market?: string };
const longDate = (iso: string, plus = 0) => {
  const d = new Date(iso + "T12:00:00Z");
  if (isNaN(+d)) return "";
  d.setUTCDate(d.getUTCDate() + plus);
  return d.toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
};
async function logNsi(n: Nsi, test: boolean): Promise<string> {
  const us = n.market === "US";
  const tab = test ? (us ? "NO NSI Test US" : "NO NSI Test") : us ? "NSI US Tracker" : n.market === "COSTCO" ? "Costco 2026" : "NSI Canada Tracker";
  let all = await rows(tab);
  if (!all.length) {
    await append(tab, us
      ? ["PO Number", "Customer", "DC", "Invoice #", "Invoice Date", "Due Date", "Gross (USD)", "Deduction", "Deduction (%)", "Net Paid (USD)", "Paid", "Deposit Date"]
      : ["PO Number", "Invoice #", "Customer", "Invoice Date", "Due Date", "Gross Invoiced", "Deduction", "Deduction (%)", "Net Paid", "Paid", "Deposit Date"]);
    all = await rows(tab);
  }
  const po = T(n.po), so = T(n.so), soCol = us ? 3 : 1, where = test ? " (test tab)" : ` (${tab})`;
  const same = all.slice(1).filter((r) => T(r.cells[0]) === po);
  if (same.some((r) => T(r.cells[soCol]) === so)) return `already had PO ${po} / ${so} (not added again)`;
  const due = longDate(n.invDate, us ? 30 : n.dueDays || 30), gross = String(Number(n.gross) || 0);
  if (n.market === "COSTCO" && same.length) {
    const hit = same.find((r) => !T(r.cells[1]));
    if (!hit) throw new Error(`PO ${po} is already on ${tab} with ${same.map((r) => T(r.cells[1])).join(", ")}, not ${so}. Check the PO`);
    const cells = [...hit.cells];
    [po, so, n.customer, longDate(n.invDate), due, gross].forEach((v, i) => { if (!T(cells[i])) cells[i] = v; });
    if (!T(cells[9])) cells[9] = "N";
    await writeRow(tab, hit.row_no, Array.from(cells, (c) => c ?? ""));
    return `row ${hit.row_no}${where}`;
  }
  const cells = us
    ? [po, n.customer, T(n.dc), so, longDate(n.invDate), due, gross, "", "", "", "N", ""]
    : [po, so, n.customer, longDate(n.invDate), due, gross, "", "", "", "N", ""];
  return `row ${await append(tab, cells)}${where}`;
}

/* ---------- email through the Apps Script ---------- */
async function callScript(body: Record<string, unknown>) {
  const url = await secret("script_url");
  if (!SCRIPT_URL.test(url)) throw new Error("Add your email script link in Settings");
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ...body, secret: await scriptSecret() }), signal: AbortSignal.timeout(120000) });
  } catch {
    throw new Error("The email script didn't answer. Check the Sent folder before sending again");
  }
  const text = await res.text();
  let out: { ok?: boolean; error?: string; status?: string; result?: string; account?: string; version?: string };
  try { out = JSON.parse(text); } catch { throw new Error("The link didn't answer as the email script. Deploy it as a web app with access set to Anyone"); }
  if (!out.ok) throw new Error(out.error || "The email script returned an error");
  return out;
}
async function processMail(id: string) {
  const TAB = "NO Outbox";
  const hit = (await rows(TAB)).find((r) => T(r.cells[0]) === id);
  if (!hit || T(hit.cells[3]) !== "NEW") return;
  const cells = [...hit.cells];
  cells[3] = "WORKING";
  // claim it, so the same job is never sent twice
  const claim = await db.from("sheet_rows").update({ cells }).eq("book", "legend").eq("tab", TAB).eq("row_no", hit.row_no).eq("cells->>3", "NEW").select("row_no");
  if (claim.error || !claim.data.length) return;
  try {
    const cfg = await mailSettings();
    const out = await callScript({ type: "job", cfg, row: hit.cells });
    let status = out.status || "SENT", result = out.result || "";
    const nsiJson = T(hit.cells[13]);
    if (T(hit.cells[2]).toLowerCase() === "email" && nsiJson) {
      if (cfg.test && status === "SENT") {
        try {
          result += " · NSI " + (await logNsi(JSON.parse(nsiJson), true));
          status = "SENT+LOGGED";
        } catch (e) {
          status = "SENT, NSI ERROR";
          result += " · NSI NOT LOGGED: " + (e as Error).message;
        }
      } else if (!cfg.test && status === "SENT+LOGGED") {
        // the script wrote SALES NSI; keep a copy in the app's own tracker
        await logNsi(JSON.parse(nsiJson), false).catch(console.error);
      } else if (!cfg.test && status === "SENT") {
        status = "SENT, NSI ERROR";
        result += " · NSI NOT LOGGED: the email script is out of date. Copy it again from Settings";
      }
    }
    cells[3] = status; cells[4] = new Date().toISOString(); cells[5] = result;
    await writeRow(TAB, hit.row_no, status.startsWith("SENT") ? cells.slice(0, 14) : cells); // the attachment isn't needed once sent
  } catch (e) {
    cells[3] = "ERROR"; cells[4] = new Date().toISOString(); cells[5] = (e as Error).message;
    await writeRow(TAB, hit.row_no, cells);
  }
}

/* ---------- PO reading ---------- */
async function readPo(prompt: string, images: { media_type: string; data: string }[]) {
  const key = await secret("anthropic_key");
  if (!key) return json({ error: "no_key", message: "Add your Claude API key in Settings" }, 400);
  const model = (await secret("model")) || MODELS[0];
  const content = [
    ...images.slice(0, 4).map((i) => ({ type: "image", source: { type: "base64", media_type: i.media_type, data: i.data } })),
    { type: "text", text: prompt },
  ];
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, max_tokens: 16000, messages: [{ role: "user", content }] }),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429 || res.status === 529) return json({ error: "rate_limited" }, 429);
    if (res.status === 413) return json({ error: "prompt_too_large" }, 413);
    return json({ error: "api", message: res.status === 401 ? "Check your Claude API key in Settings" : out?.error?.message || "Claude returned an error" }, 502);
  }
  const text = (out.content || []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
  try {
    return json({ result: JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) });
  } catch {
    return json({ error: "invalid_json" }, 502);
  }
}

/* ---------- Grok Bot ---------- */
const GROK_URL = Deno.env.get("SUPABASE_URL")! + "/functions/v1/grok";
const newKey = () => "no_" + [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");
async function grokKey() {
  let k = await secret("grok_key");
  if (!k) {
    await db.from("secrets").upsert({ key: "grok_key", value: newKey() }, { onConflict: "key", ignoreDuplicates: true });
    k = await secret("grok_key");
  }
  return k;
}
function hookUrl(v: string) {
  let u: URL;
  try { u = new URL(v); } catch { return ""; }
  return u.protocol === "https:" && !u.username && !u.port && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : "";
}
// start the bot's routine; returns what went wrong, or "" when it accepted
async function wakeBot(body: Record<string, unknown>): Promise<string> {
  const url = await secret("grok_hook"), key = await secret("grok_hook_key");
  if (!url || !key) return "Add Grok Bot's webhook in Settings";
  try {
    const r = await fetch(url, { method: "POST", redirect: "manual", headers: { "Content-Type": "application/json", Authorization: "Bearer " + key }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    await r.body?.cancel();
    if (r.ok) return "";
    if (r.status === 401 || r.status === 403) return "Grok Bot didn't accept the webhook key";
    if (r.status === 400) return "Grok Bot's routine is turned off";
    return "Grok Bot's webhook returned an error (" + r.status + ")";
  } catch {
    return "Couldn't reach Grok Bot";
  }
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function startImport(b: Record<string, unknown>) {
  const id = T(b.id), order_key = T(b.key).slice(0, 200), po = T(b.po).slice(0, 80), customer = T(b.customer).slice(0, 120), csv = String(b.csv || "");
  if (!UUID.test(id) || !order_key || !po || !customer || !csv.startsWith("OrderNumber,") || csv.length > 500000) return json({ error: "bad", message: "The order isn't complete" }, 400);
  if (!(await secret("grok_hook")) || !(await secret("grok_hook_key"))) return json({ error: "no_hook", message: "Add Grok Bot's webhook in Settings" }, 400);
  // an import that went quiet no longer blocks a new one
  await db.from("import_jobs").update({ status: "error", message: "Grok Bot didn't answer", updated_at: new Date().toISOString() }).eq("order_key", order_key).in("status", ["queued", "working"]).lt("updated_at", new Date(Date.now() - 45 * 60000).toISOString());
  const ins = await db.from("import_jobs").insert({ id, order_key, po, customer, csv, filename: T(b.filename).slice(0, 120) || "import.csv", expected: b.expected && typeof b.expected === "object" ? b.expected : {} });
  if (ins.error) return json({ error: "busy", message: ins.error.code === "23505" ? "This order is already being imported" : "Couldn't start" }, 409);
  const wrong = await wakeBot({ type: "import_sales_order", job_id: id, customer, po_number: po, message: "Import this order into inFlow and return its SO number. Start with get_import_job." });
  if (wrong) {
    await db.from("import_jobs").update({ status: "error", message: wrong, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "queued");
    return json({ error: "wake", message: wrong }, 502);
  }
  return json({ ok: true });
}

/* ---------- requests ---------- */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: who } = await db.auth.getUser(token);
  if (!who?.user) return json({ error: "auth" }, 401);
  const member = await db.from("app_users").select("user_id").eq("user_id", who.user.id).maybeSingle();
  if (!member.data) return json({ error: "auth" }, 401);
  const body = await req.json().catch(() => ({}));
  try {
    switch (body.action) {
      case "read":
        return await readPo(String(body.prompt || "").slice(0, 120000), Array.isArray(body.images) ? body.images : []);
      case "mail": {
        // answer right away; the send carries on even if the page is closed
        (globalThis as unknown as { EdgeRuntime: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime.waitUntil(processMail(T(body.id)).catch(console.error));
        return json({ ok: true });
      }
      case "settings": {
        const key = await secret("anthropic_key");
        return json({ keyEnd: key ? key.slice(-4) : "", model: (await secret("model")) || MODELS[0], scriptUrl: await secret("script_url") });
      }
      case "save": {
        if (typeof body.apiKey === "string") await setSecret("anthropic_key", body.apiKey.trim().slice(0, 300));
        if (MODELS.includes(body.model)) await setSecret("model", body.model);
        if (typeof body.scriptUrl === "string") {
          const url = body.scriptUrl.trim();
          if (url && !SCRIPT_URL.test(url)) return json({ error: "bad_url", message: "That isn't an Apps Script web app link" }, 400);
          await setSecret("script_url", url);
        }
        return json({ ok: true });
      }
      case "script_secret":
        return json({ secret: await scriptSecret() });
      case "script_test": {
        const out = await callScript({ type: "ping" });
        const hit = (await rows("NO Settings")).find((r) => T(r.cells[0]) === "Script version");
        if (hit && out.version) await writeRow("NO Settings", hit.row_no, ["Script version", out.version, T(hit.cells[2])]);
        return json({ ok: true, account: out.account, version: out.version });
      }
      case "key_test": {
        const key = await secret("anthropic_key");
        if (!key) return json({ error: "no_key", message: "Save a key first" }, 400);
        const model = (await secret("model")) || MODELS[0];
        const res = await fetch("https://api.anthropic.com/v1/models/" + model, { headers: { "x-api-key": key, "anthropic-version": "2023-06-01" } });
        return res.ok ? json({ ok: true }) : json({ error: "api", message: res.status === 401 ? "Key not accepted" : "Couldn't reach Claude" }, 400);
      }
      case "grok_settings":
        return json({ url: GROK_URL, key: await grokKey(), seen: await secret("grok_seen"), hook: await secret("grok_hook"), hookKeyEnd: (await secret("grok_hook_key")).slice(-4) });
      case "grok_new_key": {
        await setSecret("grok_key", newKey());
        await setSecret("grok_seen", "");
        return json({ key: await grokKey() });
      }
      case "grok_save": {
        const raw = T(body.hook), url = raw ? hookUrl(raw) : "";
        if (raw && !url) return json({ error: "bad_url", message: "That isn't a webhook link" }, 400);
        const key = T(body.hookKey).replace(/^(Authorization:\s*)?Bearer\s+/i, "").slice(0, 400);
        // a key is only ever sent to the link it was saved with
        if (url !== (await secret("grok_hook")) && !key && url) return json({ error: "need_key", message: "Paste the webhook key too" }, 400);
        await setSecret("grok_hook", url);
        if (!url) await setSecret("grok_hook_key", ""); else if (key) await setSecret("grok_hook_key", key);
        return json({ ok: true });
      }
      case "grok_test": {
        const wrong = await wakeBot({ type: "test", job_id: "test", message: "Connection test from NakedOrders. Call get_import_job with job_id \"test\", then stop. Don't open inFlow." });
        return wrong ? json({ error: "wake", message: wrong }, 502) : json({ ok: true });
      }
      case "generate_so":
        return await startImport(body);
      case "stop_so": {
        const r = await db.from("import_jobs").update({ status: "error", message: "Stopped", updated_at: new Date().toISOString() }).eq("id", T(body.id)).in("status", ["queued", "working"]);
        if (r.error) throw r.error;
        return json({ ok: true });
      }
      default:
        return json({ error: "action" }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: "server", message: (e as Error).message }, 500);
  }
});
