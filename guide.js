(() => {
  'use strict';
  const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
  // Small animated diagrams use the same silhouettes in the field and notebook.
  const entries=[
    ['平纹','plain','抓住木梭，沿金线拖到另一端的圆环再松手。'],
    ['斜纹','twill','先平移，过折点时顺着斜线转弯，再平推到底。'],
    ['计件','wage','两梭一件，挣 3 枚。工时最多存 12 秒。'],
    ['误工','arrears','工时用尽，洪水加速。超时四秒扣一枚，之后每六秒再扣一枚。'],
    ['替班','rest',touch?'点工票上的替班，花四枚换七秒喘息。':'按 F 花四枚换七秒，暂停计时，减缓水势。'],
    ['起跳','walk',touch?'点方向移动。长按上箭头跳得更高。':'A、D 移动。轻点空格短跳，按住跳得更高。'],
    ['织桥','bridge','右手继续送梭。每一梭补一段断桥，暂时压住洪水。'],
    ['清障','clear',touch?'送梭扫开落石，也能靠近后按住手掌推开。':'送梭扫开落石，也能靠近后长按 E 推开。'],
    ['弹线','pluck',touch?'快掉下去时点弹线，空中再跳。送一梭可补回。':'按 Q 再跳。没线时下落按 Q，半秒内送梭也能接住。'],
    ['救援','hold',touch?'靠近后按住手掌，直到金圈合拢。':'靠近后长按 E 抬梁、牵手、取笔。等金圈合拢。'],
    ['风谷','wind',touch?'迎风跳起，按住上箭头滑翔。松手落向渡船。':'迎风跳起，按住空格滑翔。松手落向渡船。'],
    ['拉闸','hold',touch?'等孩子拉紧绳子，长按手掌，或再送一梭。':'等孩子钻过去，长按 E 一起拉闸，或送一梭开门。'],
    ['纸船','boat',touch?'看到纸船提示时长按手掌，孩子会替你挡水。':'听见孩子提起纸船，长按 E 放船，推开追来的洪水。'],
    ['合拍','duet',touch?'迎风时按住手掌捞金线。放船或捞线时送一梭，免催工 4 秒。':'风谷长按 E 捞金线。放船或捞线时送一梭，免催工 4 秒。'],
    ['失足','danger','第六次失足会断线。可在暂停菜单开启舒缓模式。']
  ];
  const instructions={
    queued:'现在送梭，落水前弹起',save:'用弹线再跳一次',plain:'拖动木梭，到金环松手',twill:'跟着折线转弯，到环松手',
    wage:'每两梭织一件',arrears:'停工会扣薪，洪水加速',late:'工时用尽会扣薪，送梭补时',
    walk:'移动，按空格跳',jump:'按住跳得更远',wind:'按住空格滑翔',fork:'按住滑翔，松手落向渡船',
    danger:'再失足一次，红线就会断',bridge:'右手送梭，织出断桥',
    pluck:'空中再跳，送梭补线',clear:'送梭清障，或靠近长按',paint:'拖动画笔，为河岸上色',
    first:'左手走入画中，右手继续织',salary:'停工会扣薪，洪水会加速'
  };
  if(touch)Object.assign(instructions,{walk:'移动，点上箭头跳',wind:'按住上箭头滑翔',first:'方向键移动，继续送梭'});
  function prompt(phase,s,job,age,rows,twill,missed){
    if(phase==='loom'){
      if(job.pressure||job.reserve<3&&!job.relief)return 'late';
      if(missed||!rows||rows===2)return twill?'twill':'plain';
      return rows===1||rows===4?'wage':rows===3?'late':'twill';
    }
    if(phase!=='river')return '';
    if(s.trial){
      if(!['air','ready'].includes(s.leg))return '';
      return s.runway===1?'descend':'soar';
    }
    if(s.signal==='boat')return '';
    if(s.recovering)return s.deaths===5?'danger':'';
    if(s.stage==='beam'||s.stage==='clasp'&&s.x>=9211||s.stage==='brush'&&s.canWeave||s.canClear)return '';
    if(s.stage==='clasp')return 'walk';
    if(s.stage==='brush')return 'paint';
    if(!s.workActive)return '';
    if(s.paused)return 'bridge';
    if(s.threadQueued)return 'queued';
    if(!s.grounded&&s.vy>300&&s.y>610&&s.threadReady)return 'save';
    if(age<3.6&&s.x<800)return 'first';
    if(age>=3.6&&age<8&&s.x<800)return 'salary';
    const wind=s.holding&&s.winds.find(w=>s.x>w.lo-1100&&s.x<w.hi-40);
    if(wind&&s.gliding)return wind.fork?'descend':'soar';
    if(wind)return wind.fork?(s.x>wind.lo+200&&!s.gliding?'jump':'fork'):'wind';
    if(s.deaths===5&&s.x<s.checkpoint+190)return 'danger';
    if(job.pressure||job.reserve<3&&!job.relief)return 'arrears';
    if(s.obstacle)return 'clear';
    if(s.x<815)return 'walk';
    if(s.x<1350)return 'jump';
    if(s.x<2040&&!s.weaveCount)return 'bridge';
    if(s.x>3080&&s.x<4300||s.x>1560&&s.x<2290||s.x>14000&&s.x<14800)return 'pluck';
    if(s.x>10160&&s.x<10930)return 'jump';
    return '';
  }
  function diagram(kind,field=false,trial=false){
    const box=document.createElement('span');
    box.className='fig '+kind;
    const icon=n=>'<img alt="" src="vendor/'+n+'.svg">';
    const key=(n,held='')=>'<kbd class="'+held+'">'+n+'</kbd>';
    const arrow=icon('arrow-right'), coin=icon('coins');
    const pick='<i class="shuttle"></i>', loom='<i class="trace">'+pick+'</i>';
    const wind=icon('wind'),jump=key(touch?'↑':'空格','bar');
    const glide=(up)=>touch&&trial
      ?key(up?'↑':'↓','active')+' + '+key(wind,'bar')+'<i class="chute"></i>'
      :jump+' + '+key(touch?(up?'↑':'↓'):(up?'W':'S'),'active')+
        (up?icon('arrow-up'):'<i style="transform:rotate(180deg)">'+icon('arrow-up')+'</i>')+'<i class="chute"></i>';
    const wave='<i class="crest">'+icon('waves')+icon('arrow-up')+'</i>';
    const hand=key(touch?icon('hand'):'E','charge');
    const designs={
      save:key(touch?'弹':'Q','active')+'<i class="arc"></i>',queued:pick+arrow+'<i class="arc"></i>',
      soar:glide(true),descend:glide(false),
      plain:loom,twill:loom,rest:key(touch?icon('hourglass'):'F')+coin+' −4 '+arrow+' 7 秒',
      first:key(touch?'←':'A')+key(touch?'→':'D','active')+pick,
      salary:wave+' −1 '+coin,late:'<i class="stalled">'+pick+'</i>'+arrow+' −1 '+coin,
      fork:jump+wind+'<i class="chute"></i>',
      wage:pick+' × 2 '+arrow+icon('shirt')+' +3 '+coin,
      arrears:'<i class="stalled">'+pick+'</i>'+arrow+wave+' −1 '+coin,
      jump:jump+arrow+'<i class="arc"></i>',
      wind:jump+arrow+wind+'<i class="chute"></i>',
      walk:key(touch?'←':'A')+key(touch?'→':'D','active')+arrow+jump,
      danger:icon('alarm-clock')+' 5 / 6',
      bridge:pick+arrow+'<i class="spanBridge"></i>',
      pluck:pick+arrow+key(touch?'弹':'Q','active')+'<i class="arc"></i>',
      clear:pick+' / '+hand+arrow+'<i class="splinter"></i>',
      boat:hand+arrow+wave,duet:hand+pick+arrow+icon('hourglass'),
      hold:hand+arrow+icon('hand'),
      paint:'<i class="trace">'+icon('paintbrush')+'</i>'
    };
    box.innerHTML=designs[kind]||'';
    if(field&&instructions[kind]){
      const copy=document.createElement('span');
      copy.textContent=instructions[kind];
      box.append(copy);
    }
    return box;
  }
  function spring(ctx,s,now){
    if(window.drawLoomLink)window.drawLoomLink(ctx,s,now);
    const a=(now-s.threadAt)/1000;
    if(!(a>=0&&a<.85))return;
    ctx.save();
    ctx.translate(s.threadX,s.threadY);
    ctx.globalAlpha=1-Math.pow(a/.85,1.55);
    ctx.lineCap='round';
    const deflection=52*Math.exp(-a*5)*Math.cos(a*32);
    for(let n=0;n<5;n++){
      ctx.beginPath();
      ctx.moveTo(-200,-26+n*4);
      ctx.quadraticCurveTo(-90,-8,0,deflection+n*3);
      ctx.quadraticCurveTo(90,-8,200,-26+n*4);
      ctx.shadowColor='#ff4223';ctx.shadowBlur=8;
      ctx.strokeStyle=['#8c1511','#ff4624','#ffdc85','#ec3717','#651911'][n];
      ctx.lineWidth=n===2?2:3;ctx.stroke();
    }
    ctx.shadowBlur=4;
    for(let n=0;n<30;n++){
      const x=(n%2?1:-1)*(38+11*(n%13))*a*1.8;
      const y=-a*(120+n*9)+a*a*370;
      ctx.fillStyle=n%3?'#ffae38':'#fffad9';
      ctx.fillRect(x,y,3,5+n%6);
    }
    ctx.restore();
  }
  window.drawSpringThread=spring;
  window.weaverGuide={touch,prompt,entries,diagram};
})();
