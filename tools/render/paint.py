# Strip the colour out of the take-4 face texture and paint it like a clown.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC='/home/claude/samuelling/scultera/sam/take4/texture.jpg'
src=Image.open(SRC).convert('RGB'); W,H=src.size; S=2
a=np.asarray(src).astype(np.float32)
L=(0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2])
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
def ell(cx,cy,rx,ry,feather):   # 1 inside, feathered to 0
    d=np.sqrt(((xx-cx)/rx)**2+((yy-cy)/ry)**2); return np.clip((1-d)/feather+0.5,0,1)
# 1. grey, with the contrast pushed so pores and creases read
g=np.clip((L-118)*1.25+118,0,255)
# 2. greasepaint: a thin chalky wash over the face; the skin underneath still shows
face=ell(1022,560,345,400,0.22)
white=np.clip(g*0.78+62,0,255)
base=g*(1-face)+white*face
rgb=np.stack([base,base,base],-1)
# 3. hair: whatever was dark and not face goes carrot red
hair=np.clip((105-L)/30,0,1)*(1-ell(1022,560,300,345,0.12))
hair=np.asarray(Image.fromarray((hair*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)/255
hl=np.clip(L/80,0.15,1.9)[...,None]
red=np.array([226,58,24],np.float32)*(0.25+0.8*hl)
rgb=rgb*(1-hair[...,None])+np.clip(red,0,255)*hair[...,None]
img=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8))
# 4. the makeup: put on by hand, badly. Rough edges, thin enough that the face reads through it.
rng=np.random.default_rng(7)
def noise(scale):
    n=rng.random((H//scale+2,W//scale+2)).astype(np.float32)
    return np.asarray(Image.fromarray((n*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
N1=noise(6); N2=noise(22)
def layer(): return Image.new('L',(W*S,H*S),0)
def P(pts): return [(x*S,y*S) for x,y in pts]
def over(img,mask,col,alpha=0.85,rough=0.5,blur=4,mult=0.8):
    m=np.asarray(mask.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255
    m=np.clip((m+(N1-0.5)*rough*0.6+(N2-0.5)*rough-0.5)*5+0.5,0,1)*(0.82+0.18*N1)*alpha
    b=np.asarray(img).astype(np.float32); det=np.clip(b.mean(-1,keepdims=True)/200,0.35,1.2)
    c=np.array(col,np.float32)*(1-mult+mult*det)
    return Image.fromarray(np.clip(b*(1-m[...,None])+c*m[...,None],0,255).astype(np.uint8))
def curve(pts,n=24):   # Catmull-Rom through the points
    out=[]; p=[pts[0]]+list(pts)+[pts[-1]]
    for i in range(1,len(p)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=[np.array(q,float) for q in p[i-1:i+3]]
            out.append(tuple(0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return out+[pts[-1]]
BLUE=(36,84,170); RED=(196,22,30); DARK=(18,16,20)
m=layer(); d=ImageDraw.Draw(m)
for cx,k in ((890,1.0),(1150,0.93)):                    # diamonds through the eyes, not quite a pair
    d.polygon(P([(cx,372),(cx+66*k,506),(cx+4,668*k+20),(cx-66*k,512)]),fill=255)
img=over(img,m,BLUE,alpha=0.8,rough=0.5,blur=5,mult=0.9)
m=layer(); d=ImageDraw.Draw(m)
for cx,cy in ((792,640),(1252,640)): d.ellipse(P([(cx-56,cy-56),(cx+56,cy+56)]),fill=255)   # blush
img=over(img,m,(205,48,52),alpha=0.5,rough=0.3,blur=14,mult=0.6)
# the painted mouth: his own lips, then far past them, corners dragged up toward the eyes
m=layer(); d=ImageDraw.Draw(m)
upper=curve([(832,600),(858,655),(905,684),(965,676),(1022,690),(1080,676),(1138,686),(1186,650),(1216,596)])
lower=curve([(1216,596),(1208,690),(1150,766),(1085,796),(1022,806),(960,798),(896,770),(842,694),(832,600)])
d.polygon(P(upper+lower),fill=255)
img=over(img,m,RED,alpha=0.86,rough=0.55,blur=5,mult=0.85)
m=layer(); d=ImageDraw.Draw(m); d.ellipse(P([(1022-62,590-58),(1022+62,590+60)]),fill=255)        # nose
img=over(img,m,RED,alpha=0.92,rough=0.3,blur=4,mult=0.7)
m=layer(); d=ImageDraw.Draw(m)
for sx in (-1,1):                                                                                   # thin high brows
    cx=1022+sx*135; d.arc(P([(cx-80,330),(cx+80,470)]),198 if sx<0 else 212,328 if sx<0 else 342,fill=255,width=11*S)
img=over(img,m,DARK,alpha=0.85,rough=0.35,blur=2,mult=0.2)
# 5. it has been crying: mascara run from the lower lids, down through the paint
import random; random.seed(4)
m=layer(); d=ImageDraw.Draw(m)
for cx,dx,n in ((872,-34,17),(900,6,13),(916,26,9),(1132,-22,10),(1150,4,15),(1172,38,18)):
    x=cx; y=530; pts=[(x,y)]
    for i in range(n): y+=random.uniform(13,22); x+=dx/n+random.uniform(-4,4); pts.append((x,y))
    for i in range(len(pts)-1): d.line(P([pts[i],pts[i+1]]),fill=int(255*(1-i/(n+6))),width=int(max(2,(11-i*0.45))*S))
    d.ellipse(P([(x-8,y-5),(x+8,y+16)]),fill=230)
for cx in (890,1150): d.ellipse(P([(cx-58,cx*0+498),(cx+58,548)]),fill=200)                         # smudged lower lids
img=over(img,m,(16,18,30),alpha=0.8,rough=0.4,blur=3,mult=0.15)
img.save('clown_tex.png'); img.crop((624,112,1424,912)).save('clown_face.png'); print('ok',img.size)
