# 그림 · 소리 자료를 게임 폴더(Resources/)로 옮긴다 : python tools/make-assets.py
# 원본 : ../Assets/W13_BunnyCafe (images/, sounds/)
# - 그림은 출력 크기의 2배(원본 크기 그대로)로 넣는다. Loading.json 의 HighResolution 을 켜서 선명하게 그린다.
#   (바닥 블록 280px → 화면 140px, 벽 700x810 → 350x405, 손님 칸 256 → 128 ...)
# - 파티클용 작은 그림(코인 · 하트 · 화난 구름)은 foods.webp 에서 잘라 100x100 으로 만든다.
import os, shutil, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
SRC = os.path.join(os.path.dirname(GAME), "Assets", "W13_BunnyCafe")
if len(sys.argv) > 1: SRC = sys.argv[1]

COPY = {
    "BG":    ["bg_title.webp", "bg_play.webp"],
    "Room":  ["tiles.webp", "wall_l.webp", "wall_r.webp", "counter.webp", "oven.webp", "table.webp", "stool.webp", "plant.webp"],
    "Chars": ["bunny.webp", "guests.webp"],
    "UI":    ["foods.webp", "tray.webp", "card.webp", "btn_pink.webp"],
}
SOUNDS = ["pop.m4a", "coin.m4a", "click.m4a", "bgm.m4a"]
FX = {"Coin.webp": 3, "Heart.webp": 4, "Cloud.webp": 5}     # foods.webp 칸 번호 (가로 3칸 x 세로 2칸, 칸 200x200)

def out(*p):
    path = os.path.join(GAME, "Resources", *p)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    return path

for folder, files in COPY.items():
    for f in files:
        shutil.copyfile(os.path.join(SRC, "images", f), out(folder, f))
for f in SOUNDS:
    shutil.copyfile(os.path.join(SRC, "sounds", f), out("Sound", f))

foods = Image.open(os.path.join(SRC, "images", "foods.webp")).convert("RGBA")
for name, i in FX.items():
    c, r = i % 3, i // 3
    cell = foods.crop((c * 200, r * 200, c * 200 + 200, r * 200 + 200)).resize((100, 100), Image.LANCZOS)
    cell.save(out("Fx", name), "WEBP", quality=90)

shutil.copyfile(os.path.join(SRC, "CREDITS.txt"), out("CREDITS.txt"))
print("done :", os.path.join(GAME, "Resources"))
