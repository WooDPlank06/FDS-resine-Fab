"""Usage : python3 tools/make_qr.py <url> [dossier]. Écrit qr.png et etiquette-armoire.png (défaut : qr/)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.graphics.barcode.qr import QrCodeWidget

url, out = sys.argv[1], Path(sys.argv[2] if len(sys.argv) > 2 else "qr"); out.mkdir(parents=True, exist_ok=True)
w = QrCodeWidget(url, barLevel="Q")           # error correction Q (25 %)
w.qr.make() if hasattr(w.qr, "make") else None
n = w.qr.getModuleCount()
dark = lambda r, c: w.qr.isDark(r, c)

def qr_image(px_per_module=24, quiet=4):
    size = (n + 2 * quiet) * px_per_module
    im = Image.new("RGB", (size, size), "white"); d = ImageDraw.Draw(im)
    for r in range(n):
        for c in range(n):
            if dark(r, c):
                x, y = (c + quiet) * px_per_module, (r + quiet) * px_per_module
                d.rectangle([x, y, x + px_per_module - 1, y + px_per_module - 1], fill="#14201c")
    return im

qr = qr_image(); qr.save(out / "qr.png")

# printable label (DeVinci FabLab charter: white surface, 1px ink rules, brand gradient, magenta urgency block)
W, H = 1200, 1700
im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im)
import os
CANDIDATES = {
    "black": ["/usr/share/fonts/opentype/inter/Inter-Black.otf", "C:/Windows/Fonts/ariblk.ttf", "/System/Library/Fonts/Supplemental/Arial Black.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
    "bold": ["/usr/share/fonts/opentype/inter/Inter-Bold.otf", "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"],
    "reg": ["/usr/share/fonts/opentype/inter/Inter-Regular.otf", "C:/Windows/Fonts/arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"],
}
def font(kind, size):
    for p in CANDIDATES[kind]:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()
black, bold, semi, reg = "black", "bold", "bold", "reg"
INK, ORANGE, BLUE, MAGENTA, MAUVE = "#000000", "#f18904", "#0896b5", "#d41a5f", "#a080a6"
RED = "#c8201a"

d.rectangle([0, 0, W - 1, H - 1], outline=INK, width=3)
d.text((70, 70), "DEVINCI FABLAB · ESPACE RÉSINE", font=font(bold, 34), fill=INK)
d.text((70, 125), "Armoire de sécurité", font=font(black, 104), fill=INK)
# gradient band blue -> mauve -> magenta
def lerp(c1, c2, t): return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
for x in range(2, W - 2):
    t = x / (W - 1)
    col = lerp(rgb(BLUE), rgb(MAUVE), t * 2) if t < .5 else lerp(rgb(MAUVE), rgb(MAGENTA), (t - .5) * 2)
    d.line([(x, 280), (x, 310)], fill=col)
d.line([(2, 280), (W - 3, 280)], fill=INK, width=2); d.line([(2, 310), (W - 3, 310)], fill=INK, width=2)

q = qr.resize((900, 900), Image.NEAREST)
im.paste(q, ((W - 900) // 2, 390))
# swatches orange, blue, magenta in that order
sw = (W - 140) / 3          # three equal swatches spanning the content width (70 px margins)
for i, c in enumerate([ORANGE, BLUE, MAGENTA]):
    d.rectangle([round(70 + i * sw), 1310, round(70 + (i + 1) * sw), 1340], fill=c, outline=INK, width=2)
d.text((70, 1375), "Scannez ou approchez votre téléphone", font=font(black, 54), fill=INK)
d.text((70, 1450), "Règles de sécurité et contenu de l'armoire", font=font(reg, 40), fill=INK)
d.rectangle([70, 1535, W - 70, 1640], fill=RED, outline=INK, width=3)
d.text((W // 2, 1588), "Urgence : 112   ·   SAMU : 15", font=font(black, 50), fill="white", anchor="mm")
im.save(out / "etiquette-armoire.png")
print("modules:", n)
