import asyncio
from rshot import session
from PIL import Image
N=256
async def go(shot,pg):
    views=[('gecko',dict(pitch=78,yaw=0)),('gecko',dict(pitch=24,yaw=-35)),('trophy',dict(pitch=22,yaw=0)),('dog',dict(pitch=20,yaw=-28)),('mug',dict(pitch=26,yaw=0)),('trophy',dict(pitch=70,yaw=0)),('dog',dict(pitch=66,yaw=-28)),('mug',dict(pitch=64,yaw=0))]
    out=Image.new('RGBA',(N*len(views),N),(0,0,0,0))
    for i,(k,o) in enumerate(views): out.alpha_composite((await shot(obj=k,w=N*2,h=N*2,**o)).resize((N,N),Image.LANCZOS),(i*N,0))
    out.save('props.webp',quality=84,method=6)
    bg=Image.new('RGBA',out.size,(70,70,76,255)); bg.alpha_composite(out); bg.convert('RGB').save('sheet_props.png')
asyncio.run(session(go,'props.html'))
