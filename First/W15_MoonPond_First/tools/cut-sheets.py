# sheets/ 의 셀 시트를 게임 출력 크기의 webp 로 자른다 : python tools/cut-sheets.py   (Pillow 필요)
#   sheets/fish_sheet.png    → Resources/Chars/Fish.webp     (3x2 칸, 한 칸 130x62)
#        윗줄 0~2 = 오른쪽을 보는 10점 · 20점 · 50점 물고기, 아랫줄 3~5 = 같은 물고기 좌우 반전(왼쪽으로 헤엄)
#        물고기마다 출력 크기(Define.js FishTypes 의 W x H)가 달라서, 그 비율의 판에 비율 그대로 넣은 뒤 칸 크기로 맞춘다.
#        (게임이 W x H 로 늘려 그리면 원래 비율로 돌아온다)
#   sheets/raccoon_sheet.png → Resources/Chars/Raccoon.webp  (2x1 칸, 한 칸 220x241 : 0 물속을 봄, 1 기뻐함)
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "Resources" / "Chars"
OUT.mkdir(parents=True, exist_ok=True)

def bbox(cell):
    return cell.getchannel("A").point(lambda v: 255 if v > 16 else 0).getbbox()

def fit(img, w, h):
    """img 를 w x h 투명 판 가운데에 비율 그대로(contain) 넣는다"""
    s = min(w / img.width, h / img.height)
    r = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
    board = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    board.paste(r, ((w - r.width) // 2, (h - r.height) // 2), r)
    return board

# ---------- 물고기 ----------
FISH_OUT = [(130, 62), (96, 48), (64, 34)]   # Define.js FishTypes 의 W, H (10점, 20점, 50점)
CW, CH = 130, 62                              # 칸 크기 = 가장 큰 출력 크기
src = Image.open(ROOT / "sheets" / "fish_sheet.png").convert("RGBA")
cw = src.width // 3
sheet = Image.new("RGBA", (CW * 3, CH * 2), (0, 0, 0, 0))
for i, (w, h) in enumerate(FISH_OUT):
    cell = src.crop((i * cw, 0, (i + 1) * cw, src.height))
    fish = cell.crop(bbox(cell))
    board = fit(fish, w * 4, h * 4).resize((CW, CH), Image.LANCZOS)
    sheet.paste(board, (i * CW, 0))
    sheet.paste(ImageOps.mirror(board), (i * CW, CH))
sheet.save(OUT / "Fish.webp", "WEBP", quality=90, method=6)

# ---------- 너구리 + 배 ----------
RW, RH = 220, 241
src = Image.open(ROOT / "sheets" / "raccoon_sheet.png").convert("RGBA")
cw = src.width // 2
cells = [src.crop((i * cw, 0, (i + 1) * cw, src.height)) for i in range(2)]
boxes = [bbox(c) for c in cells]
u = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))  # 두 칸 공통 영역 (배 위치가 같게)
sheet = Image.new("RGBA", (RW * 2, RH), (0, 0, 0, 0))
for i, c in enumerate(cells):
    sheet.paste(fit(c.crop(u), RW, RH), (i * RW, 0))
sheet.save(OUT / "Raccoon.webp", "WEBP", quality=90, method=6)

print("Fish.webp", CW * 3, "x", CH * 2, "/ Raccoon.webp", RW * 2, "x", RH)
