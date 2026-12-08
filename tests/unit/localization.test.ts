import { describe, expect, it } from "vitest";
import fi from "../../frontend/locales/fi.json"; import en from "../../frontend/locales/en.json";
function keys(value: object, prefix = ""): string[] { return Object.entries(value).flatMap(([key, child]) => typeof child === "object" ? keys(child, `${prefix}${key}.`) : `${prefix}${key}`); }
describe("Translation catalogue", () => { it("provides the same message keys in Finnish and English", () => { expect(keys(fi).sort()).toEqual(keys(en).sort()); }); });
