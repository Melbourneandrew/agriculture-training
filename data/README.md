# Data and research releases

The [empirical chapter](../research/empirical.md) documents selection, assumptions, computations and interpretation. This folder contains compact records used to produce the publication. Source documents remain with their publishers. The simulation runs without these files.

## Data dictionary

| File | Unit | Use |
|---|---|---|
| [panel.json](panel.json) | One area code and item code per row | Arrays of producer price in USD per tonne, output tonnes and corresponding flag strings in ascending year order, 2003–2023 |
| [profile_urls.json](profile_urls.json) | One link per sampled publication | Selection manifest for the 2022 USDA Census of Agriculture profiles |
| [profiles.json](profiles.json) | One accepted county or equivalent per row | Dollar totals, number of farms, farm area and irrigation in acres, count margins, sales breakdown in thousands of dollars, source URL and SHA-256 |
| [exclusions.json](exclusions.json) | One excluded document | First field that prevented inclusion |
| [sources.json](sources.json) | Research references plus county citations | Chapter and line references, canonical resources, publication digests and atlas page numbers |

Bracket order follows the profile's increasing sales and size categories. Sector array order is defined in [profiles.py](../studies/profiles.py). Null amounts are unresolved. The empirical chapter distinguishes withholding from below-unit reports. Preserve the original source link when interpreting an interval.

### International input

Derived from FAO, [FAOSTAT producer prices](https://www.fao.org/faostat/en/#data/PP) and [crops and livestock products](https://www.fao.org/faostat/en/#data/QCL), with joining, filtering, sampling, changes, calculations and rendering by Acreworld. See [FAO terms](https://www.fao.org/contact-us/terms/en/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The downloaded archives had the following SHA-256 digests.

```text
327f70a2230032d3966d6e9583ec5caf0e9416aa9fd91b444e02f6b8665c984d  PP.zip
c5835418c18f9322e7decbd6800f93a216eaae3cdfa31acb08f0518c0c6d6853  QCL.zip
```

### United States input

Source publications are [USDA NASS 2022 county profiles](https://www.nass.usda.gov/publications/agcensus/2022/online-resources/county-profiles). The [county register](../research/sources.md#county-publications) provides individual links and digests. Data transforms and stress cases are Acreworld calculations. The 358 reports share a methodology and are counted separately from the broad literature review.

## Rebuild from frozen extracts

From the project root with uv and Python 3.13 or later, run these in order. The book uses macOS fonts if available and otherwise expects the DejaVu families, including italic, bold and monospace variants. Different font metrics can change the typeset page count.

```sh
uv sync --locked
uv run --locked python studies/markets.py
uv run --locked python studies/counties.py
uv run --locked python studies/sources.py
uv run --locked python studies/book.py
uv run --locked ruff check studies
uv run --locked mypy studies
```

To obtain a new vintage, run `uv run python studies/collect.py`, then `uv run python studies/panel.py` and `uv run python studies/profiles.py`. Downloads are cached under ignored `tmp/`. The collector reuses prior downloads and the existing selection manifest. Start with an empty cache for a fresh vintage. Check the upstream hashes, exclusions, country coverage and chapter-level figures before publishing a changed release. Do not mix vintages silently.

The empirical studies use annual aggregates. A model of a six-hour event needs additional information on the location, timing and conditions of individual shipments, measurements and decisions. The [validation plan](../research/validation.md) explains how to evaluate that narrower kind of claim.
