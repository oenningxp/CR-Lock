import io, subprocess
from PIL import Image

ORANGE1, ORANGE2 = "#ff8a3d", "#e2600f"

def badge_crisp(w=1000, h=520):
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 1000 520">
  <defs><linearGradient id="o" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{ORANGE1}"/><stop offset="1" stop-color="{ORANGE2}"/></linearGradient></defs>
  <rect x="20" y="20" width="960" height="480" rx="90" fill="url(#o)"/>
  <text x="500" y="350" text-anchor="middle" font-family="DejaVu Sans, Arial" font-weight="800"
        font-size="260" fill="#111">1080p</text>
</svg>'''
    return Image.open(io.BytesIO(subprocess.run(['rsvg-convert'],input=svg.encode(),capture_output=True,check=True).stdout)).convert("RGBA")

def badge_bad(target_w, low_w=64, jpeg_q=22):
    """1080p 'com resolução ruim': encolhe, comprime em JPEG e amplia sem suavizar."""
    b = badge_crisp()
    ratio = b.height / b.width
    small = b.resize((low_w, round(low_w * ratio)), Image.BILINEAR)
    alpha = small.getchannel("A").point(lambda a: 255 if a > 110 else 0)
    buf = io.BytesIO()
    bg = Image.new("RGB", small.size, (21, 22, 26))
    bg.paste(small, mask=small.getchannel("A"))
    bg.save(buf, "JPEG", quality=jpeg_q)
    jpg = Image.open(buf).convert("RGBA")
    jpg.putalpha(alpha)
    return jpg.resize((target_w, round(target_w * ratio)), Image.NEAREST)

def svg_png(svg, w):
    return Image.open(io.BytesIO(subprocess.run(['rsvg-convert','-w',str(w)],input=svg.encode(),capture_output=True,check=True).stdout)).convert("RGBA")

BG = '''<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#1c1d22"/><stop offset="1" stop-color="#0b0b0d"/></linearGradient></defs>'''

# ---- logo quadrado ----
logo = svg_png(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{BG}<rect width="512" height="512" rx="112" fill="url(#bg)"/></svg>', 512)
bb = badge_bad(400)
logo.alpha_composite(bb, ((512 - bb.width)//2, (512 - bb.height)//2))
logo.save("logo.png")
for s in (48, 96, 128):
    logo.resize((s, s), Image.LANCZOS).save(f"../extension/icons/icon-{s}.png")

# ---- banner ----
banner = svg_png(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640">{BG}
<rect width="1280" height="640" fill="url(#bg)"/>
<text x="520" y="320" font-family="DejaVu Sans, Arial, sans-serif" font-weight="800" font-size="132" fill="#f2f2f2">CR<tspan fill="#ff7a29">-</tspan>Lock</text>
<text x="526" y="392" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" fill="#9a9ba3">Qualidade máxima na Crunchyroll, travada.</text>
</svg>''', 1280)
bb = badge_bad(340)
banner.alpha_composite(bb, (120, (640 - bb.height)//2 + 10))
banner.save("banner.png")
print("ok")
