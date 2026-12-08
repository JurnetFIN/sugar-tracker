export function testAuthEnabled() {
  return process.env.NODE_ENV !== "production" && !process.env.VERCEL && process.env.E2E_AUTH === "true"
    && !!process.env.E2E_SECRET && process.env.E2E_SECRET.length >= 32;
}
