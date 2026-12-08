import type { Metadata } from "next";
import fi from "@/frontend/locales/fi.json";
import { tokens } from "@/themes/tokens";
import "@/themes/app.css";
export const metadata: Metadata = { title: fi.app.name, description: fi.app.purpose, robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="fi" style={Object.fromEntries(Object.entries(tokens).map(([name, value]) => [`--${name}`, value]))}><body>{children}</body></html>;
}
