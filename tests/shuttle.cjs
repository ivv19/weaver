// Run in an offline browser with actual pointer capture, offsets and sparse motion.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'), path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try{
    const page=await browser.newPage({viewport:{width:1360,height:765},offline:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const origin=new Date('2026-12-13T06:00:00Z');
    await page.clock.install({time:origin});
    await page.clock.pauseAt(new Date(+origin+1000));
    await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
    await page.waitForSelector('canvas[data-phase=title]',{state:'attached'});
    const advance=async ms=>{while(ms>0){await page.clock.fastForward(Math.min(50,ms));ms-=50;}};
    await advance(120);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await advance(120);
    const canvas=page.locator('#loom'),b=await canvas.boundingBox();
    const state=()=>canvas.evaluate(el=>({...el.dataset}));
    async function run(kind,expected,dx=0,dy=0){
      const current=await state(), points=current.weavePath.split(' ').map(p=>p.split(',').map(Number));
      const rows=Number(current.rows);
      let route=points.map(([x,y])=>[x+dx,y+dy]);
      if(kind==='partial')route=route.slice(0,2);
      if(['skip','line','fast'].includes(kind))route=[route[0],route[3]];
      if(kind==='wide')route.push([route[3][0],route[3][1]-.14]);
      if(kind==='tipToRing')route=[route[0],...points.slice(1)];
      for(const [i,[x,y]] of route.entries()){
        await page.mouse.move(b.x+b.width*x,b.y+b.height*y,{steps:kind==='line'?22:1});
        if(!i)await page.mouse.down();
      }
      await page.mouse.up();await advance(32);
      assert.equal(+(await state()).rows,rows+Number(expected),kind+' at '+rows);
    }
    await run('partial',false);await run('fast',true,-.111,.019);
    await run('wide',false);await run('fast',true,.088,-.015);
    await page.keyboard.press('r');await advance(80);assert.equal((await state()).coins,'3');
    await run('skip',false);await run('line',false);
    await run('tip',true,-.109,.018);
    await run('tipToRing',true,.092,-.009);
    await run('fast',true);await run('tip',true,.08,.014);
    assert.equal((await state()).phase,'unfold');
    await page.keyboard.press('Space');await advance(120);
    await run('fast',true,-.063);await run('fast',true,.05);
    await run('skip',false);await run('line',false);await run('tip',true,-.061,.011);
    assert.equal((await state()).coins,'12');
    assert.deepEqual(errors,[]);
    console.log('15 pointer gestures including twill, tip offset, release, retries, shrinking and reversal passed.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
