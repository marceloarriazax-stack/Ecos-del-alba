from PIL import Image, ImageDraw
import math
N=32
def base(pad):
    im=Image.new('RGBA',(N,N)); px=im.load()
    top=(20,24,52); mid=(120,52,72); low=(255,150,70)
    for y in range(N):
        t=y/(N-1)
        c=tuple(int(top[i]+(mid[i]-top[i])*min(1,t*1.6)) for i in range(3)) if t<.62 else tuple(int(mid[i]+(low[i]-mid[i])*((t-.62)/.38)) for i in range(3))
        for x in range(N): px[x,y]=c+(255,)
    d=ImageDraw.Draw(im)
    # sol del alba
    cx,cy=16,22
    for y in range(N):
        for x in range(N):
            r=math.hypot(x-cx,(y-cy)*1.0)
            if r<9.5 and y<=22: px[x,y]=(255,207,74,255) if r<8 else (255,170,60,255)
            elif 9.5<=r<12.5 and y<=22 and (x+y)%2==0: px[x,y]=(255,180,90,255)
    # estrellas
    for (x,y) in [(4,3),(9,6),(26,4),(22,8),(29,10),(3,10)]: px[x,y]=(255,246,216,255)
    # colina
    for x in range(N):
        h=int(23+2.2*math.sin(x/5.0)+ (1 if x%7==0 else 0))
        for y in range(h,N): px[x,y]=(34,74,52,255) if y>h else (88,150,72,255)
    # espada clavada
    sx=16
    for y in range(6,22): px[sx,y]=(230,237,243,255); px[sx+1,y]=(160,170,184,255)
    px[sx,5]=(255,255,255,255)
    for x in range(12,22): px[x,21]=(201,150,58,255)
    for y in range(22,26): px[sx,y]=(107,59,34,255); px[sx+1,y]=(80,40,22,255)
    px[sx,26]=(255,207,74,255); px[sx+1,26]=(255,207,74,255)
    # llama pequeña sobre la empuñadura
    for (x,y,c) in [(15,19,(255,106,61)),(18,19,(255,106,61)),(14,20,(255,178,56)),(19,20,(255,178,56))]: px[x,y]=c+(255,)
    return im
def outline(im):
    return im
for size,name,pad in [(192,'icon-192.png',0),(512,'icon-512.png',0)]:
    big=base(0).resize((size,size),Image.NEAREST); big.save('icons/'+name)
# maskable: arte al 76% centrado sobre fondo del cielo
for size,name in [(192,'maskable-192.png'),(512,'maskable-512.png')]:
    art=base(0).resize((int(size*.76),int(size*.76)),Image.NEAREST)
    bg=Image.new('RGBA',(size,size),(20,24,52,255)); 
    g=base(0).resize((size,size),Image.NEAREST)
    bg=g.copy(); bg.paste(art,((size-art.width)//2,(size-art.height)//2)); bg.save('icons/'+name)
base(0).resize((180,180),Image.NEAREST).convert('RGB').save('icons/apple-180.png')
base(0).resize((64,64),Image.NEAREST).save('icons/favicon-64.png')
