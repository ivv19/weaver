const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

async function run() {
  const root=process.argv[2]||path.join(os.tmpdir(),'weaver-pressure');
  await fs.mkdir(root,{recursive:true});
  const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try {
    const pg=await browser.newPage({viewport:{width:1366,height:768},offline:true});
    const failures=[];
    pg.on('pageerror',e=>failures.push(e.message));
    pg.on('requestfailed',r=>failures.push(r.url()));
    const origin=new Date('2026-12-15T10:00:00Z');
    await pg.clock.install({time:origin});
    await pg.clock.pauseAt(new Date(+origin+1000));
    const canvas=pg.locator('#loom');
    const state=()=>canvas.evaluate(e=>({...e.dataset}));
    const tick=async ms=>{
      while(ms>0){await pg.clock.fastForward(Math.min(60,ms));ms-=60;}
      return state();
    };
    async function capture(name){
      await pg.screenshot({path:path.join(root,name+'.png')});
    }
    const box=async()=>canvas.boundingBox();
    async function drag(n=3,release=true){
      const b=await box(),s=await state();
      const route=s.weavePath.split(' ').map(k=>k.split(',').map(Number));
      for(let i=0;i<=n;i++){
        const [x,y]=route[i];
        await pg.mouse.move(b.x+b.width*x,b.y+b.height*y,{steps:i?8:1});
        if(i===0)await pg.mouse.down();
      }
      if(release)await pg.mouse.up();
      return tick(120);
    }
    await pg.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await pg.waitForSelector('canvas[data-phase=title]',{state:'attached',timeout:6500});
    await tick(80);
    await pg.keyboard.press('Enter');
    await tick(480);
    await pg.keyboard.press('Space');
    await tick(250);
    assert.equal((await state()).phase,'loom');
    await drag();
    assert.equal((await drag()).coins,'3');
    await drag(1,false);
    let s=await tick(13300);
    assert.equal(s.rows,'2');
    assert(+s.pressure>0);
    await pg.mouse.up();
    await tick(120);
    await pg.keyboard.press('Escape');
    const freeze=await state();
    assert.deepEqual(await tick(5000),freeze);
    await pg.keyboard.press('Escape');
    s=await tick(3130);
    assert.equal(s.fines,'1');assert.equal(s.coins,'2');
    await capture('late');
    s=await drag();
    assert.equal(s.pressure,'0');
    assert.equal(s.rows,'3');
    s=await drag();
    assert.equal(s.coins,'5');
    await pg.keyboard.press('f');
    s=await tick(120);
    assert.equal(s.coins,'1');assert(+s.relief>6);
    await pg.keyboard.press('f');
    assert.equal((await tick(60)).coins,'1');
    await pg.keyboard.press('Escape');
    await pg.reload();
    await pg.waitForSelector('canvas[data-phase=title]',{state:'attached'});
    await tick(120);
    await pg.keyboard.press('Enter');
    s=await tick(120);
    assert.equal(s.rows,'4');
    assert.equal(s.coins,'1');assert.equal(s.fines,'1');
    assert(+s.relief>6);
    await tick(7050);
    await drag();await drag();
    await pg.keyboard.press('Space');
    await tick(220);
    for(let i=0;i<6;i++)await drag();
    // Do not move around. Test actual in-game speed at a fixed position.
    const normal=await tick(5500);
    assert.equal(normal.pressure,'0');
    assert.equal(normal.rows,'12');
    const warning=await tick(6990);
    assert(+warning.pressure>0);
    assert(+warning.floodSpeed>+normal.floodSpeed);
    assert.equal(normal.playerX,warning.playerX);
    await capture('surge');
    const restored=await drag();
    assert.equal(restored.pressure,'0');
    assert(+restored.floodSpeed<+warning.floodSpeed);
    await capture('recover');
    const later=await tick(14000);
    assert(+later.deaths>0);
    assert(+later.fines>1);
    assert.deepEqual(failures,[]);
    console.log({normal:normal.floodSpeed,late:warning.floodSpeed,stitched:restored.floodSpeed,
      deaths:later.deaths,fines:later.fines,coins:later.coins});
  }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
