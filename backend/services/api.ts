import { ZodError } from "zod";
import type { Database } from "../database/client";
import { DiaryRepository } from "../repositories/diary";
import { nutritionProvider, FineliError, type ProductProvider } from "../integrations/products";
import { activityTypes } from "../integrations/activities";
import { aggregate } from "../calculations/statistics";
import { activitySchema, dateSchema, deleteAccountSchema, foodCreateSchema, foodUpdateSchema, idSchema, preferencesSchema } from "../validation/schemas";
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store", "Vary": "Cookie" } });
}
export function assertSameOrigin(request: Request) {
  const expected = new URL(process.env.NEXTAUTH_URL || request.url).origin;
  if (request.headers.get("origin") !== expected) throw new ApiError(403, "ORIGIN_REJECTED", "Reload this page and try again.");
}
export async function readJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new ApiError(415, "CONTENT_TYPE", "Send application/json.");
  if (Number(request.headers.get("content-length") || 0) > 16384) throw new ApiError(413, "BODY_TOO_LARGE", "Request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "INVALID_JSON", "A JSON body is required.");
  const chunks: Uint8Array[] = []; let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      length += value.length;
      if (length > 16384) { await reader.cancel(); throw new ApiError(413, "BODY_TOO_LARGE", "Request is too large."); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new ApiError(400, "INVALID_JSON", "Enter valid JSON."); }
}
export function dateRange(url: URL) {
  const today = new Date(); const start = new Date(today); start.setUTCDate(start.getUTCDate() - 29);
  const from = dateSchema.parse(url.searchParams.get("from") || start.toISOString().slice(0, 10));
  const to = dateSchema.parse(url.searchParams.get("to") || today.toISOString().slice(0, 10));
  const length = (+new Date(to) - +new Date(from)) / 86400000;
  if (length < 0 || length > 366) throw new ApiError(400, "DATE_RANGE", "Choose a range of at most 367 days, with start before end.");
  return { from, to };
}
export async function handleApi(request: Request, dependencies: { userId: string | null; database: () => Promise<Database>; products?: ProductProvider }) {
  try {
    if (!dependencies.userId) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
    const url = new URL(request.url);
    const parts = url.pathname.split("/").filter(Boolean).slice(1);
    const [resource, rawId] = parts;
    if (parts.length > 2) throw new ApiError(404, "NOT_FOUND", "Resource not found.");
    const method = request.method;
    if (!["GET", "POST", "PATCH", "DELETE"].includes(method)) throw new ApiError(405, "METHOD_NOT_ALLOWED", "Method not allowed.");
    if (method !== "GET") assertSameOrigin(request);
    if (resource === "activity-types" && !rawId && method === "GET") return json({ data: activityTypes });
    const repository = new DiaryRepository(await dependencies.database(), dependencies.userId);
    const id = rawId ? idSchema.parse(rawId) : undefined;
    if (resource === "foods") {
      if (method === "GET" && !id) { const { from, to } = dateRange(url); return json({ data: await repository.foods(from, to) }); }
      if (method === "POST" && !id) {
        const input = foodCreateSchema.parse(await readJson(request));
        const product = await (dependencies.products || nutritionProvider).get(input.productId, request.signal);
        if (!product) throw new ApiError(404, "PRODUCT_NOT_FOUND", "Choose a product from the current catalogue.");
        if (product.unit !== input.unit) throw new ApiError(400, "UNIT_MISMATCH", "Quantity unit must match the label basis.");
        return json({ data: await repository.createFood(product, input.quantity, input.date) }, 201);
      }
      if (method === "PATCH" && id) {
        const entry = await repository.updateFood(id, foodUpdateSchema.parse(await readJson(request)));
        if (!entry) throw new ApiError(404, "NOT_FOUND", "Entry not found.");
        return json({ data: entry });
      }
      if (method === "DELETE" && id) {
        if (!await repository.deleteFood(id)) throw new ApiError(404, "NOT_FOUND", "Entry not found.");
        return json({ data: { deleted: true } });
      }
    }
    if (resource === "activities") {
      if (method === "GET" && !id) { const { from, to } = dateRange(url); return json({ data: await repository.activities(from, to) }); }
      if ((method === "POST" && !id) || (method === "PATCH" && id)) {
        const input = activitySchema.parse(await readJson(request));
        const definition = activityTypes.find(t => t.code === input.activityCode);
        if (!definition) throw new ApiError(400, "ACTIVITY_TYPE", "Choose a supported activity type.");
        const entry = await repository.saveActivity(input, definition, id);
        if (!entry) throw new ApiError(404, "NOT_FOUND", "Entry not found.");
        return json({ data: entry }, id ? 200 : 201);
      }
      if (method === "DELETE" && id) {
        if (!await repository.deleteActivity(id)) throw new ApiError(404, "NOT_FOUND", "Entry not found.");
        return json({ data: { deleted: true } });
      }
    }
    if (resource === "statistics" && !id && method === "GET") {
      const { from, to } = dateRange(url);
      const [foods, activities] = await Promise.all([repository.foods(from, to), repository.activities(from, to)]);
      return json({ data: aggregate(foods, activities, from, to) });
    }
    if (resource === "preferences" && !id) {
      if (method === "GET") return json({ data: await repository.preferences() });
      if (method === "PATCH") return json({ data: await repository.savePreferences(preferencesSchema.parse(await readJson(request))) });
    }
    if (resource === "account" && !id && method === "DELETE") {
      deleteAccountSchema.parse(await readJson(request)); await repository.deleteAccount();
      return json({ data: { deleted: true } });
    }
    throw new ApiError(404, "NOT_FOUND", "Resource or method not found.");
  } catch (error) {
    if (error instanceof FineliError) return json({ error: { code: error.code, ...error.details } }, error.status);
    if (error instanceof ApiError) return json({ error: { code: error.code, message: error.message } }, error.status);
    if (error instanceof ZodError) return json({ error: { code: "VALIDATION", message: "Check the submitted fields.",
      fields: error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message })) } }, 400);
    // Never log queries, connection strings, request bodies, OAuth tokens, or user details.
    console.error("Application request failed");
    return json({ error: { code: "INTERNAL_ERROR", message: "The request could not be completed. Try again shortly." } }, 500);
  }
}
