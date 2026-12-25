(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const text = (id, value) => { if(el(id).textContent!==value) el(id).textContent=value; };
  const get = name => {
    try { return JSON.parse(localStorage.getItem('weaver.2.'+name)); }
    catch { return null; }
  };
  const set = (name,value) => {
    try { localStorage.setItem('weaver.2.'+name,JSON.stringify(value)); }
    catch { /* file URLs may have storage disabled */ }
  };
  const {min,max,sin,cos,PI}=Math;
  const clamp = v => max(0,min(1,v));
  const ease = v => clamp(v)**2*(3-2*clamp(v));
  const NAMES=['山脊','暮云','河流','灯火','石桥','故乡'];
  const isTouch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  function rand(i) {const v=sin(i*589.37)*9863;return v-Math.floor(v);}
  function cinema(c,art,chapter,controls) {
    const {width:w,height:h}=c.canvas;
    const {work}=controls;
    const ticket=el('ticket'),relieve=el('relieve');
    const visible=(id,show)=>{
      const element=el(id);
      if(element.hidden===Boolean(show))element.hidden=!show;
    };
    const meter=el('thread').firstElementChild;
    let saved=get('save'), signature='', record=get('record')||0;
    let paused=false;
    const assist=el('ease');
    assist.checked=Boolean(get('ease'));
    chapter.setAssist(assist.checked);
    assist.onchange=()=>{chapter.setAssist(assist.checked);set('ease',assist.checked);};
    const guide=el('guide');
    for(const [title,info,description] of window.weaverGuide.entries){
      const name=document.createElement('b'),copy=window.weaverGuide.diagram(info);
      name.textContent=title;
      const item=document.createElement('section'),body=document.createElement('div');
      body.textContent=description;
      item.append(name,copy,body);
      el('directions').append(item);
    }
    function help(on){
      guide.hidden=!on;
      el('interlude').classList.toggle('reading',on);
      text('help',on?'返回菜单':'操作指引');
    }
    el('notebook').onclick=()=>pause(true);
    el('help').onclick=()=>help(guide.hidden);
    el('knot').onclick=()=>{chapter.pluck();focus();};
    function focus() { c.canvas.focus({preventScroll:true}); }
    function resume() {
      paused=false;
      help(false);
      el('interlude').hidden=true;
      controls.cancel();
      controls.audio();
      focus();
    }
    function pause(read=false) {
      if(c.canvas.dataset.phase==='title'||!el('credits').hidden)return;
      if(paused){if(read===true)return help(guide.hidden);return resume();}
      controls.cancel();
      save(c.canvas.dataset.phase,chapter.state,work.s.picks,true);
      const j=work.s;
      text('ledger',chapter.state.trial?'河灯 '+chapter.state.lights+' / 3　纸燕 '+chapter.state.swallows+' / 9':c.canvas.dataset.phase==='intro'?'序幕':'成衣 '+j.garments+'　工钱 '+j.paid+'　扣薪 '+j.fines+'　替班 '+j.spent+'　结余 '+j.coins);
      paused=true;
      el('tools').hidden=true;
      controls.suspend();
      el('retry').hidden=chapter.state.phase!=='river'||!chapter.state.canWeave&&!chapter.state.trial;
      el('interlude').hidden=false;
      help(read===true);
      el('return').focus({preventScroll:true});
    }
    function start(restore) {
      resume();
      signature='';
      controls.reset();
      if(restore&&saved)controls.restore(saved);
      else { saved=null;set('save',null);controls.enter('intro'); }
    }
    function flight(){
      resume();
      controls.flight();
    }
    el('flight').onclick=flight;
    function home() {
      resume();
      controls.reset();
      controls.enter('title');
    }
    el('resume').onclick=()=>start(true);
    el('begin').onclick=()=>start(false);
    el('home').onclick=el('again').onclick=home;
    el('return').onclick=resume;
    el('retry').onclick=()=>{controls.retry();resume();};
    el('revisit').onclick=()=>{
      if(chapter.state.trial){flight();return;}
      if(chapter.state.broken){start(false);return;}
      if(!chapter.revisitBell())return;
      controls.enter('awake');
      resume();
    };
    el('skip').onclick=()=>{controls.skip();focus();};
    relieve.onclick=()=>{controls.purchase();focus();};
    el('pause').onclick=pause;
    el('fullscreen').onclick=async()=>{
      try {
        if(!document.fullscreenElement)await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      }catch { el('fullscreen').hidden=true; }
      focus();
    };
    const screen=el('fullscreen');
    screen.hidden=!document.fullscreenEnabled;
    document.addEventListener('fullscreenchange',()=>{
      const on=!!document.fullscreenElement;
      screen.title=on?'退出全屏':'全屏';
      screen.setAttribute('aria-label',screen.title);
      screen.firstChild.src='vendor/'+(on?'minimize':'maximize')+'.svg';
    });
    // A drag on the loom can suppress the next synthetic mouse click in
    // touch browsers. Confirm a release inside the same menu button once.
    for(const button of document.querySelectorAll('button:not([data-key]):not(#gesture)')){
      button.addEventListener('touchend',e=>{
        if(!e.cancelable)return;
        e.preventDefault();
        const p=e.changedTouches[0];
        if(button.contains(document.elementFromPoint(p.clientX,p.clientY)))button.click();
      },{passive:false});
    }
    for(const b of document.querySelectorAll('[data-key]')){
      const code=b.dataset.key;
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);controls.press(code);};
      b.onlostpointercapture=()=>controls.release(code);
    }
    const gesture=el('gesture');
    let activeKey;
    function releaseGesture(){
      if(activeKey) controls.release(activeKey);
      activeKey=null;
    }
    gesture.onpointerdown=e=>{
      e.preventDefault();
      gesture.setPointerCapture(e.pointerId);
      activeKey=gesture.dataset.code;
      controls.press(activeKey);
    };
    gesture.onlostpointercapture=releaseGesture;
    function action(phase,s,age){
      let label='',code='KeyE',icon='hand';
      if(phase==='river'&&!s.recovering){
        if(s.signal==='boat')label='请他放船挡水';
        if(s.signal==='wind')label='请他捞金线';
        if(s.stage==='gate'&&s.winchReady)label='一起拉闸';
        if(s.canClear)label='推开断石';
        if(s.stage==='beam')label='抬起断梁';
        if(s.stage==='clasp'&&s.x>=9211)label='牵手';
        if(s.stage==='brush'&&s.canWeave){label='取画笔';icon='paintbrush';}
      }else if(phase==='awake'&&age>700){
        label='离厂';
      }else if(phase==='exit'){
        label=s.exitProgress>=1?'抬头':'离开';
        icon=s.exitProgress>=1?'arrow-up':'arrow-right';
      }
      visible('lastThread',phase==='awake'&&age>700);
      if(phase==='awake')el('lastThread').style.setProperty('--amount',s.holdAction==='cloth'?s.holdProgress:0);
      visible('gesture',label);
      if(!label){releaseGesture();return;}
      if(gesture.title!==label){
        gesture.firstChild.src='vendor/'+icon+'.svg';
        gesture.title=label;
        gesture.setAttribute('aria-label','长按'+label);
        gesture.dataset.code=code;
      }
      const progress=phase==='exit'&&s.exitProgress<1?s.exitProgress:s.holdProgress;
      gesture.dataset.lift='true';
      const verb=(phase==='exit'?'继续按住':'长按')+label;
      if(gesture.lastElementChild.textContent!==verb)gesture.lastElementChild.textContent=verb;
      gesture.style.setProperty('--lift',((s.holdAction==='cloth'?0:progress)*100)+'%');
    }
    function save(phase,s,rows,flush=false) {
      if(phase==='title'||phase==='intro'||s.trial)return;
      const job=work.s;
      const tag=[phase,rows,s.checkpoint,s.collected,s.deaths,s.strokes,s.canWeave,
        job.fines,job.spent,s.lights,s.swallows,s.threadReady,s.favours,s.harmonies,s.helped,s.collapses?.map(c=>+(c.cleared>=0)).join(''),Math.trunc(job.clock)].join('-');
      if(!flush&&tag===signature)return;
      signature=tag;
      if(phase==='loom'&&rows===0)return;
      saved={rows,game:chapter.serialize(),job:work.serialize(),dream:phase==='unfold'};
      set('save',saved);
    }
    function showTicket(phase) {
      const job=work.s;
      visible('ticket',job.active);
      if(ticket.hidden)return;
      const danger=job.pressure>0, rest=job.relief>0;
      const mode=rest?'rest':danger?'late':job.reserve<3?'low':'ok';
      if(ticket.dataset.mode!==mode)ticket.dataset.mode=mode;
      const part=String(job.picks%2);
      if(el('stitch').dataset.part!==part)el('stitch').dataset.part=part;
      text('pieces',job.garments+'');
      text('balance',job.coins+'');
      const fraction=rest?job.relief/(job.duet?4:work.breakTime):danger?job.untilFine/6:job.reserve/work.cap;
      meter.style.transform='scaleX('+fraction.toFixed(3)+')';
      const left=Math.ceil(rest?job.relief:danger?job.untilFine:job.reserve);
      const warning=phase==='river'?'涨水':'催工';
      text('timeLeft',rest?(job.duet?'合拍 ':'替班 ')+left+'秒':danger?(job.coins?'扣薪 '+left+'秒':warning):'工时 '+left+'秒');
      relieve.disabled=rest||job.coins<work.price;
      const receipt=el('receipt');
      visible('receipt',job.noticeTime);
      if(!receipt.hidden){
        text('receipt',job.notice);
        receipt.style.opacity=Math.min(1,job.noticeTime*3);
        receipt.style.marginTop=(-Math.min(1,1.65-job.noticeTime)*.32)+'em';
      }
    }
    function update(phase,s,rows,age) {
      const title=phase==='title', finished=phase==='he'||phase==='be';
      const weave=phase==='loom',level=phase==='river';
      save(phase,s,rows);
      visible('splash',false);
      visible('cover',title);
      visible('resume',saved);
      visible('tools',!paused);
      visible('pause',!title);
      visible('skip',phase==='intro'||phase==='unfold');
      const skipTitle=phase==='unfold'?'跳过白日梦（空格）':'跳过序幕（空格）';
      if(!el('skip').hidden&&el('skip').title!==skipTitle)el('skip').title=skipTitle;
      const river=level&&s.canWeave;
      const trial=level&&s.trial, done=trial&&s.leg==='done';
      if(isTouch){
        const jump=el('pad').lastElementChild;
        const label=trial?'按住滑翔':'跳';
        if(jump.getAttribute('aria-label')!==label){
          jump.setAttribute('aria-label',label);
          jump.firstElementChild.src=trial?'vendor/wind.svg':'vendor/arrow-up.svg';
        }
      }
      visible('lights',!done&&(trial||river&&s.holding&&s.x>10700&&s.stage!=='brush'));
      if(!el('lights').hidden){
        const lights=el('lights');
        s.lanterns.forEach((lamp,i)=>lights.children[i].classList.toggle('lit',lamp.lit));
        const total='纸燕 '+s.swallows+' / 9';
        if(lights.lastElementChild.textContent!==total)lights.lastElementChild.textContent=total;
      }
      if(trial)visible('notebook',false);
      visible('falls',river);
      if(river){
        text('falls','失足 '+s.deaths+' / 6');
        el('falls').classList.toggle('danger',s.deaths>=5);
      }
      visible('knot',level&&s.workActive);
      el('knot').disabled=(!s.threadReady&&(s.grounded||s.vy<=0))||s.gliding||s.y<145;
      const knotLabel=s.threadQueued?'快送梭':s.threadReady?'弹线':'补一梭';
      const knot=el('knot').lastElementChild;
      if(knot.textContent!==knotLabel)knot.textContent=knotLabel;
      showTicket(phase);
      visible('instruments',weave||river||trial&&!done);
      const sync=level&&s.workActive&&s.teamMove&&!s.linkedPick;
      visible('sync',sync);
      if(sync)el('sync').style.setProperty('--left',clamp(1-s.teamAge/2.6).toFixed(3));
      visible('pad',isTouch&&(river||trial&&!done)&&!paused&&s.stage!=='brush');
      visible('steer',isTouch&&!paused&&(trial&&!done||river&&s.holding&&s.winds.some(w=>s.x>w.lo-800&&s.x<w.hi)));
      action(phase,s,age);
      if(weave) {
        text('act',NAMES[rows]);text('counter','0'+(rows+1)+'   /   06');
      }else if(trial){
        text('act','归灯');
        text('counter','0'+(s.runway+1)+' / 03');
      }else if(level) {
        text('act',s.holding?'同行':s.beamLift===1?'回声':'旧岸');
        text('counter','∞  '+s.collected+' / '+s.total);
      }
      const elapsed=age-controls.duration(phase)*1000;
      visible('credits',done||finished&&elapsed>=0);
      if(done){
        visible('pause',false);
        text('endTitle',s.lights===3?'三盏归灯':'风过河湾');
        text('count','河灯 '+s.lights+' / 3　　纸燕 '+s.swallows+' / 9');
        visible('together',false);
        if(el('revisit').lastChild.nodeValue!=='再飞一次')el('revisit').lastChild.nodeValue='再飞一次';
        el('credits').style.opacity=ease(s.legAge/.48);
        return;
      }
      if(!el('credits').hidden)el('pause').hidden=true;
      if(finished&&!el('credits').hidden) {
        if(record<s.collected){record=s.collected;set('record',record);}
        const sky=phase==='he';
        text('endTitle',sky?'天还亮着':'最后一梭');
        const caption=s.broken?'重新上工':'重选最后一梭';
        if(el('revisit').lastChild.nodeValue!==caption)el('revisit').lastChild.nodeValue=caption;
        text('together',s.assists?'孩子帮忙 '+s.assists+' 次　捞起 '+s.helped+' 枚金线　合拍 '+s.harmonies+' 次':'');
        visible('together',s.assists);
        const finds=s.lights||s.swallows?'　河灯 '+s.lights+' / 3　纸燕 '+s.swallows+' / 9':'';
        text('count','金线 '+s.collected+' / '+s.total+'　最佳 '+record+finds+'　　成衣 '+work.s.garments+' 件　实余 '+work.s.coins+' 枚');
        el('credits').style.opacity=ease(elapsed/860);
      }
    }
    function dust(now,count,warm=true) {
      const t=now*.001;
      c.save();c.globalCompositeOperation='lighter';
      for(let j=1;j<=count;j++){
        const d=rand(j+8),phase=j*5+t*(.35+d);
        const x=(rand(j)*w+t*(4+13*d))%w+sin(phase)*22;
        const y=(rand(j+69)*h-(t*(8+27*d))%h+h)%h+cos(phase)*12;
        c.globalAlpha=(.16+.13*cos(phase*2))*(warm?1:.53);
        c.fillStyle=warm?'#ffb94a':'#ffd09c';
        c.fillRect(x,y,(1+6*d)*sin(phase),1+d);
      }
      c.restore();
    }
    function cover(now) {
      c.drawImage(art.title,0,0,w,h);
      const shadow=c.createLinearGradient(0,0,w*.51,0);
      shadow.addColorStop(0,'#040d1b69');shadow.addColorStop(.53,'#050c1f57');shadow.addColorStop(1,'#151a2d00');
      c.fillStyle=shadow;c.fillRect(0,0,w,h);
      c.save();c.globalCompositeOperation='lighter';
      const t=now*.001;
      for(let i=0;i<11;i++){
        const d=i*14,r=21*sin(i+t*.71);
        c.beginPath();c.moveTo(w+25,160+d);
        c.bezierCurveTo(1400,55+d+r*2,1440-r,410-d+r*2,1292-d*.45,423+r*2);
        c.strokeStyle='rgba(247,160,58,'+(.16+.13*sin(t+i))+')';
        c.lineWidth=1.1;c.stroke();
      }
      c.restore();
      dust(now,145);
    }
    return {update,cover,dust,flight,start:()=>start(!!saved),pause,get paused(){return paused;}};
  }
  window.createCinema=cinema;
})();
