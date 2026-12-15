"""Pinned matched annual farm-gate series with source quality markers."""

import csv
import hashlib
import io
import json
from collections import Counter
from pathlib import Path
from typing import NamedTuple
from zipfile import ZipFile


class Observation(NamedTuple):
    country: str
    good: str
    value: float
    flag: str


type Key = tuple[int, int]
type Panel = dict[Key, dict[int, Observation]]
YEARS = range(2003, 2024)


def read(archive: str, unit: str, element: str) -> Panel:
    panel: Panel = {}
    with ZipFile("tmp/" + archive + ".zip") as z, z.open(z.namelist()[0]) as f:
        source = io.TextIOWrapper(f, encoding="utf-8-sig")
        for r in csv.DictReader(source):
            if r["Unit"] != unit or r["Element"] != element or not r["Value"]:
                continue
            year = int(r["Year"])
            if year not in YEARS or float(r["Value"]) <= 0:
                continue
            key = int(r["Area Code"]), int(r["Item Code"])
            series = panel.setdefault(key, {})
            if year in series:
                raise ValueError(r)
            series[year] = Observation(
                r["Area"], r["Item"], float(r["Value"]), r["Flag"]
            )
    return panel


def select(prices: Panel, output: Panel, limit: int) -> list[Key]:
    eligible = [
        k
        for k in prices
        if len(prices[k]) == len(YEARS) and len(output.get(k, {})) == len(YEARS)
    ]
    print(
        len(eligible),
        "eligible",
        len({k[0] for k in eligible}),
        "countries/areas",
        len({k[1] for k in eligible}),
        "items",
    )
    count: Counter[int] = Counter()
    locations: Counter[int] = Counter()
    selected: list[Key] = []

    def priority(k: Key) -> tuple[int, int, bytes]:
        return (
            count[k[1]] + locations[k[0]],
            count[k[1]],
            hashlib.sha256(str(k).encode()).digest(),
        )

    while eligible and len(selected) < limit:
        chosen = min(eligible, key=priority)
        count[chosen[1]] += 1
        locations[chosen[0]] += 1
        selected.append(chosen)
        eligible.remove(chosen)
    print(len(selected), len(count), len(locations))
    return sorted(
        selected, key=lambda k: (prices[k][2003].country, prices[k][2003].good)
    )


def main() -> None:
    p = read("PP", "USD", "Producer Price (USD/tonne)")
    q = read("QCL", "t", "Production")
    keys = select(p, q, 600)
    data = [
        {
            "area": a,
            "item": i,
            "country": p[a, i][2003].country,
            "good": p[a, i][2003].good,
            "price": [p[a, i][y].value for y in YEARS],
            "tonnes": [q[a, i][y].value for y in YEARS],
            "priceFlags": "".join(p[a, i][y].flag for y in YEARS),
            "quantityFlags": "".join(q[a, i][y].flag for y in YEARS),
        }
        for a, i in keys
    ]
    Path("data/panel.json").write_text(
        "[\n" + ",\n".join(json.dumps(row, sort_keys=True) for row in data) + "\n]\n"
    )


if __name__ == "__main__":
    main()
