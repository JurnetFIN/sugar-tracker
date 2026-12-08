# Planned academic evaluation

No participant recruitment, usability sessions, feedback, live product audit or performance study has been conducted. The following protocols are plans for evaluation after installation and release checks succeed.

## Small usability evaluation

Recruit 3–5 consenting adults with varied familiarity with food labels. Participation is voluntary, with no collection of medical information or real Google passwords. Use fictional diary data and a controlled test environment. Explain that this is a teaching prototype and not medical advice. Obtain institutional approval/consent if required by the course and university.

Tasks: sign in; locate a bilingual product example; add a 150 g portion on another date; correct and remove it; record an activity without weight; add optional weight; find daily vs weekly totals; compare g- and ml-based products; remove weight; explain how to delete an account. Use a disposable account for destructive tasks.

Record completion success, time on task, validation errors, assistance requests and perceived ease on a simple 1–5 scale. Ask participants to explain the difference between missing and zero nutrition, total and free sugars, product energy and activity estimates, and g vs ml. Observe mobile and keyboard navigation. Do not infer health knowledge or diagnose dietary behaviour.

Store anonymized observations with participant codes, separate from contact/consent information. Specify a short retention period before recruitment. Report the actual sample and methods, descriptive outcomes and limitations; do not generalize a small convenience sample. Prioritize critical misunderstandings over decorative preferences. Fix the highest-impact problems and rerun only affected tasks.

## Product-data quality evaluation

Begin only after obtaining an approved live API and permission for the sample. Select a documented, reproducible sample of approximately 20–30 products spanning dairy, cereal, bread and drinks, with both mass/volume bases and incomplete labels. Record sampling method, retrieval date, API contract/version and permitted source reference. Avoid storing restricted raw payloads in public Git.

Compare ID/name, label unit basis, sugars per 100, energy unit/value and missingness against the manufacturer's current label or another authorized primary reference. Independently check a subset twice to catch transcription errors. Do not assume absent values are zero, assume every food is per 100 g, or convert kJ to kcal without an explicit documented mapping.

Measure valid-field completeness, exact/unit-normalized agreement, absolute nutrient differences, unit-basis mismatches, stale/duplicate identifiers, search relevance, timeout/error rate and response latency. Publish denominators, exclusions and missing counts. Establish acceptance criteria before inspecting results: zero silent basis conversions, explicit source/missingness, rejected malformed data, and no unlabelled fallback. Numerical tolerance should reflect documented label rounding, not be selected after seeing outcomes.

## Calculation and reproducibility evaluation

Use hand-calculated fictional cases for each formula and edge condition. Preserve dependency lockfile, Node version, migration revision and exact test command/output. Compare chart tooltips/tables with API values. Exercise partial weeks, midnight/timezone defaults, null values, zeros, repeated products and snapshot changes. Use separate real-server smoke tests for TLS/permissions/pooling because embedded PostgreSQL tests cannot establish deployment behaviour.

The 37 executed core tests are software checks, not a data-quality finding or a usability study. Remaining evaluations must be reported as planned until completed.
