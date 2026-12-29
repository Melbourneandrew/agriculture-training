"""Build the research citation register from Markdown and accepted county profiles."""

import hashlib
import json
import re
from collections import Counter, defaultdict
from collections.abc import Iterator
from dataclasses import asdict, dataclass
from itertools import groupby
from pathlib import Path
from urllib.parse import urlsplit

import pymupdf
from markdown_it import MarkdownIt
from markdown_it.token import Token

RESEARCH = Path("research")
REGISTER = RESEARCH / "sources.md"
ATLAS = Path("output/pdf/03-county-atlas.pdf")
PROFILES = Path("data/profiles.json")
OUTPUT = Path("data/sources.json")
PARSER = MarkdownIt().enable("table")
PROGRAM = "USDA NASS · 2022 Census of Agriculture · County Profiles"

# Host groups are navigation aids, not inferred author affiliations.
HOST_GROUPS = (
    "usda.gov",
    "fao.org",
    "worldbank.org",
    "noaa.gov",
    "nasa.gov",
    "water.ca.gov",
    "usgs.gov",
    "aeaweb.org",
    "msstate.edu",
    "umn.edu",
    "waterregister.vic.gov.au",
    "wur.nl",
    "wsu.edu",
    "ucdavis.edu",
)
LABELS = {
    "Iowa State": "Iowa State grain marketing contracts",
    "format guide": "GHCN-Daily format guide",
    "access": "NASA HLS data access",
    "quality flags": "California CIMIS quality flags",
    "August notice": "August 2024 Yakima allocation notice",
    "services": "Effect services",
    "work record": "ADAPT work record",
    "license": "DSSAT-CSM license",
    "PP extract": "FAOSTAT producer prices · PP bulk archive",
    "QCL extract": "FAOSTAT production · QCL bulk archive",
    "production domain": "FAOSTAT production domain",
    "protocol": "Space Race protocol",
    "AgGateway ADAPT": "AgGateway ADAPT standard",
}


@dataclass(frozen=True)
class Mention:
    file: str
    line: int
    heading: str
    anchor: str
    label: str
    url: str
    context: str


@dataclass(frozen=True)
class Citation:
    title: str
    url: str
    family: str
    resource_key: str
    occurrences: list[Mention]


@dataclass(frozen=True)
class County:
    state: str
    county: str
    url: str
    sha256: str
    atlas_page: int


def family(url: str) -> str:
    host = (urlsplit(url).hostname or "").removeprefix("www.")
    return next((key for key in HOST_GROUPS if host.endswith("." + key)), host)


def identity(url: str) -> str:
    """Preserve dataset selectors (including FAOSTAT hashes) and query fields."""
    key = re.sub(r"#page=\d+$", "", url)
    return re.sub(r"^https://arxiv.org/pdf/([\d.]+)$", r"https://arxiv.org/abs/\1", key)


def text(children: list[Token]) -> str:
    return " ".join("".join(t.content for t in children if t.nesting == 0).split())


def links(tokens: list[Token]) -> Iterator[tuple[str, str]]:
    for i, token in enumerate(tokens):
        if token.type == "link_open":
            url = str(token.attrGet("href"))
            end = next(
                j for j in range(i + 1, len(tokens)) if tokens[j].type == "link_close"
            )
            label = text(tokens[i + 1 : end])
        elif token.type == "image":
            url, label = str(token.attrGet("src")), token.content
        else:
            continue
        if urlsplit(url).scheme in {"https", "http"} and urlsplit(url).hostname:
            yield url, label


