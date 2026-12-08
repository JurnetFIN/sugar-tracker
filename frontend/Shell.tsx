import { testAuthEnabled } from "@/backend/auth/test-mode";
import { skaupatConfig } from "@/backend/integrations/skaupat/config";
import VueMount from "./VueMount";
/** Next.js owns HTTP/authentication; all application views mount inside Vue. */
export default function Shell() {
  const config = {
    defaultStoreId: skaupatConfig.defaultStoreId,
    testAuth: testAuthEnabled(),
    oauthConfigured: [process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.NEXTAUTH_SECRET]
      .every(value => !!value && !value.startsWith("REPLACE")) && (process.env.NEXTAUTH_SECRET?.length ?? 0) >= 32,
  };
  return <VueMount config={config} />;
}
