(() => {
  'use strict';
  const {sin,cos,min,max,abs,PI,floor} = Math;
  const clamp = v => min(1,max(0,v));
  const smooth = v => clamp(v)**2*(3-2*clamp(v));
  const mix = (a,b,p) => a+(b-a)*p;
  function hash(i) { const v = 8191*sin(i*157.231); return v-floor(v); }
  function ridge(x) {
    return 192 - 71*cos(x*.0065) - 26*cos(x*.013+1.7) - 9*sin(x*.031)
      - 4*sin(x*.12) - 1.6*cos(x*.51);
  }
  const w=1296,h=508;
  const left=188, top=127;
  const shore=x=>352+sin(x*.023)*3+3*cos(x*.07);
  const span=x=>354-83*sin(PI*clamp((x-515)/510))**1.2;
  function sheet(width,height) {
    const el=document.createElement('canvas');
    el.width=width; el.height=height;
    return el.getContext('2d');
  }
  window.createTapestry = function(c,art) {
    const image=sheet(w,h), layer=sheet(w,h), fiber=sheet(w,h);
    // One mask per pick. Each warp thread has its own arrival and height.
    const edges=[ridge, x=>17+11*sin(x*.021)+7*cos(x*.05), x=>shore(x),
      x=>x<505?130+abs(sin(x*.017))*110:span(x)-18, span, x=>399+27*cos(x*.014)];
    const panel=layer.canvas;
    const shine=sheet(160,160);
    const gradient=shine.createRadialGradient(80,80,0,80,80,80);
    gradient.addColorStop(0,'#fffad8');gradient.addColorStop(.12,'#ffb744bd');
    gradient.addColorStop(.47,'#ff811830');gradient.addColorStop(1,'#ff8b2100');
    shine.fillStyle=gradient;shine.fillRect(0,0,160,160);
    function glow(ctx,x,y,r,a) {
      const old=ctx.globalAlpha;
      ctx.globalAlpha=clamp(a)*old;
      ctx.drawImage(shine.canvas,x-r,y-r,2*r,2*r);
      ctx.globalAlpha=old;
    }
    function trace(ctx,path,color,size) {
      ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke(path);
    }
    function edge(f,start,end,base) {
      const path=new Path2D();
      path.moveTo(start,base);
      for(let i=start;i<=end;i+=2)path.lineTo(i,f(i));
      path.lineTo(end,base);path.closePath();
      return path;
    }
    function grad(y,b,stops) {
      const g=layer.createLinearGradient(0,y,0,b);
      stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
      return g;
    }
    function yarn() {
      for(let i=0;i<w;i+=3) {
        fiber.fillStyle='rgba(250,224,158,'+(.035+.11*hash(i))+')';
        fiber.fillRect(i,0,.75,h);
        fiber.fillStyle='rgba(8,6,20,'+(.034+.1*hash(i+1))+')';
        fiber.fillRect(i+1,0,.65,h);
      }
      for(let y=0;y<h;y+=3) {
        fiber.fillStyle=y%2?'#fff4c40f':'#0d061127';fiber.fillRect(0,y,w,1);
      }
      for(let j=0;j<15000;j++) {
        fiber.fillStyle=j%2?'#ffedc32b':'#05041e33';
        fiber.fillRect(hash(j)*w,hash(j+3678)*h,2+hash(j+7)*6,.7);
      }
    }
    yarn();
    const mountains=sheet(w,h);
    layer.fillStyle=grad(78,410,['#7491ad','#355479','#13283f','#080f21']);
    layer.fill(edge(ridge,0,w,h));
    for(let j=0;j<11;j++) {
      const line=new Path2D();
      for(let x=0;x<=w;x+=3)line.lineTo(x,ridge(x)+j*2.6+.004*j*j*(shore(x)-ridge(x)));
      trace(layer,line,j===0?'#ffda89':j%2?'#fff1a942':'#14295370',j===0?2.1:1);
    }
    for(let i=0;i<11200;i++) {
      const x=hash(i)*w,d=hash(i+75),y=ridge(x)+(425-ridge(x))*d;
      const dx=5+hash(i+27)*21;
      const p=new Path2D();p.moveTo(x,y);p.lineTo(x+dx,y+(ridge(x+dx)-ridge(x))*(1-d)+1.2);
      trace(layer,p,['#ffc9774a','#89b1d854','#12224888','#2b426840'][i%4],1+hash(i+923)*2.8);
    }
    for(let j=0;j<3;j++){
      const f=x=>282+39*j-52*cos(x*.007+j*1.6)-14*cos(x*.025)-3*sin(x*.135);
      layer.fillStyle=grad(224,466,['#3c5d7c','#102034','#1e1b2b']);
      const p=edge(f,0,w,h);layer.fill(p);trace(layer,p,'#98aacacc',1);
      for(let x=0;x<w;x+=3) {
        const length=hash(j*4400+x)*17;
        layer.fillStyle='#0d1e308a';layer.fillRect(x,f(x)-length,2.4,length+10);
      }
    }
    mountains.drawImage(panel,0,0);
    const base=sheet(w,h);
    base.drawImage(art.river,0,0,art.river.width,art.river.height*.87,0,0,w,h);
    const phase=new Float32Array(6);
    let last;
    function reset() { phase.fill(0);last=undefined; }
    function wake(row,p,now) {
      const dt=last==null?.016:min(.1,(now-last)/1000);last=now;
      for(let j=0;j<6;j++){
        const target=j<row?1:j===row?p:0;
        phase[j]+= (target-phase[j])*(1-Math.exp(-dt*(j===row?16:9)));
        if(abs(target-phase[j])<.001)phase[j]=target;
      }
    }
    function mask(index,t,fn) {
      const p=phase[index];
      if(p<.001)return;
      const dir=index%2?1:-1;
      const start=dir>0?0:w;
      const at=start+dir*w*p;
      layer.save();
      layer.beginPath();
      layer.moveTo(start,0);
      for(let y=0;y<=h+3;y+=3) {
        const dx=(1-smooth((p-.96)*25))*(9*sin(.063*y+t*2)+9*cos(.16*y)+hash(y+148*index)*52);
        layer.lineTo(at-dir*dx,y);
      }
      layer.lineTo(start,h);layer.closePath();layer.clip();
      fn(at,dir,p);
      layer.restore();
    }
    function water(t) {
      layer.fillStyle=grad(348,h,['#263a61','#42688d','#14243b','#101222']);
      layer.fill(edge(shore,0,w,h));
      layer.save();
      layer.clip(edge(shore,0,w,h));
      layer.globalAlpha=.69;
      layer.drawImage(art.flood,0,art.flood.height*.63,art.flood.width,art.flood.height*.28,0,352,w,156);
      layer.globalAlpha=1;
      for(let i=0;i<690;i++) {
        const y=353+hash(i+20)*158;
        const u=hash(i)*w+sin(t*1.34+i)*8;
        const pulse=sin(i*7+t*2.3+y*.2);
        const warm=abs(u-165)<44+24*sin(t+i)||abs(u-1100)<26;
        layer.fillStyle=warm?'#ffc260':'#bdddff';
        layer.globalAlpha=(warm?.48:.19)*(.54+.46*pulse);
        layer.fillRect(u,y,2+(y-350)*.14*hash(i*19+4),1+hash(i-60)*1.3);
      }
      layer.restore();
    }
    function bridge(p,t) {
      const a=clamp((p-.04)*1.06);
      for(let i=0;i<56*a;i++) {
        const d=i%2===0?floor(i/2):55-floor(i/2);
        const x=515+d*9;
        const lift=22*(1-smooth((a*56-i)/6));
        const y=span(x)+lift;
        layer.fillStyle='#ffbb635c';
        for(let k=0;k<6;k++){
          layer.fillRect(x+sin(t*3+d+k*7)*6,365+(354-y)*.63+k*2.5,10,1.35);
        }
        if(i>56*a-4&&a<1)glow(layer,x,y,31,.77);
        layer.save();
        layer.translate(x,y);layer.rotate(Math.atan2(span(x+5)-span(x-5),10));
        layer.fillStyle=i%3?'#6e6f79':'#4c566a';layer.fillRect(0,0,10,21);
        layer.fillStyle='#ffd685';layer.fillRect(0,0,9,2.5);
        layer.fillStyle='#273446';layer.fillRect(0,17,10,5);
        layer.fillStyle='#eac0787a';layer.fillRect(.5,3,1,14);
        layer.restore();
      }
    }
    function draw(row,p,ms,hx,hy,zoom=0) {
      wake(row,p,ms);
      const t=ms*.001;
      if(!phase[0])return;
      layer.clearRect(0,0,w,h);
      mask(1,t,()=>{
        layer.save();
        layer.clip(edge(edges[1],0,w,h));
        layer.drawImage(art.flood,0,0,art.flood.width,art.flood.height*.46,0,-24,w,345);
        layer.globalCompositeOperation='screen';
        for(let i=0;i<19;i++){
          const x=hash(i)*w+sin(t*.21+i)*57;
          const y=65+hash(i+31)*122;
          const line=new Path2D();
          line.moveTo(x-160,y);line.bezierCurveTo(x-72,y+21,x+12,y-42,x+178,y-9);
          trace(layer,line,'#ffb06138',hash(i+57)*2.5);
        }
        layer.restore();
      });
      mask(0,t,(at,dir,v)=>{
        if(v===1)layer.drawImage(mountains.canvas,0,0);
        else {
          const outline=new Path2D();outline.moveTo(dir>0?0:w,h);
          for(let j=0;j<=w*v;j+=3){
            const x=dir>0?j:w-j;
            const rise=smooth((abs(at-x)+v**40*160)/162);
            const y=mix(h,ridge(x),rise);
            outline.lineTo(x,y);
          }
          outline.lineTo(at,h);outline.closePath();
          layer.clip(outline);layer.drawImage(mountains.canvas,0,0);
          trace(layer,outline,'#ffdca0dd',3);
        }
      });
      mask(2,t,()=>water(t));
      mask(3,t,()=>{
        layer.save();
        layer.clip(edge(x=>x<465?101+abs(sin(x*.017))*88:233+sin(x*.022)*22,0,535,353));
        layer.drawImage(base.canvas,0,0);
        layer.restore();
        layer.save();
        layer.clip(edge(x=>238+52*cos(x*.014),1012,w,370));
        layer.drawImage(base.canvas,0,0);
        layer.restore();
        for(const [x,y] of [[88,202],[142,231],[191,229],[246,229],[308,250],[350,281],[405,270],[507,278]]) {
          glow(layer,x,y,39,.66+.16*cos(t*2+x));
        }
      });
      if(phase[4]>0)bridge(phase[4],t);
      mask(5,t,()=>{layer.drawImage(base.canvas,0,0);});
      // Thread-bound surface, with an irregular selvedge top and bottom.
      layer.save();
      layer.globalCompositeOperation='destination-in';
      const g=layer.createLinearGradient(0,0,0,h);
      for(const [at,v] of [[0,0],[.085,1],[.93,1],[1,0]])g.addColorStop(at,'rgba(0,0,0,'+mix(v,1,zoom)+')');
      layer.fillStyle=g;layer.fillRect(0,0,w,h);
      layer.globalCompositeOperation='source-atop';layer.globalAlpha=1-zoom;
      layer.drawImage(fiber.canvas,0,0);
      layer.restore();
      image.clearRect(0,0,w,h);
      const alpha=(1-zoom)*.96;
      image.globalAlpha=1;
      image.drawImage(panel,96,0,w-192,h,96,0,w-192,h);
      for(let i=0;i<w;i+=3) {
        if(i===96)i=w-96;
        const fray=max(0,1-min(i,w-i)/96);
        const cut=hash(i)*fray*h*.49*(1-zoom);
        image.globalAlpha=1-alpha*fray;
        image.drawImage(panel,i,cut,3,h-2*cut,i,cut,3,h-2*cut);
      }
      c.save();c.translate(left*(1-zoom),top*(1-zoom));
      c.scale(mix(1,1672/w,zoom),mix(1,785/h,zoom));
      c.drawImage(image.canvas,0,0);
      if(phase[2]>.3) {
        for(let i=0;i<150;i++){
          const x=hash(i+614)*w+sin(i+2*t)*8;
          if(x<w*(1-phase[2]))continue;
          c.fillStyle='rgba(255,231,188,'+((.27+.26*sin(t*3+i))*(1-zoom))+')';
          c.fillRect(x,354+hash(i+78)*103,hash(i+19)*14+.8,1.35);
        }
      }
      c.restore();
      if(row>=6||p<.003)return;
      const dir=row%2?1:-1;
      const x=dir>0?phase[row]*w:w*(1-phase[row]);
      const y=edges[row](x);
      c.save();c.globalCompositeOperation='lighter';
      for(let i=0;i<17;i++){
        const endX=x+left-dir*hash(i)*83;
        const endY=top+edges[row](endX-left)+hash(i+400)*52;
        const path=new Path2D();path.moveTo(hx,hy);
        path.bezierCurveTo(hx+dir*80*sin(t*3+i),hy-155,endX+hash(i)*63-32,endY+71,endX,endY);
        trace(c,path,i%3?'#eb802152':'#ffe99685',.65+hash(i+9)*1.1);
        const u=(hash(i+3)+t*1.15)%1;
        glow(c,mix(hx,endX,u)+11*sin(u*PI+i),mix(hy,endY,u),4+i%6,.75);
      }
      glow(c,x+left,top+y,76,.63);
      glow(c,hx,hy,70,.66);
      c.restore();
    }
    return {draw,reset};
  };
})();
