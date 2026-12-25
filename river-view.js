(() => {
  'use strict';
  const { sin, cos, min, max, abs, floor, PI, exp } = Math;
  const W = 1672, H = 941, horizon = 447;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x, l=0, h=1) => max(l, min(h, x));
  const smooth = (lo, hi, x) => {
    const t = clamp((x - lo) / (hi - lo));
    return t*t*(3-2*t);
  };
  const frac = n => n - floor(n);
  const rand = n => frac(sin(213.22*n+43.75)*4125.8);
  // Rectangles in the two transparent atlases. For each quay the last
  // number marks the walkable plane, relative to its own sprite.
  const props = {
    hoist: [49,18,491,475], gate: [614,85,375,404],
    lamp: [1214,14,145,484], reed: [15,535,507,444],
    trees: [574,515,383,470], ruins: [980,562,551,382]
  };
  const decks = [
    [24,70,1489,208,55], [24,315,1489,173,71],
    [22,565,1493,129,40], [23,758,1490,172,44]
  ];

  window.createRiverView = (canvas, art) => {
    const ctx = canvas.getContext('2d');
    const actors = window.createActors(ctx, art);
    if(!art.surge) {
      const surge=new Image();
      surge.onload=()=>{art.surge=surge;};
      surge.src='assets/surge.png';
    }
    let last, cx, cy, z, lastStep, burst = [];
    const reset = () => {
      last = null;
      lastStep = {};
      burst.length = 0;
      actors.reset?.();
    };
    reset();

    function sprite(name, x, y, width, height) {
      ctx.drawImage(art.canal, ...props[name], x, y, width, height);
    }
    function fill(x,y,w,h,color) {
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    function line(x0,y0,x1,y1,width,color) {
      ctx.beginPath();
      ctx.moveTo(x0,y0);
      ctx.lineTo(x1,y1);
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.stroke();
    }
    function halo(x, y, size, color, rim='#ff613400') {
      const g=ctx.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,color);
      g.addColorStop(1,rim);
      fill(x-size,y-size,2*size,2*size,g);
    }
    function clip(x,y,w,h) {
      ctx.beginPath();
      ctx.rect(x,y,w,h);
      ctx.clip();
    }

    function camera(s, dt, first) {
      // Compose a close two-shot for each rescue. Stay level on normal
      // jumps so the landing surfaces don't move under the player.
      const beam = (1-smooth(120,555,abs(s.x-s.beamX))) *
                   (s.stage==='beam'||s.stage==='run' ? 1 : 0);
      const gate = (1-smooth(300,730,abs(s.x-s.gateX))) *
                   (s.holding ? 0 : 1);
      const near = max(beam,gate);
      const zoom = 1 + beam*.52 + gate*.34;
      const lookout=smooth(3050,3580,s.x)*(1-smooth(4110,4710,s.x));
      let target = mix(s.x+189+127*lookout, s.beamX, beam);
      target = mix(target, s.gateX+80,gate);
      target = clamp(target,W*.5/zoom,s.worldWidth-W*.5/zoom);
      const height = near*110-min(147,max(0,(349-s.y)*.95))*(1-near);
      if (first || abs(target-cx)>W*.68) {
        cx=target; cy=height; z=zoom;
      } else {
        cx=mix(cx,target,1-exp(-9*dt));
        cy=mix(cy,height,1-exp(-5.8*dt));
        z=mix(z,zoom,1-exp(-5.4*dt));
      }
    }

    function sky(s, t, storm, day) {
      // Keep the horizon registered during dissolves and move distant
      // landmarks much more slowly than near architecture.
      const pan = max(0,cx-W*.5);
      const riverY = horizon-cy*.17;
      function plate(image, water, size, shift, alpha) {
        if (alpha<=0) return;
        ctx.globalAlpha=alpha;
        const h = size * image.height / image.width;
        const x = -clamp(shift,0,size-W);
        ctx.drawImage(image,x,riverY-h*water,size,h);
        // The trial exposes the lower bank normally covered by the loom.
        // Extend the reflection alone so the skyline stays in registration.
        const depth=h*(1-water);
        const poolH=s.trial?max(depth,H-riverY+8):depth;
        if(poolH>depth){
          ctx.drawImage(image,0,water*image.height,image.width,image.height*(1-water),
            x,riverY,size,poolH);
        }
        const sampleY=image.height*(1-water)/poolH;
        // Thin, translucent ripples re-sample the painting's reflections
        // above the opaque plate, preserving detail beneath the current.
        for(let i=0;i<45;i++){
          const u=i/45;
          const dh=4+5*u;
          const py=3+u*(H-riverY-8);
          const sway=sin(i*1.61+t*2.2)*7+sin(i*.82+t*.65)*5;
          const dx=sway*(.22+u);
          ctx.globalAlpha=alpha*(.31+.26*sin(i*7.45+t));
          ctx.drawImage(image,0,water*image.height+py*sampleY,image.width,
            dh*sampleY,x+dx,riverY+py,size,dh);
        }
        ctx.globalAlpha=1;
      }
      if(storm<1){
        // Keep the old painting's static foreground path below the
        // visible water. Its far bank, bridge and mill remain intact.
        const size=2630, shift=pan*.028+12;
        plate(art.river,.574,size,shift,1);
        const bankY=riverY+112;
        for(let i=0;i<10;i++){
          const sourceY=611-i%2*19;
          const dx=sin(i*7.54+t)*5-shift;
          ctx.drawImage(art.river,0,sourceY,art.river.width,26,dx,bankY+40*i,size,41);
        }
        const pool=ctx.createLinearGradient(0,bankY,0,820);
        pool.addColorStop(0,'#25324c34');
        pool.addColorStop(.45,'#141c3f8e');
        pool.addColorStop(1,'#102445e9');
        fill(0,bankY,W,541,pool);
      }
      if(day<1) plate(art.flood,.606,2330,(pan-3600)*.035,storm);
      plate(art.vale,.55,2080,(pan-18600)*.053,day);

      const mist = ctx.createLinearGradient(0,225,0,786);
      mist.addColorStop(0,'#10244200');
      mist.addColorStop(.43,'#8399bd24');
      mist.addColorStop(.62,'#111b4052');
      mist.addColorStop(1,'#10142bc2');
      fill(0,225,W,H-225,mist);
      const light = ctx.createLinearGradient(0,0,0,140);
      light.addColorStop(0,'#0a101f77'); light.addColorStop(1,'#19234300');
      fill(0,0,W,140,light);
      for(let i=0;i<66;i++) {
        const p=rand(37+i);
        const x=frac(rand(332+i)+t*(.004+p*.009)-pan*.00015)*W;
        const y=riverY+6+p*247+sin(i*57.2+t*2.3)*1.7;
        const flicker=sin(8.27*i+t*1.9);
        if(flicker>0) {
          ctx.globalAlpha=flicker*.4;
          fill(x,y,26*p+3,.8+p,'#ffd99c');
        }
      }
      ctx.globalAlpha=1;
    }

    function middle(t) {
      if(!art.surge) return;
      const x0=(cx-W*.5)*.41;
      const y=517-cy*.38;
      const from=floor(x0/1000);
      for(let i=from-1;i<=from+2;i++) {
        const x=i*1000-x0+rand(i)*265-18;
        const w=376+rand(i+4)*291;
        const h=165+rand(i-1)*155;
        // Leave the crossing clear for the two moving ferries.
        if(x>W || x+w<0 || i===0 || i===1 || i===8 || i===11) continue;
        const boat=i%3===2;
        ctx.save();
        ctx.globalAlpha=.96-.92*smooth(1.02,1.3,z);
        ctx.translate(x,y+16*rand(i));
        if(boat) {
          ctx.translate(55,sin(t*1.44)*2+23);
          ctx.globalAlpha*=.68;
          ctx.drawImage(art.surge,1094,606,439,319,0,-154,213,160);
          ctx.scale(1,-.42);
          ctx.globalAlpha*=.22;
          ctx.drawImage(art.surge,1094,606,439,319,0,-154,213,160);
          ctx.restore();
          continue;
        }
        ctx.save();
        ctx.transform(1,0,.016*sin(i+t*1.8),1,0,0);
        if(i%3===0) sprite('ruins',w*.21,-w*.31-17,w*.53,w*.31);
        else sprite('trees',w*.22,-h-20,h*.72,h);
        ctx.restore();
        ctx.drawImage(art.surge,724,150,807,203,0,-w*.24,w,w*.25);
        ctx.scale(1,-.66);
        ctx.globalAlpha*=.23;
        ctx.drawImage(art.surge,724,150,807,203,0,-w*.24,w,w*.25);
        ctx.restore();
      }
    }

    function reeds(x,y,h,t,alpha=1,seed=x) {
      ctx.save();
      ctx.translate(x,y);
      ctx.transform(1,0,sin(seed*4+t*1.7)*.046,1,0,0);
      ctx.globalAlpha=alpha;
      sprite('reed',0,-h,h*1.045,h);
      ctx.restore();
    }
    function lantern(x,y,t) {
      sprite('lamp',x-38,y-256,77,261);
      const flicker=.8+.05*sin(t*8+x*.23)+.045*cos(t*4.2+x);
      ctx.save();
      ctx.globalCompositeOperation='screen';
      halo(x,y-204,150*flicker,'#ff8b3667');
      halo(x,y-204,56*flicker,'#ffce77bb');
      ctx.restore();
    }
    function quay(deck,x,y,w,scale) {
      // Keep the uncut outlines, ivy, rope loops and woven borders.
      // Only stretch the middle, between details in the painted strip.
      const [u,v,width,h,foot]=decks[deck];
      const edge=[209,204,105,99][deck];
      const cap=min(w*.205,edge*scale);
      const top=y-foot*scale;
      const tile=(sx,sw,dx,dw)=>ctx.drawImage(art.quays,u+sx,v,sw,h,dx,top,dw,h*scale);
      // Trim just before the next grass tuft or iron ring on short spans.
      const inner=w-2*cap, full=width-2*edge;
      const section=deck===3?full:inner>700?full:inner>435?583:deck===2?342:446;
      tile(0,edge,x,cap+.5);
      tile(edge,section,x+cap-.5,inner+1);
      tile(width-edge,edge,x+w-cap-.5,cap+.5);
    }
    // Reuse the plank's grain for the trestles, in the direction of
    // each timber. The wet sides catch a narrow reflected light.
    function timber(x,y,tx,ty,w,id) {
      const len=Math.hypot(tx-x,ty-y);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(ty-y,tx-x));
      ctx.drawImage(art.quays,599+rand(id)*126,636,306,42,0,-w*.5,len,w);
      fill(0,-w*.5,len,w,'#0a142c49');
      line(0,-w*.46,len,-w*.46,1.5,'#efba7661');
      line(0,w*.4,len,w*.4,2.3,'#12112394');
      ctx.restore();
    }

    function wake(x,y,w,t,seed) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x,y,w,8,0,0,2*PI);
      ctx.fillStyle='#10112473';ctx.fill();
      for(let i=0;i<13;i++) {
        const r=seed+i*4.3, u=frac(t*.73+rand(r));
        const py=y+u*11-3;
        const px=x+(rand(r+9)-.5)*(1.7+.6*u)*w;
        ctx.globalAlpha=sin(u*PI)*(.26+.52*rand(r+6));
        line(px,py,px+w*(.18+.27*rand(r)),py+.8*sin(t*2+i),1.4,
          i%3?'#b1d3dc':'#fff3ad');
      }
      ctx.restore();
    }

    function trestles(p,t) {
      const {id,x,y,w,kind}=p;
      const fragile=kind==='brittle',spring=kind==='spring';
      const inset=fragile?27:spring?21:54, n=w>640?3:2;
      const top=y+(fragile?19:32), base=713+19*rand(id);
      const thick=fragile?13:spring?19:27;
      const cantilever=fragile&&y<470;
      const end=cantilever?y+115:base;
      const fall=fragile?smooth(.92,1.54,p.cracked):0;
      ctx.save();
      ctx.globalAlpha=(fragile ? .73 : 1)*(1-fall);
      for(let i=0;i<n;i++) {
        const k=i+id,sign=i?1:-1;
        const at=x+inset+(w-2*inset)*i/(n-1);
        const foot=at+sign*(4+13*rand(k)),py=top+(end-top)*fall;
        if(!cantilever&&!fall) {
          ctx.save();
          ctx.globalAlpha*=.3;
          timber(foot,base,foot-5,base+85,thick,k);
          ctx.restore();
          wake(foot,base,thick*1.9,t,k);
        }
        // Short cantilevers leave the lower path open on a fork.
        if(cantilever) {
          timber(at,py,at,py+62,thick,k);
          timber(at-sign*56,py,at,py+58,thick,k);
          continue;
        }
        if(!spring) {
          const h=min((end-py)*.65,98);
          timber(at-sign*h,py,at,py+h,thick*.65,k);
          if(i===1&&n>2) timber(at+h,py,at,py+h,thick*.65,k);
        }
        timber(at,py,foot,end,thick,k);
        if(!fragile) {
          for(let j=0;j<4;j++) {
            const by=py+35+j*3.3;
            line(at-thick*.55,by,at+thick*.56,by+2*sin(k+j),3.6,j%2?'#563731':'#b58254');
          }
        }
      }
      ctx.restore();
    }

    function wovenBridge(p,t) {
      const {x,y,w}=p;
      const built=clamp(p.built),tip=x+w*built;
      if(built<1) {
        for(let i=0;i<9;i++){
          const dy=y+3.7*i;
          ctx.strokeStyle=i%2?'#ff996074':'#f9d69699';
          ctx.lineWidth=i===0?2:1;
          ctx.beginPath();ctx.moveTo(tip,dy);
          const sag=(1-built)*(26*sin(t*1.45+i*.62)+46);
          ctx.quadraticCurveTo((tip+x+w)*.5,dy+sag,x+w+8,dy);
          ctx.stroke();
        }
      }
      if(built>0) {
        ctx.save();
        if(built<1) {
          ctx.beginPath();ctx.moveTo(x-25,y-24);
          for(let i=0;i<17;i++)ctx.lineTo(tip+12*rand(i),y-24+6*i);
          ctx.lineTo(x-25,y+92);ctx.clip();
        }
        quay(3,x-16,y,w+32,.57);
        ctx.restore();
      }
      for(const end of [x-7,x+w+7]) {
        const dir=end<x?1:-1;
        for(let i=0;i<4;i++) {
          const at=end+i*dir*3;
          line(at,y-7,at-dir*6,y+38,4.5,'#501e2a');
          line(at+1,y-7,at-dir*6+1,y+38,2.4,i%2?'#df7b45':'#ffcf78');
        }
        if(built>0) {
          ctx.drawImage(art.quays,46,639,39,51,end-12,y+22,22,29);
        }
      }
      if(built<1) {
        halo(tip,y+6,62,'#ffbe54ad');
        for(let i=0;i<13;i++) {
          const u=frac(i*.37+t*.84);
          const px=tip+rand(i)*21-5-u*31;
          const py=y+27-u*66;
          line(px,py,px+4,py-4,1.8,i%3?'#fff0b3':'#ee7326');
        }
      }
    }

    function ferry(p,t) {
      const {x,y,w,id}=p;
      const base=y+126;
      // The platform follows the hull, so even the sideways crossing
      // reads as a moving landing without cables across the glider.
      ctx.save();
      if(p.motion.dx) {
        ctx.translate(2*x+w,0);
        ctx.scale(-1,1);
      }
      if(art.surge) {
        ctx.save();
        clip(x-8,y+16,w+16,110);
        ctx.drawImage(art.surge,1094,721,437,192,x-5,y+12,w+10,145);
        const shade=ctx.createLinearGradient(0,y+32,0,base);
        shade.addColorStop(0,'#170d28b3');
        shade.addColorStop(.68,'#121e3800');
        shade.addColorStop(1,'#0a20385c');
        fill(x+18,y+32,w-36,94,shade);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha=.26;
        ctx.translate(x,base);
        ctx.scale(1,-.58);
        ctx.drawImage(art.surge,1094,755,437,114,-5,-96,w+10,96);
        ctx.restore();
      }
      wake(x+w*.5,base,w*.47,t,id);
      quay(2,x,y,w,.65);
      if(p.motion.dx) {
        // A piece of the bridge fabric hangs over the sliding ferry.
        ctx.drawImage(art.quays,28,813,154,110,x+w*.57,y+9,93,67);
      }
      ctx.restore();
    }

    function fractured(p,t) {
      const {x,y,w,id,cracked:progress}=p;
      if(progress>2.4)return;
      trestles(p,t);
      // These pieces share a single plank strip while intact. Uneven
      // splits follow the same seams as the falling fragments.
      const n=Math.ceil(w/86);
      const cut=i=>w*(i+(i>0 && i<n ? .31*(rand(i+id)-.5) : 0))/n;
      const split=clamp(progress);
      const source=71+rand(id)*204;
      for(let i=0;i<n;i++) {
        const seed=id*19+i;
        const left=cut(i),width=cut(i+1)-left;
        const drop=max(0,progress-1)*(1+.48*rand(seed));
        const tremor=progress<1?sin(47*t+i)*progress*3:0;
        const angle=sin(23*i+id)*drop*2.4;
        ctx.save();
        ctx.translate(x+left+width*.5+drop*13*cos(i*16),y+tremor+drop*drop*350);
        ctx.rotate(angle+.046*split*sin(32*t+i));
        ctx.translate(-width*.5,0);
        if(!i||i===n-1) {
          ctx.beginPath();
          ctx.moveTo(!i?9:-1,-9);
          ctx.lineTo(width-(i===n-1?8:-1),-9);
          ctx.lineTo(width+1,4);
          ctx.lineTo(width+1,42);
          ctx.lineTo(-1,42);
          ctx.lineTo(-1,4);
          ctx.closePath();
          ctx.clip();
        }
        ctx.drawImage(art.quays,source+left/.64,586,(width+1)/.64,106,-.5,-12,width+1,54);
        const px=width*(.22+.57*rand(seed+1));
        const dir=rand(seed)<.5?1:-1;
        const depth=19+rand(seed+7)*7+15*split;
        const branch=px+dir*mix(3,11,rand(seed+5));
        const crack=new Path2D();
        crack.moveTo(px,-8);
        crack.lineTo(branch,-2);
        crack.lineTo(px+dir,4);
        crack.lineTo(px+dir*(5+rand(seed+2)*7),depth*.5);
        crack.lineTo(px+dir*5,depth);
        ctx.lineJoin='bevel';
        ctx.strokeStyle='#150f1c';
        ctx.lineWidth=2.9+split*2.7;
        ctx.stroke(crack);
        line(px+dir,4,px-dir*13,3+9*rand(seed),1+split*2,'#1b101b');
        line(px,-9,branch,-3,1.3,'#ffcb86');
        if(progress<1) {
          const remain=clamp((w*(1-progress)-left)/width);
          line(0,-7,remain*width,-7,2.5,'#ffe493');
          if(split>0) {
            ctx.globalAlpha=split*(.63+.35*sin(t*27));
            ctx.lineWidth=1.8;
            ctx.strokeStyle='#ffedc1';
            ctx.stroke(crack);
          }
        }
        ctx.restore();
      }
    }
    function platform(p,t,s) {
      const {kind,x,y,w,id}=p;
      if(kind==='stone'){
        if(w>550) {
          if(p.checkpoint||id===0) lantern(x+min(162,w*.24),y,t);
          for(let j=1;j<w/265;j++) {
            const h=42+rand(j+id)*62;
            reeds(x+207*j,y+6,h,t,.83);
          }
        }
        const deep=max(0,(s.trial?H+max(0,cy)+12:820)-y);
        const sy=clamp(820-y,0,151);
        if(deep>100) {
          for(let j=0;j<w-14;j+=980) {
            const length=min(980,w-14-j);
            ctx.drawImage(art.quays,73,186,length*1.4,81,x+7+j,y+66,length,deep-66);
          }
          const shade=ctx.createLinearGradient(0,y+80,0,y+210);
          shade.addColorStop(0,'#17172339');
          shade.addColorStop(1,'#0e1524ee');
          fill(x+7,y+68,w-14,deep-67,shade);
        }
        quay(id%2,x,y,w,sy/140);
      } else if(kind==='brittle'){
        fractured(p,t);
      } else if(kind==='spring'){
        const age=(t*1000-s.bounceTime)/1000;
        const flex=age>=0&&age<.5&&abs(x+w*.5-s.x)<w*2 ? 18*exp(-6*age)*sin(25*age) : 0;
        trestles(p,t);
        quay(3,x,y+flex,w,.53);
        for(let i=0;i<2;i++) {
          const ry=y-12-17*i-8*frac(t*1.2);
          const mx=x+w*.5;
          ctx.globalAlpha=.95-.33*i;
          line(mx-14,ry,mx,ry-12,4,'#ffed9d');
          line(mx,ry-12,mx+14,ry,4,'#ffed9d');
        }
        ctx.globalAlpha=1;
        halo(x+w*.5,y+12,w*.6,'#ff9d435d');
      } else if(kind==='lift') {
        ferry(p,t);
      } else {
        trestles(p,t);
        quay(2,x,y,w,.78);
      }
    }

    function streamer(x,y,t) {
      const top=y-138;
      timber(x,y+3,x,top-6,8,x);
      for(let j=0;j<5;j++) {
        const by=y-4-j*2.6;
        line(x-6,by,x+5,by+1,2.6,j%2?'#522f2d':'#ce8c49');
      }
      const bend=u=>u*(11*sin(7.4*u-5.3*t)+4.5*cos(12*u-7.2*t));
      const edge=(u,v)=>[x+124*u,top+5*u+bend(u)+v*(25-10*u+3*sin(5*u-t*4))];
      // A forked pennant marks the wind heading. Both hems follow the
      // same travelling fold, with gold stitches along the weave.
      ctx.beginPath();
      for(let i=0;i<=24;i++)ctx.lineTo(...edge(i/24,0));
      ctx.lineTo(...edge(.83,.5));
      for(let i=24;i>=0;i--)ctx.lineTo(...edge(i/24,1));
      ctx.closePath();
      const silk=ctx.createLinearGradient(x,top,x+124,top);
      silk.addColorStop(0,'#8e1722');silk.addColorStop(.13,'#f2502c');
      silk.addColorStop(.61,'#bb2421');silk.addColorStop(1,'#ed5c34');
      ctx.fillStyle=silk;ctx.fill();
      ctx.strokeStyle='#431835';ctx.lineWidth=1.3;ctx.stroke();
      ctx.beginPath();
      for(const v of [.09,.91]){
        ctx.moveTo(...edge(0,v));
        for(let i=1;i<=23;i++)ctx.lineTo(...edge(i/24,v));
      }
      for(let j=1;j<=4;j++) {
        const u=j*.16;
        ctx.moveTo(...edge(u-.05,.5));
        ctx.lineTo(...edge(u,.2));ctx.lineTo(...edge(u+.05,.5));
        ctx.lineTo(...edge(u,.8));ctx.lineTo(...edge(u-.05,.5));
      }
      ctx.lineWidth=1.5;ctx.strokeStyle='#ffcd73';ctx.stroke();
      line(x-5,top-5,x+5,top-5,3.6,'#ffc772');
      ctx.beginPath();ctx.moveTo(x,top+26);
      ctx.bezierCurveTo(x+30,top+45,x+67,top+14+bend(.63),x+102,top+30+bend(1));
      ctx.strokeStyle='#ffb35d';ctx.lineWidth=1.6;ctx.stroke();
    }

    function breeze(s,t){
      for(const w of s.winds){
        const {lo,hi,dip,y}=w;
        if(hi<cx-900||lo>cx+1100)continue;
        ctx.save();
        const curve=(u,k)=>y+dip*u+22*sin(u*7-1.8)+k+56*sin(u*PI*1.5-.58);
        for(let i=0;i<16;i++) {
          const u=frac(i*.16+t*(.17+.074*rand(i)));
          const span=150+120*rand(i+14);
          const k=rand(i)*172-52;
          const x=lo+u*(hi-lo)-62;
          const origin=curve(u,k);
          const target=curve(u+span/(hi-lo),k);
          ctx.globalAlpha=(.12+.61*rand(i))*sin(u*PI);
          ctx.beginPath();
          ctx.moveTo(x,origin);
          ctx.bezierCurveTo(x+span*.27,origin+cos(i+t*3)*44,
            x+span*.73,target+17*sin(i*4+t*2),x+span,target);
          ctx.lineWidth=rand(i+5)*2+.7;
          ctx.strokeStyle='#ffefbb';
          ctx.stroke();
          line(x+span,target,x+span-6,target+4,2,'#ffeeb2');
        }
        for(let i=0;i<75;i++){
          const u=frac(i*.652+t*(.31+.23*rand(i)));
          const px=lo+u*(hi-lo);
          const py=curve(u,rand(i+9)*215-82+29*cos(u*11+i));
          ctx.globalAlpha=.86*sin(u*PI);
          ctx.beginPath();ctx.moveTo(px,py);
          const a=1.2*cos(8*t+i*7), r=8+6*rand(i+8);
          ctx.quadraticCurveTo(px-7,py+7,px-r,py-r*sin(a));
          ctx.quadraticCurveTo(px-6,py-3,px,py);
          ctx.fillStyle=i%3?'#ffdd94':'#f6502c';
          ctx.fill();
        }
        ctx.globalAlpha=1;
        const launch=s.platforms.find(p=>p.kind==='wood'&&p.x<=lo&&p.x+p.w>=lo);
        const landing=s.platforms.find(p=>p.x===hi);
        if(launch)streamer(launch.x+launch.w-32,launch.y,t);
        if(landing)streamer(landing.x+42,landing.y,t+.41);
        ctx.restore();
      }
    }
    // Crisp folded paper stays legible on both the dark viaduct and the
    // pale clouds. The visible crease is the shared edge of two facets.
    function fold(points,color,outline='#4d2633',width=1.4) {
      ctx.beginPath();
      for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      ctx.closePath();
      ctx.fillStyle=color;ctx.fill();
      if(outline) {
        ctx.lineWidth=width;ctx.strokeStyle=outline;ctx.stroke();
      }
    }

    function paperSwallow(mark,t,age,seed,pickups) {
      if(mark.hit&&age>.59)return;
      const lift=mark.hit?clamp(age/.59):0;
      const phase=t*8.4+seed*1.85;
      const wing=sin(phase+lift*8);
      // Keep the wing tips clear of adjacent knots. This displacement
      // stays small relative to the interaction radius.
      const knot=pickups.find(p=>abs(p.x-mark.x)<42&&abs(p.y-mark.y)<39);
      const dx=knot?Math.sign(mark.x-knot.x)*9:0;
      const dy=knot&&mark.y<knot.y?-7:0;
      ctx.save();
      ctx.translate(mark.x+dx+lift*104,mark.y+dy+3*cos(phase*.5)-lift*lift*96);
      ctx.rotate(-.11+.11*cos(phase)-.58*lift);
      ctx.globalAlpha=1-smooth(.36,1,lift);
      if(lift) {
        const flash=sin(PI*lift);
        halo(0,0,52+flash*19,'#ffb93fb7');
        for(let j=0;j<8;j++) {
          const x=-lift*(48+70*rand(seed+j));
          const y=(rand(j+4)-.28)*79*lift;
          line(x,y,x+7*flash,y-2.5,2.4,j%2?'#ffbe46':'#fff5cf');
        }
      }
      const size=1+.21*sin(PI*lift);
      ctx.scale(size,size);
      // Far wing, forked tail and the red throat between the folds.
      fold([-8,1,-4,-9,3,-18+wing*11,9,-4,4,5],lift?'#ffb23c':'#638999');
      fold([1,1,-21,-9,-14,1,-24,12,-3,6],'#e8e5ce');
      fold([-14,1,-24,12,-3,6],'#bd4730',null);
      fold([-15,2,3,-5,11,-7,20,-3,11,-1,6,6,-3,7],'#fffadd','#282034',1.8);
      fold([4,1,12,-2,7,5,-3,7],'#d24928',null);
      const tip=-16-wing*11;
      fold([-8,3,-19,tip,-2,-9,5,1],lift?'#ffe894':'#fbf8e7','#2e2335',1.7);
      fold([-19,tip,-2,-9,5,1],lift?'#f09f2c':'#81aaba',null);
      line(-17,tip+3,2,0,1.1,'#fffdef');
      fill(10,-5.2,2.6,2.4,'#281c2a');
      ctx.restore();
    }

    function boatLight(lamp,t,age) {
      const {x,y,idx,lit}=lamp;
      const phase=t*2.65+idx*1.9;
      const flare=lit?1-smooth(.06,.94,age):0;
      const gleam=1+.066*sin(phase*3.4)+.041*sin(phase*2.7);
      ctx.save();
      ctx.translate(x,y+4.2*sin(phase)-flare*8);
      if(lit) {
        ctx.save();
        ctx.globalCompositeOperation='screen';
        halo(0,0,(139+122*flare)*gleam,'#ff9a36cc');
        ctx.restore();
        for(let i=0;i<23;i++) {
          const f=frac(t*.56+rand(i+idx));
          const dx=(rand(i+7)-.5)*(39+f*87)+f*42;
          const dy=7-f*(45+64*rand(i+19));
          ctx.globalAlpha=sin(PI*f)*.89;
          line(dx,dy,dx+2,dy-4,1+rand(i+21)*2,i%3?'#ffdc75':'#fffadd');
        }
        ctx.globalAlpha=1;
        if(flare>0) {
          const burst=1-exp(-4.5*age);
          ctx.globalAlpha=flare;
          for(let i=0;i<29;i++) {
            const a=i*2.4;
            const r=28+(34+rand(i)*70)*burst;
            const dx=r*cos(a),dy=r*sin(a)*.81;
            line(dx,dy,dx+16*cos(a)*flare,dy+12*sin(a)*flare,1+rand(i+31)*2.3,
              i%3?'#ffdf87':'#fff6ce');
          }
          ctx.globalAlpha=1;
        }
      } else {
        halo(0,0,74*gleam,'#173866aa','#13274d00');
        halo(-9,-5,43*gleam,'#e3fef867','#73d4ff00');
      }
      ctx.rotate(.062*cos(phase));
      const scale=1+flare*.21;
      ctx.scale(scale,scale);
      // A pleated silk lantern tucked behind the gunwale. Cold paper
      // becomes luminous only on actual contact with the player.
      const paper=ctx.createLinearGradient(-20,0,20,0);
      paper.addColorStop(0,lit?'#e74315':'#294765');
      paper.addColorStop(.46,lit?'#fff5a5':'#b9f0e2');
      paper.addColorStop(1,lit?'#ef511c':'#327086');
      fold([-17,7,-20,-11,-12,-22,12,-22,20,-11,17,7,9,15,-9,15],paper,'#251430',2.7);
      for(let j=-2;j<=2;j++) {
        line(j*5,-21,j*8,-10,1.2,'#723734bb');
        line(j*8,-10,j*6,9,1.2,'#723734bb');
      }
      fold([-14,-23,0,-30,14,-23,13,-19,-13,-19],'#ad3023');
      line(-12,-22,12,-22,1.8,'#ffce73');
      line(-18,-11,-14,4,1.6,'#fff8cd');
      line(0,-30,0,-32,4,'#ffe89c');
      fold([0,-15,7,-5,0,5,-7,-5],lit?'#fff7ca':'#a42728','#ffd080',1.3);
      fold([-42,-2,-4,11,42,-2,25,22,-23,22],'#cb3a28','#391828',2.3);
      fold([-42,-2,-5,11,-23,22],'#fff0bb','#9b4531',1.1);
      fold([-5,11,42,-2,25,22],'#f28035','#9b4531',1.1);
      line(-40,-1,-5,12,2.4,'#fff7ca');
      line(-5,12,40,-1,2.4,'#ffefb6');
      line(-22,19,25,19,2.3,'#742133');
      for(let j=0;j<lamp.marks.length;j++){
        const dx=(j-1)*13;
        fold([dx-5,17,dx,13,dx+5,17,dx,21],lamp.marks[j].hit?'#fff8b7':'#713835','#ffcd85',1.2);
      }
      if(lit) {
        ctx.globalCompositeOperation='screen';
        halo(0,-5,39*gleam,'#ffd235f2');
        halo(0,-5,16*gleam,'#fff9d2');
      }
      ctx.restore();
    }

    function windLights(s,now) {
      const t=now*.001;
      for(const lamp of s.lanterns||[]) {
        const {marks}=lamp;
        if(lamp.x<cx-1010||marks[0].x>cx+900)continue;
        ctx.save();
        ctx.lineCap=ctx.lineJoin='round';
        for(let i=0;i<marks.length;i++) {
          const a=marks[i],b=marks[i+1]||lamp;
          const bow=13*sin(t*2.3+i*3.7)-11;
          const mid=(a.x+b.x)*.5;
          const py=(a.y+b.y)*.5+bow;
          ctx.beginPath();ctx.moveTo(a.x,a.y);
          ctx.quadraticCurveTo(mid,py,b.x,b.y);
          ctx.strokeStyle=a.hit?'#ffcf7579':'#ffefa767';ctx.lineWidth=1.3;ctx.stroke();
          for(let k=0;k<5;k++) {
            const u=frac(t*.98+k*.2);
            const x=mix(a.x,b.x,u),y=mix(a.y,b.y,u)+2*bow*u*(1-u);
            const len=(k?4:10)*sin(PI*u);
            line(x-len,y,x,y-1.3,k?1.4:2.2,a.hit?'#ffdf91':'#fff4d3');
          }
        }
        marks.forEach((m,j)=>paperSwallow(m,t,max(0,now-m.at)*.001,lamp.idx*3+j,s.pickups));
        boatLight(lamp,t,max(0,now-lamp.litAt)*.001);
        ctx.restore();
      }
    }

    function sail(s,t) {
      if(!s.sail)return;
      ctx.save();
      const scale=s.sail;
      ctx.translate(s.x-17*s.facing,s.y-71+1.3*sin(t*5.88));
      ctx.scale(s.facing*scale,scale);
      ctx.rotate(-.075+min(.13,max(-.2,s.vy/950))+.043*sin(t*5));
      const bend=6*sin(t*5);
      for(let i=0;i<=6;i++){
        const u=i/6;
        const x=-157+254*u,y=-72-52*sin(PI*u)+bend;
        line(0,0,x,y,2,'#37111c');
        line(-1,0,x,y,1.1,i%2?'#ffbe68':'#ffc3ab');
      }
      // A wind-filled canopy in seven pleated sections, drawn from the
      // joined hands out to the flying selvage. The hems flutter out of phase.
      const shape=(u,v)=>{
        const hem=sin(7*t+u*11)*4+sin(11*t+28*u)*1.6;
        return [-157+254*u+(v-1)*12,
          -72-sin(PI*u)*52+bend+hem*v-(1-v)*(17+46*sin(PI*u))];
      };
      for(let j=0;j<7;j++) {
        const u=j/7;
        ctx.beginPath();
        for(let v=0;v<=6;v++)ctx.lineTo(...shape(u+v/42,0));
        for(let v=6;v>=0;v--)ctx.lineTo(...shape(u+v/42,1));
        ctx.closePath();
        const blend=ctx.createLinearGradient(...shape(u,0),...shape(u,1));
        blend.addColorStop(0,'#ffda74');blend.addColorStop(.08,'#fd7144');
        blend.addColorStop(.55,j%2?'#c42d23':'#ec472b');
        blend.addColorStop(.91,'#880c28');blend.addColorStop(1,'#fea64b');
        ctx.fillStyle=blend;ctx.fill();
        ctx.strokeStyle='#541b20';ctx.lineWidth=1.6;ctx.stroke();
        for(let k=1;k<9;k++){
          ctx.beginPath();
          for(let i=0;i<=6;i++)ctx.lineTo(...shape(u+i/42,k/10));
          ctx.strokeStyle=k===1||k===8?'#ffdd9b':'#f3875545';
          ctx.lineWidth=k===8?1.85:.7;ctx.stroke();
        }
        ctx.beginPath();
        for(const [du,v] of [[1,.47],[3,.23],[5,.47],[3,.71],[1,.47]])ctx.lineTo(...shape(u+du/42,v));
        ctx.strokeStyle='#ffda89';ctx.lineWidth=1.6;ctx.stroke();
      }
      for(let k=0;k<7;k++){
        ctx.beginPath();const y=-82+bend+k*2;
        ctx.moveTo(-151,y);
        ctx.bezierCurveTo(-212,y+sin(7*t+k)*41,-220,y-23+k*3,-268-k*16,y+23*sin(t*9+k*.4));
        ctx.strokeStyle=k%2?'#ffc781':'#c9291c';ctx.lineWidth=k%2?1.4:4;ctx.stroke();
      }
      ctx.restore();
    }

    // Each block has a fixed piece of the stone atlas. The bevels,
    // mortar and broken corners remain attached as it falls and spins.
    function stone(seed,x,y,w,h,angle){
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      const l=-w*.5, r=w*.5, b=h*.5, a=-b, chip=w*.14*rand(seed+17);
      ctx.beginPath();
      ctx.moveTo(l+chip,a+1);ctx.lineTo(r-2,a);
      ctx.lineTo(r,b*.27);ctx.lineTo(r-chip,b);
      ctx.lineTo(l+1,b-1);ctx.lineTo(l,a+4);
      ctx.closePath();
      ctx.clip();
      const px=1063+rand(seed+3)*60,py=796+rand(seed)*97;
      ctx.drawImage(art.canal,px,py,39,19,l,a,w,h);
      fill(l,a,w,h,'#3220272b');
      line(l,a+1,r,a,2.8,'#ffd49895');
      line(l,b-1,r,b-1,4.3,'#160f1d88');
      line(l,a,l+1,b,3.7,'#0c0d1d6b');
      if(seed%4===1){
        line(2,a,-2,0,1.3,'#1917299e');
        line(-2,0,5,b,1.6,'#19172987');
      }
      ctx.restore();
    }

    // The broken arcade falls into the water beyond the player's path.
    // Separate thin slices at the top and the two piers at the bottom.
    function arcade(c){
      const x=c.x, age=max(0,c.age), h=262, w=395;
      ctx.save();
      ctx.globalAlpha=.8;
      ctx.translate(x,543);
      if(art.surge)ctx.drawImage(art.surge,724,150,807,203,-242,-65,489,90);
      clip(-355,-420,710,414);
      for(let band=0;band<3;band++){
        const n=band===0?11:band===1?7:5;
        for(let i=0;i<n;i++){
          const id=i+band*15;
          const u=(i+.5)/n-.5;
          const drop=max(0,age-.13-.3*rand(id)-.15*band);
          const dx=drop*(u*269+sin(12*id)*73);
          const dy=drop*drop*(540+192*rand(id+21));
          if(dy>h+80)continue;
          ctx.save();
          ctx.translate(u*w+dx, -h+(band+.5)*h/3+dy);
          ctx.rotate(drop*(2.9*rand(id-8)-1.45));
          ctx.drawImage(art.canal,980+i*551/n,562+band*382/3,551/n+.6,382/3+.6,
            -w/n/2,-h/6,w/n+.6,h/3+.6);
          ctx.restore();
        }
      }
      ctx.restore();
    }

    function wreckage(c){
      const x=c.x;
      const age=max(0,c.age),swept=max(0,c.cleared);
      const beam=c.kind==='lintel',dir=x===6890||x===10410?-1:1;
      const count=beam?20:28;
      // Remaining stump behind the walkable plane, with ivy along the foot.
      if(!beam){
        ctx.save();
        ctx.translate(x,602);
        ctx.scale(dir,1);
        ctx.drawImage(art.canal,1386,777,142,165,3,-135,117,137);
        ctx.drawImage(art.canal,1248,649,116,65,-4,-140,110,42);
        ctx.restore();
      }
      if(swept>1.28)return;
      const settle=beam?152:0;
      for(let i=0;i<count;i++){
        const id=i+x;
        const row=floor(i/4), col=i%4;
        const w=26+rand(id+3)*15,h=17+rand(id-4)*9;
        const shift=col*30-42+(row%2)*8;
        const launchX=beam?98+shift*2.2:dir*(47+shift);
        const launchY=beam?343-row*18:471-row*22+5*cos(col*3.4);
        const wait=.14+.25*rand(id+34)-.015*row;
        const f=clamp((age-wait)/(c.impact-wait+.16*rand(id+10)));
        const shake=age>0?4.3*sin(age*41+row*.37)*exp(-3*age):0;
        const u=rand(id+21)*2-1;
        const targetX=settle+u*(beam?127:94);
        const targetY=595-(beam?26:64)*(1-abs(u))*(.18+.82*rand(id-6));
        const bounce=max(0,age-c.impact-.16*rand(id+10));
        const hop=abs(sin(17*bounce))*13*exp(-6*bounce);
        const d=max(0,swept-(c.manual?0:.08)-.064*rand(id-6));
        const speed=c.manual?205:373;
        const vx=c.manual?speed*(.4+rand(id+5)):speed*(u+.13);
        const vy=speed*(.72+rand(id+1)*.51);
        const px=mix(launchX,targetX,f)+shake+d*vx;
        const py=mix(launchY,targetY,f*f)-hop-d*vy+920*d*d;
        if(py>775)continue;
        const rot=f*(rand(id-5)*5-2.4)+d*(8+rand(id+43)*7)*Math.sign(vx);
        stone(id,x+px,py,w,h,rot);
      }
    }

    // A slack red thread binds a blocked passage. A complete shuttle
    // pick pulls it taut; a push snaps the knot at the player's hand.
    function binding(s,c,t){
      if(c.kind!=='pile'||c.age<c.impact-.12||c.cleared>.82)return;
      const d=max(0,c.cleared);
      const held=s.obstacle===c&&s.holdAction==='clear'?s.holdProgress:0;
      const x=c.x,y=546;
      ctx.save();
      ctx.lineCap='round';
      ctx.globalAlpha=smooth(c.impact-.12,c.impact+.2,c.age)*(1-smooth(0,.42,d));
      for(let i=0;i<3;i++){
        ctx.beginPath();
        const h=4*sin(t*4+i);
        ctx.moveTo(x-88-d*220,592+h+i*4);
        ctx.bezierCurveTo(x-56,583-i*9,x-34,y-10+h+i*7,x,y-12*held);
        ctx.bezierCurveTo(x+21,y+7-i*5,x+66,598+i*7,x+91+d*243,586+h);
        ctx.strokeStyle=i===0?'#561321':i===1?'#dc3721':'#ffba57';
        ctx.lineWidth=[6.4,4.5,1.9][i];ctx.stroke();
      }
      halo(x,y,38+9*sin(7*t),'#ff7b35a8');
      for(const sign of [-1,1]){
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.bezierCurveTo(x+19*sign,y-34,x+36*sign,y-14,x,y);
        ctx.strokeStyle='#ffce72';
        ctx.lineWidth=3;ctx.stroke();
      }
      if(c.cleared>=0&&!c.manual){
        const m=clamp(d/.18);
        const reach=mix(c.source,x,m);
        const top=mix(c.sourceY,y,m);
        ctx.globalAlpha=1-smooth(.17,.52,d);
        for(let j=0;j<4;j++){
          ctx.beginPath();
          ctx.moveTo(c.source,c.sourceY);
          ctx.quadraticCurveTo((c.source+reach)*.5,top-62+25*sin(j+21*d),reach,top);
          ctx.strokeStyle=j%2?'#ffce70':'#ec482d';ctx.lineWidth=1.7+j*.4;
          ctx.stroke();
        }
        halo(reach,top,61,'#ffebadcf');
      }
      ctx.restore();
    }

    function shatter(c){
      const impact=c.age-c.impact, cleared=c.cleared>=0;
      const age=cleared?c.cleared:impact;
      if(age<0||age>1.38)return;
      const wet=c.kind==='canal', beam=c.kind==='lintel';
      const x=c.x+(beam?145:0),y=wet?525:591;
      ctx.save();
      const dust=wet?'#d8ecff7c':cleared&&!c.manual?'#ffb2558c':'#f2d8b376';
      ctx.globalAlpha=(1-smooth(.06,1.25,age))*(beam?.52:.74);
      for(let i=0;i<17;i++){
        const r=rand(i+4);
        const px=x+(i-8)*(6+age*(15+6*r));
        const py=y-age*(53+r*67);
        halo(px,py,21+r*30+age*48,dust,wet?'#bde7ff00':'#56453900');
      }
      ctx.globalAlpha=1-smooth(.16,1.2,age);
      for(let i=0;i<48;i++){
        const axis=rand(i+9)*2-1;
        const vx=axis*(wet?226:146),vy=-(.44+rand(i+77))*(wet?228:168);
        const px=x+vx*(.55+age),py=y+vy*age+315*age*age;
        if(py>y+9)continue;
        line(px,py,px-vx*.025,py-(vy+630*age)*.026,1+3*rand(i),
          wet?'#d3ecff':i%3?'#e7b887':'#423132');
      }
      ctx.restore();
    }

    function beam(s,porch) {
      const L=s.beamLift;
      const drop=clamp((porch.age-.29)/(porch.impact-.29));
      const rebound=max(0,porch.age-porch.impact);
      const x=s.beamX+249;
      const y=369+216*drop*drop-abs(sin(16*rebound))*11*exp(-7*rebound);
      const a=.012+.077*drop+.5*L-.16*sin(drop*PI);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(a);
      ctx.drawImage(art.quays,27,591,601,87,-255,-15,271,33);
      for(const anchor of [-226,-37]){
        if(porch.age<.29){
          line(anchor,-14,anchor,-64,4,'#604433');
          line(anchor,-14,anchor,-64,1.6,'#e1b37b');
        }
        for(let i=0;i<4;i++)line(anchor+i*3,-14,anchor+1+i*3,17,2.5,i%2?'#b07845':'#563529');
      }
      ctx.restore();
    }
    function hoist(s,t) {
      const x=s.gateX, y=600;
      const l=s.gateLift;
      const xx=x+260-.66*(29-12*l);
      const yy=y-.66*(114-50*l);
      for(const [width,color] of [[6,'#221526'],[3,'#d9a45c']]){
        line(x+14,y-242,xx,y-242,width,color);
        line(xx,y-242,xx,yy,width,color);
      }
      sprite('gate',x-54,y-211-151*l,159,177);
      sprite('hoist',x-100,y-292,254,297);
      halo(xx,yy,38,'#ffa5488a');
      ctx.beginPath();
      ctx.arc(xx,yy,8,0,2*PI);
      ctx.strokeStyle='#ffdd8f';
      ctx.lineWidth=4;ctx.stroke();
    }

    function pickups(s,t,now) {
      // Each knot is one continuous double loop. It glows brighter as
      // the two halves turn edge on, like twisted metallic silk.
      ctx.save();
      ctx.lineJoin='round';
      for(const p of s.pickups){
        if(p.taken || abs(p.x-cx)>880) continue;
        const a=t*2.2+p.id*.65;
        let x=p.x,y=p.y+sin(a)*5;
        if(p.flight){
          const u=smooth(0,p.flight.span,now-p.flight.from);
          const angle=sin(u*PI);
          x=mix(p.x,s.childX,u);
          y=mix(y,s.childY-61,u)-angle*79;
          const tail=max(0,u-.18);
          const x0=mix(p.x,s.childX,tail),y0=mix(p.y,s.childY-61,tail)-sin(tail*PI)*79;
          line(x0,y0,x,y,3,'#f9a932a6');
          line(x0,y0,x,y,1,'#ffefad');
        }
        halo(x,y,37,'#ffbd438d');
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(.45+sin(a)*.16);
        ctx.scale(.89+cos(a)*.18,1);
        ctx.beginPath();
        ctx.moveTo(0,0);
        ctx.bezierCurveTo(-22,-23,22,-23,0,0);
        ctx.bezierCurveTo(-22,23,22,23,0,0);
        for(const [width,color] of [[7,'#5c210edd'],[5,'#f6a932'],[2,'#fff8ba']]) {
          ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    function wave(s,t) {
      // The crest sprays ahead of the current. Its leading spray subsides
      // as the actual water reaches the pair.
      const distance=s.x-s.floodX;
      const deficit=clamp(s.pressure||0);
      const surge=max(smooth(2100,3500,s.x),deficit)*(1-smooth(25000,25900,s.x));
      const lead=surge*smooth(140,1040,distance)*(s.holding?590:524);
      const edge=s.floodX+25+lead;
      if(!art.surge || edge<cx-1040) return;
      const h=799+38*sin(4.2*t)+75*sin(2.8*t)+77*deficit;
      const crest=812-h;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(edge-816,crest);
      ctx.lineTo(edge,crest);
      ctx.lineTo(edge-166,crest+h*.31);
      ctx.lineTo(edge-166,crest+h*.38);
      ctx.lineTo(edge,crest+h*.46);
      ctx.lineTo(edge,837);
      ctx.lineTo(edge-816,837);
      ctx.clip();
      ctx.drawImage(art.surge,0,14,857,948,edge-816,crest,815,h);
      ctx.restore();
      ctx.drawImage(art.surge,0,452,853,495,edge-808,crest+h*.565+16*cos(t*5),835,h*.53);
      // White water travels outward from the face of the surge. Follow
      // the painted contour so droplets don't float far ahead of it.
      ctx.save();
      ctx.lineCap='round';
      for(let i=0;i<86+48*deficit;i++){
        const f=frac(rand(i)+t*(.88+rand(i+17)*.71));
        const v=rand(i*3);
        const x=edge-207+f*(80+rand(i+15)*158)+58*sin(v*7);
        const y=crest+h*(.18+v*.63)-278*f*(1-f);
        const size=1+rand(i+74)*3;
        ctx.globalAlpha=sin(PI*f)*.85;
        line(x,y,x+size,y+size*(2*f-1)*2,size,i%4?'#e0f4fc':'#ffe4bb');
      }
      ctx.restore();
    }

    function wash(s,now) {
      const amount=clamp(s.color??1);
      const age=max(0,(now-s.inkTime)/1000);
      if(amount>=.999 && age>1.53)return;
      const x=W*.5+(s.inkX-cx)*z;
      const y=410+(s.inkY-410-cy)*z;
      const margin=226;
      const tip=(W+margin*2)*amount-margin;
      const time=now*.001;
      const fresh=age<1.53;
      const stain=new Path2D();
      if(fresh) {
        const radius=16+min(1,age*1.04)*930;
        for(let j=0;j<224;j++){
          const a=j*2*PI/224;
          const r=radius*(1+.071*sin(12*a+age)+.025*sin(35*a)+.026*rand(j));
          stain.lineTo(x+cos(a)*r,y+sin(a)*r*.65);
        }
        stain.closePath();
      }
      // A rough edge along the weft moves across every architectural layer.
      const path=new Path2D();
      path.moveTo(W,0);
      for(let i=0;i<=H+3;i+=3){
        const wave=sin(i*.007+time*.7)*109+sin(i*.045)*19+9*sin(i*.11);
        const local=tip+wave+(rand(i)-.5)*82;
        path.lineTo(local,i);
      }
      path.lineTo(W,H);path.closePath();
      const drain=(region,opacity)=>{
        if(!opacity)return;
        ctx.save();
        if(region)ctx.clip(region,'evenodd');
        ctx.globalCompositeOperation='saturation';
        ctx.globalAlpha=(1-amount)*.52*opacity;
        fill(0,0,W,H,'#777777');
        ctx.clip(path);
        ctx.globalAlpha=.95*opacity;
        fill(0,0,W,H,'#777777');
        ctx.globalCompositeOperation='source-over';
        ctx.globalAlpha=.16*opacity;
        fill(0,0,W,H,'#091f31');
        ctx.restore();
      };
      if(fresh){
        // The advancing splash stays bright, then dries gradually back to
        // the current pigment level. Keep the rim off the canvas boundary.
        const outside=new Path2D(stain);
        outside.rect(0,0,W,H);
        drain(outside,1);
        drain(stain,smooth(.89,1.53,age));
      }else drain(null,1);
      if(fresh&&age<1.05){
        ctx.save();
        ctx.globalAlpha=.62*(1-age/1.05);
        ctx.lineWidth=2.2;
        ctx.strokeStyle='#ffcb81';
        ctx.stroke(stain);
        ctx.restore();
      }
      if(amount>.01&&amount<.98){
        ctx.save();
        ctx.lineCap='round';
        for(let i=0;i<110;i++) {
          const v=frac(rand(i)*39+time*.27);
          const py=rand(i)*H;
          const d=tip+sin(py*.007+time*.7)*109+sin(py*.045)*19;
          ctx.globalAlpha=(1-v)*.68;
          const xx=d+v*85-38;
          line(xx,py,xx+38*rand(i+78),py,1+rand(i),'#ffc980');
        }
        ctx.restore();
      }
    }

    function spray(x,y,time,color,count,velocity) {
      for(let i=0;i<count;i++) {
        const theta=rand(i+time)*2*PI;
        const v=velocity*(.3+rand(i)*.95);
        burst.push({x,y,time,vx:v*cos(theta),vy:v*sin(theta)-velocity*.81,color});
      }
    }
    function effects(s,now){
      if(lastStep.land!==s.landTime && now-s.landTime<90) {
        spray(s.x,s.y-4,now,'#f3cc81',9,104);
      }
      if(lastStep.collect!==s.collectTime && now-s.collectTime<90) {
        spray(s.x+20*s.facing,s.y-51,now,'#ffed81',14,174);
      }
      if(lastStep.jump!==s.jumpTime && now-s.jumpTime<90) {
        spray(s.x,s.y-5,now,'#ffbd5c',s.bounceTime===s.jumpTime?28:7,125);
      }
      if(s.recovering && !lastStep.fail) {
        spray(s.x,min(678,s.y),now,'#d0ecfc',44,342);
      }
      lastStep={land:s.landTime,collect:s.collectTime,jump:s.jumpTime,fail:s.recovering};
      for(let i=burst.length-1;i>=0;i--){
        const p=burst[i], age=(now-p.time)/1000;
        if(age>.53 || age<0) {burst.splice(i,1);continue;}
        const x=p.x+age*p.vx, y=p.y+age*p.vy+350*age*age;
        ctx.globalAlpha=1-age/.53;
        line(x,y,x-p.vx*.027,y-(p.vy+age*700)*.027,2.25,p.color);
      }
      ctx.globalAlpha=1;
    }

    function weather(s,t,storm,day) {
      const rain=storm*(1-day);
      ctx.save();
      if(rain>0) {
        ctx.beginPath();
        for(let i=0;i<125;i++){
          const v=rand(i+2);
          const py=frac(rand(i)+t*(1.2+v))*835-26;
          const px=frac(rand(i+5)-cx*.0004+py*.0002)*(W+40)-25;
          ctx.moveTo(px,py);
          ctx.lineTo(px+5*v+2,py+23*v+5);
        }
        ctx.strokeStyle='#cde3ff';
        ctx.globalAlpha=rain*.235;
        ctx.lineWidth=1.1;
        ctx.stroke();
      }
      for(let i=0;i<52;i++){
        const p=rand(i+6), r=t*.8+p*24;
        const x=frac(rand(i)-cx*.00052+t*(.035+.079*p))*W;
        const y=frac(rand(i+5)-t*.053)*880+sin(r)*19;
        ctx.globalAlpha=(.31+.28*sin(r*1.9))*(1-.69*rain);
        line(x,y,x+4*p*cos(r),y+6*p*sin(r),1.4+2*p,'#ffdf7b');
      }
      if(s.recovering) {
        ctx.globalAlpha=1-smooth(0,.63,s.recovering);
        fill(0,0,W,H,'#0e172d');
      }
      ctx.restore();
    }

    function draw(s, now) {
      if(lastStep.fail && !s.recovering) reset();
      const dt=last===null?0:clamp((now-last)/1000,0,.07);
      camera(s,dt,last===null);
      last=now;
      const t=now/1000;
      const storm=smooth(3280,4830,cx);
      const day=smooth(18200,21030,cx);
      const events=(s.collapses||[]).filter(c=>abs(c.x-cx)<1230);
      const porch=events.find(c=>c.kind==='lintel');
      // A short impulse in the near plane, not across the UI or horizon.
      // Before the first impact the timestamp is -Infinity. Keep the
      // arguments to sin and cos finite even after the shake has ended.
      const impact=clamp((now-s.impactTime)/1000,0,.4);
      const shock=impact<.4?s.shake*exp(-11*impact):0;
      const dx=shock*5.5*sin(impact*62),dy=shock*11*cos(impact*51);
      ctx.save();
      sky(s,t,storm,day);
      middle(t);
      ctx.save();
      ctx.translate(W*.5+dx,410+dy);
      ctx.scale(z,z);
      ctx.translate(-cx,-410-cy);
      if(porch)sprite('ruins',s.beamX-252,282,570,334);
      for(const c of events){
        if(c.kind==='canal'){arcade(c);shatter(c);}
      }
      if(abs(s.gateX-cx)<1250) hoist(s,t);
      if(art.surge && abs(s.brushX-cx)<1140) {
        ctx.drawImage(art.surge,862,431,229,505,s.brushX+28,371,104,232);
      }
      for(const p of s.platforms){
        if(p.kind!=='weave'&&p.x+p.w>cx-920 && p.x<cx+920)platform(p,t,s);
      }
      // Lay the woven ends over both stone lips.
      for(const p of s.platforms){
        if(p.kind==='weave'&&p.x+p.w>cx-920 && p.x<cx+920)wovenBridge(p,t);
      }
      for(const c of events)if(c.kind!=='canal')wreckage(c);
      if(porch&&s.beamLift===1)beam(s,porch);
      ctx.restore();
      const start=(cx-W*.5)*1.28;
      for(let i=floor(start/320)-1;i<=(start+W)/320;i++) {
        if(i%4===2 || i%7===3) continue;
        const x=i*320-start+rand(i)*140;
        const root=s.trial?H+20:854;
        reeds(x,root,root-727+85*rand(i+2),t,1,i);
      }
      wash(s,now);
      ctx.save();
      ctx.translate(W*.5+dx,410+dy);
      ctx.scale(z,z);
      ctx.translate(-cx,-410-cy);
      breeze(s,t);
      windLights(s,now);
      for(const c of events)binding(s,c,t);
      pickups(s,t,now);
      window.drawSpringThread(ctx,s,now);
      actors.draw(s,now);
      if(porch&&s.beamLift<1)beam(s,porch);
      for(const c of events)if(c.kind!=='canal')shatter(c);
      sail(s,t);
      effects(s,now);
      wave(s,t);
      ctx.restore();
      weather(s,t,storm,day);
      if(s.trial) {
        const shade=ctx.createLinearGradient(0,730,0,H);
        shade.addColorStop(0,'#09132a00');
        shade.addColorStop(1,'#0811269c');
        fill(0,730,W,H-730,shade);
      }
      ctx.restore();
    }
    return {draw,reset};
  };
})();
