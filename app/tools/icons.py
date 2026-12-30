# 앱 아이콘과 첫 화면 그림을 만듦. 원본: 게임이 그린 18시 사무실(full_S5.png, 논리 좌표 x -30..230, y 0..106, 5배)
# 쓰는 법: python3 icons.py <full_S5.png> <logo600.png> <android res 폴더>
import sys
from PIL import Image, ImageDraw
src, logo, res = sys.argv[1:4]
S, X0 = 5, -30
full = Image.open(src).convert('RGB')
L = lambda x0, y0, x1, y1: full.crop(((x0 - X0) * S, y0 * S, (x1 - X0) * S, y1 * S))
W, TOP = 158, 52                                   # 둥근 틀에 잘려도 시계와 사람이 남도록 위에 벽을 더 둠
x0 = 96 - W // 2                                   # 로고와 같은 가운데(x 96)
art = Image.new('RGB', (W * S, W * S))
scene = L(x0, 0, x0 + W, 106)
for x in range(141, x0 + W, 14):                   # 원래 자리의 시계와 달력을 벽으로 덮음
    scene.paste(L(186, 0, 200, 50), ((x - x0) * S, 0)); scene.paste(L(186, 43, 200, 50), ((x - x0) * S, 50 * S))
tile = L(192, 4, 204, 28)
for k in range(0, W, 12):
    for r in range(0, TOP, 24): art.paste(tile, (k * S, r * S))
art.paste(L(143, 6, 185, 27), ((W - 42) // 2 * S, (TOP - 23) * S))   # 시계를 창 위 가운데로
art.paste(scene, (0, TOP * S))
art.save(res + '/../../../../../tools/icon-art.png')
dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
lg = Image.open(logo).convert('RGB')
for d, k in dens.items():
    fg = art.resize((round(108 * k),) * 2, Image.LANCZOS); fg.save(f'{res}/mipmap-{d}/ic_launcher_foreground.png')
    n = round(48 * k); sq = lg.resize((n, n), Image.LANCZOS); sq.save(f'{res}/mipmap-{d}/ic_launcher.png')
    big = art.resize((n * 4 * 3 // 2,) * 2, Image.LANCZOS); m = (big.width - n * 4) // 2; big = big.crop((m, m, m + n * 4, m + n * 4))   # 둥근 틀이 보여 주는 가운데 2/3
    mask = Image.new('L', big.size, 0); ImageDraw.Draw(mask).ellipse((0, 0, big.width - 1, big.height - 1), fill=255)
    rd = Image.new('RGBA', big.size, (0, 0, 0, 0)); rd.paste(big, (0, 0), mask); rd.resize((n, n), Image.LANCZOS).save(f'{res}/mipmap-{d}/ic_launcher_round.png')
# 첫 화면: 남색 바탕 가운데에 로고
INK = (43, 33, 64)
def splash(w, h):
    im = Image.new('RGB', (w, h), INK); n = max(120, min(w, h) * 2 // 5 // 120 * 120); p = lg.resize((n, n), Image.NEAREST if n % 120 == 0 else Image.LANCZOS); im.paste(p, ((w - n) // 2, (h - n) // 2)); return im
splash(480, 320).save(f'{res}/drawable/splash.png')
for d, (w, h) in {'mdpi': (320, 480), 'hdpi': (480, 800), 'xhdpi': (720, 1280), 'xxhdpi': (960, 1600), 'xxxhdpi': (1280, 1920)}.items():
    splash(w, h).save(f'{res}/drawable-port-{d}/splash.png'); splash(h, w).save(f'{res}/drawable-land-{d}/splash.png')
print('ok')