def mentions(path: Path) -> Iterator[Mention]:
    header, body = path.read_text().split("\n---\n", 1)
    tokens = PARSER.parse("\n" * (header.count("\n") + 2) + body)
    heading, anchor = "", ""
    slugs: Counter[str] = Counter()
    for i, block in enumerate(tokens):
        if block.type != "inline" or not block.map:
            continue
        children = block.children or []
        if i and tokens[i - 1].type == "heading_open":
            heading = text(children)
            base = re.sub(r"[^\w -]", "", heading.lower()).replace(" ", "-")
            anchor = base if not slugs[base] else f"{base}-{slugs[base]}"
            slugs[base] += 1
        lead = re.match(r"\*\*(.+?)\*\*", block.content)
        context = lead[1] if lead else ""
        for url, label in links(children):
            yield Mention(
                str(path), block.map[0] + 1, heading, anchor, label, url, context
            )


def title(m: Mention) -> str:
    label = LABELS.get(m.label, m.label) or m.heading
    if (
        m.context
        and not m.context.endswith(".")
        and m.context.lower() not in label.lower()
    ):
        return f"{m.context} · {label}"
    return label


def citations() -> list[Citation]:
    by_key: dict[str, list[Mention]] = defaultdict(list)
    for path in sorted(RESEARCH.rglob("*.md")):
        if path != REGISTER and path.name != "index.md":
            for m in mentions(path):
                by_key[identity(m.url)].append(m)
    rows = []
    for key, occurrences in by_key.items():
        best = max(occurrences, key=lambda m: len(title(m)))
        rows.append(Citation(title(best), best.url, family(key), key, occurrences))
    return sorted(
        rows, key=lambda row: (row.family, row.title.casefold(), row.resource_key)
    )


def counties() -> list[County]:
    rows = sorted(
        json.loads(PROFILES.read_text()), key=lambda r: (r["state"], r["county"])
    )
    result = [
        County(r["state"], r["county"], r["url"], r["sha256"], n)
        for n, r in enumerate(rows, 1)
    ]
    for field in ("url", "sha256"):
        if len({getattr(row, field) for row in result}) != len(rows):
            raise ValueError(f"Duplicate county publication {field}")
    for row in result:
        path = Path("tmp/nass") / Path(row.url).name
        if not re.fullmatch(r"[0-9a-f]{64}", row.sha256):
            raise ValueError(f"Invalid SHA-256 for {row.url}")
        if (
            path.exists()
            and hashlib.sha256(path.read_bytes()).hexdigest() != row.sha256
        ):
            raise ValueError(f"Cached source differs for {row.url}")
    if ATLAS.is_file():
        verify_atlas(result)
    return result


def verify_atlas(rows: list[County]) -> None:
    with pymupdf.open(ATLAS) as atlas:  # type: ignore[no-untyped-call]
        for page, row in zip(atlas, rows, strict=True):
            if row.url not in {link.get("uri") for link in page.get_links()}:
                raise ValueError(f"Atlas page {row.atlas_page} mismatches {row.url}")
            if f"{row.county}, {row.state}" not in page.get_text():
                raise ValueError(f"Atlas page {row.atlas_page} has a different title")


def counts(refs: list[Citation], profiles: list[County]) -> dict[str, int]:
    mentions_all = [m for r in refs for m in r.occurrences]
    cited = {r.resource_key for r in refs}
    census = {identity(p.url) for p in profiles}
    urls = {m.url for m in mentions_all}
    return {
        "studies": len({m.file for m in mentions_all}),
        "mentions": len(mentions_all),
        "distinct_cited_urls": len(urls),
        "cited_resources": len(cited),
        "host_families": len({r.family for r in refs}),
        "county_publications": len(census),
        "county_states": len({p.state for p in profiles}),
        "county_programmes": 1,
        "overlapping_resources": len(cited & census),
        "combined_distinct_urls": len(urls | {p.url for p in profiles}),
        "combined_resources": len(cited | census),
    }


def clean(label: str) -> str:
    return re.sub(r"([\\|\[\]])", r"\\\1", label)


