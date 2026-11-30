import asyncio, numpy as np
from rshot import session
from PIL import Image
FW,FH=200,240
def fade(im,frac=0.2):
    a=np.asarray(im).copy(); h=a.shape[0]; n=int(h*frac); ramp=np.clip(np.linspace(1,0,n)*1.15,0,1)**1.5
    a[h-n:,:,3]=(a[h-n:,:,3]*ramp[:,None]).astype(np.uint8); return Image.fromarray(a)
async def go(shot,pg):
    out=Image.new('RGBA',(7*FW,FH),(0,0,0,0))
    for c,y in enumerate(range(-60,61,20)):
        out.alpha_composite(fade((await shot(w=FW*2,h=FH*2,dist=0.96,yaw=y,pitch=0,mix=[[936,0.7]],gaze=[max(-26,min(26,-y*0.6)),0])).resize((FW,FH),Image.LANCZOS)),(c*FW,0))
    out.save('heads_half.webp',quality=80,method=6)
    bg=Image.new('RGBA',out.size,(40,40,46,255)); bg.alpha_composite(out); bg.convert('RGB').save('sheet_half.png')
asyncio.run(session(go,'render.html?tex=half_tex.png'))
