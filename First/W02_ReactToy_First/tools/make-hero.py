# 고양이 Hero 이미지 생성 스크립트 (원본 이미지 없음, 코드로 그림)
# 실행 : python tools/make-hero.py   → Resources/Characters/Hero.webp (360x360, 투명 배경)
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "Resources" / "Characters" / "Hero.webp"
SIZE = 360          # 게임에 그려지는 크기 (Play 화면 Hero 오브젝트 360x360)
S = 4               # 4배로 그린 뒤 줄여서 가장자리를 부드럽게
W = SIZE * S

def p(*v):          # 360 기준 좌표 → 확대 좌표
    return [int(x * S) for x in v]

img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

OUTLINE = (60, 40, 30, 255)
FUR = (255, 170, 70, 255)
FUR_DARK = (230, 130, 40, 255)
CAPE = (220, 50, 60, 255)
LW = 5 * S

# 망토 (Hero)
d.polygon([tuple(p(95, 230)), tuple(p(265, 230)), tuple(p(320, 350)), tuple(p(40, 350))], fill=CAPE, outline=OUTLINE)
d.line([tuple(p(95, 230)), tuple(p(40, 350)), tuple(p(320, 350)), tuple(p(265, 230))], fill=OUTLINE, width=LW, joint="curve")

# 몸통
d.ellipse(p(100, 220, 260, 345), fill=FUR, outline=OUTLINE, width=LW)
d.ellipse(p(140, 250, 220, 335), fill=(255, 230, 200, 255))

# 귀
d.polygon([tuple(p(78, 125)), tuple(p(95, 30)), tuple(p(160, 85))], fill=FUR, outline=OUTLINE, width=LW)
d.polygon([tuple(p(282, 125)), tuple(p(265, 30)), tuple(p(200, 85))], fill=FUR, outline=OUTLINE, width=LW)
d.polygon([tuple(p(98, 105)), tuple(p(104, 55)), tuple(p(140, 88))], fill=(255, 150, 160, 255))
d.polygon([tuple(p(262, 105)), tuple(p(256, 55)), tuple(p(220, 88))], fill=(255, 150, 160, 255))

# 머리
d.ellipse(p(60, 65, 300, 255), fill=FUR, outline=OUTLINE, width=LW)
# 이마 줄무늬
for x in (160, 180, 200):
    d.line([tuple(p(x, 75)), tuple(p(x, 110))], fill=FUR_DARK, width=8 * S)

# 가면 (Hero)
d.rounded_rectangle(p(85, 130, 275, 180), radius=25 * S, fill=(40, 60, 140, 255))
# 눈
for cx in (135, 225):
    d.ellipse(p(cx - 22, 133, cx + 22, 177), fill=(255, 255, 255, 255))
    d.ellipse(p(cx - 12, 140, cx + 12, 172), fill=(30, 30, 30, 255))
    d.ellipse(p(cx - 6, 144, cx + 2, 152), fill=(255, 255, 255, 255))

# 코 · 입
d.polygon([tuple(p(170, 190)), tuple(p(190, 190)), tuple(p(180, 202))], fill=(255, 110, 130, 255))
d.arc(p(155, 192, 182, 220), 20, 160, fill=OUTLINE, width=4 * S)
d.arc(p(178, 192, 205, 220), 20, 160, fill=OUTLINE, width=4 * S)

# 볼
d.ellipse(p(92, 188, 122, 210), fill=(255, 130, 130, 160))
d.ellipse(p(238, 188, 268, 210), fill=(255, 130, 130, 160))

# 수염
for dy in (-8, 6):
    d.line([tuple(p(120, 200 + dy)), tuple(p(55, 192 + dy * 2))], fill=OUTLINE, width=3 * S)
    d.line([tuple(p(240, 200 + dy)), tuple(p(305, 192 + dy * 2))], fill=OUTLINE, width=3 * S)

img = img.resize((SIZE, SIZE), Image.LANCZOS)
OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT, "WEBP", quality=90, method=6)
print("saved", OUT, img.size)
