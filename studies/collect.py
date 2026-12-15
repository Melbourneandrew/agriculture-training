"""Collect USDA census profiles and FAO bulk archives. Run from the repo root."""

import hashlib
import json
import re
import time
from pathlib import Path
from urllib.parse import urljoin

import requests

ROOT = "https://www.nass.usda.gov"
BASE = ROOT + "/publications/agcensus/2022/online-resources/county-profiles"
FAO = "https://bulks-faostat.fao.org/production/"
CACHE = Path("tmp")
CLIENT = requests.Session()


def fetch(path: Path, url: str, magic: bytes = b"") -> None:
    if path.is_file() and path.read_bytes().startswith(magic):
        return
    time.sleep(0.45)
    response = CLIENT.get(url, timeout=30)
    response.raise_for_status()
    if not response.content.startswith(magic):
        raise ValueError(url)
    path.write_bytes(response.content)


def urls() -> list[str]:
    index = CACHE / "list.html"
    fetch(index, BASE + "/")
    pattern = (
        r'href="(/publications/agcensus/2022/online-resources/county-profiles/[a-z-]+)"'
    )
    states = sorted(set(re.findall(pattern, index.read_text())))
    result: list[str] = []
    for state in states:
        page = CACHE / (state.split("/")[-1] + ".html")
        try:
            fetch(page, urljoin(ROOT, state))
        except requests.RequestException:
            print("Missing index", state)
            continue
        profiles = sorted(
            set(
                re.findall(
                    r'href="([^"]+/cp\d{5}\.pdf)"', page.read_text(), re.IGNORECASE
                )
            )
        )
        counties = [p for p in profiles if not re.search("cp99", p)]
        sample = sorted(counties, key=lambda p: hashlib.sha256(p.encode()).digest())[:8]
        result.extend(urljoin(ROOT, p) for p in sample)
    return result


def main() -> None:
    (CACHE / "nass").mkdir(exist_ok=True, parents=True)
    for name, file in (("PP", "Prices"), ("QCL", "Production_Crops_Livestock")):
        fetch(
            CACHE / (name + ".zip"), FAO + file + "_E_All_Data_(Normalized).zip", b"PK"
        )
    selection = Path("data/profile_urls.json")
    if not selection.exists():
        selection.write_text(json.dumps(urls(), indent=1))
    for url in json.loads(selection.read_text()):
        try:
            fetch(CACHE / "nass" / Path(url).name, url, b"%PDF")
        except (ValueError, requests.RequestException) as e:
            print("Failed", url, str(e))


if __name__ == "__main__":
    main()
