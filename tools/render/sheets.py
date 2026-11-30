# Render the clown-painted bust into two sprite sheets for the game.
import asyncio, numpy as np
from rshot import session
from PIL import Image
GRIN=[[936,1.3],[1030,1.0]]
FW,FH=200,240; JW,JH=300,360
def fade(im,frac=0.2):
    a=np.asarray(im).copy(); h=a.shape[0]; n=int(h*frac)
    ramp=np.clip(np.linspace(1,0,n)*1.15,0,1)**1.5
    a[h-n:,:,3]=(a[h-n:,:,3]*ramp[:,None]).astype(np.uint8); return Image.fromarray(a)
async def go(shot,pg):
    turn=Image.new('RGBA',(7*FW,6*FH),(0,0,0,0)); jaw=Image.new('RGBA',(6*JW,JH),(0,0,0,0))
    async def fr(w,h,**o): return fade((await shot(w=w*2,h=h*2,dist=0.96,**o)).resize((w,h),Image.LANCZOS))
    for r,p in enumerate((-22,0,22)):
        for c,y in enumerate(range(-60,61,20)):
            turn.alpha_composite(await fr(FW,FH,yaw=y,pitch=p,mix=GRIN,gaze=[max(-26,min(26,-y*0.6)),p*0.6]),(c*FW,r*FH))
    for i in range(16):
        y=i*22.5; g=((y+180)%360)-180
        turn.alpha_composite(await fr(FW,FH,yaw=y,pitch=0,mix=GRIN,gaze=[max(-26,min(26,-g*0.6)) if abs(g)<70 else 0,0]),((i%7)*FW,(3+i//7)*FH))
    from PIL import ImageDraw
    mixes=[[[936,1.4],[1030,1.0]]]+[[[855,w],[1030,1.2],[936,1.0]] for w in (0.4,0.7,1.0,1.3,1.6)]
    for i,m in enumerate(mixes):
        im=await fr(JW,JH,yaw=0,pitch=0,mix=m,light='under')
        if i:
            # shark teeth: find the throat (re-render it green), then hang triangles off its top and bottom edges
            g=np.asarray(await fr(JW,JH,yaw=0,pitch=0,mix=m,light='under',mc=[0,4,0])).astype(int); n=np.asarray(im).astype(int)
            mask=((g[:,:,1]-n[:,:,1])>70)
            S=4; big=im.resize((JW*S,JH*S),Image.LANCZOS); d=ImageDraw.Draw(big)
            cols=np.where(mask.any(axis=0))[0]
            if len(cols)>12:
                x0,x1=cols[0],cols[-1]; tw=11
                def edge(x):
                    ys=np.where(mask[:,int(round(min(max(x,x0),x1)))])[0]
                    return (ys[0],ys[-1]) if len(ys) else None
                k=0; x=x0+2
                while x+tw<x1-1:
                    e0,em,e1=edge(x),edge(x+tw/2),edge(x+tw)
                    if e0 and em and e1:
                        gap=em[1]-em[0]; L=min(gap*0.42,30)*(0.75+0.25*((k*7)%3)/2)
                        if L>3:
                            d.polygon([(x*S,(e0[0]-1)*S),((x+tw)*S,(e1[0]-1)*S),((x+tw/2+((k%2)-.5)*1.5)*S,(em[0]+L)*S)],fill=(232,226,200,255),outline=(70,60,50,255))
                            xb=x+tw/2
                            eb0,ebm,eb1=edge(xb),edge(xb+tw/2),edge(xb+tw)
                            if eb0 and ebm and eb1 and xb+tw<x1:
                                d.polygon([(xb*S,(eb0[1]+1)*S),((xb+tw)*S,(eb1[1]+1)*S),((xb+tw/2)*S,(ebm[1]-L*0.85)*S)],fill=(214,206,178,255),outline=(70,60,50,255))
                    x+=tw; k+=1
            a=im.split()[3]; im=big.resize((JW,JH),Image.LANCZOS); im.putalpha(a)
        jaw.alpha_composite(im,(i*JW,0))
    turn.save('heads_turn.webp',quality=80,method=6); jaw.save('heads_jaw.webp',quality=82,method=6)
    for n,im in (('turn',turn),('jaw',jaw)):
        bg=Image.new('RGBA',im.size,(40,40,46,255)); bg.alpha_composite(im); bg.convert('RGB').save(f'sheet_{n}.png')
asyncio.run(session(go))
