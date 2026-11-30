import asyncio, base64, json, subprocess, sys, time, io
from playwright.async_api import async_playwright
from PIL import Image
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def session(fn, page='render.html'):
    srv=subprocess.Popen([sys.executable,'-I','-m','http.server','8765','--directory','/home/claude','--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await br.new_page(viewport={'width':900,'height':900}); errs=[]
            pg.on('pageerror',lambda e:errs.append(str(e)[:400])); pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]))
            await pg.goto('http://127.0.0.1:8765/rend/'+page)
            try: await pg.wait_for_function('window.ready===true',timeout=120000)
            except Exception as e: print('load failed',errs); raise
            async def shot(**o):
                d=await pg.evaluate('o=>window.shot(o)',o); return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')
            r=await fn(shot,pg); 
            if errs: print('errs',errs[:4])
            await br.close(); return r
    finally: srv.terminate()
if __name__=='__main__':
    async def go(shot,pg):
        print(await pg.evaluate('()=>window.info()'))
        t=time.time(); fr=[]
        for o in [dict(yaw=0,pitch=0),dict(yaw=40,pitch=0),dict(yaw=-70,pitch=10),dict(yaw=0,pitch=0,mix=[[855,1.0]],light='under'),dict(yaw=0,pitch=0,mix=[[855,1.5],[1030,1.0]],light='under'),dict(yaw=180,pitch=0)]:
            fr.append(await shot(w=320,h=400,**o))
        print('secs/frame',round((time.time()-t)/len(fr),2))
        o=Image.new('RGBA',(320*len(fr),400),(60,60,66,255))
        for i,f in enumerate(fr): o.alpha_composite(f,(i*320,0))
        o.convert('RGB').save('test1.png')
    asyncio.run(session(go))
