const {chromium}=require('playwright-core');
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const out=process.argv[2]||path.join(os.tmpdir(),'weaver-lamps');
async function check(browser,touch){
  const p=await browser.newPage({offline:true,viewport:touch?{width:844,height:390}:{width:1280,height:720},hasTouch:touch,isMobile:touch});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  const old=JSON.stringify({rows:2});
  await p.addInitScript(save=>localStorage.setItem('weaver.2.save',save),old);
  const origin=new Date('2026-12-13T06:00:00Z');
  await p.clock.install({time:origin});
  await p.clock.pauseAt(new Date(+origin+1000));
  await p.goto(pathToFileURL(path.join(__dirname,'..',touch?'试飞.html':'index.html')).href);
  const advance=async ms=>{while(ms>0){await p.clock.fastForward(Math.min(40,ms));ms-=40;}assert.deepEqual(errors,[]);};
  const state=()=>p.locator('#loom').evaluate(c=>({...c.dataset}));
  const shot=name=>p.screenshot({path:path.join(out,(touch?'touch-':'')+name+'.png')});
  const click=async id=>{
    const box=await p.locator('#'+id).boundingBox();
    assert(box&&box.y+box.height<=(touch?391:721),id);
    const x=box.x+box.width/2,y=box.y+box.height/2;
    if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
    await advance(120);
  };
  await p.waitForSelector(touch?'canvas[data-phase=river]':'canvas[data-phase=title]',{state:'attached'});
  await advance(480);
  if(!touch){await shot('title');await click('flight');await advance(480);}
  const client=await p.context().newCDPSession(p);
  const press=async code=>{
    if(!touch){await p.keyboard.down('Space');await p.keyboard.down(code);return;}
    const points=[];
    for(const key of ['Space',code]){
      const b=await p.locator('[data-key="'+key+'"]').boundingBox();
      assert(b&&b.y>=0&&b.x>=0&&b.x+b.width<845&&b.y+b.height<391,key);
      points.push({id:points.length+1,x:b.x+b.width/2,y:b.y+b.height/2});
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    }
  };
  const release=async code=>{
    if(!touch){await p.keyboard.up('Space');await p.keyboard.up(code);}
    else await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  for(const i of [0,1,2]){
    const ready=await state();assert.equal(ready.leg,'ready');assert.equal(+ready.runway,i);
    await advance(550);
    const a=await shot('ready'+i);
    const key=i===1?'KeyS':'KeyW';
    await press(key);
    await advance([900,1730,970][i]);
    const fly=await state();assert.equal(fly.gliding,'true',JSON.stringify(fly));
    const b=await shot('fly'+i);
    const diff=await p.evaluate(async imgs=>{
      const c=document.createElement('canvas');c.width=144;c.height=81;
      const ctx=c.getContext('2d',{willReadFrequently:true}),data=[];
      for(const img of imgs){
        const el=new Image();el.src='data:image/png;base64,'+img;await el.decode();
        ctx.drawImage(el,0,0,c.width,c.height);data.push(ctx.getImageData(0,0,c.width,c.height).data);
      }
      let changed=0,lit=0;
      for(let i=0;i<data[0].length;i+=4){
        if(data[1][i]>58)lit++;
        if(Math.abs(data[0][i]-data[1][i])>14)changed++;
      }
      return {changed,lit};
    },[a,b].map(b=>b.toString('base64')));
    assert(diff.changed>1200&&diff.lit>1000,JSON.stringify(diff));
    await advance(530);
    await shot('lit'+i);
    const lit=await state();assert.equal(+lit.lights,i+1,JSON.stringify(lit));
    await advance(1100);await release(key);
    for(let n=0;n<65&&!['done','ready'].includes((await state()).leg);n++)await advance(40);
    console.log({touch,i,diff,lights:lit.lights,swallows:lit.swallows});
  }
  await advance(680);await shot('results');
  const complete=await state();
  assert.equal(complete.leg,'done');assert.equal(complete.swallows,'9');
  await click('revisit');assert.equal((await state()).lights,'0');
  await click('pause');await click('home');
  if(touch){
    await shot('title');
    await click('flight');assert.equal((await state()).leg,'ready');
    await click('pause');await click('home');
  }
  assert.equal(await p.evaluate(()=>localStorage.getItem('weaver.2.save')),old);
  await click('resume');assert.equal((await state()).rows,'2');
  await p.close();
}
(async()=>{
  await fs.mkdir(out,{recursive:true});
  const b=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try{await check(b,false);await check(b,true);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
