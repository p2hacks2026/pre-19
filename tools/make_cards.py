"""X（Twitter）に投稿したときに出る カード画像を作る（public/cards/<種類>-<姿>.jpg、1200x630）。
キャラの絵を変えたら、pre-19 フォルダで  python tools/make_cards.py  をもう一度動かす。"""
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
CHARA = ROOT / "public/images/chara"
OUT = ROOT / "public/cards"
FONT = "C:/Windows/Fonts/BIZ-UDGothicB.ttc"  # 1 = プロポーショナル
W, H = 1200, 630
INK, ORANGE = (31, 41, 69), (194, 87, 12)
STAGES = ["egg", "baby", "adult", "complete", "final", "ultimate"]


def colors():
    """config.ts から キャラの色を読む"""
    text = (ROOT / "src/game/config.ts").read_text(encoding="utf-8")
    return dict(re.findall(r"id: '(\w+)', egg: '[^']+', name: '[^']+', color: '(#\w+)'", text))


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def card(kind, stage, color):
    rgb = tuple(int(color[i:i + 2], 16) for i in (1, 3, 5))
    top, bottom = mix(rgb, (255, 255, 255), 0.82), mix(rgb, (255, 255, 255), 0.5)
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=mix(top, bottom, y / H))
    # キャラの後ろの ふんわりした光
    glow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(glow).ellipse([590, 25, 1170, 605], fill=215)
    im.paste((255, 255, 255), (0, 0), glow.filter(ImageFilter.GaussianBlur(38)))
    name = "egg-2" if stage == "egg" else f"{stage}-surprised"
    art = Image.open(CHARA / kind / f"{name}.png").convert("RGBA").resize((530, 530), Image.LANCZOS)
    im.paste(art, (615, 50), art)
    # 文字。左下は X が題名を重ねるので あけておく
    font = lambda size: ImageFont.truetype(FONT, size, index=1)
    d.text((70, 90), "今日のやること", font=font(54), fill=INK)
    d.text((70, 165), "全部", font=font(128), fill=ORANGE)
    d.text((70, 310), "やったモン！", font=font(92), fill=ORANGE)
    d.text((72, 440), "タップすると、飛び出すよ", font=font(38), fill=INK)
    im.save(OUT / f"{kind}-{stage}.jpg", quality=86, optimize=True)


OUT.mkdir(parents=True, exist_ok=True)
kinds = colors()
assert len(kinds) == len([p for p in CHARA.iterdir() if p.is_dir()]), kinds
for k, c in kinds.items():
    for s in STAGES:
        card(k, s, c)
print(len(kinds) * len(STAGES), "枚")
