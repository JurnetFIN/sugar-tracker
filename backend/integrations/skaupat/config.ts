export const skaupatConfig = {
  baseUrl: "https://api.s-kaupat.fi/",
  operationName: "RemoteFilteredProducts",
  // This public request context was verified by the user's successful header comparison.
  requestOrigin: "https://www.s-kaupat.fi",
  clientName: "skaupat-web",
  clientVersion: process.env.SKAUPAT_CLIENT_VERSION || "production-2162bd40258aab9f9a3a07e4446255759a43566e",
  // Public persisted operation supplied with the observed S-kaupat request; not an API key.
  queryHash: process.env.SKAUPAT_QUERY_HASH || "85a4eed2f0a1e3269ac49b94276ca952922568369d85ddd5dcee34481e4c0f91",
  defaultStoreId: process.env.SKAUPAT_STORE_ID || "513971200",
  defaultLimit: 24,
  maxLimit: 100,
  timeoutMs: 10000,
  cacheMs: 60000,
  maxCacheEntries: 100,
};
