const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try{
    const p=await browser.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>errors.push(r.url()));
    const origin=new Date('2026-12-13T06:00:00Z');
    await p.clock.install({time:origin});
    await p.clock.pauseAt(new Date(+origin+1000));
    await p.addInitScript(()=>localStorage.setItem('weaver.2.save',JSON.stringify({rows:12,
      game:{version:1,checkpoint:16726,weaveCount:6,deaths:0,taken:[],strokes:0}})));
    await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    await p.waitForSelector('canvas[data-phase=title]',{state:'attached'});
    const wait=async ms=>{while(ms>0){await p.clock.fastForward(Math.min(ms,40));ms-=40;}};
    await wait(120);
    const box=id=>p.locator('#'+id).boundingBox();
    const state=()=>p.locator('#loom').evaluate(el=>({...el.dataset}));
    const cdp=await p.context().newCDPSession(p);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y}]});
    const press=async id=>{
      const b=await box(id);
      assert(b&&b.x>0&&b.y>0&&b.x+b.width<845&&b.y+b.height<391,id);
      await touch('touchStart',b.x+b.width/2,b.y+b.height/2);
    };
    await press('resume');await touch('touchEnd');await wait(240);
    assert.equal((await state()).signal,'boat');
    await press('gesture');await wait(180);await touch('touchEnd');await wait(120);
    assert.equal((await state()).assists,'0');
    await press('gesture');await wait(560);await touch('touchEnd');await wait(370);
    const active=await state();
    assert.equal(active.teamMove,'boat');
    assert.equal(active.assists,'1');
    const a=await p.screenshot();
    if(process.argv[2])await p.screenshot({path:process.argv[2]});
    const field=await box('loom');
    const route=active.weavePath.split(' ').map(s=>s.split(',').map(Number));
    for(const [i,[x,y]] of route.entries()){
      await touch(i?'touchMove':'touchStart',field.x+field.width*x,field.y+field.height*y);
      await wait(80);
    }
    await touch('touchEnd');await wait(120);
    const b=await p.screenshot();
    const changed=await p.evaluate(async photos=>{
      const c=document.createElement('canvas');c.width=160;c.height=90;
      const ctx=c.getContext('2d',{willReadFrequently:true}),pixels=[];
      for(const photo of photos){
        const img=new Image();img.src='data:image/png;base64,'+photo;await img.decode();
        ctx.drawImage(img,0,0,c.width,c.height);pixels.push(ctx.getImageData(0,0,c.width,c.height).data);
      }
      let changed=0;
      for(let i=0;i<pixels[0].length;i+=4)if(Math.abs(pixels[0][i]-pixels[1][i])>16)changed++;
      return changed;
    },[a.toString('base64'),b.toString('base64')]);
    const done=await state();
    assert.equal(done.harmonies,'1');assert(+done.relief>3.6&&done.coins==='18');
    assert(changed>150);
    assert.deepEqual(errors,[]);
    console.log('touch',done.assists,done.harmonies,done.relief,changed);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
