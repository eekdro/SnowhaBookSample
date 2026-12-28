# 에셋 준비 : ../Assets/W03_MolePang 원본을 게임 출력 크기로 줄여 Resources/ 에 복사한다.
# 실행 : python tools/prepare-assets.py  (프로젝트 폴더에서)
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / "Assets" / "W03_MolePang"
IMG_OUT = ROOT / "Resources" / "Images"
SND_OUT = ROOT / "Resources" / "Sound"
IMG_OUT.mkdir(parents=True, exist_ok=True)
SND_OUT.mkdir(parents=True, exist_ok=True)

# 파일 이름 : (출력 너비, 출력 높이)  - 게임 화면에 그려지는 크기
SIZES = {
    "bg.webp": (720, 1280),
    "mole.webp": (360, 360),   # 2x2 칸, 한 칸 180x180
    "hole.webp": (220, 118),
    "hammer.webp": (150, 166),
    "star.webp": (64, 62),
    "clock.webp": (64, 69),
}

for name, size in SIZES.items():
    im = Image.open(SRC / "images" / name).convert("RGBA")
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    im.save(IMG_OUT / name, "WEBP", quality=90, method=6)
    print(name, im.size)

for f in (SRC / "sounds").glob("*.m4a"):
    shutil.copy2(f, SND_OUT / f.name)
    print(f.name)

shutil.copy2(SRC / "CREDITS.txt", ROOT / "Resources" / "CREDITS.txt")
