(() => {
  'use strict';
  const {abs,sin,cos,min,max,PI}=Math;
  const clamp=v=>max(0,min(1,v));
  const ease=v=>clamp(v)**2*(3-2*clamp(v));
  const mix=(a,b,v)=>a+(b-a)*v;
  const hash=i=>{const x=sin(i*781.3)*1874;return x-Math.floor(x)};
  // Preserve the two brass end plates. The flax between them can extend
  // across the full width of the scene without stretching the hardware.
  window.makeWeft=function(c,art){
    const width=c.canvas.width;
    const wood=document.createElement('canvas');
    wood.width=width;wood.height=215;
    const ctx=wood.getContext('2d'),rail=art['loom-bed'];
    ctx.drawImage(rail,0,140,159,480,-6,0,91,219);
    ctx.drawImage(rail,157,140,1809,480,84,0,width-168,219);
    ctx.drawImage(rail,1964,140,154,480,width-85,0,91,219);
    let shade=ctx.createLinearGradient(0,0,width,0);
    for(const [p,v] of [[0,.34],[.13,.61],[.36,.29],[.54,.15],[.68,.28],[.87,.59],[1,.36]]){
      shade.addColorStop(p,'rgba(17,8,16,'+v+')');
    }
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=shade;ctx.fillRect(0,0,width,215);
    ctx.globalCompositeOperation='source-over';
    const tint=c.createLinearGradient(0,711,0,945);
    tint.addColorStop(0,'#070c1600');tint.addColorStop(.39,'#080a14de');tint.addColorStop(1,'#050711');
    const fire=document.createElement('canvas');
    fire.width=fire.height=128;
    const g=fire.getContext('2d'),a=g.createRadialGradient(64,64,0,64,64,64);
    a.addColorStop(0,'#fff8d6');a.addColorStop(.08,'#ffd885c8');a.addColorStop(.28,'#ea822b77');a.addColorStop(1,'#ef642200');
    g.fillStyle=a;g.fillRect(0,0,128,128);
    function glow(x,y,r,alpha){
      c.save();c.globalAlpha*=clamp(alpha);c.globalCompositeOperation='lighter';
      c.drawImage(fire,x-r,y-r,2*r,2*r);c.restore();
    }
    function path(p,col,w){
      c.strokeStyle=col;c.lineWidth=w;c.stroke(p);
    }
    function bead(x,y,r,fill){
      c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=fill;c.fill();
    }
    function bed(s,time,twill,pressure){
      c.save();
      c.fillStyle=tint;c.fillRect(0,711,width,230);
      c.drawImage(wood,0,746);
      const stamp=time-s.inkTime;
      const fresh=stamp>=0?1-ease(stamp/680):0;
      c.fillStyle='#0e0c12aa';
      c.fillRect(84,898,width-168,2.5);
      c.font='22px KaiTi,serif';c.textAlign='center';
      c.fillStyle='#ffebbc';c.shadowColor='#160909';c.shadowBlur=6;
      c.fillText(twill?'斜 纹':'平 纹',175,858);
      c.font='18px "Microsoft Yahei",sans-serif';
      c.fillText('织 桥',175,801);
      c.shadowBlur=0;
      for(let i=0;i<6;i++){
        const x=113+25*i,y=818,bright=i<s.weaveCount;
        c.fillStyle=bright?'#fff1ad':'#1a0c10ad';
        c.strokeStyle=bright?'#efac64':'#c5a371';
        c.lineWidth=1;c.beginPath();c.moveTo(x-8,y);c.lineTo(x,y-4);c.lineTo(x+8,y);c.lineTo(x,y+4);c.closePath();c.fill();c.stroke();
        if(bright&&i===s.weaveCount-1&&fresh)glow(x,y,25,fresh*.65);
      }
      if(pressure>0){
        const danger=c.createLinearGradient(85,0,446,0);
        danger.addColorStop(0,'#be2108a1');danger.addColorStop(1,'#d5260b00');
        c.fillStyle=danger;c.globalAlpha=clamp(pressure)*(.68+.2*sin(time*.007));c.fillRect(85,779,361,118);
      }
      c.restore();
    }
    function trace({x,start,end,yAt,drag,missed,age,t,pressure}){
      const dir=Math.sign(end-start);
      const p=clamp((x-start)/(end-start));
      const y=yAt(x),dest=yAt(end);
      const t0= t/1000;
      const stroke=new Path2D();
      const travel=new Path2D();
      const n=100;
      for(let i=0;i<=n;i++){
        const a=mix(start,end,i/n);
        stroke.lineTo(a,yAt(a));
        const b=mix(start,x,i/n);
        travel.lineTo(b,yAt(b)+.54*sin(i*4));
      }
      c.save();c.lineCap='round';c.lineJoin='round';
      path(stroke,'#24130ec4',6.7);
      path(stroke,'#b37645a9',4.7);
      c.setLineDash([8,6]);
      path(stroke,pressure||missed?'#ffad73':'#ffe49f',2.7);
      c.setLineDash([]);
      if(drag){
        path(travel,'#711e0a',6);
        path(travel,'#dc4c17',4);
        path(travel,'#ffe49a',1.75);
        if(drag.blocked){
          glow(x,y,67,.68);
          path(stroke,'#ff6332a8',3.6);
        }
        const bend=yAt(start)!==dest;
        if(bend){
          for(const u of [.444,.556]){
            const a=mix(start,end,u),b=yAt(a);
            bead(a,b,6,'#4b291b');bead(a,b,3.8,p>u?'#ffecd6':'#fab94a');
          }
        }
      }
      // Yarn twists once under each alternate warp, visibly lifting in
      // front of the leading edge of the wooden shuttle.
      for(let i=0;i<3;i++){
        const u=((i+t0*.95)%3)/3;
        if(drag&&u<p+.05)continue;
        const a=mix(start,end,u),b=yAt(a);
        c.save();c.translate(a,b);c.rotate(Math.atan((yAt(a+7)-yAt(a-7))/14));
        c.scale(dir,1);
        const k=new Path2D('M-10 -6 Q-4 -2 1 0 Q-4 2 -10 6');
        path(k,'#30190fc2',5);path(k,'#fff6c7',2.5);
        c.restore();
      }
      c.translate(end,dest);
      const lock=drag&&p>.94;
      const r=lock?16:20+1.7*sin(t*.005);
      bead(0,0,r,'#2b1619b3');
      c.strokeStyle='#ffc670';c.lineWidth=1.7;c.stroke();
      for(let i=0;i<4;i++){
        c.rotate(PI*.5);
        const k=new Path2D('M-6 -16 L0 -23 L6 -16');
        path(k,'#fff1c3',1.65);
      }
      bead(0,0,lock?8:4,'#fff5cf');
      glow(0,0,lock?62:36,lock?.86:.34);
      c.restore();
      if(age<580){
        const a=age/580;
        c.save();c.globalAlpha=1-a;
        const bursts=(1-a)*(1-a);
        glow(start,yAt(start),49+48*a,.79);
        for(let i=0;i<23;i++){
          const power=(1-bursts)*(12+hash(i+3)*56),theta=i*2.4;
          bead(start+cos(theta)*power,yAt(start)+sin(theta)*power-21*a,1.1+hash(i+4)*1.9,i%2?'#fff2ad':'#ee9136');
        }
        c.restore();
      }
      if(drag){
        const head=x+dir*180;
        c.save();c.globalAlpha=.85;
        for(let i=-11;i<=11;i++){
          const a=head+i*6;
          const length=(1-(i/12)**2)*42;
          const k=new Path2D();
          k.moveTo(a,y-50);k.quadraticCurveTo(a+dir*length*.42,y-11,a+dir*length*.25,y+9);
          path(k,i%2?'#e1b6789a':'#3416159b',1);
        }
        c.restore();
      }
    }
    // A single filament rises from the actual shuttle into the nearest
    // tear. The river has already applied its moving camera here.
    function link(s,t,x,y,progress){
      const age=(t-s.inkTime)/1000;
      const arrived=age>=0&&age<.61;
      const rubble=s.obstacle||s.collapses.find(v=>v.cleared>=0&&v.cleared<.58&&!v.manual);
      const bridge=s.platforms.find(p=>p.kind==='weave'&&p.built<1);
      const goal=rubble||bridge;
      if(!goal&&!s.threadQueued)return;
      if(!s.threadQueued&&!progress&&!arrived&&!s.paused&&!rubble)return;
      const mat=c.getTransform();
      const tx=s.threadQueued?s.x:goal.x+(rubble?0:goal.w*(.08+.84*goal.built));
      const ty=s.threadQueued?s.y-30:rubble?552:goal.y-6;
      const a=mat.a*tx+mat.e,b=mat.d*ty+mat.f;
      if(a>width||a<0||b>760)return;
      c.save();c.resetTransform();c.lineCap='round';
      const start=arrived?ease(age/.61):0;
      const sag=sin(t*.005)*19*(1-progress)+55*(1-progress);
      const sample=u=>{
        const arc=sin(u*PI);
        return [mix(x,a,u)+arc*sag,mix(y,b,u)-arc*47];
      };
      c.globalAlpha=(arrived?1-start:.32+.56*progress+.09*sin(t*.005));
      const yarn=new Path2D();
      for(let j=0;j<=32;j++) yarn.lineTo(...sample(mix(start,1,j/32)));
      path(yarn,'#671525',4);path(yarn,'#ff733c',2.4);path(yarn,'#ffeaaf',1);
      glow(a,b,32,.7);
      const point=sample(mix(start,1,arrived?1:progress||(t%1450)/1450));
      glow(...point,27,.98);bead(...point,2.8,'#fff7dc');
      c.restore();
    }
    return {bed,trace,link};
  };
})();