def where(occurrences: list[Mention]) -> str:
    result = []
    for name, group in groupby(occurrences, key=lambda m: m.file):
        items = list(group)
        target = Path(name).relative_to(RESEARCH)
        label = target.stem.replace("-", " ").title()
        extra = f" ×{len(items)}" if len(items) > 1 else ""
        result.append(f"[{label}]({target}#{items[0].anchor}){extra}")
    return " · ".join(result)


def register(
    refs: list[Citation], profiles: list[County], c: dict[str, int]
) -> Iterator[str]:
    yield "# Research source register"
    yield ""
    yield (
        f"Across **{c['studies']} studies**, {c['mentions']} external references point to "
        f"{c['distinct_cited_urls']} distinct URLs and **{c['cited_resources']} cited resources**. "
        f"The [county register](#county-publications) lists {c['county_publications']} "
        f"publications from one Census programme across {c['county_states']} states. "
        "Counting shared resources only once gives "
        f"**{c['combined_resources']} resources** ({c['combined_distinct_urls']} distinct URLs)."
    )
    yield ""
    yield (
        "A resource can be a dataset, manual, paper, preprint, product page, policy or code repository. "
        "The totals measure links. They establish neither peer review nor independent replications. "
        "Pages of one linked document share an entry, as do arXiv PDF and abstract links to the same identifier. "
        "Dataset selectors and other distinct URLs remain separate, even when two hosts describe the same work."
    )
    yield ""
    yield (
        f"The {c['host_families']} host families group related domains for navigation. "
        "Link labels describe how the studies cite a resource. Study links open the first citing section "
        "and × indicates multiple mentions in that file. The [machine-readable register](../data/sources.json) "
        "keeps every original destination, label, section and starting line of the citing block."
    )
    yield ""
    cited = {r.resource_key for r in refs}
    for row in (p for p in profiles if identity(p.url) in cited):
        yield (
            f"[{row.county}, {row.state}]({row.url}) is cited in the studies and "
            f"appears on [atlas page {row.atlas_page}](../{ATLAS}#page={row.atlas_page})."
        )
        yield ""
    yield "## Research citations"
    yield ""
    yield "| Host family | Linked material | Cited in |"
    yield "| --- | --- | --- |"
    for ref in refs:
        yield f"| {ref.family} | [{clean(ref.title)}]({ref.url}) | {where(ref.occurrences)} |"
    yield ""
    yield "## County publications"
    yield ""
    yield (
        f"**{PROGRAM}.** The county name opens the primary PDF. The page number opens the "
        "[county atlas](../output/pdf/03-county-atlas.pdf) at the derived analysis. "
        "SHA-256 identifies the source PDF used for extraction. Compare the full digest with "
        "[accepted profiles](../data/profiles.json). See also [exclusions](../data/exclusions.json) "
        "and [sampling and limitations](empirical.md#county-atlas)."
    )
    yield ""
    states = sorted({row.state for row in profiles})
    yield " · ".join(f"[{s}](#{s.lower().replace(' ', '-')})" for s in states)
    for state, group in groupby(profiles, key=lambda row: row.state):
        yield ""
        yield f"### {state}"
        yield ""
        yield "| Primary publication | Atlas page | Source SHA-256 |"
        yield "| --- | ---: | --- |"
        for p in group:
            page = f"[{p.atlas_page}](../{ATLAS}#page={p.atlas_page})"
            yield f"| [{p.county}]({p.url}) | {page} | `{p.sha256}` |"


def main() -> None:
    refs, profiles = citations(), counties()
    c = counts(refs, profiles)
    result = {
        "counts": c,
        "citations": [asdict(r) for r in refs],
        "county_programme": PROGRAM,
        "atlas": str(ATLAS),
        "profiles": str(PROFILES),
        "counties": [asdict(p) for p in profiles],
    }
    markdown = "\n".join(register(refs, profiles, c)) + "\n"
    OUTPUT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    header = REGISTER.read_text().split("\n---\n", 1)[0]
    REGISTER.write_text(header + "\n---\n" + markdown)
    print(c)


if __name__ == "__main__":
    main()
