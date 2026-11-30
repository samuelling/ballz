# The face as a floor: four big frames, looking straight up out of the tin.
import asyncio, numpy as np, json
from rshot import session
from PIL import Image, ImageDraw
N=720
async def go(shot,pg):
    out=Image.new('RGBA',(4*N,N),(0,0,0,0)); meta=[]
    mixes=[[[936,1.4],[1030,1.0]]]+[[[855,w],[1030,1.2],[936,1.0]] for w in (0.5,1.0,1.5)]
    for i,m in enumerate(mixes):
        kw=dict(w=N*2,h=N*2,dist=0.84,cy=-0.03,yaw=0,pitch=0,mix=m,light='flat')
        im=(await shot(**kw)).resize((N,N),Image.LANCZOS)
        if i==0: meta.append(await pg.evaluate('window.where()'))
        g=np.asarray((await shot(**kw,mc=[0,4,0])).resize((N,N),Image.LANCZOS)).astype(int); n=np.asarray(im).astype(int)
        mask=((g[:,:,1]-n[:,:,1])>70); ys,xs=np.where(mask)
        if i and len(xs)>50:
            meta.append(dict(cx=float(xs.mean()/N),cy=float(ys.mean()/N),x0=float(xs.min()/N),x1=float(xs.max()/N),y0=float(ys.min()/N),y1=float(ys.max()/N)))
            S=3; big=im.resize((N*S,N*S),Image.LANCZOS); d=ImageDraw.Draw(big); cols=np.where(mask.any(axis=0))[0]; x0,x1=cols[0],cols[-1]; tw=26
            def edge(x):
                yy=np.where(mask[:,int(round(min(max(x,x0),x1)))])[0]; return (yy[0],yy[-1]) if len(yy) else None
            k=0; x=x0+4
            while x+tw<x1-2:
                e0,em,e1=edge(x),edge(x+tw/2),edge(x+tw)
                if e0 and em and e1:
                    L=min((em[1]-em[0])*0.36,70)*(0.75+0.25*((k*7)%3)/2)
                    if L>6:
                        d.polygon([(x*S,(e0[0]-2)*S),((x+tw)*S,(e1[0]-2)*S),((x+tw/2+((k%2)-.5)*3)*S,(em[0]+L)*S)],fill=(232,226,200,255),outline=(70,60,50,255))
                        xb=x+tw/2; a0,am,a1=edge(xb),edge(xb+tw/2),edge(xb+tw)
                        if a0 and am and a1 and xb+tw<x1: d.polygon([(xb*S,(a0[1]+2)*S),((xb+tw)*S,(a1[1]+2)*S),((xb+tw/2)*S,(am[1]-L*0.85)*S)],fill=(214,206,178,255),outline=(70,60,50,255))
                x+=tw; k+=1
            a=im.split()[3]; im=big.resize((N,N),Image.LANCZOS); im.putalpha(a)
        out.alpha_composite(im,(i*N,0))
    out.save('face_big.webp',quality=78,method=6); print(json.dumps(meta))
    bg=Image.new('RGBA',out.size,(20,20,24,255)); bg.alpha_composite(out); bg.convert('RGB').resize((1440,360)).save('sheet_big.png')
asyncio.run(session(go))
