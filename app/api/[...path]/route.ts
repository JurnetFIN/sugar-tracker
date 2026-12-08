import { getServerSession } from "next-auth";
import { authOptions } from "@/backend/auth/options";
import { database } from "@/backend/database/client";
import { handleApi, json } from "@/backend/services/api";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function route(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    return handleApi(request, { userId: session?.user.id ?? null, database });
  } catch {
    return json({ error: { code: "SESSION_UNAVAILABLE", message: "Session service is unavailable. Try again shortly." } }, 503);
  }
}
export { route as GET, route as POST, route as PATCH, route as DELETE, route as PUT };
