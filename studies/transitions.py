"""Conditional descriptive tests, not causal estimates."""

import itertools
import json
import math
import statistics as st
from dataclasses import dataclass
from pathlib import Path


@dataclass
class Series:
    area: int
    item: int
    country: str
    good: str
    price: list[float]
    tonnes: list[float]
    priceFlags: str
    quantityFlags: str

    @property
    def value(self) -> list[float]:
        return [p * q for p, q in zip(self.price, self.tonnes, strict=True)]


def sample() -> list[Series]:
    return [Series(**row) for row in json.loads(Path("data/panel.json").read_text())]


def diff(x: list[float]) -> list[float]:
    return [math.log(b / a) for a, b in itertools.pairwise(x)]


def coverage(s: Series) -> tuple[float, float]:
    price = [b / a for a, b in itertools.pairwise(s.price)]
    supply = [b / a for a, b in itertools.pairwise(s.tonnes)]
    paired = st.mean(max(0, 0.8 - p * q) for p, q in zip(price, supply, strict=True))
    shuffled = st.mean(max(0, 0.8 - p * q) for p in price for q in supply)
    return paired, shuffled
