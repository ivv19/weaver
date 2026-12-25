// Real-time rAF cadence. Pass paths to one or more unzipped builds.
const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const roots=process.argv.slice(2);
if(!roots.length)roots.push(path.resolve(__dirname,'..'));
async function measure(browser,root,scene){
  const pg=await browser.newPage({viewport:{width:1280,height:720},offline:true});
  const errors=[];
  pg.on('pageerror',e=>errors.push(e.message));
  pg.on('requestfailed',req=>errors.push(req.url()));
  const game={version:1,checkpoint:340,taken:[],weaveCount:0,deaths:0,strokes:0};
  await pg.addInitScript(save=>localStorage.setItem('weaver.2.save',JSON.stringify(save)),
    scene==='river'?{rows:6,game}:{rows:3});
  await pg.goto(pathToFileURL(path.resolve(root,'index.html')).href);
  await pg.locator('#resume').click();
  const stat=await pg.evaluate(async scene=>{
    const el=document.getElementById('loom'),frame=()=>new Promise(requestAnimationFrame);
    let t=await frame();
    const warm=t+880;
    while(t<warm)t=await frame();
    if(el.dataset.phase!==scene)throw Error(el.dataset.phase);
    const gaps=[],start=t;
    // Alternate direction on the safe starting quay to exercise actor,
    // scrolling scenery and colour effects at native refresh rate.
    let key='';
    while(t-start<4550){
      if(scene==='river'){
        const next=(t-start)%2100<1050?'KeyD':'KeyA';
        if(key!==next){
          if(key)window.dispatchEvent(new KeyboardEvent('keyup',{code:key}));
          window.dispatchEvent(new KeyboardEvent('keydown',{code:next}));
          key=next;
        }
      }
      const prev=t;t=await frame();gaps.push(t-prev);
    }
    const ms=Math.round(t-start),n=gaps.length;
    gaps.sort((a,b)=>a-b);
    const q=p=>Number(gaps[Math.floor((n-1)*p)].toFixed(1));
    return {ms,n,fps:Number((1000*n/ms).toFixed(1)),p50:q(.5),p95:q(.95),over50:gaps.filter(v=>v>50.1).length,
      deaths:el.dataset.deaths};
  },scene);
  assert.deepEqual(errors,[]);assert.equal(stat.deaths,'0');
  await pg.close();
  return stat;
}
(async()=>{
  const b=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined});
  try{
    console.log('Headless',b.version(),'offline 1280x720');
    for(const scene of ['loom','river'])for(const [id,root] of roots.entries())console.log(scene,id,JSON.stringify(await measure(b,root,scene)));
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
