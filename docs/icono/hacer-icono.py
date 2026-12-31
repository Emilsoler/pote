# Arma el ícono de POTE (la P con un motor atrás). Necesita Pillow y rhd900.ttf: Red Hat Display a peso 900, sacada de ../fonts con fontTools.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import re
VIOLETA='#6744A2'; OSCURO='#4A2C7E'; LILA='#9D7CD3'; MENTA='#93CC9F'; HUESO='#F3F0E9'; TINTA='#221833'
# Motor (estilo pictograma), en coordenadas de 512
motor=[
 ('circ',(108,286,74)),                  # ventilador
 ('circ',(414,240,40)),                  # polea grande
 ('circ',(420,338,28)),                  # polea chica
 ('poly',[(392,232),(436,232),(446,338),(396,338)]),  # correa
 ('rect',(150,150,362,198,16)),          # tapa de válvulas
 ('rect',(130,192,382,352,20)),          # block
 ('poly',[(150,346),(362,346),(346,390),(166,390)]),  # cárter
]+[('rect',(x-12,112,x+12,154,6)) for x in (183,231,279,327)]+[('circ',(x,110,15)) for x in (183,231,279,327)]
aletas=[(150,y,362,y+10) for y in (220,250,280,310)]
detalles=[('circ',(108,286,22)),('circ',(414,240,14)),('circ',(420,338,10))]+[('aspa',(108,286,a)) for a in (20,110,200,290)]
def png(n, maskable=False, fondo=True):
    S=4; W=512*S; img=Image.new('RGBA',(W,W),(0,0,0,0)); d=ImageDraw.Draw(img)
    k = 0.82 if maskable else 1.0      # el ícono «maskable» deja margen para el recorte del celular
    off = 256*(1-k)
    t=lambda x: (off + x*k)*S
    if fondo:
        if maskable: d.rectangle((0,0,W,W),fill=VIOLETA)
        else: d.rounded_rectangle((0,0,W-1,W-1),radius=112*S,fill=VIOLETA)
    capa=Image.new('RGBA',(W,W),(0,0,0,0)); m=ImageDraw.Draw(capa)
    import math
    def pinta(tipo,g,col):
        if tipo=='rect':
            x0,y0,x1,y1,r=g; m.rounded_rectangle((t(x0),t(y0),t(x1),t(y1)),radius=r*k*S,fill=col)
        elif tipo=='circ':
            cx,cy,r=g; m.ellipse((t(cx-r),t(cy-r),t(cx+r),t(cy+r)),fill=col)
        elif tipo=='aspa':
            cx,cy,ang=g; a1=math.radians(ang); a2=math.radians(ang+48)
            pts=[(cx+26*math.cos(a1),cy+26*math.sin(a1)),(cx+62*math.cos(a1),cy+62*math.sin(a1)),(cx+62*math.cos(a2),cy+62*math.sin(a2)),(cx+26*math.cos(a2),cy+26*math.sin(a2))]
            m.polygon([(t(x),t(y)) for x,y in pts],fill=col)
        else: m.polygon([(t(x),t(y)) for x,y in g],fill=col)
    for tipo,g in motor: pinta(tipo,g,LILA)
    for tipo,g in detalles: pinta(tipo,g,OSCURO)
    for x0,y0,x1,y1 in aletas: m.rounded_rectangle((t(x0),t(y0),t(x1),t(y1)),radius=5*k*S,fill=VIOLETA)
    img.alpha_composite(capa)
    # La P: sombra y letra
    f=ImageFont.truetype('rhd900.ttf', int(372*k*S))
    bb=d.textbbox((0,0),'P',font=f)
    w=bb[2]-bb[0]; h=bb[3]-bb[1]
    x=W/2 - w/2 - bb[0] + 6*k*S; y=W/2 - h/2 - bb[1] + 6*k*S
    sombra=Image.new('RGBA',(W,W),(0,0,0,0)); ImageDraw.Draw(sombra).text((x+10*k*S,y+12*k*S),'P',font=f,fill=(34,24,51,150))
    img.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(10*k*S)))
    d=ImageDraw.Draw(img); d.text((x,y),'P',font=f,fill=HUESO,stroke_width=int(10*k*S),stroke_fill=OSCURO)
    d.text((x,y),'P',font=f,fill=HUESO)
    return img.resize((n,n),Image.LANCZOS)
import sys
png(1024).save('muestra.png')
png(512,True).save('icono-512-maskable.png')
png(512).save('icono-512.png'); png(192).save('icono-192.png'); png(180,True).convert('RGB').save('apple-touch-icon.png')
png(64).save('favicon-64.png'); png(32).save('favicon-32.png')
print('ok')
