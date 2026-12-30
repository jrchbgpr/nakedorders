import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const EMAIL = "app@nakedorders.local";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const { passcode } = await req.json().catch(() => ({}));
  if (typeof passcode !== "string" || !passcode || passcode.length > 64) return json({ error: "wrong" }, 401);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const { data: result, error } = await db.rpc("check_passcode", { p: passcode, p_ip: ip });
  if (error) return json({ error: "server" }, 500);
  if (result !== "ok") return json({ error: result }, result === "locked" ? 429 : 401);
  await db.auth.admin.createUser({ email: EMAIL, email_confirm: true }); // no-op once it exists
  const link = await db.auth.admin.generateLink({ type: "magiclink", email: EMAIL });
  if (link.error) return json({ error: "server" }, 500);
  const up = await db.from("app_users").upsert({ user_id: link.data.user.id });
  if (up.error) return json({ error: "server" }, 500);
  return json({ token_hash: link.data.properties.hashed_token });
});
