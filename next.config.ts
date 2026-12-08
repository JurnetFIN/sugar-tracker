import type { NextConfig } from "next";
import path from "node:path";
const root = process.cwd();
if (process.env.PGLITE_PATH) process.env.PGLITE_PATH = path.resolve(root, process.env.PGLITE_PATH);
const nextConfig: NextConfig = {
  outputFileTracingRoot: root,
  turbopack: { root },
  serverExternalPackages: ["pg", "@electric-sql/pglite"],
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com" },
    ] }];
  },
};
export default nextConfig;
