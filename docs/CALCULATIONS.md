# Calculation methodology and references

Pure implementations: `backend/calculations/index.ts`; aggregation: `backend/calculations/statistics.ts`. Shared executable examples: `tests/fixtures/core-cases.ts`.

| Quantity | Formula | Interpretation |
| --- | --- | --- |
| Consumed sugars, g | `sugarPer100 × quantity / 100` | Total label sugars for a compatible mass/volume portion |
| Sugar-derived energy, kcal | `consumedSugars × 4` | Energy attributed to those sugars, not total food energy |
| Total product energy, kcal | `energyPer100 × quantity / 100` | Separately reported label energy |
| Estimated activity energy, kcal | `MET × weightKg × minutes / 60` | Total estimated expenditure during the activity, including rest |
| Additional expenditure above rest, kcal | `(MET − 1) × weightKg × minutes / 60` | Supported and tested as an optional calculation; not displayed in MVP |
| Teaspoons | `consumedSugars / 4` | Visualization convention of 4 g per teaspoon, not a measured spoon volume |

`quantity` must use the same unit as the label basis: g for per 100 g, ml for per 100 ml. No density is assumed. Missing inputs propagate null after validating supplied quantities/units. Zero-valued nutrition is valid; zero consumption/duration is rejected. NaN, infinity, negative values and excessive engineering bounds are rejected. Intermediate values remain unrounded; display uses at most one decimal place.

Example with fictional values: 150 g at 10 g sugars/100 g and 200 kcal/100 g yields 15 g sugars, 60 kcal from those sugars, 300 kcal product energy and 3.75 teaspoon equivalents. A MET 4 activity for 30 minutes at 60 kg yields 120 estimated total kcal, or 90 additional kcal above rest. These quantities are not subtracted from one another.

## MET catalogue

Source: **2024 Adult Compendium of Physical Activities**. The app uses a small fixed subset with source codes and links, not an algorithm that invents MET values from perceived intensity.

| Code | UI activity description | MET | Source |
| --- | --- | --- | --- |
| 01015 | Cycling, self-selected easy pace | 4.3 | [Bicycling](https://pacompendium.com/bicycling/) |
| 01016 | Cycling, self-selected moderate pace | 7.0 | [Bicycling](https://pacompendium.com/bicycling/) |
| 01017 | Cycling, self-selected vigorous pace | 9.0 | [Bicycling](https://pacompendium.com/bicycling/) |
| 17080 | Hiking, cross country | 6.0 | [Walking](https://pacompendium.com/walking/) |
| 17085 | Bird watching, walking and stopping | 2.5 | [Walking](https://pacompendium.com/walking/) |
| 17105 | Pushing a wheelchair, non-occupational | 3.8 | [Walking](https://pacompendium.com/walking/) |

Values/codes checked against those official tables on 2026-11-29. Short UI descriptions are normalized to English app terminology. Perceived intensity is an optional personal note; selecting another published activity type changes MET. A saved activity retains its MET snapshot unless its type changes. Body-weight changes in settings do not rewrite historical estimates.

The requested `MET × kg × hours` expression is an approximation using the conventional roughly 1 kcal/kg/hour baseline. It is not an individualized physiological measurement. Fitness, age, composition, movement efficiency, environment and actual effort can change expenditure. Adult catalogue values may not suit children, older adults or clinical populations. Weight is optional, and missing weight produces unknown energy while retaining recorded minutes. No clinical interpretation or exercise prescription is provided.

## Label sugars and WHO free sugars

Reference: [WHO, Guideline: Sugars intake for adults and children (2015)](https://www.who.int/publications/i/item/9789241549028). Nutrition labels report total sugars; free sugars are a distinct concept addressed in the WHO guideline. This app has no valid conversion from label totals to free sugars. It therefore provides no WHO threshold score, dietary adequacy assessment, inferred free-sugar quantity, or claim that recorded intake captures complete intake.

## Aggregation

Known values sum independently per calendar day. Missing-field counts accompany those subtotals. Wholly unknown or unrecorded sugar/energy remains null, while zero means known zero. Activity duration counts recorded minutes and may be zero on a day with no activity records. Weeks start Monday and include only selected days; no extrapolation fills partial weeks. Product contributors group by saved source and product ID. Historical names are snapshots, so changing catalogue names will not rewrite saved rows.

These calculations follow the explicit implementation request. Their consistency with the unavailable proposal PDF remains to be verified.
