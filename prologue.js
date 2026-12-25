// First-person opening. All cues are functions of picture time in seconds, so
// a paused film, a second viewing and a captured frame share the same staging.
(() => {
  'use strict';
  const {sin,cos,min,max,abs,exp,floor,PI}=Math;
  const tau=2*PI, W=1003, H=564;
  const mix=(a,b,k)=>a+(b-a)*k;
  const clamp=k=>min(1,max(0,k));
  const ease=k=>clamp(k)**2*(3-2*clamp(k));
  const step=(a,b,t)=>ease((t-a)/(b-a));
  const frac=x=>x-floor(x);
  const seed=i=>frac(sin(i*139.028+14.42)*6974.5);

  function surface(w,h,draw) {
    const el=document.createElement('canvas');
    el.width=w;el.height=h;
    draw(el.getContext('2d'));
    return el;
  }

  // Mottled steam and ashes are lit at their edges. Build the billows once.
  function billow(rgb) {
    return surface(160,160,g=>{
      for(let i=0;i<53;i++) {
        const a=i*2.4, d=48*seed(i), x=80+d*cos(a), y=80+d*sin(a);
        const r=16+seed(i+24)*14;
        const cloud=g.createRadialGradient(x,y,0,x,y,r);
        cloud.addColorStop(0,'rgba('+rgb+',.33)');
        cloud.addColorStop(1,'rgba('+rgb+',0)');
        g.fillStyle=cloud;g.fillRect(x-r,y-r,2*r,2*r);
      }
    });
  }

  // Print the ticket on linen, then lay the page in perspective on the desk.
  function ticket() {
    const paper=surface(960,600,g=>{
      g.scale(2,2);
      const pulp=g.createLinearGradient(0,0,460,255);
      for(const [k,color] of [[0,'#9f8052'],[.36,'#f3d398'],[.6,'#dcb57e'],[.89,'#f0d191'],[1,'#c29962']])
        pulp.addColorStop(k,color);
      g.fillStyle=pulp;g.fillRect(0,0,480,300);
      for(let i=0;i<13000;i++) {
        g.fillStyle=i%2?'#581b0a18':'#fff6bd32';
        g.fillRect(480*seed(i),300*seed(i+2),.5+seed(i+17)*2,.5+seed(i+3));
      }
      g.strokeStyle='#71301c';g.lineWidth=2;
      g.strokeRect(12,12,456,276);
      g.lineWidth=.85;g.strokeRect(16,16,448,268);
      for(const y of [74,78,122,165,208,263]) {
        g.beginPath();g.moveTo(22,y);g.lineTo(458,y);g.stroke();
      }
      const print=(text,x,y,size,style='KaiTi, STKaiti, SimSun, serif')=>{
        g.font='bold '+size+'px '+style;g.fillText(text,x,y);
      };
      g.fillStyle='#471f16';g.textAlign='center';
      print('工　票',240,60,38);
      g.textAlign='left';
      print('第 四 织 厂',34,54,17);
      g.fillStyle='#91341e';print('Nº  0715',363,54,20,'Georgia,serif');
      g.fillStyle='#3a2019';
      for(const [i,label,val] of [[0,'工 时','每日十二小时'],[1,'计 件','两梭一件　每件三枚'],[2,'厂 规','误工扣薪']]) {
        const y=110+i*43;
        print(label,43,y,22);print(val,154,y,25);
      }
      print('签 名',43,248,22);
      g.fillRect(126,78,1,185);
    });
    return surface(960,600,g=>{
      for(let j=0;j<600;j++) {
        const x=62*(1-j/600);
        g.drawImage(paper,0,j,960,1,x,j,960-2*x,1);
      }
    });
  }

  function createPrologue(c,art) {
    const plate=name=>art['intro-'+name];
    const steam=billow('205,210,211'), smoke=billow('32,25,34'), ash=billow('94,65,55'), page=ticket();
    const plume=surface(760,760,g=>{
      g.drawImage(plate('debris'),0,0,760,760);
      const fade=g.createLinearGradient(0,520,0,754);
      fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
      g.globalCompositeOperation='destination-in';
      g.fillStyle=fade;g.fillRect(0,0,760,760);
    });
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const movement=reduced?.21:1;
    const shade=c.createRadialGradient(W/2,272,206,W/2,272,592);
    shade.addColorStop(0,'#0a060f00');shade.addColorStop(.78,'#07040d35');shade.addColorStop(1,'#07030ac7');
    const dark=c.createLinearGradient(0,406,0,H);
    dark.addColorStop(0,'#100c1200');dark.addColorStop(1,'#090711ea');
    function wash(color,alpha=1) {
      if(alpha<=0)return;
      c.save();c.globalAlpha*=clamp(alpha);c.fillStyle=color;c.fillRect(0,0,W,H);c.restore();
    }
    function light(x,y,r,color,strength) {
      if(strength<=0)return;
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(strength);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
    }
    function mist(sprite,x,y,size,a,angle) {
      if(a<=0)return;
      c.save();c.translate(x,y);c.rotate(angle);
      c.globalAlpha*=clamp(a);c.drawImage(sprite,-size/2,-size/2,size,size);
      c.restore();
    }
    function camera(name,x,y,zoom,roll=0) {
      c.save();
      c.translate(W/2,H/2);c.rotate(roll);c.scale(zoom,zoom);
      c.translate(-x,-y);c.drawImage(plate(name),0,0,W,H);
    }
    function dust(t,n) {
      c.save();c.globalCompositeOperation='lighter';c.fillStyle='#ffc889';
      for(let i=1;i<=n;i++) {
        const d=seed(i);
        const x=W*seed(i+30)+sin(t*.42+i)*16;
        const y=H*frac(seed(i+42)-t*(.009+.021*d));
        c.globalAlpha=.2+.19*sin(i+t*2.3);
        c.fillRect(x,y,1.4*d+1,1.8*d+.4);
      }
      c.restore();
    }
    function hand(name,x,y,size,tilt) {
      const brush=name==='brush';
      c.save();c.translate(x,y);c.rotate(tilt);
      // Anchor the sprite on the very tip, not on its rotating wrist.
      c.drawImage(plate(name),-(brush?.045:.128)*size,-(brush?.02:.094)*size,size,size);
      c.restore();
    }

    // Red petals in the unfinished corner of the canvas echo the flowers
    // beside the easel. Each bristle trace stays behind as the brush lifts.
    const petals=[
      [1.15,2.40,562,440,535,439,542,421,542,420,'#b11d0d'],
      [2.80,4.65,543,421,555,397,574,405,583,418,'#cf2c11'],
      [5.05,5.85,583,418,591,433,571,443,562,440,'#861b0b'],
    ];
    function petal(row,u) {
      const p=i=>(1-u)**3*row[i]+3*u*(1-u)**2*row[i+2]+3*u*u*(1-u)*row[i+4]+u**3*row[i+6];
      return [p(2),p(3)];
    }
    function painting(t) {
      const look=step(6.01,7.42,t), lean=step(0,5.35,t);
      camera('atelier',mix(501-17*lean,751,look),mix(282+14*lean,160,look),1.026+.126*lean+look*1.81);
      let tx=562,ty=440;
      for(const row of petals){
        const u=step(row[0],row[1],t);
        if(!u)continue;
        [tx,ty]=petal(row,u);
        for(let j=0;j<29;j++) {
          const k=seed(j)-.5;
          c.lineWidth=j<18?1.45:.76;
          c.strokeStyle=j<19?row[10]:j<25?'#620f0b8a':'#ff9c4db0';
          c.beginPath();
          for(let i=0;i<=ceilSteps(u);i++){
            const v=min(i/32,u),[x,y]=petal(row,v);
            const w=k*(.24+.35*sin(v*PI))+.021*sin(v*39+j);
            c.lineTo(x+(559-x)*w,y+(428-y)*w);
          }
          c.stroke();
        }
      }
      if(t>5.58) {
        c.beginPath();c.ellipse(562,437,6*step(5.58,5.83,t),3.7,.20,0,tau);
        c.fillStyle='#401722';c.fill();
      }
      const lift=1-step(0,1.15,t)+.13*sin(PI*step(2.4,2.8,t))+.19*sin(PI*step(4.65,5.05,t));
      const pull=step(5.85,6.75,t);
      light(765,104,245,'#fcb966',.2+.04*sin(t*1.7));
      hand('brush',tx+84*lift+186*pull,ty+42*lift+157*pull,380+39*lift,.13*sin(t*1.37)+.019*sin(10*t));
      c.restore();
      dust(t,94);
      wash('#ffedc6',step(6.89,7.42,t));
    }
    const ceilSteps=u=>Math.ceil(u*32);

    // A distant silhouette banks through the sun. The clock tower stays
    // in the shot as the camera follows it and then drops to the river.
    const silhouette=new Path2D('M-77 0 L-72 -22 -64 -23 -52 -7 -17 -9 -36 -67 -23 -71 8 -43 18 -44 21 -37 19 -33 36 -12 64 -8 Q81 -7 83 0 Q78 6 62 7 L35 9 23 25 25 31 16 32 -10 57 -23 56 -13 10 -58 6 -72 15 -80 14 -72 5Z');
    function overflight(t) {
      const u=(t-7.38)/3.56;
      for(const [off,scale,h] of [[.07,.39,124],[.35,.29,79],[0,1,150]]){
        const k=u-off, x=78+1025*k;
        if(x< -210||x>1220)continue;
        const y=h+9*sin(k*4)-33*k;
        c.save();c.translate(x,y);c.rotate(-.11+.07*cos(k*3.8));
        c.scale(scale*(.71+.82*sin(k*PI)),scale*(.52+.62*sin(k*PI)));
        const skin=c.createLinearGradient(-31,-61,45,37);
        skin.addColorStop(0,'#676677');skin.addColorStop(.36,'#1b2430');skin.addColorStop(.48,'#343648');skin.addColorStop(1,'#091220');
        c.fillStyle=scale===1?skin:'#364455';c.fill(silhouette);
        c.clip(silhouette);c.fillStyle='#080a1690';
        c.fill(new Path2D('M-80 1 Q13 -6 80 2 L47 12 L-67 12 Z M-12 -7 L-32 -64 L5 -11 Z'));
        c.fillStyle='#ffe2aabb';c.fill(new Path2D('M53 -8 L61 -9 L68 -6 L56 -5 Z'));
        c.strokeStyle='#ffe0aa90';c.lineWidth=1.6;
        c.beginPath();c.moveTo(-55,-7);c.lineTo(21,-11);c.lineTo(64,-8);c.stroke();
        c.restore();
      }
      c.fillStyle='#2f2b32';
      for(let i=0;i<9;i++) {
        const age=t-(9.22+.102*i);
        if(age<=0)continue;
        const x=405+i*51+age*43,y=122+age*29+age*age*71;
        if(y>365)continue;
        c.beginPath();c.ellipse(x,y,2,5,-.21,0,tau);c.fill();
      }
    }
    const hits=[[11.35,318,410,272],[12.25,771,430,373],[13.42,507,484,614]];
    function burst(age,x,y,size) {
      if(age<0)return;
      const growth=1-exp(-age*5);
      const span=size*growth*(1+.11*age),rise=step(.21,2.25,age);
      const delayed=size===272;
      // The far bank is left smouldering while the nearer roof line lights up.
      light(x,y,span,'#ff7728',1-age*.54);
      c.save();c.globalAlpha=1-step(.51,1.66,age)*.92;
      c.translate(x-32*rise,y-26*rise);c.scale(delayed?-.75:1,delayed?1.06:.87);
      c.rotate((delayed?-.14:.05)*growth);
      c.drawImage(plume,-span*.5,-span*.77,span,span);
      c.restore();
      for(let i=0;i<9;i++){
        const k=seed(i*91+size),w=(.31+.27*k)*span;
        const px=x-56*rise+span*(seed(i+44)-.5)*.38;
        const py=y-(.1+.09*i)*span*(.27+rise);
        mist(smoke,px,py,w,rise*1.8,i+age*.41);
        if(i%3)mist(plume,px,py+w*.11,w*.73,rise*(1-rise)*.8,i+age*.13);
      }
      for(let i=0;i<18;i++){
        const k=seed(i*13),dx=(i/17-.5)*span;
        const v=age*(39+k*32);
        mist(i%3?ash:smoke,x+dx,y+19*sin(i)-v*.35,span*(.19+k*.22),.6*growth,1.2*i+.36*v/40);
      }
      light(x,y-10,span*.46,'#fa5c15',.7*growth*exp(-age*.75));
      light(x,y-14,span*.21,'#ff8334',.85*growth*(1-.33*rise+.1*cos(age*18)));
      for(let i=0;i<52;i++) {
        const k=seed(i+2),u=age-seed(i)*.21;
        if(u<=0)continue;
        const dx=(seed(i+7)-.5)*size*1.58*u;
        const dy=-(.21+1.24*k)*size*u+337*u*u;
        if(dy>4)continue;
        c.save();c.translate(x+dx,y-41+dy);c.rotate(i+u*(12*k-7));
        const r=2+(size>400?12:5)*seed(i+17);
        if(i%3===0) {
          // Chips of slate, plaster and brick torn from this same skyline.
          c.beginPath();c.moveTo(0,-r);c.lineTo(.74*r,0);c.lineTo(0,r*.37);c.lineTo(-r*.65,0);c.clip();
          c.drawImage(plate('city'),x*1.67+sin(i)*52,y*1.67-r-i,40,40,-r,-r,2*r,2*r);
        }else{
          c.fillStyle=i%2?'#ffb446':'#281c1f';
          c.beginPath();c.moveTo(-r*.62,0);c.lineTo(0,-1.6);c.lineTo(r*.64,0);c.lineTo(0,k*2.5);c.fill();
        }
        c.restore();
      }
    }
    function city(t) {
      const follow=step(7.42,10.8,t), drop=step(9.61,11.34,t);
      let shake=0,flash=0;
      for(const [time] of hits)if(t>=time){
        shake+=exp(-(t-time)*4);
        flash+=exp(-(t-time)*12);
      }
      shake*=movement;
      camera('city',393+182*follow-74*drop+7*shake*sin(87*t),207+75*drop+10*shake*cos(64*t),
        1.46-.39*drop+.065*shake,.015*shake*sin(46*t));
      overflight(t);
      const shade=.22*step(8.71,11.32,t)+step(11.32,13.8,t)*.44;
      wash('#151931',shade);
      for(const [time,x,y,r] of hits.slice(0,2))if(t>time)burst(t-time,x,y,r);
      if(t>11.35){
        // Keep the near chimneys in front of the smoke and the river beneath.
        c.save();
        c.clip(new Path2D('M0 298 L97 315 L101 289 L119 288 L124 336 L170 391 L164 396 L164 486 L204 490 L248 461 L251 432 L261 435 L259 449 L321 454 L331 441 L337 460 L360 464 L355 436 L376 442 L376 495 L391 501 L386 550 L403 531 L462 532 L477 557 L473 528 L522 481 L525 454 L539 454 L539 469 L551 474 L555 458 L569 458 L569 469 L634 461 L643 454 L647 474 L699 503 L719 494 L739 498 L752 479 L756 432 L784 428 L786 450 L808 448 L829 422 L851 438 L884 442 L892 429 L914 429 L916 443 L930 443 L936 412 L965 412 L970 448 L1003 448 V564 H0Z'));
        c.drawImage(plate('city'),0,0,W,H);wash('#100c1a',shade+.07);
        light(323,418,158,'#e96928',.35+.16*sin(t*13));
        if(t>12.25)light(738,445,205,'#ff7122',.62+.09*sin(t*21));
        c.restore();
        c.save();c.globalCompositeOperation='lighter';
        c.clip(new Path2D('M366 427 L413 425 L515 453 L510 463 L493 477 L465 472 L427 439Z'));
        for(let i=0;i<82;i++){
          const px=370+seed(i+27)*160,py=427+seed(i+71)*67;
          c.fillStyle=i%4?'#ff783f44':'#ffbb686b';
          c.fillRect(px+7*sin(t*4+i),py,5+16*seed(i+602),.4+seed(i));
        }
        c.restore();
      }
      if(t>13.42)burst(t-13.42,507,484,614);
      c.restore();
      wash('#ffedc6',1-step(7.42,7.94,t));
      wash('#ffcf83',flash*(reduced?.12:.50)+step(13.58,13.9,t)*.73);
    }

    function flight(t) {
      const age=t-14, hit=max(0,t-19.2), thrown=step(19.2,20.18,t);
      const run=step(0,5.2,age), bob=age*10.6+run*3;
      const impact=t>=20.18?exp(-8*(t-20.18)):0;
      const stride=(1-thrown)*movement;
      const roll=sin(bob)*.026*stride+movement*(1.27*thrown-.18*step(20.16,20.64,t)+.048*impact*sin(t*64));
      camera('flight',501+run*19+stride*7*sin(bob),282+24*run+stride*10*cos(2*bob)+
        (43*thrown-66*sin(thrown*PI)+16*impact)*movement,1.115+run*.29+thrown*.91+sin(thrown*PI)*.61,roll);
      for(let j=0;j<11;j++){
        const k=frac(age*.37+seed(j));
        mist(smoke,130+j*19+65*k,296-258*k,106+k*248,.46*sin(k*PI),j+.45*k);
      }
      light(131,320,175,'#ff5d08',.29+.12*sin(t*17));
      if(hit>0)burst(hit,583,383,481);
      c.restore();
      // Project sparks past the observer. Motion accelerates toward the edge.
      for(let i=0;i<147;i++){
        const z=1/(1.15-frac(age*(.16+seed(i)*.27)+seed(i+12)));
        const x=515+z*((seed(i+24)-.5)*427+sin(t+i)*12);
        const y=337+z*((seed(i+2)-.5)*235-9*age);
        c.fillStyle=i%3?'#ffd088bd':'#241610af';
        c.fillRect(x,y,z*1.3,z*.65);
      }
      wash('#ffd59d',.84*(1-step(14,14.55,t)));
      if(hit>0)wash('#ffebc4',exp(-hit*6)*(reduced?.24:.93));
      if(t>20.18){
        const blink=clamp(.57*step(20.18,20.73,t)-.38*step(20.73,21.32,t)+.87*step(21.32,23.67,t));
        c.fillStyle='#08060b';
        for(const flip of [false,true]){
          c.save();
          if(flip){c.translate(0,H);c.scale(1,-1);}
          c.beginPath();c.moveTo(0,0);c.lineTo(0,H*.62*blink);
          c.quadraticCurveTo(W*.5,H*.39*blink,W,H*.62*blink);c.lineTo(W,0);c.fill();c.restore();
        }
        wash('#08060b',step(20.45,23.68,t));
      }
    }
    // The casing and shaft mask the two planes of the rotating wheel.
    const throat=new Path2D('M654 628 C670 405 855 216 1080 225 C1266 229 1403 401 1395 611 Q1391 752 1317 840 L681 840 Q646 747 654 628Z');
    const bearing=new Path2D('M570 637 L817 594 Q834 562 876 567 Q941 477 1029 515 Q1099 544 1079 646 Q1069 695 1032 730 L1058 770 L1067 842 L681 842 L705 761 L739 757 L739 737 L764 739 L764 755 Q802 738 805 691 L550 718Z');
    const iron=new Path2D('M75 -58 Q115 -20 159 -21 L371 -20 Q423 -17 482 -65 L482 61 Q431 18 371 21 L157 25 Q110 26 74 56Z');
    function flywheel(t){
      c.save();c.scale(W/1672,H/941);c.clip(throat);
      c.drawImage(plate('engine'),1331,0,341,319,615,191,850,762);
      const room=c.createLinearGradient(0,241,40,740);
      room.addColorStop(0,'#17121744');room.addColorStop(.44,'#1712136a');room.addColorStop(1,'#05040afb');
      c.fillStyle=room;c.fillRect(615,200,850,670);
      for(let i=0;i<8;i++){
        mist(ash,771+i*77,536-75*sin(i+t*.43),320,.4,i+t*.2);
      }
      c.lineWidth=48;c.strokeStyle='#09070acb';c.stroke(throat);
      c.save();c.translate(988,617);c.transform(.96,-.09,-.11,1,0,0);
      for(let layer=0;layer<2;layer++){
        for(let j=0;j<8;j++){
          const a=t+j*PI/4;
          c.save();c.translate(layer?0:19,layer?0:13);c.rotate(a);
          if(!layer){
            c.fillStyle='#100c0c';c.fill(iron);
            c.restore();continue;
          }
          c.clip(iron);
          const gleam=.5+.5*cos(a+2.38);
          const rim=c.createLinearGradient(0,-40,0,37);
          rim.addColorStop(0,'#17131a');rim.addColorStop(.28,'#473121');
          rim.addColorStop(.52,'#281d19');rim.addColorStop(1,'#0d0a0d');
          c.fillStyle=rim;c.fillRect(58,-70,442,140);
          // Draw worn iron from the edge of the casting into the spoke face.
          c.globalAlpha=.36+.22*gleam;
          c.drawImage(plate('engine'),753,764,205,59,64,-47,422,94);
          c.globalAlpha=.39+.47*gleam;
          c.lineWidth=2.3;c.strokeStyle=cos(a+.9)>0?'#ae7547':'#617489';c.stroke(iron);
          c.restore();
        }
      }
      c.restore();
      c.lineWidth=42;c.strokeStyle='#090709af';c.stroke(throat);
      light(794,388,272,'#d98d3f',.12+.055*sin(t*8));
      c.save();c.clip(bearing);c.drawImage(plate('engine'),0,0);c.restore();
      c.restore();
    }
    function factory(t) {
      const u=t-24.5;
      camera('engine',504+38*step(0,4,u),289+sin(u*11)*movement,1.11+.10*step(0,4,u));
      flywheel(.18+u*(reduced?.26:1.73));
      for(let i=0;i<26;i++){
        const q=frac(u*.5+seed(i)), d=55+260*q;
        mist(steam,206+q*260+sin(i*3+u)*49,341-q*322,d,(1-q)*.55,u*.5+i);
      }
      c.restore();
      dust(t,84);
      wash('#08060b',1-step(24.5,25.29,t));
    }
    function pockets(t){
      const q=step(28.65,32.65,t);
      camera('pockets',502+11*q,295+21*q,1.086+.14*q,.012*sin(t*2));
      c.restore();dust(t,25);
      wash('#100f16',.25*(1-q));
    }
    const seal=surface(288,128,g=>{
      g.save();g.translate(144,64);g.scale(2,2);
      g.strokeStyle=g.fillStyle='#992316e8';g.lineWidth=3;g.strokeRect(-61,-22,122,44);
      g.font='bold 25px KaiTi, STKaiti, serif';g.textAlign='center';g.fillText('临时工',0,8);
      g.globalCompositeOperation='destination-out';
      for(let i=0;i<1900;i++){
        g.fillStyle=i%3?'#0007':'#000a';
        g.fillRect(seed(97*i)*126-63,seed(9*i+19)*48-24,.3+seed(71+i)*1.85,.3+seed(840+i)*.89);
      }
      g.restore();
    });
    function stamp(t){
      const down=step(37.76,38.2,t),lift=step(38.32,38.83,t);
      if(!down)return;
      c.save();c.translate(141,84);c.rotate(-.132);
      if(t>=38.2)c.drawImage(seal,-72,-32,144,64);
      if(lift<1){
        const h=1-down+lift;
        c.translate(498*h,-157*h);c.rotate(.45*h);c.scale(1+.46*h,1+.46*h);
        c.shadowColor='#23100fb5';c.shadowOffsetX=-6-h*52;c.shadowOffsetY=6+h*30;c.shadowBlur=6+31*h;
        const timber=c.createLinearGradient(0,-61,0,21);
        ['#211311','#874b2d','#ad7044','#62321c','#482516','#29140f'].forEach((color,i)=>timber.addColorStop(i/5,color));
        c.fillStyle='#5c1610';c.fillRect(-66,-28,132,57);
        c.shadowColor='transparent';c.fillStyle=timber;c.fillRect(-68,-53,136,76);
        c.strokeStyle='#e3a6587d';c.lineWidth=1.7;c.strokeRect(-67,-52,134,48);
        for(let i=0;i<34;i++){
          c.fillStyle=i%3?'#e9b7872a':'#2011083b';
          c.fillRect(-68+seed(i+8)*65,-53+74*seed(i+49),13+seed(122+i)*53,.5+seed(i));
        }
        const grip=c.createLinearGradient(-25,0,25,0);
        ['#180e0b','#7c4226','#a26f46','#3e1b0f','#150f0f'].forEach((color,i)=>grip.addColorStop(i/4,color));
        c.fillStyle=grip;
        c.fill(new Path2D('M-23 -24 Q-24 -31 -12 -44 Q-9 -65 -21 -78 C-52 -124 52 -124 21 -78 Q9 -65 12 -44 Q24 -31 23 -24 Q3 -14 -23 -24Z'));
        c.strokeStyle='#e3a85b99';c.lineWidth=2.4;
        c.stroke(new Path2D('M-18 -101Q-10 -110 4 -107 M-17 -37Q0 -30 17 -37'));
      }
      c.restore();
    }
    function contract(t) {
      const slide=step(32.76,33.53,t), signed=step(36.1,37.4,t);
      const slam=t>=38.2?exp(-(t-38.2)*11):0;
      camera('papers',501,282+step(32.65,35,t)*16,1.026+.074*slide);
      c.restore();
      c.save();c.globalAlpha=slide;
      c.translate(498,314-96*(1-slide)+slam*4);
      c.rotate(-.045+.02*(1-slide));
      c.shadowColor='#040205a0';c.shadowBlur=18;c.shadowOffsetY=11;
      c.drawImage(page,-249,-155,498,310);
      c.shadowBlur=c.shadowOffsetY=0;
      const u=step(35.57,36.1,t), lift=step(37.4,37.98,t);
      const signature=new Path2D('M-66 74 Q-70 60 -87 76 Q-99 86 -77 84 Q-98 88 -92 99 Q-83 107 -53 83 L-59 99 Q-40 69 -47 96 Q-28 70 -34 92 Q-36 100 -19 83 Q-29 108 -5 81 Q8 52 -3 68 Q-19 104 10 91 Q25 79 9 85 Q-1 106 30 90 M-79 69 l9 -7 M-19 79 l2 -2 M-82 106 Q-30 96 37 105');
      const penX=-90+129*signed;
      if(signed>0){
        c.save();c.beginPath();c.rect(-104,54,143*signed,58);c.clip();
        c.strokeStyle='#292530';c.lineWidth=1.85;c.stroke(signature);c.restore();
      }
      stamp(t);
      if(t>35.57&&t<37.98)hand('pen',penX+(1-u+lift)*354,88-8*sin(signed*30)+(1-u+lift)*256,424,.055*sin(t*11));
      c.restore();
      wash('#0c0712',step(39.25,39.95,t));
    }
    const lines=[
      [1.18,4.94,'那年夏天，我还住在河湾的别墅里。'],
      [15.22,18.36,'我没能带走那幅画。'],
      [25.54,28.58,'半年后，第四织厂。'],
      [29.08,32.46,'最后一枚钱，也换了面包。'],
      [33.17,35.89,'「不入名册。每天十二小时。」'],
      [36.04,38.76,'「做一件，给三枚。慢了就扣。」']
    ];
    return function draw(t){
      c.save();c.scale(c.canvas.width/W,c.canvas.height/H);
      wash('#08060b');
      if(t<7.42)painting(t);
      else if(t<14)city(t);
      else if(t<24.5)flight(t);
      else if(t<28.65)factory(t);
      else if(t<32.65)pockets(t);
      else contract(t);
      wash(shade);
      const line=lines.find(([from,to])=>t>=from&&t<to);
      if(line){
        c.globalAlpha=step(line[0],line[0]+.23,t)*(1-step(line[1]-.24,line[1],t));
        wash(dark);
        c.fillStyle='#fff2d6';c.shadowColor='#080509';c.shadowBlur=7;
        c.textAlign='center';c.font='20px KaiTi, STKaiti, SimSun, serif';c.fillText(line[2],W/2,523);
      }
      c.restore();
    };
  }
  window.WEAVER_INTRO={
    assets:['atelier','city','flight','debris','brush','engine','pockets','papers','pen'].map(key=>'intro-'+key),
    duration:40,create:createPrologue
  };
})();
