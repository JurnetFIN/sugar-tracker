export interface Session { user?: { id: string; name?: string | null } }
export async function loadSession(): Promise<Session | null> {
  const response = await fetch("/api/auth/session", { cache: "no-store" });
  if (!response.ok) throw new Error("SESSION_UNAVAILABLE");
  const session = await response.json() as Session;
  return session.user ? session : null;
}
export async function authAction(action: "signin/google" | "signout", callbackUrl = "/") {
  const csrf = await fetch("/api/auth/csrf", { cache: "no-store" }).then(r => r.json());
  const form = document.createElement("form"); form.method = "POST"; form.action = `/api/auth/${action}`;
  for (const [name, value] of Object.entries({ csrfToken: csrf.csrfToken as string, callbackUrl })) {
    const input = document.createElement("input"); input.type = "hidden"; input.name = name; input.value = value; form.append(input);
  }
  document.body.append(form); form.submit();
}
