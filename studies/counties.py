"""County structure, scale, empirically unidentified joins and illustrative cash transitions."""

import json
import statistics as st
from pathlib import Path

from atlas import BLUE, INK, MUTED, TEAL, Sheet, fmt
from profiles import SHORT, Profile


def bars(
    c: Sheet, x: int, labels: list[str], values: list[int], total: int, color: str
) -> None:
    for i, (k, v) in enumerate(zip(labels, values, strict=True)):
        y = 207 + 16 * i
        c.text(x, y, k, 9)
        c.bar(x + 92, y - 7, 95, 7)
        c.bar(x + 92, y - 7, 95 * v / total, 7, color)
        c.text(x + 220, y, str(v), 9, INK, True, True)
        c.text(x + 257, y, f"{v / total:.0%}", 9, MUTED, False, True)


def margins(c: Sheet, p: Profile) -> None:
    c.section(
        180,
        "Operations by acreage and sales",
        "Count and share of farms  /  separate distributions",
    )
    bars(
        c,
        36,
        ["1-9 acres", "10-49", "50-179", "180-499", "500-999", "1,000 or more"],
        p.sizes,
        p.farms,
        TEAL,
    )
    bars(
        c,
        317,
        [
            "Under $2,500",
            "$2.5k to <5k",
            "$5k to <10k",
            "$10k to <25k",
            "$25k to <50k",
            "$50k to <100k",
            "$100k or more",
        ],
        p.brackets,
        p.farms,
        BLUE,
    )
    large = sum(p.sizes[-2:])
    high = p.brackets[-1]
    c.paragraph(
        36,
        326,
        f"Of {p.farms:,} farms, {large:,} occupy at least 500 acres and {high:,} report at least $100,000 of sales. Between {max(0, large + high - p.farms):,} and {min(large, high):,} could meet both criteria. Independent assignment implies {large * high / p.farms:,.1f} in expectation. Vary the overlap across this interval when assigning capacity to firms.",
        lines=3,
    )


def sectors(c: Sheet, p: Profile) -> None:
    shown = sorted(
        [(v * 1000, k) for k, v in zip(SHORT, p.lines, strict=True) if v], reverse=True
    )
    c.section(
        380, "Published sales mix", "Largest disclosed categories  /  USD, rounded"
    )
    for i, (value, key) in enumerate(shown[:6]):
        x, y = 36 + (i % 2) * 278, 403 + 18 * (i // 2)
        c.text(x, y, key, 9)
        c.text(x + 197, y, fmt(value), 10, INK, True, True)
        c.text(x + 258, y, f"{value / p.sales:.1%}", 10, TEAL, True, True)
    known = sum(x for x, _ in shown)
    c.paragraph(
        36,
        458,
        f"{len(shown)} positive categories account for {known / p.sales:.1%} of sales. {p.lines.count(None)} categories have no usable amount. The difference from total sales is USD {p.sales - known:,}, including rounding. Preserve undisclosed activity in an unallocated account.",
        size=9.5,
    )


def bridge(c: Sheet, p: Profile) -> None:
    c.section(
        504,
        "One accounting period",
        "County totals in USD  /  no per-farm extrapolation",
    )
    for i, (k, v) in enumerate(
        [
            ("Products sold", p.sales),
            ("Related income", p.related),
            ("Public payments", p.payments),
            ("Production costs", -p.expense),
            ("Net cash income", p.income),
        ]
    ):
        x = 36 + i * 109
        c.text(x, 526, k, 9, MUTED, True)
        c.text(x, 544, f"{v:,}", 10, INK, True, width=103)
    implied = p.sales + p.payments + p.related - p.expense
    c.paragraph(
        36,
        565,
        f"The four flows imply USD {implied:,}. Reported net cash income differs by USD {p.income - implied:+,}. Excluding related income and public payments leaves USD {p.sales - p.expense:,} on product sales alone. No conclusion about individual solvency follows.",
        lines=3,
    )
    c.section(
        618,
        "A two-tick settlement branch",
        "Illustration  /  15% of sales settle one period late",
    )
    held = round(0.15 * p.sales)
    c.paragraph(
        36,
        640,
        f"With all other entries fixed, USD {held:,} moves from cash to a receivable. Period cash change falls to USD {implied - held:,}. Collection next period releases USD {held:,}. Starting from zero, a period-end bridge of USD {max(0, held - implied):,} covers a negative balance. Intraperiod needs can be larger.",
        lines=3,
    )
    c.paragraph(
        36,
        693,
        f"An alternative branch keeps collection prompt and raises expenses 10%. Cash change becomes USD {implied - round(0.1 * p.expense):,}. Unlike the collection delay, the extra cost leaves no offsetting asset to collect.",
        lines=2,
        size=9.5,
    )


def page(c: Sheet, p: Profile, n: int) -> None:
    c.head(
        n,
        p.state,
        f"{p.county}, {p.state}",
        f"USDA Census of Agriculture   /   2022   /   profile {Path(p.url).stem}   /   reported annual flows",
    )
    irr = f"{p.irrigated / p.acres:.1%}" if p.irrigated is not None else "Withheld"
    c.metrics(
        ["Farms", "Land, acres", "Irrigated share", "Income / sales"],
        [f"{p.farms:,}", f"{p.acres:,}", irr, f"{p.income / p.sales:.1%}"],
    )
    margins(c, p)
    sectors(c, p)
    bridge(c, p)
    c.link(36, 770, "Open source profile", p.url)
    c.text(
        576,
        770,
        "SHA-256    " + p.sha256[:20] + "...    /    Full digest in data/profiles.json",
        8,
        MUTED,
        False,
        True,
    )
    c.foot(
        "Derived from USDA NASS, 2022 Census of Agriculture, county profiles pp. 1-2. Delay and expense shocks are research assumptions."
    )


def main() -> None:
    c = Sheet("03-county-atlas", "Farm structure and cash flows")
    rows = sorted(
        [Profile(**r) for r in json.loads(Path("data/profiles.json").read_text())],
        key=lambda p: (p.state, p.county),
    )
    for n, p in enumerate(rows, 1):
        page(c, p, n)
    c.save()
    print(
        len(rows),
        sum(p.income < 0 for p in rows),
        sum(p.sales - p.expense < 0 for p in rows),
        sum(p.income >= 0 and p.income < 0.15 * p.sales for p in rows),
    )
    print(
        st.median(p.income / p.sales for p in rows),
        sum(p.sales for p in rows),
        sum(p.income for p in rows),
        max(abs(p.income - p.sales - p.related - p.payments + p.expense) for p in rows),
    )
    print(
        "median interval",
        st.median(
            min(sum(p.sizes[-2:]), p.brackets[-1])
            - max(0, sum(p.sizes[-2:]) + p.brackets[-1] - p.farms)
            for p in rows
        ),
    )


if __name__ == "__main__":
    main()
