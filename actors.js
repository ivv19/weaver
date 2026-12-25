(() => {
  'use strict';
  const {sin, cos, PI, abs, min, max, hypot, sqrt, atan2} = Math;
  const tau = 2*PI;
  const mix = (a,b,t) => a + (b-a)*t;
  const clamp = a => max(0,min(1,a));
  const smooth = (lo,hi,x) => {
    const u=clamp((x-lo)/(hi-lo));
    return u*u*(3-2*u);
  };
  const pt = (x,y) => ({x,y});
  const blend = (a,b,t) => pt(mix(a.x,b.x,t),mix(a.y,b.y,t));
  const add = (a,x,y) => pt(a.x+x,a.y+y);
  const offset = (a,x,y,r) => pt(a.x+cos(r)*x-sin(r)*y,a.y+sin(r)*x+cos(r)*y);

  // Two-link reach. The sign picks the folding side of a knee or elbow.
  function joint(a,b,upper,lower,sign) {
    const dx=b.x-a.x, dy=b.y-a.y, d=max(0.01,hypot(dx,dy));
    const len=min(upper+lower,max(.01,abs(upper-lower),d));
    const along=(upper*upper-lower*lower+len*len)/(2*len);
    const rise=sign*sqrt(max(0,upper*upper-along*along));
    return pt(a.x+(dx*along+dy*rise)/d,a.y+(dy*along-dx*rise)/d);
  }

  // The moving foot leaves on its toe, passes under the shin and returns
  // heel first. During contact, the travelling distance cancels root motion.
  function stepFoot(t,stride=160,pace=1) {
    const stance=mix(.52,.31,pace);
    const front=stride*stance*.5;
    if(t<=stance)return [front-t*stride,0,0];
    const u=(t-stance)/(1-stance);
    const toe=smooth(0,.3,u)*(1-smooth(.37,.73,u));
    const heel=sin(PI*clamp((u-.68)/.32));
    const launch=smooth(0,.25,u);
    const pass=smooth(.19,.84,u);
    const swing=front*(1.13+.22*pace);
    const x=mix(mix(-front,-swing,launch),mix(swing,front,smooth(.81,1,u)),pass);
    return [x,-(10+19*pace)*sin(u*PI)**1.42,(.42+.56*pace)*toe-.25*heel];
  }

  // Pivot the ankle around whichever end of the sole points downwards.
  function soleHeight(angle) {
    return 7*cos(angle)+max(14*sin(angle),-5*sin(angle));
  }

  const ink='#141321';
  const skin='#e6a669', warm='#ffe1a0';
  const coat=['#202639','#425775','#627691','#afafaa'];
  const trouser=['#26202a','#483d3f','#635347','#b29069'];
  const shade=['#171b2a','#253049','#34425a','#45536b'];
  const charcoal=['#191926','#302b34','#3c3740','#665351'];
  const paths=new Map();
  function path(d) {
    if (!paths.has(d)) paths.set(d,new Path2D(d));
    return paths.get(d);
  }

  window.createActors = function createActors(target,artwork) {
    let c=target;
    const figures=artwork.figures;
    const ease = (a,b,dt,rate=20) => mix(a,b,1-Math.exp(-dt*rate));
    let lastTime=-1;
    const rigs=[{},{}];

    function paint(shape,fill,edge=ink,width=1) {
      if (typeof shape==='string') shape=path(shape);
      if (fill) {
        c.fillStyle=fill;
        c.fill(shape);
      }
      if (edge) {
        c.lineWidth=width;
        c.strokeStyle=edge;
        c.stroke(shape);
      }
    }
    function line(d,color,width=.8) {paint(d,null,color,width);}
    function oval(x,y,w,h,fill) {
      c.beginPath();
      c.ellipse(x,y,w,h,0,0,tau);
      c.fillStyle=fill;
      c.fill();
    }
    function at(p,r=0) { c.save(); c.translate(p.x,p.y); c.rotate(r); }

    // Cache one high-resolution painting per bone and side, with no pixel
    // readback. The same atlas works directly from the local directory.
    const pieces=new Map();
    function stamp(name,x,y,w,h,draw) {
      if(!pieces.has(name)){
        const plate=document.createElement('canvas');
        plate.width=Math.ceil(w*3);plate.height=Math.ceil(h*3);
        const old=c;
        c=plate.getContext('2d');
        c.scale(3,3);
        c.translate(-x,-y);
        c.lineCap=c.lineJoin='round';
        c.imageSmoothingQuality='high';
        draw();
        pieces.set(name,plate);
        c=old;
      }
      c.drawImage(pieces.get(name),x,y,w,h);
    }
    function cloth(shape,src,dest,amount){
      c.save();
      c.clip(typeof shape==='string'?path(shape):shape);
      c.globalAlpha*=amount;
      c.drawImage(figures,...src,...dest);
      c.restore();
    }

    // Render the illustrated portraits from the existing atlas. The neck
    // pivots independently, so the gaze stays level while leaning forward.
    function head(o,tilt,kid,blink) {
      at(o,tilt);
      if (kid) {
        c.scale(.39,.39);
        c.translate(-191,-628);
        c.clip(path('M142 540H250V628H210L206 639L187 635L174 624L142 619Z'));
        c.drawImage(figures,142,540,108,99,142,540,108,99);
        line('M171 560Q186 550 193 555L204 550Q226 551 233 569M227 580L232 589','#ffe4a6a6',2.6);
        if(blink) {
          oval(219,603,5.5,6,'#edc094');
          line('M214 603q4 2 9 -1','#402626',2);
        }
      } else {
        c.scale(.294,.294);
        c.translate(-196,-82);
        c.clip(path('M160 3H263V89H223L210 85L206 96L189 86L178 69H160Z'));
        c.drawImage(figures,160,3,103,93,160,3,103,93);
        line('M179 23Q206 1 229 18L249 31M223 36L249 34M235 47L237 56L240 61','#ffda94b9',2.7);
        if(blink) {
          oval(228,53,5.5,4,'#e7b382');
          line('M223 53l10 1','#402626',2.6);
        }
      }
      c.restore();
    }

    function coatBody(hip,lean,breath,flare,kid) {
      at(hip,lean);
      c.scale(kid?1.1:1,1+breath*.018);
      paint('M-8 -36Q0 -45 8 -38L12 -33Q14 -22 10 -12L13 2L-8 4L-13 -23Z','#bb8658');
      paint('M-4 -42L6 -41L11 -33L8 -16L5 -15L1 -28Z','#efd2a0',null);
      paint('M4 -37L7 -32L5 -15L2 -24Z','#986746',null);
      paint('M-12 -10L10 -10L11 -5L-11 -4Z','#392730');
      paint('M6 -10H10V-6H6Z','#a47750');
      paint('M-9 -37L-4 -48L5 -48L6 -40L3 -34Z','#a7654b');
      cloth('M-10 -37L-6 -43L2 -46L9 -39L11 -11L-11 -8Z',[160,76,58,130],[-9,-45,21,36],.78);
      paint('M6 -39L12 -34L13 -30L10 -14L15 5L10 7L8 -8L9 -31Z',coat[1]);
      line('M7 -38L12 -32L12 -27M12 -11L15 4','#f4c486',1.5);

      const panel=new Path2D();
      panel.moveTo(-8,-39);
      panel.quadraticCurveTo(-17,-33,-12,-17);
      panel.lineTo(-12,-10);
      panel.quadraticCurveTo(-13-flare*.4,2-flare*.5,-16-flare,5-flare*.55);
      panel.quadraticCurveTo(-13-flare*.45,5-flare*.64,-9-flare*.4,8-flare*.24);
      panel.lineTo(5,5);
      panel.lineTo(4,-20);
      panel.lineTo(1,-35);
      panel.closePath();
      paint(panel,coat[1]);
      paint('M-10 -36Q-17 -29 -10 -11L-14 4L-2 2L3 -5L-8 -3L0 -14L-3 -26Z',coat[0],null);
      cloth(panel,[146,108,44,146],[-14,-39,18,45],.54);
      c.save();c.clip(panel);
      c.beginPath();
      c.moveTo(-11,-14);
      c.quadraticCurveTo(-12-flare*.12,-3,-20-flare,3-flare*.68);
      c.lineTo(-20-flare,10);
      c.lineTo(-3,8);
      c.quadraticCurveTo(-9,-3,-11,-14);
      c.fillStyle=coat[0];c.fill();
      c.restore();
      paint('M-11 -37L-6 -41L0 -41L4 -21L-5 -31L-2 -32Z',coat[2]);
      line('M-12 -36L-7 -41L-1 -40L2 -31M-9 -6L-3 -8','#ffdead',.97);
      line('M3 -22L3 2L-1 4','#8a9293');
      line('M-8 -10L-2 -11L-2 -6L-9 -4Z',ink,.7);
      for (let i=0;i<4;i++) oval(1.6,-19+i*6.6,.57,.73,'#d9a569');
      c.restore();
    }

    // Local +Y runs down each bone. Rigid sections overlap at the joints.
    function segment(a,b,palette,kind) {
      const {x,y}=a;
      at(a,atan2(x-b.x,b.y-y));
      c.scale(1,hypot(b.x-x,b.y-y)/30);
      stamp(kind+palette[1],-12,-9,24,46,()=>paintBone(palette,kind));
      c.restore();
    }
    function paintBone(palette,kind) {
      const [deep,main,fold,light]=palette;
      if(kind==='thigh'||kind==='shorts'){
        const end=kind==='shorts'?'M-9 -4Q0 -10 9 -3L8 24L10 27L-8 29L-9 24Z':'M-9 -4Q0 -10 9 -3L6 23L8 28L4 34L-6 32L-7 21L-10 10Z';
        paint(end,main);
        paint('M-9 -3Q-2 2 6 -1L-5 9L-3 25L-7 27L-8 12Z',deep,null);
        paint('M6 -2L7 9L3 23L5 25L1 25L3 10L-3 16Z',fold,null);
        cloth(end,[139,268,46,79],[-10,-5,20,39],.5);
        line('M8 3L6 17M5 22L7 25',light,.97);
        line('M1 20L6 18L3 24L5 24','#24182487',.65);
        if (kind==='shorts') line('M-8 25L8 24',deep,1.8);
      } else if(kind==='calf'){
        paint('M-5 -1L5 -3L7 2L5 18L7 22L5 29L-7 29L-8 24L-6 19L-7 15Z',main);
        paint('M-5 2L3 4L-3 7L-4 19L4 21L-5 25L-8 24L-6 17L-7 15Z',deep,null);
        paint('M-2 0L5 -1L6 3L3 17L1 12L4 4Z',fold,null);
        cloth('M-5 -1L5 -3L7 2L5 18L7 22L5 29L-7 29L-8 24L-6 19L-7 15Z',
          [185,357,38,102],[-8,-3,16,33],.51);
        line('M5 1L6 4L5 10M0 22L6 20M-5 27L4 27',light);
      } else if(kind==='sock'){
        paint('M-5 -6L5 -5L3 29L-4 29L-6 8Z',palette===charcoal?'#844d47':skin);
        paint('M-7 10L5 9L4 25L-5 27L-6 15Z',palette===charcoal?'#62534e':'#c5ad83');
        line('M-5 13L4 12M-6 18L1 17','#64574f',1.6);
      } else if(kind==='upper'){
        paint('M-7 3Q-7 -9 2 -7Q8 -5 7 4L6 21Q9 27 7 31Q3 37 -6 34Q-9 29 -7 23Z',main);
        paint('M-6 1L-4 15L3 23L-5 20L3 29L-6 32L-7 26Z',deep,null);
        paint('M-5 0Q0 -9 6 0L4 16L2 5L-2 12Z',fold,null);
        cloth('M-7 3Q-7 -9 2 -7Q8 -5 7 4L6 21Q9 27 7 31Q3 37 -6 34Q-9 29 -7 23Z',
          [130,109,32,73],[-7,-5,15,38],.52);
        line('M-5 -2Q0 -9 5 -3L6 3M3 18L6 24',light,1.12);
        if(palette===coat)line('M-5 -3Q-2 -8 4 -5','#ffd699',.93);
      } else {
        paint('M-5 -2Q3 -5 7 -1Q9 2 6 10L7 14L5 21L6 26L-6 27L-7 22L-6 18L-8 8Z',main);
        paint('M-7 2L2 3L-4 5L-2 13L4 14L-4 17L-2 26L-6 26Z',deep,null);
        paint('M1 3L6 2L4 12L2 9L-2 7Z',fold,null);
        cloth('M-5 -2Q3 -5 7 -1Q9 2 6 10L7 14L5 21L6 26L-6 27L-7 22L-6 18L-8 8Z',
          [108,175,31,68],[-9,-3,18,30],.59);
        line('M4 -2L7 1L5 7M5 15L4 19',light);
        paint('M-6 20L6 19L6 26L-6 27Z',deep,ink,.75);
        if(palette===coat) {
          line('M-5 20L5 19','#8293ad');
          line('M-3 22L-3 25M0 22L0 25M2 22L4 25','#ff7053',1.7);
        }
      }
    }

    function boot(p,rot,near) {
      at(p,rot);
      stamp('boot'+near,-7,-7,24,16,()=>{
        const shoe='M-5 -5L4 -5L6 -1L12 1Q16 2 15 6L-5 6L-6 1Z';
        paint(shoe,near?'#714931':'#423035');
        cloth(shoe,[182,455,92,43],[-6,-5,22,12.5],near?.84:.48);
        paint('M-5 4.6L15 4.7L14.5 6.5L3 7L1 5.5L-.5 5.5V7H-5Z','#161520',ink,.56);
        line('M3 -4L6 0L12 1L14 3M-4 4L3 4',near?'#d49655':'#674d35',.78);
        line('M1 -1L5 -3M3 1L7 -1','#96755a',.64);
      });
      c.restore();
    }
    function hand(p,angle,open,near) {
      at(p,angle);
      stamp('palm'+near+open,-10,-9,20,23,()=>{
        if(open){
          // The illustrated jumper's extended fingers align with the forearm.
          c.rotate(-.94);
          c.drawImage(figures,1383,121,61,55,-8,-5,17.5,16);
          line('M-7 6L-3 4M-6 8L-3 5M1 9L3 6','#ffd192',.65);
        }else{
          const fist='M-4 -5L2 -6L5 0L5.5 3L4 5L3 4L1 6Q-1 7 -4 4Z';
          paint(fist,'#d29a6c','#421923',.86);
          cloth(fist,[116,237,44,53],[-6,-7,11.8,14.4],.95);
          line('M-3 3L-1 5M1 4L3 5','#f8c389',.68);
        }
        c.globalCompositeOperation='source-atop';
        c.fillStyle=near?'#ee843514':'#37132b69';
        c.fillRect(-15,-15,30,30);
      });
      c.restore();
    }
    function leg(hip,foot,rot,kid,near) {
      const knee=joint(hip,foot,29,28,1);
      const palette=near?trouser:charcoal;
      boot(foot,rot,near);
      segment(knee,foot,palette,kid?'sock':'calf');
      segment(hip,knee,palette,kid?'shorts':'thigh');
    }
    function arm(shoulder,tip,near,open,manualElbow) {
      const palette=near?coat:shade;
      const elbow=manualElbow || joint(shoulder,tip,21,21,-1);
      hand(tip,atan2(elbow.x-tip.x,tip.y-elbow.y),open,near);
      segment(shoulder,elbow,palette,'upper');
      segment(elbow,tip,palette,'lower');
    }

    function crouchedChild(now,crawling,rise=0) {
      const w=sin(now/(crawling?68:370)), pull=crawling?1:.15;
      const hip=pt(-7+6*rise,-14-4*abs(w)*pull-48*rise);
      const lean=mix(1.35-.08*w,.09,rise);
      const shoulder=offset(hip,0,-34,lean);
      const neck=offset(hip,0,-43,lean);
      const reach=s=>blend(pt(46+s*14*pull*w,-7),pt(8-5*s,-55),rise);
      const knee=s=>pt(-16-s*15*pull*w,-8);
      function bentLeg(s) {
        const base=knee(s);
        const f=blend(add(base,-27,-8),pt(-s*9,-7),rise);
        const k=blend(base,joint(hip,f,29,28,1),rise);
        const palette=s<0?charcoal:trouser;
        boot(f,1.15*(1-rise),s>0);
        segment(k,f,palette,'sock');
        segment(hip,k,palette,'shorts');
      }
      const elbow=(s)=>blend(pt(27+2*s,-7),joint(shoulder,reach(s),21,21,-1),rise);
      arm(shoulder,reach(-1),false,true,elbow(-1));
      bentLeg(-1);
      bentLeg(1);
      coatBody(hip,lean,w,0,true);
      head(neck,(.35+.07*w)*(1-rise),true,now%2400<95);
      arm(shoulder,reach(1),true,true,elbow(1));
    }

    function shadow(x,y,kid,prone) {
      at(pt(x,y+1));
      c.scale(prone ? 1.24 : kid ? .66 : 1,kid ? .67 : 1);
      oval(2,0,39,5,'#16142341');
      oval(2,-.2,30,3.5,'#0a0c1a55');
      oval(2,0,21,2.3,'#05061977');
      c.restore();
    }

    // A pair of glints travel along the child's twisting warning ribbon.
    function ribbon(tip,now,run) {
      const t=now*.009, length=40+run*26;
      at(tip);
      const strand=new Path2D();
      const bend=(u)=>u*(18-23*run)+(3+7*u)*sin(8*u-t)*u+5*sin(t*.7)*u;
      const width=(u)=>3.4*(1-u*.88)*(.72+.28*cos(10*u-t));
      strand.moveTo(1,1);
      for(let i=0;i<=24;i++){
        const u=i/24;
        strand.lineTo(-length*u,bend(u)-width(u));
      }
      strand.lineTo(-length-5,bend(1)-1);
      for(let i=24;i>=0;i--){
        const u=i/24;
        strand.lineTo(-length*u,bend(u)+width(u));
      }
      strand.closePath();
      paint(strand,'#d94331','#631427',.9);
      c.save();c.clip(strand);
      for(let i=0;i<3;i++){
        const x=-length*((i+.5+t/6)%3)/3;
        c.beginPath();c.moveTo(x,-14);c.lineTo(x-12,32);
        c.strokeStyle=i===1?'#8d2331':'#ff9560';c.lineWidth=length*.15;c.stroke();
      }
      c.restore();
      oval(0,0,3.7,3.3,'#b12c32');
      line('M-3 1L1 -2L3 -1','#ffbd74',1.2);
      c.restore();
    }

    function strain(tip,knot,push) {
      if(hypot(tip.x-knot.x,tip.y-knot.y)<6)return;
      const thread=new Path2D();
      thread.moveTo(tip.x,tip.y);
      thread.quadraticCurveTo((tip.x+knot.x)*.5,(tip.y+knot.y)*.5+17*(1-push),knot.x,knot.y);
      c.save();c.globalAlpha*=smooth(0,.29,push);
      line(thread,'#6a171b',3.8);
      line(thread,'#fc6739',2.4);
      line(thread,'#ffd37a',.94);
      c.restore();
    }

    function ring(p,r) {
      at(p);
      const brass=new Path2D();
      brass.arc(0,0,r,0,tau);
      line(brass,'#391e23',4.5);
      line(brass,'#c47a39',3);
      const glint=new Path2D();
      glint.arc(0,0,r,PI*.89,PI*1.79);
      line(glint,'#ffe2a5',1.7);
      c.restore();
    }

    // The open handle hangs from the left tangent of the hoist wheel.
    // Both hands use this same point, even on a partial pull or release.
    function winchHandle(s,now) {
      const lift=clamp(s.gateLift);
      return pt(s.gateX-50-14*lift+1.2*sin(now*.009)*(1-lift),480+49*lift);
    }
    function drawWinch(s,now) {
      const h=winchHandle(s,now);
      const root=pt(s.gateX-51,358);
      const d=hypot(h.x-root.x,h.y-root.y);
      at(root,atan2(root.x-h.x,h.y-root.y));
      const rope=new Path2D();
      rope.moveTo(0,0);rope.lineTo(0,d-8);
      line(rope,'#271728',5.6);line(rope,'#af6a37',3.8);line(rope,'#edb363',1.6);
      const twist=new Path2D();
      for(let y=(49*s.gateLift)%5;y<d-9;y+=5) {
        twist.moveTo(-1.7,y);twist.lineTo(1.6,y+2);
      }
      line(twist,'#714334',1.4);
      c.restore();
      ring(h,9);
      at(h);
      paint('M-4 -14L4 -15L5 -10L2 -7L-4 -8Z','#bb3125','#5a2228');
      line('M-3 -13L3 -12M-3 -10L4 -11','#ffb055',1.1);
      c.restore();
      // Match the child's ring in river-view, including its lateral drift.
      ring(pt(s.gateX+260-.66*(29-12*s.gateLift),600-.66*(114-50*s.gateLift)),8);
    }

    function gleam(p,r,intensity) {
      at(p);
      c.globalAlpha*=intensity;
      const g=c.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,'#ffde77ad');
      g.addColorStop(.43,'#ff982f55');g.addColorStop(1,'#ff6f1700');
      oval(0,0,r,r,g);
      c.restore();
    }

    // Folded triangles open from their shared keel as the paper flies.
    function skiff(p,scale,angle,unfold) {
      at(p,angle);
      c.scale(scale,scale);
      c.save();
      c.scale(1,.47+.53*unfold);
      paint('M-36 -10L-11 -16L32 -12L17 4L-25 5Z','#b86226','#562124',1.4);
      paint('M-19 0L-5 -27L14 -3Z','#fff4be','#be682a',1.1);
      paint('M-5 -27L19 -1L-4 -4Z','#e5a43a','#a75827',1);
      line('M-18 -1L-5 -27L18 -2','#fff8cb',1.6);
      c.restore();
      paint('M-38 -13L-2 -2L36 -15L22 6L-23 8Z','#ffda68','#54202a',1.5);
      paint('M-38 -13L-2 -2L-23 8Z','#fff3ae','#a65722',.9);
      paint('M-2 -2L36 -15L22 6Z','#efa632','#a65722',.9);
      line('M-37 -13L-2 -2L36 -15M-22 7L22 5','#fffad2',1.5);
      line('M-29 -4L-22 3L21 2L29 -6','#be3422',2);
      paint('M-6 2L-1 -2L4 2L-1 6Z','#fffbd9','#cb5129',1);
      c.restore();
    }

    function paperBoat(s,hand,age,now) {
      const toss=clamp((age-.14)/.91);
      const spread=smooth(.15,.89,age);
      const land=smooth(.9,1.14,age);
      const edge=max(s.x-548,min(s.x-158,s.floodX+490));
      const target=pt(edge+34*sin(now*.006),523+12*sin(now*.01));
      const boat=blend(add(hand,-6,-4),target,1-(1-toss)**2);
      boat.y-=598*toss*(1-toss);
      const size=.39+spread*1.44+.16*sin(land*PI);
      const angle=.06+.42*sin(toss*tau)+.12*land*sin(now*.009);
      c.save();
      c.globalAlpha*=1-smooth(2.08,2.55,age);
      if(land>0) {
        at(boat);c.scale(1,.26);
        for(let i=0;i<3;i++) {
          const f=((age-.9)*1.6+i/3)%1;
          const ripple=new Path2D();
          ripple.arc(0,45,36+f*86,.06,PI-.06);
          c.globalAlpha=land*(1-f)*(1-smooth(2.08,2.55,age));
          line(ripple,i===0?'#ffba4b':'#fff8d2',4.5);
        }
        c.restore();
      }
      if(toss>0) {
        const start=add(boat,26*size,-size*5);
        const end=blend(hand,add(start,120,4),smooth(.61,1.02,age));
        const silk=new Path2D();
        silk.moveTo(start.x,start.y);
        silk.bezierCurveTo(start.x+68*toss,start.y-61*toss,
          end.x-71*toss,end.y+47*toss*sin(now*.011),end.x,end.y);
        line(silk,'#651d2a',4.6);line(silk,'#e63522',3.6);line(silk,'#ffb764',1);
      }
      gleam(boat,63*size,.84);
      skiff(boat,size,angle,spread);
      c.restore();
    }

    // The scarf has a travelling fold and a curling, gold-stitched hook.
    // Use the forward cluster of knots even if a pick is already taken.
    function castScarf(s,hand,age,now) {
      const cast=smooth(.08,.72,age),reel=smooth(1.57,2.37,age);
      const reach=cast*(1-reel);
      const t=now*.008;
      let sum=0,offsetX=0,offsetY=0;
      for(const p of s.pickups||[]) {
        const dx=p.x-s.x;
        if(dx<112||dx>630)continue;
        const w=(1-smooth(35,245,abs(dx-370)))*(1-smooth(0,84,p.y-hand.y));
        offsetX+=(dx-385)*w;
        offsetY+=(p.y-hand.y+81)*w;
        sum+=w;
      }
      const knot=pt(s.x+385+offsetX/(.26+sum),hand.y-81+offsetY/(.18+sum));
      const end=blend(add(hand,-38,14),knot,reach);
      const curl=reach*smooth(.44,.82,age);
      const pos=(u,v=0)=>{
        const p=blend(hand,end,u);
        p.y+=u*8*sin(u*11-t)-reach*(97+22*cos(t*.47))*sin(PI*u);
        p.x-=reach*66*sin(PI*u)*(1-u);
        p.y+=v*(3.8+3.1*reach)*(.75+.25*cos(19*u-t));
        return p;
      };
      c.save();
      c.globalAlpha*=1-smooth(2.29,2.57,age);
      const scarf=new Path2D(), hem=new Path2D();
      for(let i=0;i<=42;i++){
        const p=pos(i/42,-1),q=pos(i/42,-.68);
        scarf.lineTo(p.x,p.y);hem.lineTo(q.x,q.y);
      }
      for(let i=42;i>=0;i--){
        const p=pos(i/42,1);scarf.lineTo(p.x,p.y);
      }
      scarf.closePath();
      paint(scarf,'#e43824','#731c29',1.4);line(hem,'#ffb768',1.6);
      if(curl>.02) {
        const tip=pos(1);
        gleam(tip,41,curl);
        at(tip);
        c.scale(curl,curl);
        const hook='M-1 0C37 23 52 -25 23 -33C-8 -42 -17 -7 8 -10';
        line(hook,'#55172a',7);line(hook,'#ec4227',5);line(hook,'#ffce72',1.4);
        c.restore();
        for(let i=0;i<7;i++) {
          const u=(i/7+age*.83)%1;
          const p=pos(1-u),r=2.4*sin(u*PI);
          oval(p.x,p.y+8*sin(i*3+t),r*1.7,r,'#fff3ac');
        }
      }
      c.restore();
    }

    function actor(s,now,dt,kid,grasp,x,y,meet) {
      const rig=rigs[+kid];
      const size=kid ? .66 : 1;
      const lift=!kid && s.stage==='beam' ? s.beamLift : 0;
      const push=!kid&&s.holdAction==='clear'?s.holdProgress:0;
      const dir=kid ? (meet>.5 ? -1 : s.childFacing) : (lift||meet ? 1 : s.facing);
      const air=!(kid?s.childGrounded:s.grounded);
      const crawl=kid && s.childState==='crawling';
      const trapped=kid && s.childState==='trapped';
      const pull=kid && s.childState==='lifting';
      const winch=!kid && s.stage==='gate' && s.holdAction==='winch';
      const team=kid && (s.teamMove||s.signal);
      const age=team&&s.teamMove ? s.teamAge : 0;
      const toss=team ? smooth(.02,.2,age)*(1-smooth(.21,.57,age)) : 0;
      const waiting=kid && s.childState==='waiting';
      const dx=x-rig.x;
      const reset=rig.x===undefined || abs(dx)>135 || dt>.18 || dt<0;
      const effort=winch?1:0;
      rig.winch=reset?effort:ease(rig.winch,effort,dt,19);
      const heave=rig.winch;
      const pullDown=heave*s.gateLift;
      const walk=kid?s.childMoving:s.moving || beamStep>0&&lift<.14 || meet>0&&meet<1;
      const velocity=reset ? abs(s.vx||0) : abs(dx)/max(.001,dt);
      const pace=clamp((velocity-115)/315);
      const run=walk?smooth(0,64,velocity):0;
      if (reset) {
        rig.phase=kid ? .24 : 0;
        rig.run=run;
        rig.pace=pace;
        rig.air=+air;
        rig.y=y;
        rig.land=-Infinity;
        rig.jump=-Infinity;
      } else if(dt>0) {
        if(air!==rig.flying)rig[air?'jump':'land']=now;
        rig.run=ease(rig.run,run,dt,24);
        rig.pace=ease(rig.pace,pace,dt,14);
        rig.air=ease(rig.air,+air,dt,air?30:32);
      }
      const stride=mix(74,grasp?145:158,rig.pace);
      if(!reset && !air && walk && dt>0){
        rig.phase=(2+rig.phase+dx*dir/(stride*size))%1;
      }
      const fall=clamp(.48+(kid&&!grasp?(y-rig.y)/max(.001,dt):(s.vy||0))/1160);
      rig.x=x; rig.y=y; rig.flying=air;
      const breath=sin(now/(kid?358:464)+(kid?2.42:0));

      at(pt(x,y));
      c.scale(dir*size,size);
      if (crawl||trapped||kid&&s.childState==='lookout'&&s.duck>0) {
        const rise=trapped?smooth(.66,.98,s.beamLift):crawl?smooth(s.gateX+166,s.gateX+262,x):1-s.duck;
        crouchedChild(now,crawl || s.beamLift>.25,rise);
        c.restore();
        return;
      }
      const p=rig.phase;
      const flight=rig.air;
      const sail=s.sail||0;
      const gust=sin(now/222+(kid ? .5 : 0));
      const speed=rig.run*(1-flight);
      const drive=speed*rig.pace;
      const impact=sin(PI*clamp((now-rig.land)/184));
      const takeoff=sin(PI*clamp((now-rig.jump)/156));
      const load=smooth(0,.19,lift);
      const brace=smooth(0,.33,push);
      const crouch=load*(1-smooth(.17,.7,lift))+(.69-.19*push)*brace+(kid ? 0 : .26*meet);
      const swing=-cos(tau*(p+.038));
      const bounce=cos(tau*2*(p-.13));
      const hip=pt(-1-drive*1.3-crouch*8-4*impact-pull*5+brace*(push*8-4)-9*pullDown,
        -62.7+speed*(3+bounce*1.8)+drive*(2.8+bounce*2.4)+10*impact+26*crouch+pull*13*s.gateLift+
        takeoff*2+heave*3+pullDown*(13+sin(now*.024)*1.6));
      const lean=.09+.08*speed+.26*drive+.21*flight-.12*fall*flight+.15*impact+
        .83*crouch-.35*pull*s.gateLift+.14*brace*push+.14*load-.19*sail+.04*sail*gust-.1*load*lift+
        (kid&&grasp ? .22-.17*drive+.04*sail : 0)-.28*pullDown+.05*heave-.12*toss;
      const shoulder=offset(hip,0,-34-breath*.7,lean);
      const neck=offset(hip,1.8,-44-breath*.7,lean);
      const feet=[];
      const hands=[];
      const knot=push&&s.obstacle?pt((s.obstacle.x-x)*dir,546-y):null;
      for (const side of [-1,1]) {
        const near=side===1;
        const [step,dy,toe]=stepFoot((p+(near?0:.5))%1,stride,rig.pace);
        const angle=toe*speed;
        const foot=pt(mix(-side*(8+6*load+11*brace+11*heave+8*pull),step,speed),-soleHeight(angle)+dy*speed);
        const jump=near?pt(13+7*fall,-32+23*fall-4*takeoff):pt((grasp?-24:-32)+17*fall,-16-8*fall);
        const hang=near?pt(5+5*gust,-17-2*gust):pt(-21+7*gust,-26-3*gust);
        const rot=mix(near ? .86-.88*fall : .46+.6*fall,(near ? .46 : 1.02)+.12*gust,sail);
        feet.push({point:blend(foot,blend(jump,hang,sail),flight),rot:mix(angle,rot,flight)});

        const wave=side*swing;
        const base=add(shoulder,near?(kid&&grasp?2:-4):6,near?0:2);
        const rest=add(base,-side*4+4+1.8*breath,41-abs(breath));
        const pump=add(base,wave*31,16-10*sin(wave)-4*abs(wave));
        const stroll=add(base,wave*17+4,37-wave*3-abs(wave)*3);
        const leap=near?add(base,-34,16-9*fall):add(base,28+4*fall,27*fall-17);
        const glide=kid?add(base,-21+gust*5,23+gust*5):add(base,31+3*gust,-19+4*gust);
        let tip=blend(blend(rest,blend(stroll,pump,rig.pace),speed),blend(leap,glide,sail),flight);
        let open=flight>.5;
        if (grasp && near) {
          tip=pt((grasp.x-x)/(size*dir),(grasp.y-y)/size);
          open=false;
        } else if (load) {
          const angle=.089+.5*lift;
          const end=offset(pt(s.beamX+249-x,585-y),-243-side*5,19,angle);
          tip=blend(tip,end,load);
          open=true;
        } else if(brace && knot) {
          const reach=add(base,28+11*push,15+side*4-10*push);
          const distance=hypot(knot.x-base.x,knot.y-base.y);
          tip=blend(tip,blend(knot,reach,smooth(30,57,distance)),brace);
          open=push<.4;
        } else if(kid&&s.childState==='lookout'&&near) {
          tip=add(base,23+sin(now*.01)*8,-24+cos(now*.01)*7);
          open=true;
        } else if (pull) {
          tip=pt(29+side*3-12*s.gateLift,-114+50*s.gateLift);
          open=false;
        } else if(heave>.002) {
          const h=winchHandle(s,now);
          tip=blend(tip,pt((h.x-x)*dir+side*5,h.y-y+side*5),heave);
          open=heave<.58;
        } else if(team && !near) {
          const ready=team==='boat'?add(base,-34,13):add(base,-26,21);
          const release=team==='boat'?add(base,-35,-20):add(base,1,-40);
          const relax=team==='boat'?smooth(.39,.71,age):smooth(1.88,2.52,age);
          tip=blend(tip,blend(ready,release,toss),1-relax);
          open=toss>.78;
        } else if(s.stage==='clasp' && near) {
          const target=pt((s.childX-24-x)/(size*dir),(-68+s.childY-y)/size);
          if(waiting)tip=add(base,36,-4+breath*2);
          tip=blend(tip,target,meet);
          open=(waiting||meet>.1)&&meet<.86;
        }
        hands.push({base,tip,open});
      }
      const tilt=(kid&&(waiting||s.childState==='lookout')?-.24:.02)+.025*breath+
        .09*flight*(fall-.45)+.21*crouch-.35*load*lift+(kid ? 0 : .22*meet)-.09*sail+
        .15*pullDown-.19*toss-.15*heave;
      const flare=speed*(2+rig.pace*(4+2*sin(tau*p*2)))+flight*(7+fall*6)+sail*(3+gust*4);
      const blink=(now+(kid?1487:0))%3340<93;
      if(team) {
        const free=hands[0].tip;
        const hand=pt(x+dir*size*free.x,y+size*free.y);
        c.save();
        c.scale(dir/size,1/size);
        c.translate(-x,-y);
        if(team==='boat')paperBoat(s,hand,age,now);
        if(team==='wind')castScarf(s,hand,age,now);
        c.restore();
      }
      arm(hands[0].base,hands[0].tip,false,hands[0].open);
      leg(add(hip,2,0),feet[0].point,feet[0].rot,kid,false);
      leg(add(hip,-2,0),feet[1].point,feet[1].rot,kid,true);
      coatBody(hip,lean,breath,flare,kid);
      head(neck,tilt,kid,blink);
      if(knot)strain(hands[1].tip,knot,push);
      arm(hands[1].base,hands[1].tip,true,hands[1].open);
      if(kid && s.stage==='run')ribbon(hands[1].tip,now,speed);
      c.restore();
    }

    // Keep the two-shot continuous as the chapter changes the child from
    // facing the adult to following just behind. Movement stays in world space.
    let beamStep=0,reach=0,crossing=0;
    function draw(s,now) {
      const dt=(now-lastTime)/1000;
      lastTime=now;
      if (s.stage==='beam') {
        const u=smooth(0,.19,s.beamLift);
        beamStep=(s.beamX-51-s.x+38*smooth(.32,.8,s.beamLift)+22*smooth(.8,1,s.beamLift))*u;
      } else if (s.stage==='follow' && dt>=0) {
        beamStep=max(0,beamStep-240*dt);
      } else beamStep=0;
      if(s.stage==='clasp'){
        const progress=s.holdProgress||0;
        reach=progress>reach?progress:max(progress,reach-4.8*max(0,dt));
        crossing=0;
      }else if(s.holding&&reach>.74 && dt>=0 && dt<.18 && s.grounded && s.facing===1) {
        crossing+=dt;
        if(crossing>.27)reach=0;
      }else reach=0;
      const swap=smooth(0,.27,crossing);
      const meet=smooth(0,.68,reach)*(1-swap);
      const passing=crossing>0&&meet>0;
      const adultX=passing?s.x-57*(1-swap):reach?mix(s.x,s.childX-57,smooth(0,.57,reach)):s.x+beamStep;
      const childX=passing?s.childX+49*(1-swap):s.childX;
      const child=Number.isFinite(s.childX) && abs(s.x-s.childX)<2150;
      const y=s.y-(s.scramble||0);
      let childY=s.childY;
      if(s.childGrounded&&s.childY===600&&s.collapses){
        for(const p of s.collapses)if(p.kind==='pile'&&p.cleared<0&&p.age>=p.impact){
          const u=clamp((107-abs(s.childX-p.x))/103);
          childY-=60*u*u*(3-2*u);
        }
      }
      if(s.holding)childY=min(y+22,max(y-15,childY));
      const grasp=s.holding?pt(s.x-17*s.facing,y-65-(s.grounded?0:6)+sin(now/170)*1.3):null;
      if(passing){
        grasp.x-=7*(1-swap);
        grasp.y-=3*(1-swap);
      }
      c.save();
      c.lineCap=c.lineJoin='round';
      if(s.stage==='gate')drawWinch(s,now);
      if (s.grounded) shadow(adultX,y,false,false);
      const close=child && (s.childState==='trapped' || s.childState==='crawling');
      if (child) {
        if(s.childGrounded) shadow(childX,childY,true,close);
        if (!close) actor(s,now,dt,true,grasp,childX,childY,meet);
      }
      actor(s,now,dt,false,grasp,adultX,y,meet);
      if (close) actor(s,now,dt,true,grasp,childX,childY,meet);
      c.restore();
    }
    function reset() {
      lastTime=-1;
      beamStep=reach=crossing=0;
      rigs[0]={};
      rigs[1]={};
    }
    return {draw,reset};
  };
})();
