import { randomBytes, timingSafeEqual } from "node:crypto";
import { testAuthEnabled } from "@/backend/auth/test-mode";
import { database } from "@/backend/database/client";
import { assertSameOrigin, json } from "@/backend/services/api";
export const runtime = "nodejs";
// Compiled production deployments always return 404, even if E2E_AUTH is misconfigured.
export async function POST(request: Request) {
  if (!testAuthEnabled()) return json({ error: { code: "NOT_FOUND", message: "Not found" } }, 404);
  try { assertSameOrigin(request); } catch { return json({ error: { code: "FORBIDDEN", message: "Origin rejected" } }, 403); }
  const supplied = Buffer.from(request.headers.get("x-test-secret") || "");
  const expected = Buffer.from(process.env.E2E_SECRET!);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
    return json({ error: { code: "FORBIDDEN", message: "Test secret required" } }, 403);
  const db = await database();
  const id = "11111111-1111-4111-8111-111111111111";
  await db.query("INSERT INTO users(id,name,email) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING", [id, "Local test user", "test@example.invalid"]);
  const token = randomBytes(32).toString("hex");
  await db.query("INSERT INTO sessions(session_token,user_id,expires) VALUES($1,$2,$3)", [token, id, new Date(Date.now() + 3600000)]);
  const response = json({ data: { signedIn: true } });
  response.headers.set("Set-Cookie", `next-auth.session-token=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600`);
  return response;
}
