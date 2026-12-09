# Fineli nutrition dataset

Source: Finnish Institute for Health and Welfare (THL), Finnish food composition database Fineli, Release 20.0, published 27 June 2019. Official archive: https://fineli.fi/fineli/content/file/47 (Basic package 1).

License: Creative Commons Attribution 4.0, https://creativecommons.org/licenses/by/4.0/. THL's terms and limitation of liability: https://fineli.fi/fineli/fi/avoin-data . This is an independent application, not a THL service or endorsement.

`foods.json` is a selected, transformed extract from the original official ZIP supplied by the user. It is real composition data, not fictional development data. `metadata` records release/publication/import date, source archive SHA-256, attribution and food count. Import date is not the date when the nutrient values were measured or updated.

Rebuild with Python 3 (standard library only): `python scripts/import_fineli.py docs/Fineli_Rel20.zip`.

The importer reads named CSV columns, Finnish/English names, SUGAR in grams and ENERC in kilojoules. It handles the inspected Windows-1252 text, semicolons, decimal commas and CR CR LF records. Empty values remain null; explicit zero stays zero. It does not infer extra nutrients, scale by edible-portion percentages, or link generic foods to supermarket EANs. Runtime mapping converts kJ to kcal by division by 4.184. The version is deliberately visible because this package is older than the live database.

Default runtime source: `FINELI_MODE=dataset`. `FINELI_MODE=api` selects the implemented public JSON API; current local diagnostics report a Cloudflare challenge for server requests. There is no silent API/dataset fallback or browser-cookie replay.
