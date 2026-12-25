(() => {
  'use strict';
  const W=1672,H=941,heDuration=14.5,beDuration=12.8;
  const {sin,cos,min,max,PI,sqrt}=Math;
  const clamp=v=>min(1,max(0,v));
  const mix=(x,y,v)=>x+(y-x)*v;
  const ramp=(t,a,b)=>clamp((t-a)/(b-a));
  const smooth=(t,a=0,b=1)=>{const u=ramp(t,a,b);return u*u*(3-2*u);};
  const blink=(t,a,b,c)=>smooth(t,a,b)*(1-smooth(t,b,c));
  const seed=i=>{const p=sin(13.25+i*7.131)*2856.3;return p-Math.floor(p);};
  window.finaleAssets=['field','finale-book','finale-hand'];
  window.createFinale=function createFinale(c,art){
    const hand=art['finale-hand'],book=art['finale-book'];
    const people=window.createActors(c,art);
    const paperLayer=document.createElement('canvas');
    paperLayer.width=W;paperLayer.height=H;
    const paper=paperLayer.getContext('2d');
    const clipPath=d=>c.clip(new Path2D(d));
    function wash(color,a=1){
      c.save();c.globalAlpha*=clamp(a);c.fillStyle=color;c.fillRect(-2*W,-2*H,5*W,5*H);c.restore();
    }
    function at(x,y,s=1,angle=0,px=0,py=0){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.translate(-px,-py);
    }
    function fill(path,color){c.fillStyle=color;c.fill(typeof path==='string'?new Path2D(path):path);}
    function line(path,color,width=1){
      c.strokeStyle=color;c.lineWidth=width;c.stroke(typeof path==='string'?new Path2D(path):path);
    }
    function ellipse(x,y,rx,ry,color,tilt=0){
      c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,2*PI);c.fillStyle=color;c.fill();
    }
    function bloom(x,y,r,color,a){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(a);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(.3,color+'73');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
    }
    function motes(t,n,warm=true){
      c.save();c.globalCompositeOperation='lighter';
      for(let i=0;i<n;i++){
        const p=seed(i+109),u=seed(i*3+12),x=(p*W+140+(.2+u)*t*(warm?49:11))%(W+280)-140+12*cos(i*2+t*.65);
        const y=(seed(i+404)*(H+200)+3*(H+200)-t*(warm?19:8)*(u+.45))%(H+200)-100+16*sin(i+t);
        c.globalAlpha=(.13+.14*u)*(.8+.2*cos(i*2+t*2));
        ellipse(x,y,1.5+u*4,.8+u*1.2,warm?'#ffd584':'#c3e2ff',i+t*1.8);
      }
      c.restore();
    }
    // The third stitch crosses the seam at an angle. The cut from the
    // boy's wrist to the worker's hand keeps it in the same place.
    function stitches(x,y,angle,size,shine){
      at(x,y,size,angle);
      for(let i=-1;i<=1;i++){
        const k=12*i;
        const segment='M'+k+' -8 q'+(i>0?3:-2)+' 7 '+(i>0?6:1)+' 16';
        ellipse(k,-8,2.8,2.3,'#1a1228');
        ellipse(k+(i>0?6:1),8,2.8,1.8,'#1a1228');
        line(segment,'#38141b',5.8);line(segment,'#e54725',3.8);
        c.save();c.translate(-1,0);line(segment,'#ffb879',1);c.restore();
        if(shine>0)bloom(k,0,25,'#ff6317',shine*.48);
      }
      c.restore();
    }
    function flock(x,y,t,n,size){
      for(let i=0;i<n;i++){
        const p=seed(i+77),u=t*(.95+p*.15);
        const fl=sin(u*(5+p)+i*2.57);
        at(x-u*285+i*70,y+sin(i*4.1)*58-37*u+15*sin(u*3+i),size*(.7+.6*p),sin(t*.84+i)*.25);
        const wing=fl*14;
        fill('M0 0 Q-7 '+(wing*.86-5)+' -26 '+(wing-1)+' Q-8 '+(wing*.55+2)+' -4 3 L0 4 Q8 '+(wing*.33)+' 24 '+wing+' Q12 '+(wing*.8-5)+' 0 0','#272138df');
        c.restore();
      }
    }
    function wheat(t,top,density,dx){
      for(let i=0;i<density;i++){
        const p=seed(146+i),x=seed(i*13+17)*(W+250)-150+dx*(.5+p),wind=sin(t*2.85+x*.009)+.42*sin(t*3.2+x*.028);
        const y=top+40*seed(i+41)+97*sin(.002*x+.7)+p*86;
        const u=84+wind*38, v=57+18*wind;
        line('M'+x+' 1040 Q'+(x+20)+' '+(y+82)+' '+(x+u)+' '+y,i%4?'#8e531ab6':'#fee095',2.3+p);
        at(x+u,y,.64+.58*p,.9+.23*wind);
        line('M0 0 L0 -63','#f0bb57',1.8);
        for(let j=0;j<14;j++){
          const s=j%2===0?1:-1;
          ellipse(4*s,-j*4-4,3.2,9,j%3?'#d7973ee6':'#ffdb80',s*.58);
          line('M'+4*s+' '+(-j*4-5)+' l'+s*9+' '+(-10-v*.18),'#ffe59caa',.92);
        }
        c.restore();
      }
    }
    function thread(points,w=4,alpha=1){
      c.save();c.globalAlpha*=clamp(alpha);
      line(points,'#4e172275',w+3);
      line(points,'#ca3219',w);
      c.translate(0,-1);line(points,'#ff996a',w*.28);c.restore();
    }

    // A continuous ink line, sampled once by distance. The hand and the
    // edge of the stroke are driven by the very same pen position.
    function route(a,b,d){
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d',d);
      const length=path.getTotalLength(),n=Math.ceil(length/3),points=[];
      for(let i=0;i<=n;i++)points.push(path.getPointAtLength(i/n*length));
      return {a,b,n,points};
    }
    const traces=[
      route(7,8.05,'M837 541 C1020 491 1331 484 1550 522'),
      route(8.16,9.14,'M1538 638 C1525 481 1270 490 1257 656 L1202 660'),
      route(9.21,10.38,'M1202 660 C1191 493 888 497 879 663 L830 665'),
    ];
    function nib(t){
      let prev={x:1230,y:1062};
      let time=6.26;
      for(const p of traces){
        if(t<p.a){
          const u=smooth(t,time,p.a);
          return {x:mix(prev.x,p.points[0].x,u),y:mix(prev.y,p.points[0].y,u)-47*sin(PI*u),lift:sin(PI*u)};
        }
        const k=Math.round(smooth(t,p.a,p.b)*p.n),d=new Path2D();
        d.moveTo(p.points[0].x,p.points[0].y);
        for(let i=1;i<=k;i++){
          const q=p.points[i];
          d.lineTo(q.x+1.4*(seed(i)-.5),q.y+1.7*(seed(i+69)-.5));
        }
        line(d,'#302b36d9',5.1);
        c.save();c.translate(1,5);line(d,'#3b354695',1.3);c.restore();
        prev=p.points[k];time=p.b;
        if(t<=p.b){
          const end=p.points[min(p.n,k+4)],begin=p.points[max(0,k-4)];
          return {x:prev.x,y:prev.y,bend:(end.y-begin.y)/14};
        }
      }
      const u=smooth(t,time,11.06);
      return {x:prev.x+975*u,y:prev.y+396*u-92*sin(PI*u),lift:u};
    }
    // The corner catches the breeze as the camera pulls back from the cuff.
    // Fold about a moving diagonal, exposing the back of the same sheet.
    function leaf(t){
      const lift=blink(t,5.95,6.49,6.94);
      if(lift<=.01)return;
      const l=116*lift+243*lift*lift,h=229*lift;
      at(1626,97,1,.04);
      const folded=new Path2D('M'+(-l)+' 0 Q'+(-l*.22)+' '+(h*.21)+' 0 '+h+
        ' Q'+(-l*.4)+' '+(h*.69)+' '+(-l*.74)+' '+(h*.85)+' Q'+(-l*.68)+' '+(h*.44)+' '+(-l)+' 0 Z');
      const shadow=c.createRadialGradient(-l*.45,h*.54,0,-l*.45,h*.54,l*.7);
      shadow.addColorStop(0,'#5e28087e');shadow.addColorStop(1,'#79402100');
      c.fillStyle=shadow;c.fillRect(-1.2*l,0,1.2*l,h*1.62);
      c.save();c.clip(folded);
      c.drawImage(book,831,146,480,317,-l,0,l,h);
      const fold=c.createLinearGradient(-l*.16,h*.11,-l*.71,h*.87);
      fold.addColorStop(0,'#6e3019b3');fold.addColorStop(.48,'#fff4bb99');fold.addColorStop(.95,'#ffe9a32b');
      c.fillStyle=fold;c.fillRect(-l,0,l,h);
      c.restore();line(folded,'#fff0c4bb',2.2);
      c.restore();
    }
    function colour(t,scale){
      if(t<9.45)return;
      const flow=smooth(t,9.45,11.77);
      // Overlapping washes leave a soft, broken edge on the paper. Retain
      // the paper grain where the pigment first wicks through the fibres.
      paper.save();paper.clearRect(0,0,W,H);
      for(let i=0;i<46;i++){
        const u=seed(i+762),a=i*2.4;
        const spread=min(1,flow*1.35)*(225+67*u);
        const x=1188+cos(a)*spread,y=499+sin(a)*spread*.87;
        const r=(i?113+68*seed(476+i):368)*smooth(flow,i?.1+.38*u:0,1);
        if(r<1)continue;
        const wx=i?x:1188,wy=i?y:509;
        const g=paper.createRadialGradient(wx,wy,0,wx,wy,r);
        g.addColorStop(0,'#fff');g.addColorStop(.66,'#fff9');g.addColorStop(.85,'#fff4');g.addColorStop(1,'#fff0');
        paper.fillStyle=g;paper.fillRect(wx-r,wy-r,r*2,r*2);
      }
      paper.globalCompositeOperation='source-in';paper.drawImage(art.vale,451,0,784,820,792,122,799,746);
      paper.restore();
      c.save();c.globalAlpha=.69+.29*scale;c.drawImage(paperLayer,0,0);c.restore();
    }
    function hatching(t){
      const detail=smooth(t,10.05,11.21);
      c.save();c.globalAlpha=.7-.7*detail;
      for(let i=0;i<43;i++){
        const x=846+seed(i+1)*680,y=673+seed(245+i)*94;
        const spread=126*seed(i+27)*(1-Math.abs(x-1180)/398);
        line('M'+x+' '+y+' q'+spread*.5+' -4 '+spread+' 0','#56463992',seed(70+i)*2+.6);
      }
      // The tree lines terminate on the two riverbanks.
      for(let i=0;i<12;i++){
        const x=i<7?818+i*17:1498+(i-7)*17;
        const y=i<7?542-(x-818)*.22:519+(x-1498)*.16;
        const h=28+seed(444+i)*85;
        at(x,y,.91,.1*seed(i+274)-.05);
        line('M0 4 Q1 -14 -1 '+(-h),'#493325ae',1.6);
        for(let j=0;j<32;j++){
          const len=(.51+seed(i*90+j+2))*(j+6)*.44,dy=-h+j*h/39;
          const dx=(j%2?-1:1)*len;
          line('M0 '+dy+' q'+dx*.5+' 7 '+dx+' '+(5+len*.8),'#56483ea8',.9+1.64*seed(j+i));
        }
        c.restore();
      }
      line('M808 543q40 -5 113 -22m-105 28l54 -9 M1488 511l93 25 M824 672q32 4 72 -5 M1510 644l63 -4','#40313bbd',2.3);
      c.restore();
      if(!detail)return;
      const d='M837 541 C1020 491 1331 484 1550 522 L1538 638 C1525 481 1270 490 1257 656 L1202 660 C1191 493 888 497 879 663 L830 665Z';
      c.save();c.globalAlpha=detail;clipPath(d);
      const soot=c.createLinearGradient(0,487,0,672);
      soot.addColorStop(0,'#161f39ec');soot.addColorStop(.57,'#344156ed');soot.addColorStop(1,'#393340ac');
      fill(d,soot);
      for(let j=0;j<15;j++)for(let i=0;i<24;i++){
        const x=806+i*34+(j%2)*15+seed(19*i+j)*3,y=479+j*13+2*seed(i+j*6);
        line('M'+x+' '+y+' v12l34 -1',j%3?'#f5cf913f':'#ce995d46',1);
        if((j+i)%4===0)line('M'+(x+1)+' '+(y+8)+'l28 -2','#fcce8424',6);
      }
      // Radial arch stones echo the viaduct from the river level.
      for(const arch of traces.slice(1)){
        for(let j=2;j<arch.n-19;j+=6){
          const a=arch.points[j-2],b=arch.points[j+2],pt=arch.points[j];
          const angle=Math.atan2(b.y-a.y,b.x-a.x);
          at(pt.x,pt.y,1,angle);
          fill('M-9 -3 L-10 16 L11 16 L8 -3Z',j%4?'#544852':'#514953');
          line('M-9 -3 L-10 16 L11 16 M-4 2 L8 2','#e3b67699',1.5);c.restore();
        }
      }
      c.restore();
      c.save();c.globalAlpha=detail;
      line('M837 541 C1020 491 1331 484 1550 522','#2f2936',9);
      line('M837 540 C1020 490 1331 483 1550 521','#ffd683',3.3);
      c.restore();
    }
    function pair(t){
      if(t<10.46)return;
      const start=10.46,walk=smooth(t,start,12.87),x=870+369*walk;
      // Reuse the actual deck stroke so both sets of feet follow its arch.
      const footing=px=>{
        const p=traces[0].points;
        const i=p.findIndex(q=>q.x>=px);
        if(i<=0)return p[0].y-1;
        return mix(p[i-1].y,p[i].y,(px-p[i-1].x)/(p[i].x-p[i-1].x))-1;
      };
      const y=footing(x);
      const threadPath=new Path2D();threadPath.moveTo(707,841);
      threadPath.bezierCurveTo(870,713,804,466,x-150,y-21+9*sin(t*6));
      threadPath.quadraticCurveTo(x-82,y-8,x-10,y-55);
      thread(threadPath,3.7,smooth(t,start,11.22));
      c.save();c.globalAlpha*=smooth(t,start,11.17);
      const state={stage:'chase',holding:true,gateLift:1,beamLift:1,childState:'held',facing:1,childFacing:1,moving:t<12.76,
        childMoving:t<12.76,x,y,childX:x-42,childY:footing(x-42),vy:0,grounded:true,childGrounded:true,
        landTime:-Infinity,jumpTime:-Infinity};
      people.draw(state,t*1000);
      c.restore();
    }
    function sketch(t){
      const reveal=smooth(t,5.03,6.87);
      const press=smooth(t,11.56,14.5);
      const zoom=mix(2.69,1.05,reveal)+press*1.35;
      const aim=mix(409,845,reveal)+press*343;
      at(836+2*sin(2*t),469+3*cos(1.42*t),zoom,.005*sin(t*1.6),aim,mix(656,469,reveal)-press*59);
      c.drawImage(book,0,0);
      const g=smooth(t,5.21,5.7)*(1-smooth(t,5.94,6.81));
      stitches(332,705,-.91,2.12,g);
      bloom(337,708,121,'#ff7324',g*.32);
      leaf(t);colour(t,press);hatching(t);
      const pt=nib(t);
      pair(t);
      if(t>11.4){
        c.save();c.globalAlpha*=smooth(t,11.41,12.28);
        flock(1312,316,(t-11.4)*.29,4,.42);c.restore();
      }
      if(t>6.22&&t<11.05){
        const lift=pt.lift||0;
        ellipse(pt.x+17+17*lift,pt.y+9+10*lift,26,3,'#48291c2c',.29);
        at(pt.x,pt.y,.76+.022*sin(t*3),-.07+.07*sin(t*3.3)+.065*(pt.bend||0),165,119);
        c.shadowColor='#48291c7e';c.shadowOffsetX=6+11*lift;c.shadowOffsetY=12+15*lift;c.shadowBlur=12+12*lift;
        c.drawImage(art['intro-pen'],0,0);c.restore();
      }
      c.restore();
      const air=smooth(t,12.21,13.9);
      if(air){
        c.save();c.globalAlpha=air;wheat(t,909-173*air,67,-125*air);c.restore();
      }
      bloom(1430-392*press,110+74*press,573,'#ffb946',.12+.13*press);
      motes(t,90);
    }
    function light(t){
      if(t<1.32){
        const u=smooth(t,0,1.48);
        const z=1.67+2.71*u;
        at(W*.52,H*.58+7*sin(t*8),z,0,W*(.52+u*.048),H*(.58-.163*u));
        c.drawImage(art.aisle,0,0);
        c.restore();motes(t,86);
        bloom(993-u*71,274+u*70,461+u*1260,'#ffbc75',.12+1.48*u);
      }else if(t<3.55){
        const u=smooth(t,1.25,3.7);
        at(836,470,1.27-u*.18,.009*sin(2*t),790+u*115,546-u*99);
        c.drawImage(art.field,0,0);
        flock(1305,277,t-1.25,9,1.04);
        c.restore();
        wheat(t,734-52*(1-u),146,77-102*u);
        bloom(1323-u*302,115,650,'#ffe294',.35+.11*cos(t));
        motes(t,120);
        const reach=smooth(t,2.56,3.66);
        if(reach){
          const x=1909-reach*1490, y=866-reach*516;
          thread('M1720 831 Q1394 963 1300 '+(y+240)+' C1252 '+y+' 836 '+(y-160)+' '+x+' '+y,6,reach);
          bloom(x,y,96,'#ff9b3d',.9);
        }
      }else if(t<5.17){
        const u=smooth(t,3.68,5.39),z=1.2+1.58*u;
        at(836,470,z,-.034*u,948+287*u,410+225*u);
        c.drawImage(art.handhold,0,0);c.restore();
        bloom(997,139,430,'#ffbd6a',.17+.15*cos(t*4));motes(t,110);
      }else sketch(t);
      if(t<1.98)wash('#fff0c6',blink(t,.74,1.31,1.98));
      if(t>=3.2&&t<4)wash('#ffcc85',.31*blink(t,3.21,3.55,3.89));
      if(t>=5&&t<5.5)wash('#ffca7f',.18*blink(t,5,5.17,5.46));
    }

    function touch(x,y,tilt,scale,alpha,stitchGlow){
      at(x,y,scale,tilt,60,189);
      c.globalAlpha*=alpha;
      c.drawImage(hand,0,0,W,650,0,0,W,650);
      stitches(1132,308,1.4,2.48,stitchGlow);
      c.restore();
    }
    function prick(t){
      const push=smooth(t,0,.62),jolt=smooth(t,.62,.8),settle=smooth(t,.94,1.68);
      const pan=smooth(t,1.37,3.84),recoil=(1-smooth(t,.65,1.04))*jolt;
      // Keep the contact under the receding river scene on either ending.
      at(836+recoil*6,470-recoil*8,1+pan*.65,-.033*pan,836-pan*83,470+pan*151);
      at(836,470,2.09,0,834,630);
      c.drawImage(art.workshop,0,0);
      c.restore();wash('#152338',.45+pan*.15);
      const sx=758-1240*(1-push)-545*smooth(t,.625,1.48);
      const sy=560+20*(1-push)+122*jolt;
      at(sx,sy,.59,-.043+.13*jolt,1629,749);
      c.shadowColor='#140e16bc';c.shadowOffsetX=5;c.shadowOffsetY=13;c.shadowBlur=18;
      c.drawImage(hand,0,655,W,286,0,655,W,286);c.restore();
      const lift=smooth(t,1.6,2.86);
      const x=758+158*(1-push)+285*jolt-253*settle+981*lift;
      const y=560-86*(1-push)-151*jolt+89*settle+419*lift;
      const tilt=mix(-.15,.03,push)+.25*jolt-.2*settle-.14*lift;
      touch(x,y,tilt,.79+.09*settle,1,.38*recoil);
      bloom(758,560,130,'#ffb35e',blink(t,.618,.65,.894)*.42);
      // A single pulled fibre catches on the fingertip and slips off.
      if(t>.62){
        const loose=smooth(t,1.04,1.86);
        const tail=new Path2D();
        tail.moveTo(sx-489,sy+32);
        tail.bezierCurveTo(452,669,635,697,mix(x,763,loose),mix(y,634,loose));
        thread(tail,3.1,smooth(t,.62,.8));
      }
      if(t>1.55){
        const recall=smooth(t,1.55,2.63);
        const drain=smooth(t,2.67,3.95);
        const radius=9+440*recall;
        const woven=new Path2D();
        for(let i=0;i<261;i++){
          const x=275+i*3.75;
          const depth=sqrt(max(0,radius*radius-(x-754)**2))*.5;
          if(!depth)continue;
          const top=637-depth*(.82+.22*seed(i+50));
          const bottom=min(637+depth*(.81+.26*seed(i+105)),374+(1-drain)*(479+263*seed(631+i)));
          if(bottom>top)woven.rect(x,top,3.45,bottom-top);
        }
        c.save();c.clip(woven);c.globalAlpha=.78*recall;
        c.drawImage(art.handhold,209,2,1460,816,279,376,954,520);
        c.fillStyle='#2c27313b';
        for(let i=0;i<134;i++)c.fillRect(275,376+i*4,968,.7);
        c.globalCompositeOperation='saturation';
        c.globalAlpha=.89*drain;c.fillStyle='#86878a';c.fillRect(275,376,968,520);
        c.restore();
        const end=new Path2D();
        end.moveTo(763,634);
        end.bezierCurveTo(828,558+123*drain,987,725-53*drain,1332,635);
        thread(end,2.8,smooth(t,1.74,2.52));
      }
      c.restore();
      motes(t,32,false);
    }

    // Paint the still workshop once. The distant glass stays out of focus as
    // the camera travels from the spool to the folded scrap beside it.
    let loom;
    function nightLoom(){
      if(loom)return loom;
      loom=document.createElement('canvas');loom.width=W;loom.height=H;
      const g=loom.getContext('2d');
      g.drawImage(art.workshop,0,0,W,H);
      g.save();
      g.filter='blur(4px)';
      g.drawImage(art.workshop,0,0,W,H);g.restore();
      const cool=g.createLinearGradient(0,0,0,530);
      cool.addColorStop(0,'#12192d33');cool.addColorStop(1,'#0a19316f');
      g.fillStyle=cool;g.fillRect(0,0,W,535);
      g.drawImage(art.workshop,0,634,W,307,0,533,W,408);
      const shade=g.createLinearGradient(0,530,0,944);
      shade.addColorStop(0,'#13182eeb');shade.addColorStop(.31,'#202b455d');
      shade.addColorStop(.79,'#191429b8');shade.addColorStop(1,'#10121e');
      g.fillStyle=shade;g.fillRect(0,530,W,415);
      const pool=g.createRadialGradient(1022,629,18,1020,629,325);
      pool.addColorStop(0,'#ffd1977c');pool.addColorStop(1,'#fe994900');
      g.save();g.translate(0,348);g.scale(1,.45);
      g.fillStyle=pool;g.fillRect(680,400,680,541);g.restore();
      return loom;
    }

    // All facets use the blank page of the same sketchbook as the bridge.
    // A child's little drawing spans the front crease.
    function facet(d,from,to){
      const p=new Path2D(d);
      c.save();c.clip(p);
      c.drawImage(book,833,142,698,647,-248,-312,508,352);
      const shade=c.createLinearGradient(-167,-140,119,36);
      shade.addColorStop(0,from);shade.addColorStop(1,to);
      c.fillStyle=shade;c.fillRect(-262,-322,544,392);
      c.restore();
      line(p,'#683d304d',1.4);
    }
    function sketchOnHull(){
      at(50,-53,.8,-.133);
      c.save();c.globalAlpha*=.83;
      const pencil=(d,color,w)=>{
        line(d,color,w);
        c.save();c.translate(1.8,.7);line(d,color+'85',.84);c.restore();
      };
      // The two walkers from the other ending, hand in hand in blue crayon.
      const blue='#373c54';
      pencil('M-31 20L-23 -1L-19 20 M-24 1L-27 -23L-45 -13 M-27 -23L-12 -12L-2 -14',blue,2.7);
      pencil('M-21 -37Q-8 -17 -28 -24Q-40 -30 -33 -38Q-26 -43 -21 -37 M-37 -37L-14 -39L-31 -43Z',blue,2.3);
      pencil('M-3 -14L8 -7L18 -19 M8 -7L7 7L-2 20 M7 7L16 18 M8 -11Q-2 -15 2 -21Q14 -29 15 -18Q18 -11 8 -11',blue,2.6);
      pencil('M-56 23Q-26 18 18 23L49 20M-48 26L-9 25M24 26L37 25','#786341',1.6);
      pencil('M48 4L42 -16 M30 -4L46 -7L56 -12 M50 9L51 13 M28 10L32 13','#b06c2a',1.8);
      pencil('M43 -19Q29 -13 33 -24Q41 -29 42 -20Q37 -32 46 -32Q51 -29 45 -21Q58 -34 56 -23Q54 -18 43 -19','#ba3d2c',2.8);
      c.restore();c.restore();
    }
    function skiff(t,rest){
      const sway=sin(2.1*t)*(1-rest);
      const tilt=.019*sway+.02*(1-rest);
      at(1058+8*sway,622,.94,tilt);
      c.save();c.scale(1,.125);
      const shade=c.createRadialGradient(4,43,30,4,43,212);
      shade.addColorStop(0,'#1a0c1ccc');shade.addColorStop(.52,'#2b112083');shade.addColorStop(1,'#210f2100');
      ellipse(4,43,212,212,shade);
      c.restore();
      line('M-115 3L126 -2','#28132792',3.8);
      c.save();c.scale(1,1+(.015+.043*sway)*(1-rest));
      // Far gunwale, dark interior, double peak and overlapping bow.
      facet('M-233 -105L-56 -154L85 -142L231 -126L84 -32L-119 -25Z','#f4cc7c8a','#8a5743dc');
      facet('M-231 -103L-64 -132L103 -124L230 -126L96 -31L-134 -17Z','#975936db','#331b30ee');
      const peak=3.1*sway;
      const mast='M-141 -44L'+(-18+peak)+' -241L129 -50Z';
      facet(mast,'#fffac0c5','#b8704397');
      facet('M'+(-18+peak)+' -241L-3 -48L129 -50Z','#f6ce7ba1','#a4512b99');
      facet('M'+(-18+peak)+' -241L17 -89L117 -54L-4 -46Z','#f5b6624a','#6d342d8a');
      line('M-141 -44L'+(-18+peak)+' -241L126 -51','#fff0b5c8',2.1);
      line('M'+(-18+peak)+' -241L-4 -50','#fff9c9bd',1.9);
      facet('M-233 -105L-24 -66L231 -126L133 -4L-118 2Z','#fff8b991','#dda85f74');
      facet('M-233 -105L-24 -66L-118 2Z','#d6a25b7a','#6e3a3783');
      facet('M-24 -66L-118 2L131 -4Z','#f3c27829','#9751303f');
      facet('M231 -126L133 -4L169 -71Z','#fcdf9a73','#90512e4f');
      line('M-233 -105L-24 -66L231 -126','#fff7c6',3.5);
      line('M-116 0L-24 -65L131 -5','#fff2b9b3',1.4);
      line('M-224 -99L-25 -61L208 -116','#9c632934',1.2);
      sketchOnHull();
      stitches(-141,-55,.25,.81,.24);
      c.restore();c.restore();
    }

    function looseEnd(t,rest,sx,sy){
      const drop=smooth(t,6.6,8.64);
      const curl=smooth(t,7.38,9.38);
      const tremble=sin(t*11)*blink(t,6.6,7.31,9.91);
      const tail=new Path2D();
      tail.moveTo(sx-10,sy+4);
      tail.bezierCurveTo(sx+175,sy-23+128*drop,517,555+159*drop+4*tremble,633,554+118*drop);
      tail.bezierCurveTo(757+57*curl,549+49*drop,763-232*curl,540+32*drop,927+7*sin(2.1*t)*(1-rest),571);
      at(1,4);line(tail,'#37122354',5.5);c.restore();
      thread(tail,4.8);
    }
    function stillness(t){
      const travel=smooth(t,4.55,10.55);
      const rest=smooth(t,8.41,11.8);
      const z=mix(1.85,1.041,travel);
      const coast=1-smooth(t,4.27,6.28);
      at(836,470,z,0,mix(485,856,travel),mix(646,479,travel));
      c.drawImage(nightLoom(),0,0);
      // One last half pass settles into the woven cotton.
      const x=312+114*coast*coast+3*coast*sin(t*17),y=599+31*coast;
      at(x,y,.33,-.05+.06*coast,834,790);
      c.shadowColor='#100d1bc2';c.shadowOffsetY=8;c.shadowBlur=12;
      c.drawImage(hand,0,655,W,286,0,655,W,286);
      c.restore();
      bloom(909,129,320,'#ffac40',.14+.08*travel);
      bloom(1622,222,41,'#ff8b42',.43*travel);
      bloom(1505,143,290,'#7397d8',.085*travel);
      skiff(t,rest);
      looseEnd(t,rest,x,y);
      c.restore();
      motes(t,42);
      wash('#11182c',.12*(1-travel));
    }
    function night(t){
      if(t<4.05)prick(t);else stillness(t);
      // One long fade as consciousness drifts, followed by the quiet loom.
      wash('#0c1321',blink(t,3.13,4.05,5.43));
    }
    function draw(kind,seconds){
      const he=kind==='he',t=min(he?heDuration:beDuration,max(0,seconds));
      c.save();c.scale(c.canvas.width/W,c.canvas.height/H);
      c.lineCap=c.lineJoin='round';
      wash('#0b101b');
      if(he)light(t);else night(t);
      const g=c.createRadialGradient(821,445,248,821,445,1012);
      g.addColorStop(0,'#0b081200');g.addColorStop(.64,he?'#10092108':'#08081043');
      g.addColorStop(1,he?'#120c2166':'#070912c9');
      wash(g);
      c.restore();
    }
    return {draw,heDuration,beDuration};
  };
})();
