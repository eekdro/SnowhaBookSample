# 원본 : ../Assets/W04_PipeStage  →  결과 : Resources/Images, Resources/Sound
# 실행 : python tools/prepare-assets.py   (W04_PipeStage 폴더에서)
# 그림은 게임에서 그려지는 가장 큰 크기에 맞춘다. (원본보다 크게 쓰는 그림은 원본 그대로 복사)
import os, shutil
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "..", "Assets", "W04_PipeStage")
IMG_OUT = os.path.join(ROOT, "Resources", "Images")
SND_OUT = os.path.join(ROOT, "Resources", "Sound")
os.makedirs(IMG_OUT, exist_ok=True)
os.makedirs(SND_OUT, exist_ok=True)

# 파일 : 출력 크기 (None = 원본 그대로)
#   pipe 120칸 : 칸 크기 100~130 (3x3 판 130 은 원본보다 조금 크다)
#   faucet 190x161 : Title 장식이 원본 크기, Play 는 110~150
#   flower 180 폭 : Title 장식이 원본 크기, Play 는 105~140
#   lock : Stage 카드에서 60x77
IMAGES = {
    "bg.webp": None,
    "pipe.webp": None,
    "faucet.webp": None,
    "flower_dry.webp": None,
    "flower_bloom.webp": None,
    "lock.webp": (60, 77),
}

for name, size in IMAGES.items():
    src = os.path.join(SRC, "images", name)
    dst = os.path.join(IMG_OUT, name)
    if size is None:
        shutil.copyfile(src, dst)
    else:
        Image.open(src).convert("RGBA").resize(size, Image.LANCZOS).save(dst, "WEBP", quality=90)
    print(name, Image.open(dst).size)

for name in ["click.m4a", "rotate.m4a", "water.m4a", "win.m4a", "bgm.m4a"]:
    shutil.copyfile(os.path.join(SRC, "sounds", name), os.path.join(SND_OUT, name))
    print(name)

shutil.copyfile(os.path.join(SRC, "CREDITS.txt"), os.path.join(ROOT, "Resources", "CREDITS.txt"))
