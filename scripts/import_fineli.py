"""Build the server's real Fineli dataset from THL's official Release 20 ZIP (Python standard library only)."""
import csv
import hashlib
import io
import json
import math
from datetime import datetime, timezone
from pathlib import Path
import re
import sys
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
package = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "docs" / "Fineli_Rel20.zip"
destination = root / "data" / "fineli"


def rows(archive, name):
    raw = archive.read(name)
    # The supplied THL package uses single-byte Finnish characters and CR CR LF records.
    text = raw.decode("utf-8-sig") if raw.startswith(b"\xef\xbb\xbf") else raw.decode("cp1252")
    return list(csv.DictReader(io.StringIO(text.replace("\r\r\n", "\n")), delimiter=";"))


def value(raw):
    text = (raw or "").strip()
    if not text:
        return None
    if not re.fullmatch(r"\d+(?:[,.]\d+)?", text):
        raise ValueError(f"Unsupported nutrient value representation: {text!r}")
    result = float(text.replace(",", "."))
    if not math.isfinite(result):
        raise ValueError("Nutrient must be finite")
    return result


with ZipFile(package) as archive:
    units = {row["EUFDNAME"]: row["COMPUNIT"] for row in rows(archive, "component.csv")}
    if units.get("SUGAR") != "G" or units.get("ENERC") != "KJ":
        raise ValueError("Expected SUGAR in g and ENERC in kJ")
    description = archive.read("descript.txt").decode("cp1252")
    if not re.search(r"Release\.\s*20\.0", description):
        raise ValueError("This importer expects the inspected official Release 20.0 package")
    food_rows = rows(archive, "food.csv")
    names = {language: {row["FOODID"]: row["FOODNAME"] for row in rows(archive, f"foodname_{language}.csv")}
             for language in ["FI", "EN"]}
    nutrients = {}
    for row in rows(archive, "component_value.csv"):
        if row["EUFDNAME"] not in ["SUGAR", "ENERC"]:
            continue
        key = (row["FOODID"], row["EUFDNAME"])
        if key in nutrients:
            raise ValueError("Duplicate food/component value")
        nutrients[key] = value(row["BESTLOC"])
    foods = []
    for row in food_rows:
        identity = row["FOODID"]
        fi = names["FI"].get(identity) or row["FOODNAME"]
        en = names["EN"].get(identity)
        if not re.fullmatch(r"[1-9]\d{0,8}", identity) or not fi:
            raise ValueError("Missing food identity/name")
        sugar, energy = nutrients.get((identity, "SUGAR")), nutrients.get((identity, "ENERC"))
        if sugar is not None and sugar > 100:
            raise ValueError("Sugar exceeds 100 g per 100 g")
        foods.append({"id": int(identity), "unit": "G", "amount": 100, "name": {"fi": fi, "en": en},
                      "sugar": sugar, "energy": energy})

metadata = {"source": "THL / Fineli", "release": "20.0", "publishedOn": "2019-06-27",
            "importedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
            "sourceUrl": "https://fineli.fi/fineli/content/file/47",
            "license": "CC BY 4.0", "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
            "archiveSha256": hashlib.sha256(package.read_bytes()).hexdigest(), "foodCount": len(foods)}
destination.mkdir(parents=True, exist_ok=True)
output = destination / "foods.json"
output.write_text(json.dumps({"metadata": metadata, "foods": foods}, ensure_ascii=False, separators=(",", ":")) + "\n",
                  encoding="utf-8")
print(json.dumps({"imported": len(foods), "output": str(output), "metadata": metadata,
                  "missingSugar": sum(food["sugar"] is None for food in foods),
                  "missingEnergy": sum(food["energy"] is None for food in foods)}, indent=2))
