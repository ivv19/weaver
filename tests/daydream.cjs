// node tests/daydream.cjs [screenshot-directory]
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

const entry=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const out=path.resolve(process.argv[2]||path.join(os.tmpdir(),'weaver-dream'));
async function run(){
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('requestfailed',r=>errors.push(r.url()));
    const canvas=page.locator('#loom');
    const read=()=>canvas.evaluate(el=>({...el.dataset}));
    const advance=async ms=>{
      while(ms>0){await page.clock.fastForward(Math.min(ms,50));ms-=50;}
      assert.deepEqual(errors,[]);
      return read();
    };
    async function capture(name){
      return page.screenshot({path:path.join(out,name+'.png')});
    }
    const origin=new Date('2026-12-16T07:00:00Z');
    await page.addInitScript(()=>{
      const proto=CanvasRenderingContext2D.prototype;
      const translate=proto.translate;
      proto.translate=function(x,y){
        if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error('Invalid camera coordinates');
        return translate.call(this,x,y);
      };
    });
    await page.clock.install({time:origin});
    await page.clock.pauseAt(new Date(+origin+1000));
    await page.goto(entry);
    await canvas.waitFor({state:'attached'});
    await page.waitForSelector('canvas[data-phase=title]',{state:'attached',timeout:10000});
    await advance(100);
    await page.keyboard.press('Enter');
    await advance(250);
    await page.keyboard.press('Space');
    await advance(100);
    async function weave(){
      const b=await canvas.boundingBox();
      const {weavePath}=await read();
      const pts=weavePath.split(' ').map(pair=>pair.split(',').map(Number));
      for(const [i,[x,y]] of pts.entries()){
        await page.mouse.move(b.x+b.width*x,b.y+b.height*y,{steps:i?12:1});
        if(!i)await page.mouse.down();
        await advance(100);
      }
      await page.mouse.up();
      return advance(100);
    }
    for(let i=1;i<=6;i++){
      const s=await weave();
      assert.equal(s.rows,String(i));
      assert.equal(s.phase,i===6?'unfold':'loom');
    }
    const start=await read();
    assert.equal(start.garments,'3');
    assert.equal(start.coins,'9');
    assert.equal(start.canWeave,'false');
    assert(await page.locator('#ticket').isHidden());
    assert(await page.locator('#skip').isVisible());
    const save=await page.evaluate(()=>localStorage.getItem('weaver.2.save'));
    assert.equal(JSON.parse(save).dream,true);
    await capture('01-cloth');
    await advance(2850);
    await capture('02-repeat');
    await page.keyboard.press('Escape');
    assert(await page.locator('#interlude').isVisible());
    const frozen=await read();
    assert.deepEqual(await advance(1800),frozen);
    await page.keyboard.press('Escape');
    assert(await page.locator('#interlude').isHidden());
    await advance(4340);
    await capture('02-drift');
    await advance(2460);
    const brush=await capture('03-change');
    await advance(4790);
    const river=await capture('04-paint');
    await advance(2570);
    await capture('05-shore');
    await advance(1920);
    await capture('05-boat');
    assert.deepEqual(await advance(2470),start);
    await capture('06-arrival');
    const arrived=await advance(200);
    assert.equal(arrived.phase,'river');
    assert.equal(arrived.coins,start.coins);
    assert.equal(arrived.rows,start.rows);
    assert.equal(arrived.fines,'0');
    assert(Number(arrived.reserve)>11.7);
    assert(await page.locator('#skip').isHidden());
    await capture('07-play');
    const waiting=await advance(2600);
    assert.equal(waiting.reserve,arrived.reserve);
    assert.equal(waiting.floodSpeed,'0');
    assert.equal((await weave()).rows,'7');
    // Canvas is tainted for file:// loads. Compare actual browser screenshots.
    const changed=await page.evaluate(async images=>{
      const c=document.createElement('canvas');
      c.width=160;c.height=90;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const panels=[];
      for(const src of images){
        const pic=new Image();
        pic.src='data:image/png;base64,'+src;
        await pic.decode();ctx.drawImage(pic,0,0,c.width,c.height);
        panels.push(ctx.getImageData(0,0,c.width,c.height).data);
      }
      let changed=0;
      for(let i=0;i<panels[0].length;i+=4){
        if(Math.abs(panels[0][i]-panels[1][i])>20)changed++;
      }
      return changed;
    },[brush,river].map(b=>b.toString('base64')));
    assert(changed>2000);
    for(const mouse of [false,true]){
      await page.keyboard.press('Escape');
      assert(await page.locator('#interlude').isVisible());
      await page.evaluate(s=>localStorage.setItem('weaver.2.save',s),save);
      await page.reload();
      await page.waitForSelector('canvas[data-phase=title]',{state:'attached',timeout:10000});
      await advance(100);
      await page.keyboard.press('Enter');
      assert.equal((await advance(450)).phase,'unfold');
      if(mouse){
        const b=await page.locator('#skip').boundingBox();
        await page.mouse.click(b.x+b.width/2,b.y+b.height/2);
      }else await page.keyboard.press('Space');
      const skip=await advance(100);
      assert.equal(skip.phase,'river');
      assert.equal(skip.grounded,'true');
      assert.equal(skip.coins,start.coins);
      assert.equal((await weave()).rows,'7');
    }
    assert.deepEqual(errors,[]);
    console.log({out,changed,coins:arrived.coins,duration:21.6});
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
