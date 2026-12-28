# 원본 : ../Assets/W07_SpaceRemix  →  결과 : Resources/Images, Resources/Sound
# 실행 : python tools/prepare-assets.py   (W07_SpaceRemix 폴더에서)
# 그림은 게임에서 그려지는 가장 큰 크기에 맞춘다.
import os, shutil
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "..", "Assets", "W07_SpaceRemix")
IMG_OUT = os.path.join(ROOT, "Resources", "Images")
SND_OUT = os.path.join(ROOT, "Resources", "Sound")
os.makedirs(IMG_OUT, exist_ok=True)
os.makedirs(SND_OUT, exist_ok=True)


def save(img, name):
    img.save(os.path.join(IMG_OUT, name), "WEBP", quality=90)
    print(name, img.size)


# bg 720x1280 : 화면 크기 그대로
shutil.copyfile(os.path.join(SRC, "images", "bg.webp"), os.path.join(IMG_OUT, "bg.webp"))
print("bg.webp copied")

# 원본 tiles 4x2 칸 120 : 0 바닥, 1 운석, 2 배터리, 3 닫힌 기지, 4 열린 기지, 5 밝은 바닥, 6 화살표, 7 빈칸
# 게임 tiles 3x2 칸 120 : 칸 번호를 예전(5장)과 같게 맞춘다 → 1 운석, 2 배터리, 3 닫힌 기지, 4 열린 기지 (0, 5 는 비움)
#   - 그림은 112 로 줄여 가장자리 4px 를 비운다 (줄여 그릴 때 옆 칸 색이 번져 선이 보이는 것 방지)
#   - 바닥 두 칸은 ice.webp (2x1) 로 따로 뺀다 (꽉 찬 그림이라 옆 칸과 붙어 있으면 경계에 선이 생긴다)
tiles = Image.open(os.path.join(SRC, "images", "tiles.webp")).convert("RGBA")
T = 120
cells = [tiles.crop(((i % 4) * T, (i // 4) * T, (i % 4 + 1) * T, (i // 4 + 1) * T)) for i in range(8)]
out = Image.new("RGBA", (T * 3, T * 2), (0, 0, 0, 0))
for i in (1, 2, 3, 4):
    out.paste(cells[i].resize((112, 112), Image.LANCZOS), ((i % 3) * T + 4, (i // 3) * T + 4))
save(out, "tiles.webp")
ice = Image.new("RGBA", (T * 2, T), (0, 0, 0, 0))
ice.paste(cells[0], (0, 0))
ice.paste(cells[5], (T, 0))
save(ice, "ice.webp")

# robot : 원본 2x2 칸(200) → 3x2 칸(120) 시트로 다시 만든다
#   0 앞, 1 뒤, 2 오른쪽, 3 기뻐하기, 4 왼쪽(오른쪽을 좌우로 뒤집음), 5 빈칸
src = Image.open(os.path.join(SRC, "images", "robot.webp")).convert("RGBA")
cell = src.width // 2
frames = [src.crop(((i % 2) * cell, (i // 2) * cell, (i % 2 + 1) * cell, (i // 2 + 1) * cell)) for i in range(4)]
frames.append(ImageOps.mirror(frames[2]))
C = 120
sheet = Image.new("RGBA", (C * 3, C * 2), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.paste(f.resize((C, C), Image.LANCZOS), ((i % 3) * C, (i // 3) * C))
save(sheet, "robot.webp")

# Title 큰 로봇(기뻐하기) 220x220
save(frames[3].resize((220, 220), Image.LANCZOS), "robot_big.webp")

# lock : Stage 카드 60x77
save(Image.open(os.path.join(SRC, "images", "lock.webp")).convert("RGBA").resize((60, 77), Image.LANCZOS), "lock.webp")

# star : Result 큰 별 120x116 (카드의 작은 별도 이 그림을 줄여 쓴다)
star = Image.open(os.path.join(SRC, "images", "star.webp")).convert("RGBA").resize((120, 116), Image.LANCZOS)
save(star, "star.webp")
# 아직 못 얻은 별 : 회색으로 바꾸고 옅게 (색을 곱하면 노랑이 탁해지므로 그림을 따로 만든다)
gray = ImageOps.grayscale(star).point(lambda v: int(150 + v * 0.35))
off = Image.merge("RGBA", (gray, gray, gray.point(lambda v: min(255, v + 18)), star.getchannel("A").point(lambda a: int(a * 0.55))))
save(off, "star_off.webp")

for name in ["click.m4a", "slide.m4a", "bump.m4a", "eat.m4a", "open.m4a", "star.m4a", "win.m4a", "bgm.m4a"]:
    shutil.copyfile(os.path.join(SRC, "sounds", name), os.path.join(SND_OUT, name))
    print(name)

shutil.copyfile(os.path.join(SRC, "CREDITS.txt"), os.path.join(ROOT, "Resources", "CREDITS.txt"))
