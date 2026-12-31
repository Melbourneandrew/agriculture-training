"""Typeset the Acreworld research chapters. Run uv run python studies/book.py."""

from html import escape
from io import BytesIO
from pathlib import Path

from atlas import CLAY, INK, MUTED, OUT, PALE, RULE, TEAL
from bs4 import BeautifulSoup, Tag
from bs4.element import PageElement
from markdown_it import MarkdownIt
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase.pdfmetrics import registerFont, registerFontFamily, stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    PageBreak,
    PageTemplate,
    Paragraph,
    Table,
    TableStyle,
)

ROOT = Path("research")
ORDER = (
    "synthesis",
    "precedent",
    "operations",
    "telemetry",
    "models",
    "agent-evaluations",
    "empirical",
    *(f"designs/{i:02}-*" for i in range(1, 6)),
    "validation",
)
PAGES = [p for name in ORDER for p in sorted(ROOT.glob(name + ".md"))]
INDEX = {p.resolve(): f"chapter{i}" for i, p in enumerate(PAGES)}
LEFT, RIGHT, WIDTH = 54, 558, 504
WHITE, GOLD = "#ffffff", "#f1c16b"
BODY = "#1b3234"


def fonts() -> None:
    mac = Path("/System/Library/Fonts/Supplemental")
    linux = Path("/usr/share/fonts/truetype/dejavu")
    for name, apple, free in (
        ("Text", "Georgia", "DejaVuSerif"),
        ("Sans", "Arial", "DejaVuSans"),
    ):
        variants = ["", "-Bold", "-Italic", "-BoldItalic"]
        for v, suffix in zip(
            variants, ["", " Bold", " Italic", " Bold Italic"], strict=True
        ):
            alt = v if name == "Text" else v.replace("Italic", "Oblique")
            f = (
                mac / (apple + suffix + ".ttf")
                if mac.exists()
                else linux / (free + alt + ".ttf")
            )
            registerFont(TTFont(name + v, str(f)))
        registerFontFamily(name, *(name + v for v in variants))
    mono = (
        Path("/System/Library/Fonts/Menlo.ttc")
        if mac.exists()
        else linux / "DejaVuSansMono.ttf"
    )
    registerFont(TTFont("Fixed", str(mono)))
    registerFontFamily("Fixed", normal="Fixed")


def pen(c: Canvas, font: str, size: float, color: str) -> None:
    c.setFont(font, size)
    c.setFillColor(HexColor(color))


def rule(c: Canvas, y: float) -> None:
    c.setStrokeColor(HexColor(RULE))
    c.setLineWidth(0.6)
    c.line(LEFT, y, RIGHT, y)


def cover(c: Canvas) -> None:
    c.bookmarkPage("cover")
    c.addOutlineEntry("Acreworld", "cover")
    c.setFillColor(HexColor(INK))
    c.rect(0, 0, 612, 792, fill=1, stroke=0)
    pen(c, "Sans-Bold", 10, GOLD)
    c.drawString(LEFT, 722, "AGRICULTURAL SYSTEMS     /     RESEARCH")
    c.drawRightString(RIGHT, 722, "VOL. 01")
    pen(c, "Text", 75, WHITE)
    c.drawString(LEFT - 4, 587, "Acreworld")
    pen(c, "Sans", 21, PALE)
    c.drawString(LEFT, 524, "Modeling an agricultural economy")
    c.drawString(LEFT, 496, "for autonomous agents")
    c.setFillColor(HexColor(GOLD))
    c.circle(435, 296, 73, fill=1, stroke=0)
    for base, slope, fill, line in [
        (235, 90, TEAL, "#67a692"),
        (270, -102, "#1a4a48", "#499283"),
        (135, 132, "#397463", "#97c6a3"),
        (155, -115, INK, "#447976"),
    ]:
        p = c.beginPath()
        p.moveTo(0, 0)
        p.lineTo(0, base)
        p.curveTo(185, base + 60, 404, base + slope - 42, 612, base + slope)
        p.lineTo(612, 0)
        p.close()
        c.setFillColor(HexColor(fill))
        c.drawPath(p, fill=1, stroke=0)
        c.setStrokeColor(HexColor(line))
        c.setLineWidth(0.8)
        for i in range(22):
            y = base - 7 - i * (4 + i * 0.34)
            c.bezier(0, y, 185, y + 60, 404, y + slope - 42, 612, y + slope)


