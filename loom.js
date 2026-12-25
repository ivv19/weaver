(() => {
  'use strict';

  const canvas = document.getElementById('loom');
  const context = canvas.getContext('2d');
  const prompt = document.getElementById('prompt');
  const dialogue = document.getElementById('dialogue');
  const sound = document.getElementById('sound');
  const {width, height} = canvas;
  const visibleHeight = height;
  const left = .188;
  const right = .812;
  const openingRows = 6;
  const openingPattern = ['plain', 'plain', 'twill', 'twill', 'plain', 'twill'];
  const riverPattern = ['plain', 'plain', 'twill', 'plain', 'twill', 'twill'];
  const strip = {left:width*.133, top:778, scale:.734, sourceTop:height*.651, bottom:height};
  const artwork = {};
  const score = window.createWeaverScore();
  const work = window.createPiecework(name=>score.cue(name));
  let pigment, prologue, dream, finale, riverShot, dreamView, lastRiver;
  const keys = new Set();
  const controls = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyE','KeyQ','Space','ShiftLeft','ShiftRight']);
  let stroke = 0;
  let hand = {x: right, y: .737};
  let drag = null;
  let paintDrag = null;
  let lastBeat = null;
  let unfoldedAt = null;
  let shorePause=false;
  let attempt=-1, steeringUp=false;
  let messageUntil = 0;
  let now = 0;
  let previousFrame = 0;
  let chapter;
  let riverView, tapestry, theatre, weft, rebound=null;
  let jumpPressed=false, transitionShot, audioCursor=0;
  let phase = 'loom';
  let phaseSince = 0;
  let openingPatrolSound = false;
  let patrolSpoken = false;
  let upPressed = false;
  let muted = false;
  let claspAt = null;

  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const ease = x => x*x*(3-2*x);
  const mix = (a,b,t) => a+(b-a)*t;

  function load(name) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.addEventListener('load', () => {
        artwork[name] = image;
        resolve();
      }, {once: true});
      image.addEventListener('error', () => reject(new Error(name)), {once: true});
      image.src = `assets/${name}.png`;
    });
  }

  function weaveKind() {
    if (stroke < openingRows) return openingPattern[stroke];
    return riverPattern[(stroke-openingRows)%riverPattern.length];
  }

  function ridge(x) {
    if (weaveKind() !== 'twill') return .737;
    return .708 + .058 * clamp((x - .465) / .07, 0, 1);
  }

  function ends() {
    return stroke % 2 === 0 ? [right, left] : [left, right];
  }

  function scenePoint(event) {
    const frame = canvas.getBoundingClientRect();
    return {x: (event.clientX-frame.left)/frame.width*width, y: (event.clientY-frame.top)/frame.height*height};
  }

  function weavePoint(event) {
    const {x,y} = scenePoint(event);
    if (phase === 'river') {
      return {x:(x-strip.left)/(width*strip.scale), y:((y-strip.top)/strip.scale+strip.sourceTop)/height};
    }
    return {x:x/width,y:y/height};
  }

  function reportPath() {
    if ((phase !== 'loom' && phase !== 'river') || chapter?.state.trial) {
      delete canvas.dataset.weavePath;
      return;
    }
    const [start,target] = ends();
    const points = start > target ? [start,.535,.465,target] : [start,.465,.535,target];
    canvas.dataset.weavePath = points.map(x => {
      if (phase === 'loom') return `${x},${ridge(x)}`;
      const sx = strip.left/width+x*strip.scale;
      const sy = (strip.top+(ridge(x)*height-strip.sourceTop)*strip.scale)/height;
      return `${sx.toFixed(4)},${sy.toFixed(4)}`;
    }).join(' ');
  }

  function say(message) {
    if(prompt.dataset.signal!==message){
      prompt.dataset.signal=message;
      prompt.replaceChildren();
      if(message)prompt.append(window.weaverGuide.diagram(message,true,chapter.state.trial));
    }
    if(prompt.hidden===!!message)prompt.hidden = !message;
  }

  function caption(message) {
    if (dialogue.textContent !== (message || '')) dialogue.textContent = message || '';
    if(dialogue.hidden===!!message)dialogue.hidden = !message;
  }

  function releasePointer() {
    const capture = drag?.id ?? paintDrag?.id;
    drag = null;
    paintDrag = null;
    if (capture !== undefined && canvas.hasPointerCapture(capture)) canvas.releasePointerCapture(capture);
  }

  function enter(next) {
    if (next === phase) return;
    if(next==='be'&&phase==='river'&&chapter.state.broken)lastRiver=snapshot(canvas);
    if(next==='he'||next==='be'){
      work.tick(0,false);
      keys.clear();
    }
    phase = next;
    phaseSince = now;
    releasePointer();
    canvas.dataset.phase = next;
    canvas.dataset.revealed = String(next !== 'loom' && next !== 'unfold');
    reportPath();
  }

  function reset() {
    releasePointer();
    chapter.reset();
    work.reset();
    pigment.reset();
    riverView.reset();
    tapestry.reset();
    transitionShot=riverShot=dreamView=lastRiver=rebound=null;
    jumpPressed=false;
    score.reset();
    stroke = 0;
    hand = {x: right, y: ridge(right)};
    lastBeat = null;
    unfoldedAt = null;
    shorePause=false;
    messageUntil = 0;
    openingPatrolSound = false;
    patrolSpoken = false;
    keys.clear();
    upPressed = false;
    claspAt = null;
    phase = 'loom';
    phaseSince = now;
    canvas.dataset.phase = phase;
    canvas.dataset.rows = '0';
    canvas.dataset.state = 'ready';
    canvas.dataset.revealed = 'false';
    delete canvas.dataset.ending;
    reportPath();
  }

  function workPaused() {
    return work.s.active && work.s.pressure>0;
  }

  function skip(){
    if(phase==='intro'){cancel();enter('loom');}
    else if(phase==='unfold'){cancel();beginRiver();}
  }

  // Taper the last few rows of the cuff into the continuous forearm once.
  function softenCuff(src){
    const cuff=document.createElement('canvas');
    cuff.width=src.naturalWidth;cuff.height=src.naturalHeight;
    const ink=cuff.getContext('2d');
    ink.drawImage(src,0,0);
    const fade=ink.createLinearGradient(0,cuff.height*.74,0,cuff.height*.987);
    fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
    ink.globalCompositeOperation='destination-in';
    ink.fillStyle=fade;ink.fillRect(0,0,cuff.width,cuff.height);
    return cuff;
  }

  function drawGrip() {
    const age = lastBeat === null ? Infinity : now-lastBeat;
    const sprite = drag ? artwork.gripping : artwork.relaxed;
    const spriteWidth = phase==='river'?395:455;
    const spriteHeight = spriteWidth*sprite.height/sprite.width;
    const breathing=1.9*Math.sin(now*.0034)+.8*Math.sin(now*.0048);
    const swing = drag ? drag.tilt : age < 220 ? .035*Math.sin(age/220*Math.PI) : .004*breathing;
    if(drag)drag.tilt*=.7;
    context.save();
    const settle=age<390?Math.sin(age*.036)*Math.exp(-age*.008):0;
    context.translate(hand.x*width+(stroke%2?-1:1)*settle*14,hand.y*height+(drag?0:breathing+settle*6));
    context.rotate(swing);
    context.shadowColor = '#180e0ed1';
    context.shadowBlur = 13;
    context.shadowOffsetY = 9;
    context.save();
    const size=spriteWidth/455;
    context.scale(size,size);
    context.translate(166,95);
    context.rotate(Math.PI+.16+(hand.x-.5)*.51);
    context.drawImage(artwork.sleeve,-356,-356,420,420);
    context.restore();
    context.shadowBlur=7;
    context.shadowOffsetY=4;
    context.drawImage(sprite,-spriteWidth*.45,-spriteHeight*.38,spriteWidth,spriteHeight);
    context.restore();
  }

  function markPath(paused) {
    const [start,end]=ends();
    weft.trace({x:hand.x*width,start:start*width,end:end*width,yAt:x=>ridge(x/width)*height,
      drag,missed:now<messageUntil,age:lastBeat===null?Infinity:now-lastBeat,t:now,pressure:paused});
  }

  function foreman(progress, compact = false) {
    if (progress <= 0) return;
    if (progress >= .82 && !patrolSpoken) {
      patrolSpoken = true;
      score.cue('supervisor');
    }
    context.save();
    if (compact) {
      const x = width*.717;
      const y = 99;
      const w = width*.246;
      const h = visibleHeight*.27;
      context.globalAlpha = Math.min(1,progress*1.8);
      context.shadowColor = '#101018a0';
      context.shadowBlur = 22;
      context.fillStyle = '#130e0c';
      context.fillRect(x,y,w,h);
      context.shadowBlur = 0;
      context.beginPath();
      context.rect(x,y,w,h);
      context.clip();
      context.drawImage(artwork.workshop,width*.62,height*.07,width*.38,height*.44,x,y,w,h);
      if (artwork.foreman) {
        const fh = h*.94;
        const fw = fh*artwork.foreman.naturalWidth/artwork.foreman.naturalHeight;
        context.drawImage(artwork.foreman,x+w*mix(.99,.49,progress),y+h-fh,fw,fh);
      }
    } else if (artwork.foreman) {
      const fh = height*mix(.19,.415,progress);
      const fw = fh*artwork.foreman.naturalWidth/artwork.foreman.naturalHeight;
      context.globalAlpha = Math.min(.95,progress*2);
      context.beginPath();context.rect(0,0,width,height*.478);context.clip();
      context.drawImage(artwork.foreman,width*mix(.976,.844,progress)-fw*.28,height*.567-fh,fw,fh);
    }
    context.restore();
  }

  function drawStation(paused, compact = false, showGrip = true) {
    context.save();
    if(compact){
      weft.bed(chapter.state,now,weaveKind()==='twill',work.s.pressure);
      context.beginPath();
      context.rect(80,773,width-160,179);context.clip();
      context.translate(strip.left,strip.top-strip.sourceTop*strip.scale);
      context.scale(strip.scale,strip.scale);
    }else{
      context.drawImage(artwork.workshop,0,0,width,height);
      if(phase==='loom')foreman(clamp(work.s.deficit/3,0,1));
      theatre.dust(now,79,false);
      if (phase==='loom') tapestry.draw(stroke,drag?.farthest||0,now,hand.x*width,hand.y*height);
    }
    if (showGrip) {
      if (paused) {
        context.fillStyle = '#15111d57';
        context.fillRect(0,0,width,height);
      }
      markPath(paused);
      drawGrip();
    }
    context.restore();
  }

  function snapshot(source){
    const shot=document.createElement('canvas');
    shot.width=width;shot.height=height;
    if(source)shot.getContext('2d').drawImage(source,0,0);
    return shot;
  }
  function beginDream(){
    drawStation(false,false,false);
    tapestry.draw(6,1,now,0,0);
    drawGrip();
    transitionShot=snapshot(canvas);
    unfoldedAt=now;
    enter('unfold');
  }
  function beginRiver(){
    chapter.start(now);
    enter('river');
    shorePause=true;
    dreamView=riverShot=transitionShot=null;
  }
  function unfold() {
    const t=(now-unfoldedAt)/1000;
    if(!riverShot&&t>10.9){
      riverShot=snapshot();
      dreamView=window.createRiverView(riverShot,artwork);
    }
    if(t>=11.3)dreamView.draw(chapter.state,now);
    dream.draw(t,transitionShot,riverShot);
    if(t>dream.duration-.7){
      context.save();
      context.translate(0,200*(1-ease(clamp((t-dream.duration+.7)/.7,0,1))));
      drawStation(false,true);
      context.restore();
    }
  }
  function drawEnding(state) {
    const seconds=(now-phaseSince)/1000;
    if(phase==='he'||phase==='be'){
      finale.draw(phase,Math.min(seconds,finale[phase+'Duration']));
      if(lastRiver&&seconds<2.35){
        // The factory hand comes into focus underneath the remembered
        // town. Drain the entire upper scene on the prick, including HUD-free gold.
        context.save();
        const gray=clamp((seconds-.6)/.085,0,1);
        context.globalAlpha=1-ease(clamp((seconds-1.25)/1.1,0,1));
        context.filter='grayscale('+gray+')';
        const bottom=778-320*ease(clamp(seconds/.55,0,1));
        context.drawImage(lastRiver,0,0,width,778,0,bottom-778,width,778);
        context.filter='none';
        const veil=context.createLinearGradient(0,bottom-68,0,bottom);
        veil.addColorStop(0,'#09071300');veil.addColorStop(1,'#090713f2');
        context.fillStyle=veil;context.fillRect(0,bottom-68,width,68);
        context.restore();
      }else lastRiver=null;
      return;
    }
    if (phase === 'exit' && artwork.aisle) {
      const p = clamp(state.exitProgress ?? ((state.x || 0)/5.8),0,1);
      const zoom = 1+.67*p;
      const bob = state.moving ? Math.sin(now/90)*4 : 0;
      context.drawImage(artwork.aisle,(1-zoom)*width*.52,(1-zoom)*height*.58+bob,width*zoom,height*zoom);
      return;
    }
    context.drawImage(artwork.workshop,0,0,width,height);
    if (phase==='awake') {
      context.save();
      context.strokeStyle='#9134289c';context.lineWidth=2;
      context.shadowColor='#ffc265';context.shadowBlur=6;
      context.beginPath();context.moveTo(126,736);context.bezierCurveTo(380,712,849,775,1255,721);context.stroke();
      context.beginPath();
      context.arc(1255,721,4+1.3*Math.sin(now/315),0,Math.PI*2);
      context.fillStyle='#ffe4a0';context.fill();
      context.restore();
    }
    if (phase === 'be-look') {
      context.save();
      context.globalAlpha = clamp(seconds/1.8,.25,.88);
      tapestry.draw(6,1,now,0,0,ease(clamp((seconds-1.9)/3.5,0,.67)));
      context.restore();
    }
    if (phase === 'awake' && seconds < .64) {
      context.fillStyle = `rgba(24,18,19,${.75*(1-seconds/.64)})`;
      context.fillRect(0,0,width,height);
    }
  }

  function claspPanel(state) {
    if (!artwork.handhold) return;
    if ((state.holding || state.linked) && claspAt === null) claspAt = now;
    const elapsed = claspAt === null ? -1 : now-claspAt;
    if (elapsed < 0 || elapsed >= 1750) return;
    const opacity = ease(clamp(Math.min(elapsed/260,(1750-elapsed)/420),0,1));
    context.save();
    context.globalAlpha = opacity;
    context.beginPath();
    context.rect(0,0,width,strip.top-2);
    context.clip();
    const ratio=artwork.handhold.width/artwork.handhold.height;
    const h=(strip.top+4)*(1+.036*ease(clamp(elapsed/1700,0,1)));
    context.drawImage(artwork.handhold,(width-h*ratio)*.5,(strip.top-h)*.5,h*ratio,h);
    context.restore();
  }

  function inputs() {
    const up=keys.has('KeyW')||keys.has('ArrowUp');
    if(!up)steeringUp=false;
    if(up&&(keys.has('Space')||chapter.state.trial||chapter.state.gliding&&steeringUp))steeringUp=true;
    const result = {
      left: keys.has('KeyA') || keys.has('ArrowLeft'),
      right: keys.has('KeyD') || keys.has('ArrowRight'),
      up: up&&!steeringUp,
      raise:up&&steeringUp,
      down: keys.has('KeyS') || keys.has('ArrowDown'),
      act: keys.has('KeyE'), alt:keys.has('KeyQ'), upPressed, jumpPressed, jump:keys.has('Space'),
      brake: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    };
    upPressed = false;
    jumpPressed=false;
    return result;
  }

  function setScore(state) {
    let target = phase;
    if (phase === 'river') {
      target = state.stage === 'brush' ? 'brush' : state.tension > .39 ? 'flood' : 'wander';
    }
    score.update({phase:target,paused:workPaused(),pressure:work.s.active?work.s.pressure:0,introTime:(now-phaseSince)/1000,tension:state.tension,reveal:Math.min(1,stroke/openingRows)});
  }

  function promptFor(s) {
    return window.weaverGuide.prompt(phase,s,work.s,(now-phaseSince)/1000,stroke,
      weaveKind()==='twill',now<messageUntil);
  }

  function frame(time) {
    const delta=previousFrame?Math.min((time-previousFrame)/1000,.08):0;
    previousFrame=time;
    if(theatre.paused) {requestAnimationFrame(frame);return;}
    now+=delta*1000;
    if(rebound&&!drag){
      const u=clamp((now-rebound.at)/225,0,1);
      const x=mix(rebound.x,ends()[0],ease(u));
      hand={x,y:ridge(x)};
      if(u===1)rebound=null;
    }
    const input=inputs();
    if(phase==='unfold'&&now-unfoldedAt>=dream.duration*1000)beginRiver();
    const state=chapter.state;
    if(phase==='intro'&&now-phaseSince>=window.WEAVER_INTRO.duration*1000) skip();
    if(shorePause&&(phase!=='river'||input.right||input.left||input.jump||input.up||drag||now-phaseSince>=4200))shorePause=false;
    const active=phase==='loom'||(phase==='river'&&state.workActive&&!shorePause);
    work.tick(delta,active);
    state.pressure=active?work.s.pressure:0;
    state.relief=active?work.s.relief:0;
    if(!['title','intro','loom','unfold'].includes(phase)) {
      if(!shorePause)chapter.step(delta,now,input);
      enter(state.phase);
    }
    const paused=workPaused();
    let words=phase==='river'?state.dialogue:'';
    const label=promptFor(state);
    if(phase==='title') {
      theatre.cover(now);
    }else if(phase==='intro'){
      prologue((now-phaseSince)/1000);
    }else if (phase==='loom') {
      drawStation(paused);
      if(paused&&!openingPatrolSound){openingPatrolSound=true;score.cue('step');}
      if(work.s.deficit>=2.5)words='「机器停了。」　「抱歉，我马上接上。」';
    }else if(phase==='unfold')unfold();
    else if (phase==='river'||phase==='apex') {
      if(state.trial){
        if(attempt!==state.attempt){riverView.reset();attempt=state.attempt;}
        riverView.draw(state,now);
        const arriving=state.leg==='ready';
        const leaving=state.leg==='miss'||state.leg==='land'&&state.runway<2;
        if(arriving||leaving){
          const fade=arriving?1-ease(clamp(state.legAge/.34,0,1)):ease(clamp((state.legAge-.52)/.44,0,1));
          context.save();context.fillStyle='#101321';context.globalAlpha=fade;context.fillRect(0,0,width,height);context.restore();
        }
      }else if (state.stage==='brush'&&!state.canWeave) {
        pigment.draw(state,now,paintDrag);
      }else{
        riverView.draw(state,now);
        drawStation(paused,true);
        if(!words&&state.tip)words=state.tip;
        if(state.patrol>0)foreman(state.patrol,true);
        claspPanel(state);
      }
    }else drawEnding(state);
    if(paused){
      const edge=context.createLinearGradient(0,0,width,0);
      edge.addColorStop(0,'#a3301f');edge.addColorStop(.17,'#6b0f0200');
      edge.addColorStop(.83,'#6b0f0200');edge.addColorStop(1,'#a3301f');
      context.save();context.globalAlpha=(.28+.13*Math.sin(now*.006))*work.s.pressure;
      context.fillStyle=edge;context.fillRect(0,0,width,height);context.restore();
    }
    say(label);
    caption(words);
    theatre.update(phase,state,stroke,now-phaseSince);
    setScore(state);
    canvas.dataset.state = paused ? 'paused' : phase === 'he' || phase === 'be' ? 'finished' : 'ready';
    for(const key of ['coins','garments','fines','spent','paid','reserve','relief','pressure']) {
      const value=String(Math.round(work.s[key]*100)/100);
      if(canvas.dataset[key]!==value)canvas.dataset[key]=value;
    }
    const data=canvas.dataset;
    const attr=(key,value)=>{const str=String(value);if(data[key]!==str)data[key]=str;};
    for(const key of ['color','broken','gliding','strokes','grounded','collected','deaths'])attr(key,state[key]);
    for(const k of ['signal','teamMove','assists','helped','harmonies','winchReady','trial','runway','leg','swallows','lights'])attr(k,state[k]);
    attr('hold',Math.round(state.holdProgress*100));
    attr('action',state.holdAction);
    attr('thread',state.threadReady);
    attr('obstacle',state.obstacle?.x||0);
    attr('floodSpeed',Math.round(state.floodSpeed));
    attr('stage',state.stage||'');
    attr('playerX',state.x);attr('playerY',state.y);
    attr('patrol',state.patrol||0);
    attr('canWeave',phase==='loom'||phase==='river'&&state.canWeave!==false);
    if(phase==='he'||phase==='be')attr('ending',phase);
    else if(data.ending)delete data.ending;
    requestAnimationFrame(frame);
  }

  function toggleSound() {
    muted=score.setMuted(!muted);
    sound.firstChild.src='vendor/'+(muted?'volume-x':'volume-2')+'.svg';
    sound.title=muted?'开启声音':'静音';
    sound.setAttribute('aria-label',sound.title);
    sound.setAttribute('aria-pressed',String(muted));
    if (!muted&&!theatre.paused) score.start();
    if (!theatre.paused) canvas.focus({preventScroll:true});
  }

  function begin(event) {
    if (!chapter || theatre.paused || drag || paintDrag || event.button !== 0) return;
    canvas.focus({preventScroll:true});
    const target = scenePoint(event);
    if (phase === 'awake') return;
    if (phase === 'river' && chapter.state.stage === 'brush' && chapter.state.canWeave === false) {
      if(target.y<100||target.y>height-26)return;
      score.start();
      paintDrag = {id:event.pointerId, start:target, end:target, points:[target]};
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    if (phase !== 'loom' && (phase !== 'river' || chapter.state.canWeave === false)) return;
    const grip=weavePoint(event);
    const [start,end]=ends();
    const nearStart=Math.abs(grip.x-start)<.14;
    const nearHand=Math.abs(grip.x-hand.x)<.126;
    const tolerance=event.pointerType==='touch'?.119:.084;
    if((!nearStart&&!nearHand)||Math.abs(grip.y-hand.y)>tolerance)return;
    rebound=null;
    messageUntil=0;
    hand={x:start,y:ridge(start)};
    drag={id:event.pointerId,start,end,farthest:0,tilt:0,offset:grip.y-hand.y,dx:grip.x-start,
      touch:event.pointerType==='touch',bent:false,side:false,blocked:false};
    score.cue('pickUp',.85,start);
    audioCursor=0;
    canvas.setPointerCapture(event.pointerId);
    score.start();
  }

  function move(event) {
    if (paintDrag?.id === event.pointerId) {
      const next = scenePoint(event);
      if (Math.hypot(next.x-paintDrag.end.x,next.y-paintDrag.end.y) > 3) {
        if (paintDrag.points.length >= 96) paintDrag.points.shift();
        paintDrag.points.push(next);
        paintDrag.end = next;
      }
      return;
    }
    if (drag?.id !== event.pointerId) return;
    const current = weavePoint(event);
    const u=clamp((current.x-drag.start)/(drag.end-drag.start),0,1);
    const v=clamp((current.x-drag.dx-drag.start)/(drag.end-drag.start),0,1);
    // Both the shuttle tip and the hand are usable grips. Let the player
    // keep the initial offset, or line up the pointer with the brass ring.
    const twill=weaveKind()==='twill';
    const at=p=>ridge(mix(drag.start,drag.end,p));
    const err=p=>Math.min(Math.abs(current.y-drag.offset-at(p)), Math.abs(current.y-at(p)));
    const progress=err(u)+.006<err(v)||u>.94&&err(u)<.023 ? u : v;
    const x=mix(drag.start,drag.end,progress),y=at(progress);
    const threshold=twill?(drag.touch?.041:.032):(drag.touch?.09:.075);
    const delta=(current.y-drag.offset-at(0))*Math.sign(drag.end-drag.start);
    // A twill has two flats on opposite sides of the fold. A single
    // diagonal across the board never seats in the two corners.
    if(twill&&progress>=.29&&progress<.5){
      const corner=delta-.058*progress;
      if(Math.abs(delta)<.025&&corner<-.006)drag.side=true;
    }
    if(twill&&drag.side&&progress>=.49&&progress<=.72&&!drag.bent&&
      (delta>.031||Math.abs(current.y-at(1))<.012&&delta>.021)&&err(progress)<threshold){
      drag.bent=true;score.cue('catch',.76,x);
    }
    drag.blocked=err(progress)>threshold||twill&&progress>.72&&!drag.bent;
    if(drag.blocked){
      if(!drag.resisted&&progress>drag.farthest+.08){
        score.cue('tension',.65,x);
        drag.resisted=true;
      }
      return;
    }
    drag.resisted=false;
    if(progress>.94&&!drag.atRing){drag.atRing=true;score.cue('ringTouch',.72,x);}
    if(progress-audioCursor>.052) {
      score.cue('glide',Math.min(1,(progress-audioCursor)*8),x);
      audioCursor=progress;
    }
    drag.farthest = Math.max(drag.farthest,progress);
    drag.tilt = clamp((x-hand.x)*2.1,-.085,.085);
    hand = {x,y};
  }

  function end(event) {
    if (paintDrag?.id === event.pointerId) {
      const dab=paintDrag;
      const {start,end: finish} = dab;
      releasePointer();
      if (event.type === 'pointerup' && Math.hypot(finish.x-start.x,finish.y-start.y) >= width*.095) {
        if(chapter.paint(now))pigment.commit(dab);
      }
      return;
    }
    if (drag?.id !== event.pointerId) return;
    move(event);
    const [,target] = ends();
    const twill = weaveKind() === 'twill';
    const accepted=event.type==='pointerup'&&!drag.blocked&&Math.abs(hand.x-target)<(drag.touch?.048:.038)
      && drag.farthest>.93&&(!twill||drag.bent);
    releasePointer();
    const harmonies=chapter.state.harmonies;
    if (!accepted || phase === 'river' && chapter.weave(now) === false) {
      rebound={x:hand.x,at:now};
      if (event.type === 'pointerup') {
        messageUntil = now+1150;
        score.cue('miss',.63);
      }
      return;
    }
    lastBeat = now;
    openingPatrolSound = false;
    patrolSpoken = false;
    messageUntil = 0;
    stroke++;
    const duet=chapter.state.harmonies>harmonies;
    shorePause=false;
    work.weave(duet);
    if(phase==='river'&&!duet)score.cue('dye');
    hand = {x:target,y:ridge(target)};
    canvas.dataset.rows = String(stroke);
    score.cue('weave',twill ? .88 : .69);
    if (phase === 'loom' && stroke === openingRows) {
      beginDream();
    } else {
      reportPath();
    }
  }

  canvas.addEventListener('pointerdown',begin);
  canvas.addEventListener('pointermove', event => {
    const samples = event.getCoalescedEvents?.();
    if (samples?.length) samples.forEach(move);
    else move(event);
  });
  canvas.addEventListener('pointerup',end);
  canvas.addEventListener('pointercancel',end);
  sound.addEventListener('click',toggleSound);
  function press(code) {
    if(keys.has(code))return;
    if(code==='KeyQ'&&phase==='river'){shorePause=false;chapter.pluck();}
    if(code==='KeyW'||code==='ArrowUp'){
      steeringUp=chapter.state.trial||chapter.state.gliding||keys.has('Space');
      if(!steeringUp)upPressed=true;
    }
    if(code==='Space')jumpPressed=true;
    score.start();
    keys.add(code);
  }
  function cancel() {
    keys.clear();
    steeringUp=false;
    jumpPressed=upPressed=false;
    chapter.cancelHold();
    rebound=null;
    if(phase==='loom'||phase==='river')hand={x:ends()[0],y:ridge(ends()[0])};
    releasePointer();
  }
  function restore(saved) {
    if(!Number.isInteger(saved.rows)||saved.rows<0)return;
    if(saved.game&&chapter.resume(saved.game)) {
      enter(chapter.state.phase);
      if(chapter.state.holding)claspAt=-10000;
    }else if(saved.rows===6){if(!saved.dream)beginRiver();}
    else if(saved.rows>=6)return;
    stroke=saved.rows;
    work.restore(stroke,saved.job);
    canvas.dataset.rows=String(stroke);
    hand={x:ends()[0],y:ridge(ends()[0])};
    if(saved.dream&&saved.rows===6&&phase==='loom')beginDream();
    reportPath();
  }
  window.addEventListener('keydown',event=>{
    if(!theatre)return;
    if(event.code==='Escape'&&!event.repeat) {theatre.pause();return;}
    if(event.code==='KeyH'&&!event.repeat){theatre.pause(true);return;}
    if(event.target.closest?.('button,input')&&['Space','Enter'].includes(event.code))return;
    if(theatre.paused)return;
    if(phase==='title'&&event.code==='Enter'&&!event.repeat){theatre.start();return;}
    if((phase==='intro'||phase==='unfold')&&event.code==='Space'&&!event.repeat){event.preventDefault();skip();return;}
    if(event.code==='KeyF'&&!event.repeat){work.purchase();return;}
    if(event.code==='KeyM'&&!event.repeat){toggleSound();return;}
    if(event.code==='KeyR'&&!event.repeat) {
      if(phase==='river'&&chapter.restartCheckpoint()){shorePause=false;riverView.reset();}
      else if(phase==='loom')cancel();
      return;
    }
    if(!controls.has(event.code))return;
    event.preventDefault();
    if(!event.repeat)press(event.code);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',cancel);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&theatre&&!theatre.paused&&phase!=='title')theatre.pause();
  });
  Promise.all(['workshop','grip','river','endings','release','foreman','aisle','handhold',
    'loom-bed','sleeve','title','figures','quays','canal','surge','vale','flood','reunion',...window.WEAVER_INTRO.assets,...window.dreamAssets,...window.finaleAssets].map(load)).then(()=>{
    artwork.gripping=softenCuff(artwork.grip);
    artwork.relaxed=softenCuff(artwork.release);
    chapter=window.createChapter2d((name,strength)=>score.cue(name,strength));
    riverView=window.createRiverView(canvas,artwork);
    tapestry=window.createTapestry(context,artwork);
    weft=window.makeWeft(context,artwork);
    window.drawLoomLink=(ctx,s,t)=>{
      if(phase!=='river'||ctx!==context||s.recovering||!s.workActive)return;
      const x=strip.left+hand.x*width*strip.scale;
      const y=strip.top+(hand.y*height-strip.sourceTop)*strip.scale;
      weft.link(s,t,x,y,drag?.farthest||0);
    };
    prologue=window.WEAVER_INTRO.create(context,artwork);
    pigment=window.createPigment(context,artwork);
    dream=window.createDaydream(context,artwork);
    finale=window.createFinale(context,artwork);
    theatre=window.createCinema(context,artwork,chapter,{
      work,skip,purchase:work.purchase,duration:phase=>finale[phase+'Duration']||0,
      reset,cancel,enter,press,restore,release:code=>keys.delete(code),
      flight:()=>{reset();attempt=-1;chapter.flight();enter('river');},
      audio:()=>score.start(),suspend:()=>score.suspend(),
      retry:()=>{chapter.restartCheckpoint();riverView.reset();},
    });
    reset();
    enter('title');
    if(location.hash==='#flight')theatre.flight();
    requestAnimationFrame(frame);
  }).catch(error=>{
    document.getElementById('splash').textContent='载入失败 · '+error.message;
    console.error(error);
  });
})();
