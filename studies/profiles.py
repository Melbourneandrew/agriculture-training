"""Extract published aggregates. Suppressed values never become point estimates."""

import hashlib
import json
import re
from dataclasses import asdict, dataclass
from pathlib import Path

import pymupdf

LABELS = [
    "Grains, oilseeds",
    "Tobacco",
    "Cotton and",
    "Vegetables,",
    "Fruits,",
    "Nursery,",
    "Cultivated Christmas",
    "Other crops",
    "Poultry and eggs",
    "Cattle and calves",
    "Milk from cows",
    "Hogs and pigs",
    "Sheep,",
    "Horses,",
    "Aquaculture",
    "Other animals",
]
SHORT = [
    "Grain & pulses",
    "Tobacco",
    "Cotton",
    "Vegetables",
    "Fruit & nuts",
    "Nursery & sod",
    "Trees",
    "Hay & other crops",
    "Poultry",
    "Cattle",
    "Cow milk",
    "Pigs",
    "Small ruminants",
    "Equines",
    "Aquaculture",
    "Other animals",
]


@dataclass
class Profile:
    url: str
    sha256: str
    state: str
    county: str
    farms: int
    acres: int
    sales: int
    expense: int
    payments: int
    related: int
    income: int
    irrigated: int | None
    sizes: list[int]
    brackets: list[int]
    lines: list[int | None]


def number(s: str) -> int | None:
    s = s.strip().replace(",", "")
    if s == "-":
        return 0
    return int(s) if re.fullmatch("-?[0-9]+", s) else None


def read(lines: list[str], label: str) -> int | None:
    i = next(i for i, x in enumerate(lines) if x.startswith(label))
    if label == "Cultivated Christmas" and "woody" not in lines[i]:
        i += 1
    return number(lines[i + 1])


def need(lines: list[str], label: str) -> int:
    n = read(lines, label)
    if n is None:
        raise ValueError(f"unspecified {label}")
    return n


def parse(url: str) -> Profile:
    path = Path("tmp/nass") / Path(url).name
    if not path.is_file():
        raise FileNotFoundError("missing source file")
    with pymupdf.open(path) as doc:  # type: ignore[no-untyped-call]
        a, b = [page.get_text().splitlines() for page in doc]
    brackets = [
        need(a, k)
        for k in [
            "Less than $",
            "$2,500 to",
            "$5,000 to",
            "$10,000 to",
            "$25,000 to",
            "$50,000 to",
            "$100,000 or",
        ]
    ]
    sizes = [
        need(a, k)
        for k in [
            "1 to 9",
            "10 to 49",
            "50 to 179",
            "180 to 499",
            "500 to 999",
            "1,000+ acres",
        ]
    ]
    irrigated = number(
        next(s.split(":")[-1] for s in a if s.startswith("Acres irrigated:"))
    )
    profile = Profile(
        url,
        hashlib.sha256(path.read_bytes()).hexdigest(),
        a[-1],
        a[-2],
        need(a, "Number of farms"),
        need(a, "Land in farms (acres)"),
        need(a, "Market value of products"),
        need(a, "Total farm production"),
        need(a, "Government payments"),
        need(a, "Farm-related income"),
        need(a, "Net cash farm income"),
        irrigated,
        sizes,
        brackets,
        [read(b, k) for k in LABELS],
    )
    check(profile)
    return profile


def check(p: Profile) -> None:
    if sum(p.brackets) != p.farms or sum(p.sizes) != p.farms:
        raise ValueError("margins")
    gap = p.sales + p.related + p.payments - p.expense - p.income
    if abs(gap) > 3000:
        raise ValueError(f"cash reconciliation {gap}")
    if sum(x for x in p.lines if x) * 1000 > p.sales + 10000:
        raise ValueError("sector sum")
    if p.sales <= 0 or p.expense <= 0 or p.acres <= 0:
        raise ValueError("nonpositive denominator")


def main() -> None:
    rejected = {}
    accepted = []
    for url in json.loads(Path("data/profile_urls.json").read_text()):
        try:
            accepted.append(asdict(parse(url)))
        except (StopIteration, ValueError, FileNotFoundError) as e:
            rejected[url] = type(e).__name__ + " " + str(e)
    print(len(accepted), "profiles", len(rejected), "rejected")
    Path("data/profiles.json").write_text(
        "[\n" + ",\n".join(json.dumps(row) for row in accepted) + "\n]\n"
    )
    Path("data/exclusions.json").write_text(json.dumps(rejected, indent=1))


if __name__ == "__main__":
    main()
