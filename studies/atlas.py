"""Page primitives for empirical sheets. Coordinates increase from the top."""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas

INK = "#102f32"
TEAL = "#006c66"
BLUE = "#335fa0"
MUTED = "#486267"
CLAY = "#a54a23"
PALE = "#e7f2ed"
RULE = "#c7d7d1"
OUT = Path("output/pdf")
OUT.mkdir(exist_ok=True, parents=True)


def fmt(n: float) -> str:
    for scale, suffix in [(1e12, "T"), (1e9, "B"), (1e6, "M"), (1e3, "k")]:
        if abs(n) >= scale:
            return f"{n / scale:,.2f}{suffix}"
    return f"{n:,.2f}"


class Sheet:
    def __init__(self, name: str, title: str) -> None:
        self.c = Canvas(
            str(OUT / (name + ".pdf")),
            pagesize=(612, 792),
            pageCompression=1,
            invariant=1,
        )
        self.c.setTitle(title)
        self.c.setAuthor("Acreworld Research")
        self.title = title
        self.book = ""

    def text(
        self,
        x: float,
        y: float,
        label: str,
        size: float = 10,
        color: str = INK,
        bold: bool = False,
        right: bool = False,
        width: float = 540,
    ) -> None:
        font = "Helvetica-Bold" if bold else "Helvetica"
        while stringWidth(label, font, size) > width:
            size -= 0.2
            if size < 7:
                raise ValueError(label)
        self.c.setFillColor(HexColor(color))
        self.c.setFont(font, size)
        if right:
            self.c.drawRightString(x, 792 - y, label)
        else:
            self.c.drawString(x, 792 - y, label)

    def paragraph(
        self,
        x: float,
        y: float,
        label: str,
        width: int = 536,
        lines: int = 3,
        size: float = 10,
    ) -> None:
        parts = simpleSplit(label, "Helvetica", size, width)
        if len(parts) > lines:
            raise ValueError((len(parts), label))
        for i, s in enumerate(parts):
            self.text(x, y + i * 13, s, size)

    def bar(self, x: float, y: float, w: float, h: float, color: str = PALE) -> None:
        self.c.setFillColor(HexColor(color))
        self.c.rect(x, 792 - y - h, w, h, stroke=0, fill=1)

    def line(
        self,
        x: float,
        y: float,
        x2: float,
        y2: float,
        color: str = RULE,
        weight: float = 0.6,
    ) -> None:
        self.c.setStrokeColor(HexColor(color))
        self.c.setLineWidth(weight)
        self.c.line(x, 792 - y, x2, 792 - y2)

    def head(self, idx: int, group: str, name: str, detail: str) -> None:
        if group != self.book:
            self.book = group
            self.c.bookmarkPage(group)
            self.c.addOutlineEntry(group, group, 0)
        key = str(idx)
        self.c.bookmarkPage(key)
        self.c.addOutlineEntry(name, key, 1)
        self.bar(0, 0, 612, 6, TEAL)
        self.text(36, 32, "ACREWORLD    /    " + self.title.upper(), 9, TEAL, True)
        self.text(576, 32, f"RESEARCH    01     /     {idx:03}", 9, MUTED, True, True)
        self.text(36, 65, name, 22, INK, True, width=540)
        self.text(36, 84, detail, 10, MUTED)
        self.line(36, 96, 576, 96)

    def section(self, y: int, label: str, unit: str = "") -> None:
        self.text(36, y, label, 12, TEAL, True)
        self.text(576, y, unit, 9, MUTED, False, True, width=285)

    def metrics(self, titles: list[str], vals: list[str]) -> None:
        self.bar(36, 108, 540, 49)
        for i, (name, val) in enumerate(zip(titles, vals, strict=True)):
            x = 47 + i * 135
            self.text(x, 124, name.upper(), 8, MUTED, True, width=121)
            self.text(x, 145, val, 15, INK, True, width=121)

    def link(self, x: int, y: int, s: str, url: str) -> None:
        self.text(x, y, s, 9, TEAL, True)
        self.c.linkURL(
            url,
            (x, 789 - y, x + stringWidth(s, "Helvetica-Bold", 9), 802 - y),
            relative=0,
        )

    def foot(self, source: str) -> None:
        self.line(36, 735, 576, 735)
        self.text(36, 753, source, 8.5, MUTED, width=540)
        self.c.showPage()

    def save(self) -> None:
        self.c.save()
