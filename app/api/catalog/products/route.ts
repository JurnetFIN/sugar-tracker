import { z } from "zod";
import { skaupatConfig } from "@/backend/integrations/skaupat/config";
import { CatalogError, searchCatalog } from "@/backend/integrations/skaupat/service";
export const runtime = "nodejs";
const schema = z.object({
  q: z.string().trim().min(2).max(100).regex(/[\p{L}\p{N}]/u), storeId: z.string().regex(/^[A-Za-z0-9_-]{1,30}$/),
  language: z.enum(["fi", "en"]), offset: z.coerce.number().int().min(0).max(10000),
  limit: z.coerce.number().int().min(1).max(skaupatConfig.maxLimit),
});
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = schema.safeParse({ q: params.get("q"), storeId: params.get("storeId") || skaupatConfig.defaultStoreId,
    language: params.get("language") || "fi", offset: params.get("offset") || 0,
    limit: params.get("limit") || skaupatConfig.defaultLimit });
  const headers = { "Cache-Control": "no-store" };
  if (!parsed.success) return Response.json({ error: { code: "VALIDATION" } }, { status: 400, headers });
  try {
    const { q, ...input } = parsed.data;
    return Response.json({ data: await searchCatalog({ ...input, query: q }, request.signal) }, { headers });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const failure = error instanceof CatalogError ? error : new CatalogError("UPSTREAM");
    const diagnostic = { code: failure.code, ...failure.details };
    console.warn("S-kaupat search failed", diagnostic);
    return Response.json({ error: diagnostic }, { status: failure.status, headers });
  }
}
