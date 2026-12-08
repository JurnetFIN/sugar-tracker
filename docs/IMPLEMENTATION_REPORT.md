# Current implementation report

The catalog now uses S-kaupat instead of K-Ruoka. The user supplied the successful persisted GraphQL request and real product response. [PRODUCT_DATA.md](PRODUCT_DATA.md) documents the current transport, mapping, price handling and provider limitations; [TESTING.md](TESTING.md) records the current verification results.

The earlier Finnish report [Vue-käyttöliittymä ja K-Ruoka-tuotehaku](PRODUCT_SEARCH_IMPLEMENTATION.fi.md) is historical. Its UI migration and tooling assessment still apply, but its provider paths and live-response status have been superseded.

The original React UI has been replaced by Vue views; the existing backend, SQL schema, authentication and calculation functions are retained. Consult [TESTING.md](TESTING.md) for actual final check results rather than historical status claims.
