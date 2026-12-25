// Browser screenshots can be sampled even when local file images taint the game canvas.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

async function check(browser,width,height,hasTouch){
  const page=await browser.newPage({viewport:{width,height},hasTouch,isMobile:hasTouch,offline:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  const cdp=await page.context().newCDPSession(page);
  const canvas=page.locator('#loom');
  const state=()=>canvas.evaluate(c=>({...c.dataset}));
  const advance=async ms=>{
    while(ms>0){await page.clock.fastForward(Math.min(60,ms));ms-=60;}
    return state();
  };
  async function choose(selector){
    const b=await page.locator(selector).boundingBox();
    assert(b,selector);
    const x=b.x+b.width*.5,y=b.y+b.height*.5;
    await page.evaluate(()=>{
      window.tapLog=[];
      for(const type of ['pointerdown','pointerup','click']){
        document.addEventListener(type,e=>tapLog.push([type,e.clientX,e.clientY,e.target.closest('button')?.id]),{once:true,capture:true});
      }
    });
    if(hasTouch)await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await advance(120);
    const events=await page.evaluate(()=>tapLog);
    assert(events.some(e=>e[0]==='click'&&'#'+e[3]===selector),JSON.stringify({selector,x,y,events}));
  }
  async function pick(){
    const box=await canvas.boundingBox();
    const route=(await state()).weavePath.split(' ').map(s=>s.split(',').map(Number));
    let last=route[0];
    for(const [i,p] of route.entries()){
      for(let k=1;k<=(i?8:1);k++){
        const t=k/8,x=box.x+box.width*(p[0]*t+last[0]*(1-t)),y=box.y+box.height*(p[1]*t+last[1]*(1-t));
        if(hasTouch)await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y}]});
        else {
          await page.mouse.move(x,y);
          if(!i)await page.mouse.down();
        }
      }
      last=p;
    }
    if(hasTouch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    else await page.mouse.up();
    return advance(120);
  }
  const origin=new Date('2026-12-15T10:00:00Z');
  await page.clock.install({time:origin});
  await page.clock.pauseAt(new Date(+origin+1000));
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  await page.waitForSelector('canvas[data-phase=title]',{state:'attached',timeout:12000});
  await advance(120);
  await choose('#begin');
  assert.equal((await state()).phase,'intro');
  const bounds=await canvas.boundingBox();
  assert(bounds.x>=-.1&&bounds.y>=-.1&&bounds.width<=width+.1&&bounds.height<=height+.1);
  const pictures=[];
  for(const ms of [680,1700]){
    await advance(ms);
    pictures.push((await page.screenshot({clip:bounds})).toString('base64'));
  }
  const motion=await page.evaluate(async images=>{
    const c=document.createElement('canvas');
    c.width=112;c.height=63;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    const data=[];
    for(const b of images){
      const pic=new Image();
      pic.src='data:image/png;base64,'+b;
      await pic.decode();
      ctx.drawImage(pic,0,0,112,63);
      data.push(ctx.getImageData(0,0,112,63).data);
    }
    let lit=0,change=0;
    for(let i=0;i<data[0].length;i+=4){
      if(data[0][i]>60)lit++;
      if(Math.abs(data[0][i]-data[1][i])>12)change++;
    }
    return {lit,change};
  },pictures);
  assert(motion.lit>1200&&motion.change>100,JSON.stringify(motion));
  await choose('#skip');
  assert.equal((await state()).phase,'loom');
  await pick();
  assert.equal((await pick()).coins,'3');
  assert.equal((await advance(16200)).fines,'1');
  for(const [w,h] of [[320,600],[393,852],[844,390],[960,540],[1280,720],[width,height]]){
    await page.setViewportSize({width:w,height:h});
    await advance(60);
    const result=await page.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      return [rect('receipt').height>0,rect('dialogue').height>0,
        rect('receipt').bottom<=rect('dialogue').top,
        rect('relieve').right<=rect('tools').left, rect('instruments').right<=rect('pieces').left];
    });
    assert(result.every(Boolean),JSON.stringify([w,h,result]));
  }
  await page.screenshot();
  await choose('#pause');
  assert(await page.locator('#interlude').isVisible());
  assert.deepEqual(await state(),await advance(1000));
  await choose('#return');
  await pick();
  assert.equal((await pick()).coins,'5');
  await page.screenshot();
  await choose('#relieve');
  assert.equal((await state()).spent,'4');
  await pick();
  await pick();
  assert.equal((await state()).phase,'unfold');
  await choose('#skip');
  assert.equal((await advance(250)).phase,'river');
  assert.equal((await pick()).rows,'7');
  assert.deepEqual(errors,[]);
  console.log({width,height,hasTouch,motion,picks:7});
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try{await check(browser,1440,810,false);await check(browser,844,390,true);}
  finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
