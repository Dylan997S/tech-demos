#!/usr/bin/env python3
"""Generate crisp fictional sample documents for the OCR demo."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "samples"
OUT.mkdir(parents=True, exist_ok=True)

EN_REG = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
EN_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
ZH = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def draw_hline(draw: ImageDraw.ImageDraw, y: int, x0: int, x1: int, width: int = 3) -> None:
    draw.line((x0, y, x1, y), fill="black", width=width)


def english_invoice() -> None:
    w, h = 1400, 1800
    img = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(img)
    margin = 70
    d.rectangle((36, 36, w - 36, h - 36), outline="black", width=6)

    d.text((margin, 70), "NORTHWIND SAMPLE LOGISTICS", font=font(EN_BOLD, 48), fill="black")
    d.text((margin, 140), "COMMERCIAL INVOICE  /  SHIPPING LABEL", font=font(EN_BOLD, 32), fill="black")
    d.text((margin, 190), "FICTIONAL SAMPLE DOCUMENT  -  NOT A REAL SHIPMENT", font=font(EN_REG, 24), fill="black")
    draw_hline(d, 240, margin, w - margin, 4)

    meta = [
        ("Invoice No:", "INV-2048"),
        ("Tracking:", "NSL-88421-US"),
        ("Date:", "2026-03-18"),
        ("Service:", "GROUND DEMO"),
        ("Pieces:", "6 CARTONS"),
        ("Weight:", "12.4 KG"),
    ]
    y = 270
    for label, value in meta:
        d.text((margin, y), label, font=font(EN_BOLD, 30), fill="black")
        d.text((margin + 240, y), value, font=font(EN_REG, 30), fill="black")
        y += 48

    draw_hline(d, 570, margin, w - margin, 3)
    d.text((margin, 600), "SHIP FROM", font=font(EN_BOLD, 28), fill="black")
    d.text((760, 600), "SHIP TO", font=font(EN_BOLD, 28), fill="black")
    from_lines = [
        "Northwind Sample Logistics",
        "100 Demo Warehouse Road",
        "Portland OR 97201",
        "United States",
    ]
    to_lines = [
        "Harbor Desk Sample Co",
        "42 Fictional Pier Street",
        "Seattle WA 98101",
        "United States",
    ]
    y = 650
    for left, right in zip(from_lines, to_lines):
        d.text((margin, y), left, font=font(EN_REG, 28), fill="black")
        d.text((760, y), right, font=font(EN_REG, 28), fill="black")
        y += 44

    draw_hline(d, 850, margin, w - margin, 3)
    d.text((margin, 880), "ITEM", font=font(EN_BOLD, 28), fill="black")
    d.text((820, 880), "QTY", font=font(EN_BOLD, 28), fill="black")
    d.text((1040, 880), "AMOUNT", font=font(EN_BOLD, 28), fill="black")
    draw_hline(d, 930, margin, w - margin, 2)

    rows = [
        ("Oak Sample Crate", "2", "48.00"),
        ("Paper Packing Kit", "4", "16.00"),
        ("Demo Foam Inserts", "6", "18.00"),
    ]
    y = 960
    for name, qty, amount in rows:
        d.text((margin, y), name, font=font(EN_REG, 30), fill="black")
        d.text((840, y), qty, font=font(EN_REG, 30), fill="black")
        d.text((1040, y), amount, font=font(EN_REG, 30), fill="black")
        y += 56

    draw_hline(d, 1140, margin, w - margin, 3)
    d.text((margin, 1170), "TOTAL USD", font=font(EN_BOLD, 34), fill="black")
    d.text((1040, 1170), "82.00", font=font(EN_BOLD, 34), fill="black")

    d.text((margin, 1280), "NOTES", font=font(EN_BOLD, 28), fill="black")
    notes = [
        "Handle as sample freight for OCR demonstration only.",
        "No customer, payment, or customs data is included.",
        "Keep dry. Do not stack above two demo cartons.",
        "Contact: samples@example.test",
    ]
    y = 1330
    for line in notes:
        d.text((margin, y), line, font=font(EN_REG, 26), fill="black")
        y += 42

    d.rectangle((margin, 1540, w - margin, 1680), outline="black", width=3)
    d.text((margin + 24, 1570), "SCAN CODE  NSL-88421-US", font=font(EN_BOLD, 32), fill="black")
    d.text((margin + 24, 1620), "INVOICE INV-2048   PAGE 1 OF 1", font=font(EN_REG, 26), fill="black")

    img.save(OUT / "english-invoice.png", "PNG")


def chinese_receipt() -> None:
    w, h = 1400, 1800
    img = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(img)
    margin = 70
    d.rectangle((36, 36, w - 36, h - 36), outline="black", width=6)

    d.text((margin, 70), "青石巷便利店", font=font(ZH, 56), fill="black")
    d.text((margin, 150), "虚构收银小票  /  装箱单", font=font(ZH, 36), fill="black")
    d.text((margin, 210), "本单据为演示样本  不含真实客户资料", font=font(ZH, 28), fill="black")
    draw_hline(d, 270, margin, w - margin, 4)

    meta = [
        ("单据号", "XS-2026-0318"),
        ("日期", "2026年3月18日"),
        ("收银员", "演示员甲"),
        ("门店", "青石巷一样店"),
    ]
    y = 300
    for label, value in meta:
        d.text((margin, y), f"{label}：{value}", font=font(ZH, 32), fill="black")
        y += 52

    draw_hline(d, 530, margin, w - margin, 3)
    d.text((margin, 560), "商品", font=font(ZH, 32), fill="black")
    d.text((760, 560), "数量", font=font(ZH, 32), fill="black")
    d.text((1040, 560), "金额", font=font(ZH, 32), fill="black")
    draw_hline(d, 615, margin, w - margin, 2)

    rows = [
        ("茉莉花茶", "2", "18.00"),
        ("手工皂", "1", "12.50"),
        ("棉布袋", "3", "27.00"),
        ("演示笔记本", "1", "9.90"),
    ]
    y = 650
    for name, qty, amount in rows:
        d.text((margin, y), name, font=font(ZH, 34), fill="black")
        d.text((780, y), qty, font=font(ZH, 34), fill="black")
        d.text((1040, y), amount, font=font(ZH, 34), fill="black")
        y += 64

    draw_hline(d, 920, margin, w - margin, 3)
    d.text((margin, 960), "合计", font=font(ZH, 40), fill="black")
    d.text((1040, 960), "67.40", font=font(ZH, 40), fill="black")

    d.text((margin, 1060), "收货信息", font=font(ZH, 32), fill="black")
    ship = [
        "收货人：示例客户",
        "地址：演示路88号",
        "电话：000-0000-0000",
        "备注：仅用于本地文字识别演示",
    ]
    y = 1120
    for line in ship:
        d.text((margin, y), line, font=font(ZH, 32), fill="black")
        y += 52

    d.rectangle((margin, 1380, w - margin, 1560), outline="black", width=3)
    d.text((margin + 24, 1410), "装箱核对  XS-2026-0318", font=font(ZH, 34), fill="black")
    d.text((margin + 24, 1470), "共 7 件样品    第 1 页 共 1 页", font=font(ZH, 30), fill="black")

    d.text((margin, 1620), "谢谢惠顾  欢迎再次光临演示商店", font=font(ZH, 30), fill="black")

    img.save(OUT / "chinese-receipt.png", "PNG")


if __name__ == "__main__":
    english_invoice()
    chinese_receipt()
    print(f"Wrote samples to {OUT}")
