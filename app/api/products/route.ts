import { nutritionProvider, FineliError } from "@/backend/integrations/products";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  const headers = { "Cache-Control": "no-store" };
  if (query.length > 100) return Response.json({ error: { code: "VALIDATION" } }, { status: 400, headers });
  try { return Response.json({ data: await nutritionProvider.search(query, request.signal) }, { headers }); }
  catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const failure = error instanceof FineliError ? error : new FineliError("FINELI_UPSTREAM");
    return Response.json({ error: { code: failure.code, ...failure.details } }, { status: failure.status, headers });
  }
}