def contents(c: Canvas, titles: list[str], pages: list[int]) -> None:
    c.bookmarkPage("toc")
    c.addOutlineEntry("Contents", "toc")
    pen(c, "Text", 34, INK)
    c.drawString(LEFT, 673, "Contents")
    pen(c, "Sans", 10, MUTED)
    c.drawString(
        LEFT, 646, "Select a chapter to open it. The page header returns here."
    )
    step = 558 / len(titles)
    for i, title in enumerate(titles):
        y = 622 - step * (i + 0.58)
        rule(c, y + step * 0.58)
        color = CLAY if PAGES[i].parent.name == "designs" else TEAL
        pen(c, "Sans-Bold", 10, color)
        c.drawString(LEFT, y, f"{i + 1:02}")
        size = min(12.5, 426 / stringWidth(title, "Text", 1))
        pen(c, "Text", size, INK)
        c.drawString(LEFT + 37, y, title)
        pen(c, "Sans-Bold", 11, color)
        if pages:
            c.drawRightString(RIGHT, y, str(pages[i]))
        c.linkRect(
            "",
            f"chapter{i}",
            (LEFT, y - step * 0.42, RIGHT, y + step * 0.58),
            relative=0,
        )
    rule(c, 64)


class Section(Paragraph):
    target: str

    def draw(self) -> None:
        self.canv.bookmarkHorizontal(self.target, 0, self.height + 30)
        super().draw()


class Book(BaseDocTemplate):
    def __init__(self, stream: BytesIO, titles: list[str], pages: list[int]):
        super().__init__(
            stream,
            pagesize=(612, 792),
            pageCompression=1,
            invariant=1,
            title="Acreworld | Modeling an agricultural economy for autonomous agents",
            author="Acreworld Research",
            lang="en-US",
        )
        self.titles = titles
        self.previous = pages
        self.starts: list[int] = []
        self.addPageTemplates(PageTemplate("book", Frame(48, 47, 516, 686)))

    def beforePage(self) -> None:
        if self.page == 1:
            cover(self.canv)
        if self.page == 2:
            contents(self.canv, self.titles, self.previous)

    def afterFlowable(self, f: Flowable) -> None:
        if not isinstance(f, Paragraph) or f.style.name not in ("h1", "h2"):
            return
        if f.style.name == "h1":
            key = f"chapter{len(self.starts)}"
            self.starts.append(self.page)
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(self.titles[len(self.starts) - 1], key)
        elif isinstance(f, Section):
            self.canv.addOutlineEntry(f.getPlainText(), f.target, 1, closed=True)

    def afterPage(self) -> None:
        if self.page == 1:
            return
        c = self.canv
        c.setFillColor(HexColor(TEAL))
        c.rect(0, 786, 612, 6, fill=1, stroke=0)
        pen(c, "Sans-Bold", 9, TEAL)
        c.drawString(LEFT, 755, "ACREWORLD    /    RESEARCH")
        if self.starts:
            name = f"{len(self.starts):02}    /    {self.titles[len(self.starts) - 1]}"
            pen(c, "Sans", min(9.5, 340 / stringWidth(name, "Sans", 1)), MUTED)
            c.drawRightString(RIGHT, 755, name)
            c.linkRect("", "toc", (LEFT, 742, RIGHT, 774), relative=0)
        rule(c, 742)
        rule(c, 43)
        pen(c, "Sans-Bold", 8.5, MUTED)
        c.drawString(LEFT, 25, "AGRICULTURAL SYSTEMS     /     VOL. 01")
        c.drawRightString(RIGHT, 25, str(self.page))


def normalize(text: str) -> str:
    return text.split("\n---\n", 1)[1].translate(str.maketrans("–—‑", "---"))


def link(node: Tag, word: str, file: Path) -> str:
    url = str(node.get("href", ""))
    if not url.startswith(("https://", "http://")):
        chapter = INDEX.get((file.parent / url.partition("#")[0]).resolve())
        if not chapter:
            return word
        url = "#" + chapter
    return f'<link href="{escape(url)}" color="{TEAL}">{word}</link>'


def inline(node: PageElement, file: Path) -> str:
    if not isinstance(node, Tag):
        word = escape(str(node), quote=False).replace("ᵀ", "<super>T</super>")
        for digit, n in enumerate("₀₁₂"):
            word = word.replace(n, f"<sub>{digit}</sub>")
        return word
    inner = "".join(inline(child, file) for child in node.children)
    if node.name == "a":
        return link(node, inner, file)
    if node.name == "code":
        return f'<font name="Fixed" size="8.7">{inner}</font>'
    if node.name in ("em", "strong"):
        t = "b" if node.name == "strong" else "i"
        return f"<{t}>{inner}</{t}>"
    return inner


def style(
    name: str, font: str, size: float, leading: float, color: str = INK
) -> ParagraphStyle:
    return ParagraphStyle(
        name,
        fontName=font,
        fontSize=size,
        leading=leading,
        textColor=HexColor(color),
        allowWidows=0,
        allowOrphans=0,
    )


