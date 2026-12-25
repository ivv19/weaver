// The third garment. Every gesture is evaluated from picture time so that
// pauses and skipped frames never leave stray marks on the player's cloth.
(() => {
  'use strict';
  const {PI,sin,cos,min,max,floor,abs,exp}=Math;
  const W=1672,H=941,T=2*PI, duration=21.6, shoreAt=18.25;
  const clamp=x=>min(1,max(0,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const step=(a,b,t)=>smooth((t-a)/(b-a));
  const gate=(a,b,c,d,t)=>step(a,b,t)*(1-step(c,d,t));
  const frac=x=>x-floor(x);
  const hash=i=>frac(7273.946*sin(i*758.194+5.32));
  const ticks=[.10,.65,1.24,1.74,2.14,2.48,2.77,3.04,3.28,3.53,3.82,4.19,4.75,5.62];

  function sheet(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    return el.getContext('2d');
  }
  function disc(g,x,y,r,paint){
    g.fillStyle=paint;g.beginPath();g.arc(x,y,r,0,T);g.fill();
  }
  function brassClock(){
    // Cut the dial just once. Tiny dings and lathe marks continue through
    // the shaded side of its bezel rather than moving with the hands.
    const g=sheet(780,780);
    g.translate(390,390);
    const metal=g.createLinearGradient(-220,-340,220,340);
    ['#38150c','#f5da91','#a76536','#462412','#edc381','#8a5828','#4d2216','#f6c268','#5c2417']
      .forEach((c,i)=>metal.addColorStop(i/8,c));
    for(const [r,color] of [[380,'#100c0a'],[375,metal],[366,'#371c0d'],[360,metal],
      [353,'#362213'],[347,metal],[333,'#130e0d'],[323,'#a57c4c'],[319,'#332217']]){
      disc(g,0,0,r,color);
    }
    const enamel=g.createRadialGradient(-32,-33,130,0,0,324);
    enamel.addColorStop(0,'#f7deaa');enamel.addColorStop(.79,'#d9bc88');
    enamel.addColorStop(.9,'#b89360');enamel.addColorStop(1,'#623920');
    disc(g,0,0,314,enamel);
    for(let i=0;i<18500;i++){
      const a=hash(i)*T,r=Math.sqrt(hash(i+35))*374;
      g.fillStyle=i%2?'#2b111023':'#fff3c92e';
      g.fillRect(r*sin(a),r*cos(a),.66+hash(i+52)*4,.75+hash(i+135)*1.3);
    }
    for(let i=0;i<120;i++){
      g.rotate(T/120);
      g.fillStyle='#301b18';
      if(i%10===9){
        g.beginPath();g.moveTo(-8,-281);g.lineTo(8,-281);
        g.lineTo(3,-215);g.lineTo(-3,-215);g.fill();
        disc(g,0,-195,5,'#4e3021');
      }else g.fillRect(-1,-281,2,i%2===1?26:12);
      if(i%30===14){
        disc(g,0,-347,6,'#fff1b4');disc(g,0,-346,6,'#311c17');
        g.fillStyle='#cf965b';g.fillRect(-4,-349,8,2);
      }
    }
    for(const r of [92,186,239,286,292]){
      g.beginPath();g.arc(0,0,r,0,T);g.strokeStyle='#371d18aa';g.lineWidth=r===286?3:1;g.stroke();
    }
    return g.canvas;
  }
  function clock(g,dial,t,a){
    if(!a)return;
    g.save();
    const scale=.78+step(1.08,4.92,t)*.36;
    g.translate(1110-123*step(1.08,4.92,t),250+44*step(1.08,4.92,t));
    g.scale(scale,scale);
    g.transform(1,-.043,.02,.93,0,0);
    g.globalAlpha=a;
    g.save();g.shadowColor='#1b1115';g.shadowBlur=30;g.shadowOffsetX=-16;g.shadowOffsetY=21;
    disc(g,-5,12,378,'#291713');g.restore();
    g.drawImage(dial,-390,-390);
    const hours=2.81+3.43*step(1.11,4.83,t);
    g.globalAlpha=a;
    for(const [angle,len,wide,tint] of [[hours*T/12,158,15,'#241718'],[hours*T,244,10,'#25191a'],[t*14,280,2,'#aa200d']]){
      g.save();g.rotate(angle);
      g.shadowColor='#27141794';g.shadowBlur=5;g.shadowOffsetY=5;
      g.fillStyle=tint;g.beginPath();g.moveTo(-wide*.6,58);
      g.lineTo(-wide,-len*.79);g.lineTo(0,-len);g.lineTo(wide,-len*.79);
      g.lineTo(wide*.6,58);g.fill();
      if(wide>3)disc(g,0,-len*.74,wide*.39,'#d5ae6d');
      g.restore();
    }
    disc(g,0,0,19,'#462317');disc(g,0,0,11,'#d9954a');disc(g,0,0,6,'#422414');
    g.beginPath();g.arc(0,0,317,3.41,5.77);g.strokeStyle='#fff6d48c';g.lineWidth=7;g.stroke();
    g.beginPath();g.arc(0,0,315,0,T);g.clip();
    const glass=g.createLinearGradient(0,-279,104,195);
    glass.addColorStop(0,'#587e9773');glass.addColorStop(.53,'#a8d4ee1c');glass.addColorStop(1,'#7f392100');
    g.fillStyle=glass;g.fillRect(-320,-320,640,640);
    g.transform(1,-.26,-.12,1,-269+step(1.08,4.92,t)*289,-267);
    g.fillStyle='#fff4ca3d';
    for(let j=0;j<4;j++){
      for(let i=0;i<2;i++)g.fillRect(j*65,i*88,56,78);
    }
    g.restore();
  }

  // The movement across each row grows more rushed, until one stroke
  // tails off halfway. The beater only descends after the shuttle passes.
  function loom(t){
    let i=1;
    while(i<ticks.length&&t>ticks[i])i++;
    const u=i===ticks.length?1:step(i===1?.18:ticks[i-1],ticks[i]-.024,t);
    const x=i===ticks.length?314:mix(314,1358,i%2?1-u:u);
    let beat=0;
    for(let j=1;j<ticks.length;j++){
      const dt=t-ticks[j];
      if(dt>=0&&dt<=.23)beat+=exp(-dt*12)*sin(dt*27);
    }
    const pass=sin(u*PI);
    return {x,y:702-(i%2?21:-18)*pass+13*beat,beat,
      tilt:(i%2?-.121:.104)*pass+.039*beat,count:i-1+u,pass};
  }

  // Follow a broad S from rooftops to the near quay. Using x as the
  // parameter lets the advancing edge sample the same stroke as the tip.
  const swaths=[
    [11.4,13.2,271,1370,351,233,-91],
    [13.4,15.3,1370,190,233,585,65],
    [15.5,17.45,190,1480,585,644,-49],
  ];
  function center(row,u){
    return mix(row[4],row[5],u)+sin(PI*u)*row[6]+14*sin(T*u);
  }
  function point(t){
    const row=t<swaths[0][1]?swaths[0]:t<swaths[1][1]?swaths[1]:swaths[2];
    const u=step(row[0],row[1],t);
    return [mix(row[2],row[3],u),center(row,u)];
  }
  function paper(){
    // The field below records when the river will reach each point. It
    // contains no extracted pixel data and works for offline file origins.
    const cols=558, rows=314;
    const g=sheet(cols,rows),pixels=g.createImageData(cols,rows);
    const arrival=new Float32Array(cols*rows);
    for(let i=0;i<cols;i++){
      const x=i*W/cols;
      const strokes=swaths.map(row=>{
        const u=clamp((x-row[2])/(row[3]-row[2]));
        const along=abs(x-mix(row[2],row[3],u));
        // Exact inverse of smoothstep.
        const time=.5-Math.sin(Math.asin(1-2*u)/3);
        return [mix(row[0],row[1],time),center(row,u),along];
      });
      for(let j=0;j<rows;j++){
        const y=j*H/rows,k=j*cols+i;
        const grain=.07*sin(x*.029+y*.056)+.026*sin(x*.081-y*.19)
          +.067*hash(k)+.1*hash(j)+.019*sin(x*.33);
        let first=17.77+grain*1.14;
        for(let n=0;n<3;n++){
          const [at,axis,d]=strokes[n];
          const dst=Math.sqrt(d*d*.68+(y-axis)**2);
          const spread=clamp((dst-19)/65);
          const age=at+(dst-6)*(n===0?.0158:n===1?.0094:.0042)+grain*spread;
          first=min(first,age);
        }
        arrival[k]=first;
      }
    }
    return {g,pixels,arrival};
  }

  window.dreamAssets=[];
  window.createDaydream=function(c,art){
    let dial,ink,river;
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const flicker=reduced?.24:1;

    function glow(x,y,r,strength){
      if(strength<=0)return;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#fff2a6');g.addColorStop(.15,'#ffa451ac');g.addColorStop(1,'#d67c3600');
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(strength);
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
    }

    function dust(t,alpha){
      c.save();c.globalCompositeOperation='lighter';
      for(let i=0;i<140;i++){
        const n=hash(i),size=1+4*n;
        const x=W*hash(i+41)+42*sin(t*(.24+n)+i),y=H*frac(hash(i+93)-t*.024*(1+n));
        c.globalAlpha=alpha*(.36+.28*sin(t*1.8+i));
        c.fillStyle=i%3?'#eba762':'#ffeec3';
        c.fillRect(x,y,size,max(1,size*.42));
      }
      c.restore();
    }

    function mill(t,pick,shot){
      c.save();
      const focus=step(.04,2,t)*.32+step(2.7,5.7,t)*.22;
      const pull=1-step(5.68,11.4,t);
      const zoom=1+focus*pull*flicker;
      c.translate(W*.5,H*.5+pick.beat*4*flicker);
      c.scale(zoom,zoom);
      c.translate(-W*.5,-H*.5-focus*pull*278*flicker);
      c.drawImage(art.workshop,0,0,W,H);
      // A finished width of cloth travels up onto the take-up roll.
      if(shot&&t<1.38){
        const up=510*step(.05,1.44,t);
        c.save();c.beginPath();c.rect(185,122,1302,457);c.clip();
        c.globalAlpha=1-step(1,1.36,t);
        c.drawImage(shot,185,122,1302,457,185,122-up,1302,457);
        c.restore();
      }
      const pulse=1-step(5.65,6.33,t);
      const offset=pick.beat*94*pulse;
      if(offset>0){
        c.save();c.shadowColor='#20110abe';c.shadowBlur=16;c.shadowOffsetY=10;
        c.drawImage(art.workshop,110,452,1420,62,110-offset*.17,452+offset,1420+offset*.34,62);
        c.restore();
      }
      const count=pick.count;
      c.save();c.beginPath();c.rect(105,637,1450,252);c.clip();
      for(let i=0;i<60;i++){
        const y=637+((i+count)*4.5)%258;
        c.strokeStyle=i%4?'#ffe89824':'#30171260';c.lineWidth=.8;
        c.beginPath();c.moveTo(141,y);c.quadraticCurveTo(604,y-8,1542,y);c.stroke();
      }
      c.restore();
      // A moving shaft of light and two mullions sweep across the table.
      const noon=gate(.47,2.32,3.74,5.62,t);
      c.translate(-820+2790*step(.15,5.75,t),0);
      c.transform(1,0,-.52,1,0,0);
      const sun=c.createLinearGradient(-480,0,550,0);
      sun.addColorStop(0,'#ffcc7900');sun.addColorStop(.45,'#fee3928c');sun.addColorStop(1,'#ffbb7500');
      c.fillStyle=sun;c.globalAlpha=.79*noon;c.globalCompositeOperation='lighter';
      for(let j=0;j<3;j++)c.fillRect(-460+j*351,0,313,H);
      c.restore();
      const dusk=step(3.9,7.2,t);
      c.fillStyle='rgba(9,14,38,'+(.52*dusk)+')';c.fillRect(0,0,W,H);
      glow(917,99,580,.32*dusk);
      const hour=gate(1.2,2.02,3.88,4.9,t);
      if(hour){
        const shadow=c.createLinearGradient(0,120,0,760);
        shadow.addColorStop(0,'#130c0cbd');shadow.addColorStop(1,'#1d142000');
        c.save();c.globalAlpha=hour;c.fillStyle=shadow;c.fillRect(0,0,W,H);c.restore();
      }
      clock(c,dial,t,hour);
      dust(t,.62);
    }

    function hand(tipX,tipY,angle,size,opened,alpha){
      if(alpha<=0)return;
      c.save();c.globalAlpha=alpha;
      c.translate(tipX,tipY);c.rotate(angle);
      const d=size/455;
      c.scale(d,d);
      c.save();
      c.translate(370,92);
      c.rotate(PI+.124+.00026*(tipX-660)-angle*.31);
      c.drawImage(art.sleeve,-387,-405,448,448);
      c.restore();
      c.save();c.clip(new Path2D('M-5 -90L453 -90L453 64L349 148L-5 148Z'));
      c.shadowColor='#190f0db0';c.shadowBlur=8;c.shadowOffsetY=8;
      c.drawImage(opened?art.release:art.grip,-4,-89,455,227.5);
      c.restore();
      c.restore();
    }

    function brush(x,y,angle,size,a){
      c.save();c.globalAlpha=a;c.translate(x,y);c.rotate(angle);
      c.scale(size/1254,size/1254);
      c.translate(-54,-24);
      c.save();c.translate(939,922);c.rotate(PI/4);c.scale(1.44,.68);c.rotate(-PI/4);
      c.drawImage(art.sleeve,0,0,1254,1254);c.restore();
      c.shadowColor='#1a0e18ac';c.shadowBlur=14;c.shadowOffsetY=10;
      c.drawImage(art['intro-brush'],0,0,1254,1254);
      c.restore();
    }

    function shuttle(t,alpha){
      const {x,y,tilt,beat,pass,count}=loom(t);
      // One unfinished pass. The worker stops on a slack loop, draws the
      // shuttle nearer to inspect it and turns it over in the lamplight.
      const stall=step(5.72,6.54,t),rise=step(6.45,8.42,t),hover=step(7.18,9.88,t);
      const turn=step(8.96,9.63,t);
      const angle=mix(tilt-.105*stall,.653,rise)+.025*hover*sin(t*3)-turn*.11;
      const size=mix(455+16*pass-12*beat,737,rise);
      const px=mix(x-201*cos(tilt)+stall*263,582,rise)+17*hover*sin(t*2);
      const py=mix(y-201*sin(tilt)-stall*26,333,rise)+hover*9*sin(t*3)+turn*64;
      // The unspooled weft remains taut across the cloth until the reed
      // lands. Its high point follows the eye of the moving shuttle.
      if(alpha===1&&t<8.8){
        const side=floor(count)%2?186:1486;
        const ex=px+94*cos(angle)*size/455,ey=py+94*sin(angle)*size/455;
        const slack=gate(5.93,6.68,7.13,8.45,t);
        c.save();c.globalAlpha=1-step(7.97,8.8,t);
        const weft=new Path2D();
        weft.moveTo(side,678);
        weft.bezierCurveTo(side+91*stall,678+slack*112,ex-191*slack,669+27*beat+slack*135,ex,ey);
        c.lineWidth=4;c.strokeStyle='#32190e59';c.stroke(weft);
        c.lineWidth=2;c.strokeStyle='#efc988e0';c.stroke(weft);
        if(stall){
          c.save();c.setLineDash([9,491]);c.lineDashOffset=-(t-5.72)*280;
          c.strokeStyle='#ffedb7';c.lineWidth=3;c.stroke(weft);c.restore();
        }
        c.globalAlpha*=1-rise;
        c.translate(x+stall*263+17,y+19);c.scale(1,.17);
        const shade=c.createRadialGradient(0,0,0,0,0,275);
        shade.addColorStop(0,'#291818b6');shade.addColorStop(1,'#1b121a00');
        disc(c,0,0,275,shade);c.restore();
      }
      hand(px,py,angle,size,t<.16,alpha);
      return [px,py];
    }

    function blink(t){
      const index=(.32*gate(5.44,5.8,5.86,6.3,t)+gate(7.01,7.52,7.66,8.35,t))*flicker;
      if(index<=0)return;
      for(const side of [-1,1]){
        c.save();c.translate(W*.5,H*.5);c.scale(1,side);
        const cy=mix(632,-148,index);
        for(let j=0;j<8;j++){
          const y=cy+22*j-144;
          c.beginPath();c.moveTo(-880,y-90);
          c.quadraticCurveTo(0,y+90,880,y-90);c.lineTo(880,620);c.lineTo(-880,620);c.closePath();
          c.fillStyle='rgba(6,4,11,'+(.052+j*.069)+')';c.fill();
        }
        c.restore();
      }
    }

    function paint(t,base){
      if(t>=shoreAt){
        c.drawImage(base,0,0,W,H);return;
      }
      ink??=paper();river??=sheet(W,H);
      const {pixels,arrival,g}=ink;
      for(let k=0;k<arrival.length;k++){
        const dt=t-arrival[k];
        pixels.data[4*k+3]=dt<=-.048?0:dt>=.045?255:132+dt*2741;
      }
      g.putImageData(pixels,0,0);
      river.globalCompositeOperation='source-over';
      river.drawImage(base,0,0,W,H);
      river.globalCompositeOperation='destination-in';
      river.drawImage(g.canvas,0,0,W,H);
      c.drawImage(river.canvas,0,0,W,H);
      // The loaded tip leaves separated bristle tracks and airborne flecks.
      c.save();c.lineCap='round';c.lineJoin='round';
      const from=max(swaths[0][0],t-.85),to=min(swaths[2][1],t);
      if(to>from){
        const [x,y]=point(to);
        for(let i=0;i<24;i++){
          const d=(.5-hash(i+25))*34;
          c.beginPath();
          for(let j=0;j<=25;j++){
            const k=mix(from,to,j/25),[a,b]=point(k);
            c.lineTo(a+d*.43*sin(k*5+i),b+d*sin(PI*(k-from)/.86));
          }
          c.lineWidth=.8+hash(i+4)*3.75;
          c.strokeStyle=['#ffdb8d','#b13c19','#ffe496','#e84a1c','#ffbf4e','#ffd692'][i%6];
          c.globalAlpha=.71*(1-step(17.43,18.09,t));c.stroke();
        }
        c.globalCompositeOperation='lighter';
        for(let i=0;i<127;i++){
          const u=hash(i),[px,py]=point(mix(to,from,u));
          c.globalAlpha=(1-u)*.94*(1-step(17.43,18.12,t));
          disc(c,px+u*144*sin(i+t),py-u*u*(80+hash(i+3)*140)+u*99*sin(i*73),1+3*hash(i+44),'#ffb856');
        }
        glow(x,y,118,1-step(17.43,18.12,t));
      }
      c.restore();
    }

    // The same tip stays in view while warp threads peel off the shuttle.
    function dream(t){
      const change=step(8.8,10.35,t);
      const travel=step(10.25,11.4,t),leave=step(17.46,18.22,t);
      const [sx,sy]=shuttle(t,0);
      const [x,y]=point(t);
      const px=mix(sx,x,travel)+leave*215, py=mix(sy,y,travel)+leave*321;
      const size=956-181*travel;
      const turn=mix(-.12+.182*step(9.12,9.7,t),.16-.00026*(px-284)+.043*sin(7*t),travel)-leave*.31;
      if(change===0)shuttle(t,1);
      else if(change===1)brush(px,py,turn,size,1);
      else{
        // A moving seam replaces the grip with the artist's hand. Register
        // both props on the same tip; never superpose two translucent hands.
        const angle=.67, d=change*1200-50;
        const seam=(dir,draw)=>{
          c.save();c.translate(sx,sy);c.rotate(angle);
          c.beginPath();c.moveTo(d,-2000);
          for(let i=-42;i<=42;i++)c.lineTo(d+13*sin(i)+6*cos(i*6),8*i);
          c.lineTo(d,2000);c.lineTo(dir*2500,2000);c.lineTo(dir*2500,-2000);c.clip();
          c.rotate(-angle);c.translate(-sx,-sy);
          draw();c.restore();
        };
        seam(1,()=>shuttle(t,1));
        seam(-1,()=>brush(px,py,turn,size,1));
        c.save();c.translate(sx,sy);c.rotate(angle);
        const reach=45+123*step(135,435,d);
        glow(d,0,reach*1.46,.82);
        c.globalCompositeOperation='lighter';
        for(let i=0;i<136;i++){
          const y=reach*(hash(i)*2-1),x=d+sin(i*4)*46-23;
          c.globalAlpha=hash(i+41)*sin(PI*change);
          c.fillStyle='#ffca7a';c.fillRect(x,y,7+hash(i+15)*54,1+hash(i+48)*3);
        }
        c.restore();
      }
      if(t>8.43&&t<11.26){
        const split=gate(8.43,9.16,9.8,11.26,t);
        c.save();c.globalCompositeOperation='lighter';c.translate(px,py);
        c.rotate(.71);
        for(let i=0;i<38;i++){
          const u=hash(i),end=500*step(8.49,10.4,t);
          c.globalAlpha=split*(.23+.41*u);
          c.strokeStyle=i%3?'#fab345':'#ffdc9b';c.lineWidth=.6+u*1.1;
          c.beginPath();c.moveTo(-18*u,0);
          c.bezierCurveTo(end*.26,(u-.5)*100,end*.72,(u-.5)*180,end+47*u,(u-.52)*123);c.stroke();
        }
        glow(80,0,164,.47*split);glow(3,0,72,split);
        c.restore();
      }
    }

    // A child's skiff folded from cream paper. The three red dashes on its
    // port side echo the mended cuff. Light spreads along the water as the
    // last brushstroke dissolves, drawing the eye toward the first crossing.
    function skiff(t){
      const a=gate(17.9,18.35,20.42,20.94,t);
      if(!a)return;
      const v=clamp((t-17.9)/3.04),travel=v*.56+smooth(v)*.44;
      const x=475+693*travel,y=506-22*travel+3.4*sin(t*5.38);
      const yaw=-.046+.047*cos(4.56*t)+.021*sin(7*t);
      const size=1.06-.31*travel;
      const open=step(17.92,18.55,t);
      c.save();c.globalAlpha=a;c.translate(x,y);
      glow(-9,1,76,.38*a);
      c.scale(size,size);
      // Two narrow wakes and an intermittent reflection under the prow.
      c.lineCap='round';
      for(let i=0;i<45;i++){
        const n=hash(i+29),phase=frac(t*.94+n),side=i%2?1:-1;
        const w=16+48*hash(i);
        const dx=-14-(phase*190)*travel-w;
        const dy=side*(phase*14+3*hash(i+17))+1.4*sin(i+7*t);
        c.globalAlpha=a*.56*(1-phase)*open;
        c.strokeStyle=i%3?'#efc770':'#fff9c5';c.lineWidth=1.4*hash(i+91)+.4;
        c.beginPath();c.moveTo(dx,dy);c.quadraticCurveTo(dx+w*.6,dy+side*3,dx+w,dy-side*1.6);c.stroke();
      }
      for(let j=0;j<13;j++){
        const y=4+j*2.6,dx=5*sin(t*6+j*4.1);
        c.fillStyle=j%4?'#ffd58b':'#e07744';c.globalAlpha=a*(.28-.018*j);
        const w=(36-j*2)*(.45+.55*hash(j+39));
        c.fillRect(dx-w,y,w*2,.8+hash(j+3));
      }
      c.globalAlpha=a;c.rotate(yaw);
      c.beginPath();c.ellipse(0,0,45,4,0,0,T);c.fillStyle='#100f24ac';c.fill();
      const panel=(d,color)=>{
        const part=new Path2D(d);
        c.fillStyle=color;c.fill(part);
        c.strokeStyle='#ffebacbf';c.lineWidth=.78;c.stroke(part);
      };
      const shade=c.createLinearGradient(-30,-15,30,0);
      shade.addColorStop(0,'#b27543');shade.addColorStop(.47,'#fff1c2');shade.addColorStop(1,'#ffc574');
      panel('M-56 -26 L0 -14 L56 -29 L34 -2 L-35 -2Z','#9b5c36');
      c.save();c.translate(0,-9);c.scale(1,.13+.87*open);
      panel('M-31 -2 L4 -38 L29 -6Z','#fff3cf');
      panel('M4 -38 L29 -6 L2 -1Z','#ce8b4f');
      c.restore();
      panel('M-56 -26 Q-23 -21 0 -10 Q27 -24 56 -29 L34 0 L-34 1Z',shade);
      panel('M-56 -26 L0 -10 L-34 1Z','#dca461');
      c.strokeStyle='#bb311e';c.lineWidth=2;
      for(let j=0;j<3;j++){
        const k=10+j*5;
        c.beginPath();c.moveTo(k,-10);c.lineTo(k+(j===2?2:0),-5);c.stroke();
      }
      c.restore();
    }

    function draw(t,shot,riverCanvas){
      c.save();c.scale(c.canvas.width/W,c.canvas.height/H);
      if(t<shoreAt){
        dial??=brassClock();
        if(!ink&&t>=6.54)ink=paper();
        mill(t,loom(t),shot);
      }
      if(t>=swaths[0][0])paint(t,riverCanvas||art.river);
      if(t<8.43){
        for(let i=2;i>0;i--)shuttle(t-i*.014,.1*gate(1.14,2.35,4.3,5.48,t)*flicker);
        shuttle(t,1);
        if(shot&&t<.32){
          c.save();c.globalAlpha=1-step(0,.32,t);c.drawImage(shot,0,0,W,H);c.restore();
        }
        blink(t);
      }else if(t<18.22){
        dream(t);blink(t);
      }
      if(t>17.9)skiff(t);
      c.restore();
    }
    return {draw,duration};
  };
})();
