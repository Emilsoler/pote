# Separa cada logo de su fondo (blanco, gris o difuminado) y lo recorta al contorno del dibujo.
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
src, out = sys.argv[1], sys.argv[2]

def corazon(a, cx, cy, r):
    """Borra el corazón de 'me gusta' que quedó pegado de la captura."""
    yy, xx = np.ogrid[:a.shape[0], :a.shape[1]]
    return (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r

def guardar(im, n):
    al = im.getchannel('A').point(lambda v: 0 if v < 70 else v)
    im.putalpha(al)
    bb = al.point(lambda v: 255 if v > 120 else 0).getbbox()
    im = im.crop(bb)
    im.save(f'{out}/{n}.webp', 'WEBP', quality=92, method=6)
    print(n, im.size)

def claro_fuera(n, umbral=205, sat=40, heart=None, recorte=None):
    """Logos oscuros sobre fondo claro: el fondo claro y poco saturado se vuelve transparente."""
    im = Image.open(f'{src}/{n}.png').convert('RGBA')
    if recorte: im = im.crop(recorte)
    a = np.array(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    luz = (r + g + b) / 3
    fondo = (luz > umbral) & ((mx - mn) < sat)
    # borde suave: semitransparente entre umbral-40 y umbral
    alfa = np.clip((umbral - luz) / 40 * 255, 0, 255)
    alfa = np.where((mx - mn) >= sat, 255, alfa)
    alfa = np.where(fondo, 0, alfa)
    if heart: alfa[corazon(a, *heart)] = 0
    a[..., 3] = alfa
    guardar(Image.fromarray(a.astype('uint8')), n)

def oscuro_fuera(n, umbral=40, heart=None):
    """Logos claros sobre un círculo negro: el negro se vuelve transparente y queda el dibujo."""
    im = Image.open(f'{src}/{n}.png').convert('RGBA')
    a = np.array(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    luz = (r + g + b) / 3
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    # Solo dentro del disco negro (lo de afuera es la foto difuminada)
    oscuro = luz < 60
    ys, xs = np.nonzero(oscuro)
    cy, cx = np.median(ys), np.median(xs)
    rad = (np.percentile(xs, 99) - np.percentile(xs, 1)) / 2 * 0.97
    yy, xx = np.ogrid[:a.shape[0], :a.shape[1]]
    dentro = (xx - cx) ** 2 + (yy - cy) ** 2 <= rad * rad
    alfa = np.clip((np.maximum(luz, (mx - mn) * 1.5) - umbral) / 50 * 255, 0, 255)
    alfa = np.where(dentro, alfa, 0)
    if heart: alfa[corazon(a, *heart)] = 0
    a[..., 3] = alfa
    guardar(Image.fromarray(a.astype('uint8')), n)

def disco(n, heart=None):
    """Logos que son un disco con dibujo (LUKS): se queda el disco entero, sin el fondo de alrededor."""
    im = Image.open(f'{src}/{n}.png').convert('RGBA')
    a = np.array(im).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    luz = (r + g + b) / 3
    logo = (luz < 90) | ((mx - mn) > 80)
    ys, xs = np.nonzero(logo)
    cy, cx = (np.percentile(ys, 2) + np.percentile(ys, 98)) / 2, (np.percentile(xs, 2) + np.percentile(xs, 98)) / 2
    rad = (np.percentile(xs, 98) - np.percentile(xs, 2)) / 2 * 0.985
    if heart:  # tapa el corazón con el color del disco de al lado
        m = corazon(a, *heart)
        hx, hy, hr = heart
        vec = np.array([cx - hx, cy - hy]); vec = vec / np.linalg.norm(vec)
        sx, sy = int(hx + vec[0] * (hr + 10)), int(hy + vec[1] * (hr + 10))
        a[m, :3] = a[sy, sx, :3]
    big = Image.new('L', (a.shape[1] * 4, a.shape[0] * 4), 0)
    ImageDraw.Draw(big).ellipse([(cx - rad) * 4, (cy - rad) * 4, (cx + rad) * 4, (cy + rad) * 4], fill=255)
    a[..., 3] = np.array(big.resize((a.shape[1], a.shape[0]), Image.LANCZOS))
    guardar(Image.fromarray(a.astype('uint8')), n)

claro_fuera('accotto', umbral=200)
claro_fuera('albuixech', umbral=225, recorte=(0, 0, 340, 400))
claro_fuera('ginza', umbral=200, heart=(330, 355, 30))
claro_fuera('meyer', umbral=175, sat=85, heart=(740 - 400, 352, 30))
disco('luks', heart=(1091 - 800, 303, 22))
oscuro_fuera('maddalena')
oscuro_fuera('rovira', heart=(1914 - 1600, 336, 26))
oscuro_fuera('vittura', heart=(1114 - 800, 318, 26))