def styles() -> dict[str, ParagraphStyle]:
    body = style("p", "Text", 10.65, 15.1, BODY)
    body.spaceAfter = 8
    li = body.clone(
        "li", leftIndent=19, spaceAfter=5, bulletFontName="Sans-Bold", bulletFontSize=10
    )
    result = {"p": body, "li": li}
    for level, font, size, height, color in [
        ("h1", "Text", 26, 31, INK),
        ("h2", "Sans-Bold", 16, 19.5, TEAL),
        ("h3", "Sans-Bold", 12.6, 15.5, INK),
        ("h4", "Sans-Bold", 11, 14, CLAY),
    ]:
        heading = style(level, font, size, height, color)
        heading.keepWithNext = 1
        heading.spaceBefore = 9 if level != "h1" else 0
        heading.spaceAfter = 12 if level == "h1" else 6
        result[level] = heading
    return result


def widths(rows: list[list[Tag]]) -> list[float]:
    # Allocate the fixed width by typical content. Limit the effect of outliers.
    weights = []
    for col in zip(*rows, strict=True):
        lengths = [len(t.get_text()) for t in col]
        weights.append((max(lengths) * 0.3 + sum(lengths) / len(lengths) * 0.7) ** 0.55)
    base = 56 if len(weights) > 4 else 66
    extra = WIDTH - base * len(weights)
    return [base + extra * w / sum(weights) for w in weights]


def grid(tag: Tag, file: Path) -> Table:
    rows = [list(tr.find_all(["th", "td"])) for tr in tag.find_all("tr")]
    size = 9.45 if len(rows[0]) < 5 else 8.65
    top = style("head", "Sans-Bold", size, size * 1.24, WHITE)
    normal = style("cell", "Sans", size, size * 1.28, BODY)
    first = style("label", "Sans-Bold", size, size * 1.28, INK)
    data = [
        [
            Paragraph(
                inline(cell, file), top if i == 0 else first if j == 0 else normal
            )
            for j, cell in enumerate(row)
        ]
        for i, row in enumerate(rows)
    ]
    start, end = (0, 0), (-1, -1)
    design = TableStyle(
        [
            ("BACKGROUND", start, (-1, 0), HexColor(INK)),
            ("ROWBACKGROUNDS", (0, 1), end, [HexColor("#eff6f3"), HexColor("#fbfcfb")]),
            ("VALIGN", start, end, "TOP"),
            ("LINEBELOW", start, end, 0.45, HexColor(RULE)),
            ("TOPPADDING", start, end, 6),
            ("BOTTOMPADDING", start, end, 6),
        ]
    )
    return Table(
        data,
        colWidths=widths(rows),
        style=design,
        repeatRows=1,
        spaceBefore=4,
        spaceAfter=11,
    )


def equations(node: Tag) -> Paragraph:
    lines = node.get_text().strip().splitlines()
    s = style("formula", "Fixed", 9.2, 12.8, INK)
    s.leftIndent = s.rightIndent = 10
    s.backColor = HexColor(PALE)
    s.borderPadding = 7
    s.spaceBefore = 8
    s.spaceAfter = 15
    text = "<br/>".join(
        escape(line, quote=False).replace(" ", "&#160;") for line in lines
    )
    return Paragraph(text, s)


def chapter(doc: BeautifulSoup, file: Path) -> list[Flowable]:
    kinds = styles()
    if file.stem == "precedent":
        kinds["p"].fontSize = 10.4
        kinds["p"].leading = 14.5
        kinds["p"].spaceAfter = 6
    story: list[Flowable] = [PageBreak()]
    for node in doc.find_all(recursive=False):
        if node.name == "table":
            story.append(grid(node, file))
        elif node.name == "h2":
            heading = Section(inline(node, file), kinds["h2"])
            heading.target = f"{file.stem}-{len(story)}"
            story.append(heading)
        elif node.name in ("pre", "blockquote"):
            story.append(equations(node))
        elif node.name in ("ul", "ol"):
            for n, child in enumerate(node.find_all("li"), 1):
                badge = f"{n}." if node.name == "ol" else "•"
                story.append(
                    Paragraph(inline(child, file), kinds["li"], bulletText=badge)
                )
        else:
            story.append(Paragraph(inline(node, file), kinds[node.name]))
    return story


def render(docs: list[BeautifulSoup], pages: list[int]) -> tuple[list[int], bytes]:
    story: list[Flowable] = [PageBreak()]
    titles = []
    for file, doc in zip(PAGES, docs, strict=True):
        titles.append(doc.find_all("h1")[0].get_text())
        story.extend(chapter(doc, file))
    output = BytesIO()
    book = Book(output, titles, pages)
    book.build(story)
    if pages and pages != book.starts:
        raise ValueError("Chapter pagination changed between passes")
    return book.starts, output.getvalue()


def main() -> None:
    fonts()
    md = MarkdownIt("commonmark").enable("table")
    docs = [
        BeautifulSoup(md.render(normalize(f.read_text())), "html.parser") for f in PAGES
    ]
    starts, _ = render(docs, [])
    _, pdf = render(docs, starts)
    (OUT / "01-research.pdf").write_bytes(pdf)


if __name__ == "__main__":
    main()
