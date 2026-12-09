import { nutritionProvider, FineliError } from "@/backend/integrations/products";
export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const headers = { "Cache-Control": "no-store" };
  if (!/^fineli:[1-9]\d{0,8}$/.test(id)) return Response.json({ error: { code: "VALIDATION" } }, { status: 400, headers });
  try {
    const product = await nutritionProvider.get(id, request.signal);
    return product ? Response.json({ data: product }, { headers })
      : Response.json({ error: { code: "PRODUCT_NOT_FOUND" } }, { status: 404, headers });
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const failure = error instanceof FineliError ? error : new FineliError("FINELI_UPSTREAM");
    return Response.json({ error: { code: failure.code, ...failure.details } }, { status: failure.status, headers });
  }
}
