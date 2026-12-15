"""Annual market trajectory and falsification cases."""

import statistics as st

from atlas import BLUE, CLAY, INK, MUTED, TEAL, Sheet, fmt
from transitions import Series, coverage, diff, sample


def series_chart(c: Sheet, x: int, title: str, values: list[float], color: str) -> None:
    c.text(x, 203, title, 9, color, True)
    peak = max(values)
    low = min(values)
    c.text(
        x + 166,
        203,
        "Range  " + fmt(low) + " - " + fmt(peak),
        8,
        MUTED,
        False,
        True,
        width=97,
    )
    c.bar(x + 111, 214, 55, 70, "#eef2f5")
    c.line(x, 284, x + 166, 284)

    def h(v: float) -> float:
        return 282 - 65 * (v - low) / (peak - low or 1)

    for i, value in enumerate(values[1:]):
        c.line(x + i * 8.3, h(values[i]), x + (i + 1) * 8.3, h(value), color, 1.5)
    for i in (0, 7, 14, 20):
        c.text(x + i * 7.5, 297, str(2003 + i), 8, MUTED)


def comparison(c: Sheet, s: Series) -> None:
    c.section(
        323,
        "Historical joint transitions",
        "Changes from one year to the next, 2004-23",
    )
    c.bar(36, 334, 540, 18)
    for x, name in zip(
        (207, 289, 367, 445, 566),
        ("Years", "Avg price", "Avg tonnes", "Avg value", "Most recent"),
        strict=True,
    ):
        c.text(x, 346, name, 9, INK, True, True)
    c.text(44, 346, "Price / output", 9, INK, True)
    jumps = [
        (t, s.price[t] / s.price[t - 1] - 1, s.tonnes[t] / s.tonnes[t - 1] - 1)
        for t in range(1, 21)
    ]
    groups = [
        ("Up / up", True, True),
        ("Up / flat or down", True, False),
        ("Flat or down / up", False, True),
        ("Both flat or down", False, False),
    ]
    for i, (label, a, b) in enumerate(groups):
        y = 367 + i * 19
        hits = [(t, p, q) for t, p, q in jumps if (p > 0) == a and (q > 0) == b]
        c.text(44, y, label)
        c.text(207, y, str(len(hits)), 10, INK, True, True)
        if hits:
            for x, z in zip(
                (289, 367, 445),
                zip(*[(p, q, p + q + p * q) for _, p, q in hits], strict=True),
                strict=True,
            ):
                c.text(
                    x,
                    y,
                    f"{st.mean(z):+.1%}",
                    10,
                    TEAL if sum(z) >= 0 else CLAY,
                    False,
                    True,
                )
            c.text(
                566,
                y,
                ", ".join(str(t + 2003) for t, _, _ in hits[-3:]),
                9,
                MUTED,
                False,
                True,
            )
    c.line(36, 434, 576, 434)
    opposite = sum(p * q < 0 for _, p, q in jumps)
    flat = sum(p * q == 0 for _, p, q in jumps)
    c.paragraph(
        36,
        450,
        f"Price and output moved in opposite directions {opposite} times. At least one series was flat in {flat} years. A replay drawing a paired transition preserves both shocks. Drawing each independently also allows combinations absent in this 20-step history.",
        lines=3,
    )


def shock(c: Sheet, s: Series) -> None:
    t = min(range(1, 21), key=lambda i: s.value[i] / s.value[i - 1])
    a = s.price[t] / s.price[t - 1] - 1
    b = s.tonnes[t] / s.tonnes[t - 1] - 1
    total = (1 + a) * (1 + b) - 1
    c.section(
        508,
        f"Stress replay    /    {2002 + t} to {2003 + t}",
        "Lowest annual value growth in this history",
    )
    c.bar(36, 519, 540, 36)
    for i, (k, z) in enumerate(
        zip(
            ["Price", "Tonnes", "Interaction", "Total"],
            [a, b, a * b, total],
            strict=True,
        )
    ):
        c.text(44 + i * 134, 541, k, 9, MUTED, True)
        c.text(
            162 + i * 134,
            541,
            f"{z:+.1%}",
            11,
            CLAY if z < 0 else TEAL,
            True,
            True,
            width=64,
        )
    c.paragraph(
        36,
        572,
        f"The output-value proxy moved from USD {fmt(s.value[t - 1])} to {fmt(s.value[t])}. Keeping last year's price with this year's output gives USD {fmt(s.price[t - 1] * s.tonnes[t])}. The interaction is the product of both growth rates. No intervention is identified by this arithmetic.",
        lines=3,
    )
    corr = (
        st.correlation(diff(s.price), diff(s.tonnes))
        if min(st.pstdev(diff(z)) for z in [s.price, s.tonnes]) > 0
        else None
    )
    dep = f"{corr:+.2f}" if corr is not None else "undefined"
    paired, ind = coverage(s)
    gap = max(0, 0.8 - (1 + total))
    c.section(
        625,
        "Test for the simulator",
        "Hypothetical fixed obligations at 80% of prior value",
    )
    c.paragraph(
        36,
        645,
        f"Annual log growth correlation is {dep}. The worst observed gap is {gap:.1%} of prior value. Average uncovered obligations are {paired:.2%} with 20 historical pairs and {ind:.2%} with 400 independent combinations. Breaking the pairing changes expected loss by {(ind - paired) * 100:+.2f} points.",
        lines=3,
    )
    c.paragraph(
        36,
        694,
        f"Source flags other than official A affect {21 - s.priceFlags.count('A')} price and {21 - s.quantityFlags.count('A')} volume years. USD conversion, revisions, grade mix and national aggregation can all move the series. Value is a proxy for exposure, not realized farm receipts.",
        lines=3,
        size=9.5,
    )


def page(c: Sheet, s: Series, n: int) -> None:
    c.head(
        n,
        s.country,
        s.good,
        f"{s.country}    /    FAO area {s.area}    /    item {s.item}    /    21 annual pairs",
    )
    c.metrics(
        [
            "2023 USD per tonne",
            "2023 output, t",
            "Value proxy, USD",
            "20-year value CAGR",
        ],
        [
            fmt(s.price[-1]),
            fmt(s.tonnes[-1]),
            fmt(s.value[-1]),
            f"{(s.value[-1] / s.value[0]) ** 0.05 - 1:+.2%}",
        ],
    )
    c.section(
        181,
        "Producer price and physical supply",
        "Separate linear scales  /  shaded 2017-23",
    )
    for i, (label, data, color) in enumerate(
        [("USD / t", s.price, TEAL), ("Tonnes", s.tonnes, BLUE), ("USD", s.value, CLAY)]
    ):
        series_chart(c, 36 + i * 183, label, data, color)
    comparison(c, s)
    shock(c, s)
    c.link(
        36,
        770,
        "FAOSTAT  /  Producer prices",
        "https://www.fao.org/faostat/en/#data/PP",
    )
    c.link(186, 770, "Production", "https://www.fao.org/faostat/en/#data/QCL")
    c.link(276, 770, "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/")
    c.text(576, 770, "Methods and full flags in the repository", 8, MUTED, False, True)
    c.foot(
        "Derived from FAO, FAOSTAT PP and QCL, 2003-23. Calculations by Acreworld. Rates use current USD and annual totals."
    )


if __name__ == "__main__":
    c = Sheet("02-market-atlas", "International market transitions")
    for n, s in enumerate(sample(), 1):
        page(c, s, n)
    c.save()
