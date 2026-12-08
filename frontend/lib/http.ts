import messages from "../locales/fi.json";
export class RequestError extends Error { constructor(public code: string, public status = 0) { super(code); } }
export async function api<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, { method, signal, cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (error) { if (signal?.aborted) throw error; throw new RequestError("NETWORK"); }
  let result;
  try { result = await response.json(); } catch { throw new RequestError("INTERNAL_ERROR", response.status); }
  if (!response.ok) throw new RequestError(result.error?.code || "INTERNAL_ERROR", response.status);
  return result.data as T;
}
export function errorKey(error: unknown): string {
  const code = error instanceof RequestError ? error.code : "NETWORK";
  return `errors.${code in messages.errors ? code : "INTERNAL_ERROR"}`;
}
export function today(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function daysAgo(days: number): string {
  const date = new Date(`${today()}T12:00:00`); date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
