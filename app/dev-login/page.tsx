import { notFound } from "next/navigation";
import { testAuthEnabled } from "@/backend/auth/test-mode";
import Shell from "@/frontend/Shell";
export const dynamic = "force-dynamic";
export default function Page() { if (!testAuthEnabled()) notFound(); return <Shell />; }
