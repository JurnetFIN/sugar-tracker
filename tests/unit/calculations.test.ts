import { test } from "vitest";
import { coreCases } from "../fixtures/core-cases";
for (const [name, run] of coreCases) test(name, run);
