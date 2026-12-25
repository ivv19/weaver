(() => {
  'use strict';

  const START = 340, BEAM = 5260, GATE = 9070, CLASP = 9330, BRUSH = 26090;
  const SPEED = 475, TICK = 1 / 120, FLOOR = 600;
  const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
  const approach = (a, b, step) => a + clamp(b - a, -step, step);
  const ease = n => clamp(n) ** 2 * (3 - 2 * clamp(n));

  function course() {
    const platforms = [], bridges = [], pickups = [], saves = [], winds=[];
    function deck(x, end, y = FLOOR, kind = 'stone', motion = null) {
      const p = {
        id: platforms.length, x, y, w: end - x, kind, built: kind === 'weave' ? 0 : 1,
        checkpoint: false, homeX: x, homeY: y, motion, dx: 0, dy: 0,
      };
      platforms.push(p);
      if (kind === 'weave') bridges.push(p);
      return p;
    }
    const wood = (x, end, y) => deck(x, end, y, 'wood');
    const brittle = (x, end, y, delay) => Object.assign(deck(x, end, y, 'brittle'), {delay, cracked:0});
    function crossing(lo, hi, y, dip, name, fork = false) {
      winds.push({lo,hi,y,dip,name,fork});
    }
    const lift = (x, end, y, dx, dy, speed) => deck(x, end, y, 'lift', {dx, dy, speed});
    const spring = (x, end, y) => deck(x, end, y, 'spring');
    const bridge = (x, end) => deck(x, end, FLOOR, 'weave');
    function save(deck, stage, x = deck.x + 116) {
      deck.checkpoint = true;
      saves.push({x, stage, deck});
    }
    function threads(...points) {
      for (const [x, y] of points) pickups.push({id: pickups.length, x, y, taken: false});
    }
    function arc(x, y) {
      threads([x + 14, y - 173], [x + 116, y - 243], [x + 220, y - 188]);
    }

    // A safe runway, a single jump, then the first tear in the cloth.
    save(deck(0, 1240), 'run', START);
    threads([610, 540], [752, 540], [894, 540]);
    arc(1240, 600);
    save(deck(1390, 2020), 'run');
    bridge(2020, 2580);
    save(deck(2580, 3280), 'run');
    threads([2760, 540], [2910, 540]);
    arc(3280, 600);
    brittle(3440, 3890, 550, 1.3);
    arc(3890, 550);
    brittle(4070, 4550, 495, 1.15);
    arc(4550, 495);
    const ruins = deck(4670, 5820);
    save(ruins, 'run');
    save(ruins, 'follow', BEAM - 96);
    bridge(5820, 6380);

    // Take the awnings for a trail of gold or stay on the quayside.
    save(deck(6380, 7220), 'follow');
    brittle(6740, 7020, 445, .92);
    brittle(7170, 7450, 332, .84);
    threads([6780, 385], [6910, 385], [7190, 272], [7310, 272], [7430, 272]);
    wood(7340, 7630, 594);
    lift(7810, 8260, 535, 0, 45, 2.1);
    threads([7860, 423], [7980, 405], [8100, 423]);
    arc(8260, 535);
    const sluice = deck(8420, 9590);
    save(sluice, 'follow');
    save(sluice, 'chase', CLASP);
    bridge(9590, 10150);

    // Learn the trampoline before the water picks up speed.
    save(deck(10150, 10780), 'chase');
    arc(10780, 600);
    spring(10960, 11260, 610);
    wood(11316, 12090, 402);
    threads([11225, 340], [11325, 258], [11435, 304]);
    arc(12090, 402);
    crossing(12065,12825,215,96,'「风来啦，别松手！」');
    threads([12430,192],[12560,214],[12690,235]);
    save(deck(12825, 13500), 'chase');
    bridge(13500, 14100);

    save(deck(14100, 14720), 'chase');
    brittle(14410, 14690, 435, .9);
    brittle(14890, 15200, 330, .82);
    threads([14485, 375], [14610, 375], [14916, 270], [15046, 270], [15176, 270]);
    brittle(14920, 15210, 590, .96);
    lift(15430, 15880, 522, 0, 57, 2.3);
    threads([15524, 423], [15650, 383], [15776, 423]);
    arc(15880, 522);
    brittle(16090, 16400, 443, .79);
    arc(16400, 443);
    save(deck(16610, 17130), 'chase');
    bridge(17130, 17730);

    save(deck(17730, 18350), 'chase');
    arc(18350, 600);
    spring(18530, 18842, 630);
    wood(18890, 19580, 396);
    threads([18795, 370], [18900, 277], [19009, 310]);
    arc(19580, 396);
    crossing(19570,21010,210,125,'「这条红帆，能飞到家吗？」',true);
    lift(19800, 20180, 480, 54, 0, 2);
    threads([20030,185],[20180,226],[20330,225]);
    lift(20410, 20780, 550, 0, 51, 2.56);
    threads([20500,216],[20690,202],[20880,243]);
    save(deck(21010, 21540), 'chase');
    bridge(21540, 22140);

    save(deck(22140, 22780), 'chase');
    arc(22780, 600);
    lift(22990, 23350, 555, 0, 53, 2.66);
    arc(23350, 555);
    spring(23530, 23870, 594);
    wood(23894, 24595, 356);
    threads([23800, 321], [23900, 246], [24000, 285]);
    arc(24595, 356);
    crossing(24575,25440,173,112,'「飞过这阵风，就是家了。」');
    threads([24940,150],[25110,184],[25270,203]);
    save(deck(25440, 26800), 'chase');
    threads([25680, 540], [25800, 540]);
    // The first fall hits the canal. The next one blocks a dry section
    // of quay, so the player can try clearing a path before the roof falls.
    const collapses=[
      {x:1760,kind:'canal',lead:785},
      {x:2990,kind:'pile',lead:885},
      {x:BEAM,kind:'lintel',lead:742},
      {x:6890,kind:'pile',lead:826},
      {x:10410,kind:'pile',lead:874},
      {x:16440,kind:'canal',lead:757},
      {x:22400,kind:'pile',lead:848},
    ];
    for(const c of collapses){
      c.age=-1;
      c.impact=c.kind==='lintel'?.86:.73;
      c.cleared=-1;
      c.manual=false;
    }
    // The gold over these lifts must stay reachable when a slower route
    // brings the pair to a different part of the lift's cycle.
    for(const p of platforms){
      if(p.kind==='lift'&&(p.x===7810||p.x===15430)){
        p.threads=pickups.filter(k=>k.x>p.x&&k.x<p.x+p.w);
      }
    }
    const lanterns=[
      [12606,139,[[12239,165],[12340,154],[12463,136]]],
      [20582,355,[[19905,259],[20124,336],[20350,357]]],
      [25210,122,[[24788,146],[24926,116],[25073,105]]]
    ].map(([x,y,trail],idx)=>({x,y,idx,lit:false,litAt:-Infinity,
      marks:trail.map(([x,y])=>({x,y,hit:false,at:-Infinity}))}));
    return {platforms, bridges, pickups, saves, winds, collapses,lanterns};
  }

  // Each invitation belongs to a specific stretch of river. The favours
  // are recorded separately from piecework so they survive a checkpoint.
  const invitations=[
    {lo:5340,hi:6500,kind:'boat'},
    {lo:11316,hi:12825,kind:'wind'},
    {lo:16610,hi:18250,kind:'boat'},
    {lo:18890,hi:20980,kind:'wind'},
    {lo:23894,hi:25440,kind:'wind'}
  ];

  function createChapter2d(cue = () => {}) {
    // The clock, the mix and the river all use this one definition of
    // active play. In particular a broken crossing is NOT a cutscene.
    const s = {
      assist: false,
      get workActive() {
        return !s.trial && s.phase === 'river' && !s.recovering && s.x < 25440 &&
          (s.stage === 'run' || s.stage === 'follow' || s.stage === 'chase' && stageAge >= 1.7);
      },
    };
    let courseData, checkpoint, floor, clock, remainder, coyote, buffer, liftV, liftH;
    let jumpHeld, jumping, stepDistance, pausedFor, phaseAge, stageAge, retreat, hintTime;
    let queuedUp, queuedJump, retries, now, trail, sheltered, wetInk, windGrace;
    const SAT = window.SAT;
    const body = new SAT.Box(new SAT.Vector(), 54, 120).toPolygon();
    const feet = new SAT.Box(new SAT.Vector(), 34, 16).toPolygon();
    const thread = new SAT.Circle(new SAT.Vector(), 30);
    let surfaces;

    function setAssist(value) {
      s.assist = Boolean(value);
      return s.assist;
    }

    function reset() {
      courseData = course();
      const {platforms, bridges, pickups, saves, winds} = courseData;
      surfaces = platforms.map(p => new SAT.Box(new SAT.Vector(p.x, p.y), p.w, 8).toPolygon());
      checkpoint = saves[0];
      floor = checkpoint.deck;
      clock = remainder = coyote = buffer = liftV = liftH = 0;
      phaseAge = stageAge = stepDistance = pausedFor = hintTime = retries = now = 0;
      queuedUp = queuedJump = jumping = jumpHeld = retreat = false;
      trail = [];
      sheltered = 4.8;
      wetInk=windGrace=0;
      Object.assign(s, {
        phase: 'loom', stage: '', canWeave: true,
        lanterns:courseData.lanterns,lights:0,swallows:0,tilt:0,answerReady:true,
        trial:false,runway:0,leg:'',legAge:0,attempt:0,
        signal:'',teamMove:'',teamAge:0,favours:0,helped:0,assists:0,winchReady:false,
        harmonies:0,linkedPick:false,
        holdAction:'',holdProgress:0, broken:false, threadReady:true, threadQueued:0, threadAt:-Infinity, threadX:0, threadY:0,
        worldWidth: 26800, beamX: BEAM, gateX: GATE, brushX: BRUSH,
        x: START, y: FLOOR, vx: 0, vy: 0, facing: 1, moving: false, grounded: true,
        beamLift: 0, gateLift: 0, childX: BEAM, childY: FLOOR, childFacing: -1,
        childState: 'lookout', childMoving: false, childGrounded: true, holding: false,
        collapses:courseData.collapses, obstacle:null,canClear:false, scramble:0,
        lookout:0, duck:0, impactTime:-Infinity, shake:0,
        platforms, pickups, collected: 0, total: pickups.length, deaths: 0,
        progress: 0, checkpoint: START, tension: 0, floodX: START-1520, recovering: 0,
        paused: false, patrol: 0, weaveCount: 0, weaveTotal: bridges.length,
        pressure:0, relief:0, floodSpeed:0, color:1, gliding:false, wind:null, tip:'', winds,
        inkTime:-Infinity, inkX:0, inkY:0, sail:0, sailTime:-Infinity, splitTime:-Infinity,
        hint: '', dialogue: '', strokes: 0, exitProgress: 0,
        landTime: -Infinity, jumpTime: -Infinity, bounceTime: -Infinity, collectTime: -Infinity,
      });
    }

    function enter(phase, hint = '') {
      cancelHold();
      phaseAge = 0;
      s.phase = phase;
      s.hint = hint;
      s.dialogue = '';
      s.moving = false;
    }

    function stage(value) {
      cancelHold();
      stageAge = 0;
      s.stage = value;
      s.hint = s.dialogue = '';
    }

    function start(time = 0) {
      reset();
      now = time;
      enter('river');
      stage('run');
    }

    function weave() {
      if (s.phase !== 'river' || !s.canWeave || s.recovering > 0) return false;
      s.threadReady=true;
      if(s.workActive&&s.teamMove&&!s.linkedPick&&s.teamAge<=2.6){
        s.linkedPick=true;
        s.harmonies++;
        cue('harmony');
      }
      if(s.stage==='gate'&&s.winchReady)openGate();
      if(s.threadQueued>0 && !s.grounded && s.vy>0)pluck();
      s.threadQueued=0;
      if (s.weaveCount < s.weaveTotal) s.weaveCount++;
      if(s.obstacle)clearObstacle(false);
      s.inkTime=now;
      s.inkX=s.x;
      s.inkY=s.y-65;
      wetInk=1;
      s.paused = false;
      s.patrol = pausedFor = 0;
      return true;
    }

    function clearObstacle(manual=true) {
      if(s.phase!=='river'||s.recovering||!s.obstacle||(manual&&!s.canClear))return false;
      const c=s.obstacle;
      c.cleared=0;
      c.manual=manual;
      c.source=s.x;
      c.sourceY=s.y-67;
      s.obstacle=null;
      s.canClear=false;
      cue('clear',manual?.78:1);
      return true;
    }

    function restoreCollapses(){
      s.obstacle=null;
      s.canClear=false;
      s.scramble=s.duck=s.lookout=0;
      s.impactTime=-Infinity;
      for(const c of s.collapses){
        // Never replay a fall from directly under a lintel. A pile
        // already pushed aside stays clear on this run's next attempt.
        c.age=s.x>c.x-c.lead?6:-1;
        if(c.cleared>=0)c.cleared=6;
      }
      if(s.stage==='run')lookout();
    }

    function lookout(){
      // The child sees the adult across the broken boards and turns to
      // run under the arch. Once the lintel gives way it falls in real
      // time, even if the player backs up.
      const porch=s.collapses.find(c=>c.kind==='lintel');
      const escape=Math.max(0,porch.age);
      const u=Math.max(s.lookout,clamp((s.x-3880)/885),escape?clamp(.72+escape*.8):0);
      s.lookout=u;
      s.childX=4698+562*ease(u);
      s.childY=FLOOR;
      s.childGrounded=true;
      s.childFacing=u>0&&u<1?1:-1;
      s.childMoving=u>0&&u<1;
      s.duck=ease((escape-.44)/.32);
      s.childState=escape>=.76?'trapped':u>0&&u<1?'fleeing':'lookout';
    }

    function collapse(dt) {
      s.obstacle=null;
      s.canClear=false;
      for(const c of s.collapses){
        const ahead=c.x-s.x;
        if(c.age<0){
          if(ahead>c.lead)continue;
          c.age=0;
          cue('release',.58);
        }
        if(c.age<c.impact && c.age+dt>=c.impact){
          s.impactTime=now;
          s.shake=c.kind==='lintel'?1:c.kind==='canal'?.46:.73;
          cue('crumble',s.shake);
        }
        c.age=Math.min(6,c.age+dt);
        if(c.cleared>=0){
          c.cleared=Math.min(6,c.cleared+dt);
        }else if(c.kind==='pile'&&ahead<=580&&ahead>=-82&&s.y>FLOOR-139){
          s.obstacle=c;
          s.canClear=s.grounded&&ahead<165;
        }
      }
      if(s.stage==='run')lookout();
    }

    function updateDecks(dt) {
      collapse(dt);
      for (const p of s.platforms) {
        if (p.kind==='brittle'&&p.cracked) {
          const old=p.cracked;
          p.cracked+=dt/(p.delay*(s.assist?1.45:1));
          if(old<1 && p.cracked>=1) {
            p.built=0;
            s.splitTime=now;
            if (floor===p) {
              floor=null;
              s.grounded=false;
              s.vy=80;
            }
            cue('beam',.68);
          }
        }
        if (!p.motion) continue;
        const {dx, dy, speed} = p.motion;
        const wave = Math.sin(clock * speed + p.id);
        p.dx = p.homeX + wave * dx - p.x;
        p.dy = p.homeY + wave * dy - p.y;
        p.x += p.dx;
        p.y += p.dy;
        if(p.threads)p.threads.forEach((k,i)=>{k.y=p.y-(i===1?116:95);});
      }
      for (let i = 0; i < s.weaveCount; i++) {
        const p = courseData.bridges[i];
        p.built = Math.min(1, p.built + dt * 1.85);
      }
    }

    function mark() {
      for (const next of courseData.saves) {
        if (s.stage !== next.stage || next.x <= checkpoint.x || floor !== next.deck || s.x < next.x - 1) continue;
        checkpoint = next;
        retries = 0;
        s.checkpoint = next.x;
      }
    }

    function restore() {
      const {x, deck} = checkpoint;
      const clasped = checkpoint.stage === 'chase';
      const rescued = clasped || checkpoint.stage === 'follow';
      stage(checkpoint.stage);
      Object.assign(s, {
        x, y: deck.y, vx: 0, vy: 0, moving: false, grounded: true, facing: 1, checkpoint: x,
        beamLift: +rescued, gateLift: +clasped, holding: clasped,
        childX: clasped ? x - 49 : rescued ? x - 86 : BEAM, childY: deck.y, childMoving: false,
        childState: clasped ? 'held' : rescued ? 'following' : 'trapped',
        childFacing: rescued ? 1 : -1, childGrounded: true,
        floodX: x - 1070, recovering: 0,
        signal:'',teamMove:'',teamAge:0,winchReady:false,tilt:0,answerReady:true,
        gliding:false,wind:null,tip:'',sail:0,inkTime:-Infinity,splitTime:-Infinity,
        floodSpeed:0,
        paused: false, patrol: 0, canWeave: true, progress: (x - START) / (BRUSH - START),
      });
      floor = deck;
      restoreCollapses();
      for (const p of s.platforms) {
        if (p.kind==='brittle') {
          p.cracked=0;
          p.built=1;
        }
      }
      sheltered=retries ? 4.8 : 2.25;
      wetInk=windGrace=0;
      s.color=basePigment();
      coyote = buffer = liftV = liftH = stepDistance = pausedFor = 0;
      queuedUp = queuedJump = jumping = false;
      for(const item of s.pickups)delete item.flight;
      s.threadAt=-Infinity;
      s.threadQueued=0;
      trail = [];
      hintTime = 1.25;
      // A checkpoint after the clasp never repeats its close-up.
      stageAge = 2;
    }

    function restartCheckpoint() {
      if(s.trial&&s.leg!=='done'){runway(s.runway);return true;}
      if (s.phase !== 'river' || !s.canWeave || s.recovering > 0) return false;
      restore();
      return true;
    }

    function fall(water) {
      if (s.recovering > 0) return;
      cancelHold();
      s.signal=s.teamMove='';
      s.deaths++;
      if(s.deaths>5){
        s.broken=true;
        s.tension=0;
        s.canWeave=false;
        s.tip='';
        enter('be');
        return;
      }
      retries++;
      s.recovering = .65;
      s.moving = false;
      s.dialogue = '';
      s.tip = '';
      s.hint = water ? '洪水追上来了。' : '脚下的线散开了。';
      cue(water ? 'failure' : 'splash');
    }

    // Every completed pick rewinds one length of red yarn. It can catch
    // a missed landing, including when the pair are already falling.
    function pluck(){
      if(!s.workActive||s.y<145||s.gliding)return false;
      if(!s.threadReady){
        // A falling player may feather Q just before the shuttle lands.
        // Discard this intent as soon as their feet touch solid ground.
        if(!s.grounded&&s.vy>0)s.threadQueued=.48;
        return false;
      }
      s.threadReady=false;
      s.threadAt=now;
      s.threadX=s.x;
      s.threadY=s.y;
      s.grounded=jumping=false;
      floor=null;
      coyote=buffer=0;
      s.vy=-Math.min(1130,Math.sqrt(2*2460*Math.max(36,s.y-148)));
      s.jumpTime=now;
      cue('pluck');
      return true;
    }

    function takeoff(spring = false) {
      s.grounded = false;
      floor = null;
      coyote = buffer = 0;
      jumping = !spring;
      s.vy = spring ? -1275 : -960 + Math.min(0, liftV * .52);
      s.vx += liftH * .42;
      s.jumpTime = now;
      if (spring) s.bounceTime = now;
      cue(spring ? 'bounce' : 'jump');
    }

    // Test the crossing of two moving planes, so a rising lift cannot slip
    // through the player's feet on the frame in which the jump peaks.
    function land(fromY, dt) {
      let hit = null;
      feet.pos.x = s.x - 17;
      feet.pos.y = s.y - 16;
      for (const p of s.platforms) {
        if (p.built < 1) continue;
        if (fromY > p.y - p.dy + .05 || s.y < p.y || s.vy < p.dy / dt) continue;
        const surface = surfaces[p.id];
        surface.pos.x = p.x;
        surface.pos.y = p.y;
        if (!SAT.testPolygonPolygon(feet, surface)) continue;
        if (!hit || p.y < hit.y) hit = p;
      }
      if (!hit) return;
      s.y = hit.y;
      if (hit.kind === 'spring') {
        takeoff(true);
        return;
      }
      s.threadQueued=0;
      s.landTime = now;
      if (s.vy > 120) cue('land', clamp(s.vy / 900, .45, 1.15));
      s.vy = 0;
      s.grounded = true;
      floor = hit;
      if(hit.kind==='brittle'&&!hit.cracked){
        hit.cracked=.001;
        cue('release',.67);
      }
      liftV = hit.dy / dt;
      liftH = hit.dx / dt;
      if (buffer > 0) takeoff();
    }

    function lightRiver(){
      if(!s.gliding)return;
      const lamp=s.lanterns[s.winds.indexOf(s.wind)];
      const reached=(p,rx,ry)=>((s.x-p.x)/rx)**2+((s.y-60-p.y)/ry)**2<=1;
      for(const mark of lamp.marks){
        if(!mark.hit&&reached(mark,52,48)){
          mark.hit=true;mark.at=now;s.swallows++;
          cue('swallow',.58+.12*lamp.marks.filter(v=>v.hit).length);
        }
      }
      if(!lamp.lit&&reached(lamp,55,s.assist?72:42)){
        lamp.lit=true;lamp.litAt=now;s.lights++;
        s.threadReady=true;
        sheltered=Math.max(sheltered,3.7);
        wetInk=1;s.inkX=lamp.x;s.inkY=lamp.y;s.inkTime=now;
        cue('lantern',s.lights===3?1.18:.88);
      }
    }

    function airflow(dt,input) {
      const was=s.gliding;
      s.wind=s.holding ? s.winds.find(w=>s.x>=w.lo&&s.x<w.hi)||null : null;
      // A short catch zone rescues a held jump at the lip of the cliff.
      // The lower route beneath the second gust must remain accessible.
      const lip=s.wind && s.x<s.wind.lo+125 && s.y<442;
      const lift=s.wind&&(s.y<386 || was || lip || s.assist && s.y<600);
      // Give an accidental key release a little grace. Keep the branching
      // valley responsive to a deliberate drop onto its moving decks.
      if (jumpHeld && was) windGrace=s.wind?.fork ? .075 : .145;
      else windGrace=Math.max(0,windGrace-dt);
      s.gliding=Boolean(!s.grounded&&lift&&(jumpHeld||s.assist||was&&windGrace>0)&&(was||s.vy>=-110));
      const steer=Number(!!input.down)-Number(!!input.raise);
      s.tilt=approach(s.tilt,s.gliding?steer:0,dt*5.8);
      if (s.gliding) {
        if(!was) {
          cue('sail',.86);
          s.sailTime=now;
        }
        const {lo,hi,y,dip}=s.wind;
        const u=clamp((s.x-lo)/(hi-lo));
        // A soft spring rather than a forced path. Letting go drops out of the stream.
        const centre=y+dip*u+22*Math.sin(u*7-1.8);
        const lane=clamp(centre+s.tilt*(s.tilt>0?133:103),174,428);
        const steering=Math.abs(s.tilt)>.001;
        s.vy=approach(s.vy,clamp((lane-s.y)*5+25,steering?-282:-90,steering?324:152),dt*4500);
      }
      s.sail=approach(s.sail,s.gliding?1:0,dt*(s.gliding?6.6:5.2));
    }

    function motion(dt, input, front) {
      const dir = Number(!!input.right) - Number(!!input.left);
      if (floor) {
        s.x += floor.dx;
        s.y = floor.y;
        liftV = floor.dy / dt;
        liftH = floor.dx / dt;
        coyote = s.assist ? .19 : retries >= 3 ? .165 : .115;
      } else {
        coyote = Math.max(0, coyote - dt);
      }
      buffer = queuedJump ? (s.assist ? .215 : .14) : Math.max(0, buffer - dt);
      if (buffer > 0 && coyote > 0) takeoff();
      if (dir) s.facing = dir;
      const groundAccel = !dir ? 3760 : dir * s.vx < 0 ? 4730 : 2900;
      const airAccel = !dir ? 1260 : dir * s.vx < 0 ? 2720 : 2180;
      // Walking through rubble is possible but slow. The usual jump,
      // a fresh pick or a short push all avoid this delay.
      const pile=s.obstacle;
      const close=pile&&floor&&pile.age>=pile.impact;
      const climb=close?ease((122-Math.abs(s.x-pile.x))/50):0;
      const pushing=s.canClear&&input.act&&!input.jump&&!input.up;
      const speed=pushing?0:SPEED*(1-.78*climb);
      s.vx = approach(s.vx,dir*speed,dt*(floor?groundAccel:airAccel));
      if(pushing)s.facing=pile.x<s.x?-1:1;
      const left = s.holding ? CLASP - 110 : s.beamLift === 1 ? BEAM - 260 : 78;
      const oldX = s.x;
      s.x = clamp(s.x + s.vx * dt, left, front);
      if (s.x === front || s.x === left) s.vx = 0;
      if (floor && (s.x < floor.x - 10 || s.x > floor.x + floor.w + 10)) {
        floor = s.platforms.find(p => p.built === 1 && s.x >= p.x && s.x <= p.x + p.w && Math.abs(s.y - p.y) < 1);
        s.grounded = Boolean(floor);
      }
      airflow(dt,input);
      if (!floor) {
        if (jumping && !jumpHeld) {
          s.vy = Math.max(s.vy, -490);
          jumping = false;
        }
        const float = jumping && Math.abs(s.vy) < 155;
        const gravity = float ? 1360 : s.vy < 0 ? 2530 : 2780;
        const y = s.y;
        if(!s.gliding)s.vy = Math.min(1300, s.vy + gravity * dt);
        s.y += s.vy * dt;
        land(y, dt);
        lightRiver();
      }
      s.scramble=approach(s.scramble,close&&floor?60*ease((107-Math.abs(s.x-pile.x))/103):0,dt*430);
      s.moving = Math.abs(s.vx) > 12;
      if (floor && s.moving) {
        stepDistance += Math.abs(s.x - oldX);
        if (stepDistance >= 102) {
          stepDistance -= 102;
          const sound=floor.kind==='weave'?'silkStep':
            ['brittle','lift','wood'].includes(floor.kind)?'boardStep':'step';
          cue(sound,.62);
        }
      }
    }

    function take(item,help=false) {
      item.taken=true;
      delete item.flight;
      s.collected++;
      if(help)s.helped++;
      s.collectTime=now;
      cue('collect', .72 + (s.collected % 4) / 10);
    }

    function collect() {
      body.pos.x = s.x - 27;
      body.pos.y = s.y - 120;
      for (const item of s.pickups) {
        if (item.taken)continue;
        if(s.teamMove==='wind'&&s.teamAge>.21&&!item.flight&&
          item.x>s.x-230&&item.x<s.x+432&&Math.abs(item.y-s.y)<460){
          item.flight={from:now,span:260+Math.abs(item.x-s.x)*.35};
        }
        if(item.flight){
          if(now-item.flight.from>=item.flight.span)take(item,true);
          continue;
        }
        if(Math.abs(item.x-s.x)>57)continue;
        thread.pos.x = item.x;
        thread.pos.y = item.y;
        if (!SAT.testPolygonCircle(body, thread)) continue;
        take(item);
      }
    }

    function follow() {
      const x = s.childX;
      if (s.holding) {
        s.childX = s.x - 49 * s.facing;
        s.childY = s.y + 11*s.sail;
        s.childFacing = s.facing;
        s.childGrounded = s.grounded;
        s.childMoving = s.moving;
      } else if (s.stage === 'follow') {
        // Replay the adult's actual path, including jump arcs over broken boards.
        trail.push([s.x, s.y, s.facing, s.grounded]);
        if (trail.length > 21) {
          const [tx, ty, dir, grounded] = trail.shift();
          s.childFacing = dir;
          s.childX = approach(x, tx - (grounded && !s.moving ? 74 * dir : 0), 5.2);
          s.childY = ty;
          s.childGrounded = grounded;
        }
        s.childMoving = Math.abs(x - s.childX) > .4;
      }
    }

    function stop() {
      s.vx = 0;
      s.moving = false;
      buffer = coyote = 0;
    }

    function cancelHold(){
      s.threadQueued=0;
      s.holdProgress=0;
      s.holdAction='';
    }
    function hold(key,pressed,dt,seconds){
      if(s.holdAction!==key){
        cancelHold();
        s.holdAction=key;
      }
      const prior=s.holdProgress;
      s.holdProgress=pressed ? clamp(s.holdProgress+dt/seconds) : 0;
      if(prior<.35&&s.holdProgress>=.35)cue('strain',.55);
      return s.holdProgress>=1;
    }
    function openGate(){
      s.gateLift=1;
      s.winchReady=false;
      stage('clasp');
      s.childState='waiting';
      cue('release');
    }

    function teamwork(dt,input){
      if(s.teamMove){
        s.teamAge+=dt;
        if(s.teamAge>=2.6)s.teamMove='';
      }
      if(!input.act)s.answerReady=true;
      const slot=s.workActive&&!s.canClear&&!s.paused&&s.beamLift===1
        ?invitations.findIndex((v,i)=>s.x>=v.lo&&s.x<v.hi&&!(s.favours&(1<<i))):-1;
      s.signal=slot<0?'':invitations[slot].kind;
      if(s.signal){
        const boat=s.signal==='boat';
        s.dialogue=boat?(slot===0?'「我折了艘船，让它替咱们挡一会儿！」':'「浪来了！再放一艘吧？」')
          :'「你掌帆，我去捞金线！」';
        if(hold(s.signal,input.act&&s.answerReady,dt,boat?.42:.28)){
          s.answerReady=false;
          s.favours|=1<<slot;
          s.assists++;
          s.teamMove=s.signal;s.teamAge=0;s.linkedPick=false;
          s.signal='';
          cancelHold();
          if(boat){
            sheltered=Math.max(sheltered,5.1);
            wetInk=1;
            s.inkX=s.childX;s.inkY=s.childY-27;s.inkTime=now;
          }
          cue(s.teamMove);
        }
      }else if(s.holdAction==='boat'||s.holdAction==='wind')cancelHold();
      if(s.teamMove&&s.teamAge<1.66&&!s.canClear){
        s.dialogue=s.teamMove==='boat'?'「小船，麻烦你啦！」':'「瞧，线头在我手里！」';
      }
    }

    function rescue(dt, input) {
      if (s.stage === 'run' && s.x >= BEAM - 97 && floor) {
        s.x = BEAM - 96;
        stop();
        stage('beam');
        cue('beam');
      }
      if (s.stage === 'beam') {
        s.dialogue = '「快跑，别管我！」';
        s.hint = '按住 E　抬起断梁，拉他出来';
        const holding = input.act;
        const raised=s.beamLift;
        s.beamLift = clamp(s.beamLift + dt * (holding ? .84 : -.49));
        if(Math.floor(raised*4)<Math.floor(s.beamLift*4)&&s.beamLift<1)cue('strain',.6+s.beamLift*.4);
        s.holdAction='beam';
        s.holdProgress=s.beamLift;
        s.childX = BEAM - ease((s.beamLift - .22) / .78) * 178;
        if (s.beamLift === 1) {
          stage('follow');
          s.answerReady=false;
          s.childState = 'following';
          s.childFacing = 1;
          cue('rescue');
        }
      } else if (s.stage === 'follow') {
        if (stageAge < 2.65) s.dialogue = '「跟紧我。」';
        if (s.x < GATE - 79 || !floor) return;
        s.x = GATE - 78;
        stop();
        stage('gate');
        s.childState = 'crawling';
        s.childX = GATE - 169;
        cue('gate');
      } else if (s.stage === 'gate') {
        const t = stageAge;
        s.childFacing = t < 1.64 ? 1 : -1;
        s.childX = GATE - 169 + 525 * ease(t / 1.56) - 96 * ease((t - 1.76) / .7);
        s.childMoving = t < 1.56 || (t > 1.76 && t < 2.46);
        s.childState = t < 1.18 ? 'crawling' : t < 2.46 ? 'following' : 'lifting';
        if(t<2.46){
          s.dialogue='「我能钻过去！等我拉住那头。」';
          return;
        }
        if(!s.winchReady){cue('lever');s.winchReady=true;}
        s.dialogue=input.act?'「一、二……拉！」':'「一起拉！你也可以织一梭帮我。」';
        const ready=hold('winch',input.act,dt,1.08);
        // The child keeps a little tension even when the player lets go.
        s.gateLift=approach(s.gateLift,.13+.87*ease(s.holdProgress),dt*2.1);
        if(ready)openGate();
      } else if (s.stage === 'clasp') {
        const near = s.x >= CLASP - 119 && floor;
        s.hint = near ? '长按 E　握住他的手' : 'D　穿过闸门';
        if(!near){cancelHold();return;}
        if(!hold('clasp',input.act,dt,.52))return;
        stage('chase');
        s.answerReady=false;
        s.x = CLASP;
        s.facing = 1;
        stop();
        s.holding = true;
        s.childState = 'held';
        cue('clasp');
      }
    }

    function barrier(dt) {
      const missing = courseData.bridges.find(p => p.built < 1);
      const near = missing && s.x >= missing.x - 285;
      s.paused = Boolean(near && missing === courseData.bridges[s.weaveCount]);
      if (!s.paused) {
        pausedFor = s.patrol = 0;
      } else {
        pausedFor += dt;
        if (pausedFor > 1.2 && !s.patrol) cue('step', 1.15);
        s.patrol = clamp((pausedFor - 1.2) / 1.55);
        s.hint = '沿下方亮线送一梭，织出前路';
        if (s.patrol > .82) s.dialogue = '「机器停了。」　「抱歉，我马上接上。」';
      }
      return missing ? missing.x - 26 : BRUSH - 44;
    }

    function flood(dt) {
      const chasing = s.stage === 'chase';
      const landing=s.x>=25440;
      const deficit=clamp(s.pressure || 0);
      const base=chasing ? 215+87*s.progress : s.x<2600?128:184;
      const pace=base+deficit*(chasing?370:427);
      const boat=s.teamMove==='boat';
      const support=(s.relief>0?.42:1)*(boat?.15:1);
      const reprieve=clamp(1-sheltered*.38,.21,1);
      sheltered=Math.max(0,sheltered-dt);
      // The weft catches the surge momentarily. A last-second stitch
      // also buys time for the .54 second bridge-building animation.
      const recoil=ease((wetInk-.66)/.28);
      s.floodSpeed = s.workActive ? pace*support*reprieve*(1-recoil*.94)/(1+Math.min(4,retries)*.085) : 0;
      if(landing) s.floodX-=dt*580;
      else if(!s.workActive) s.floodX=Math.min(s.floodX,s.x-890);
      else {
        // Bring the crest into view gradually past the first crossing.
        const leash = 1430-400*ease((s.x-2200)/900);
        const reverse=boat?600*(1-ease(s.teamAge/1.12)):0;
        s.floodX=Math.max(s.x-leash-(boat?300:0),s.floodX+dt*(s.floodSpeed-reverse));
        if(s.assist)s.floodX=Math.min(s.floodX,s.x-230);
      }
      const gap = s.x - s.floodX;
      const pressure = clamp(1 - gap / 910);
      s.tension = landing ? .13 : clamp((chasing ? .60 : s.x <3180 ? .12 : .4) + .29*pressure+.22*deficit);
      if (gap <= 28) fall(true);
    }

    function basePigment() {
      // The loss starts at the first tear. Only the gold of the stitching
      // and the red in the pairing survive while the child is trapped.
      const vanish=1-ease((s.x-1330)/1900);
      const recover=s.holding ? .36+.64*ease((s.x-9600)/11200)
        : s.beamLift*.17+.15*s.gateLift;
      return clamp(vanish+recover);
    }

    function pigment(dt) {
      const depth=basePigment();
      const shock=clamp(s.pressure||0);
      wetInk=Math.max(0,wetInk-dt*.38);
      const memory=s.relief>0?.24:0;
      const color=clamp(depth*(1-shock*.94)+wetInk*.48+memory);
      s.color=approach(s.color,s.x>=25440?1:color,dt*(color<s.color?.63:1.16));
      const next=s.winds.find(w=>s.x>=w.lo-780&&s.x<=w.hi-85);
      s.tip='';
      if(s.paused||s.recovering||s.dialogue)return;
      if(next) {
        if(s.gliding) s.tip=next.name;
        else if(next.fork) s.tip=s.x<next.lo+115?'「有风！下面还有渡船。」':'「渡船在晃！」';
        else s.tip='「看红旗！抓紧，风能托住咱们。」';
      } else if(s.x>3220 && s.x<BEAM-98 && s.stage==='run') {
        s.tip=s.childState==='trapped'?'「听得见吗？我来拉你！」'
          :s.x<4180?'「小心！木板要断了！」':'「别往门洞里跑！」';
      } else if(s.x>14200&&s.x<14720) s.tip='「上面有金线，下面也能走！」';
      else if(s.x>10180&&s.x<10980) s.tip='「金布绷得好紧呀！」';
      else if(s.workActive&&shock>.3&&!s.hint) s.tip='梭声一停，水就涨了。';
    }

    function runway(index){
      const w=s.winds[index];
      const board=s.platforms.find(p=>p.kind==='wood'&&p.x<w.lo&&p.x+p.w>=w.lo);
      checkpoint={x:w.lo-56,deck:board,stage:'chase'};
      restore();
      s.runway=index;
      s.leg='ready';s.legAge=0;s.attempt++;
      s.dialogue=s.tip=s.hint='';
      s.canWeave=false;
      s.floodX=s.x-2600;
      s.color=1;
      s.threadReady=true;
      s.facing=s.childFacing=1;
      s.progress=(s.x-START)/(BRUSH-START);
      s.childY=s.y;
      s.gateLift=s.beamLift=1;
      s.tension=.07;
      s.landTime=s.jumpTime=s.bounceTime=-Infinity;
      s.vx=s.vy=0;
    }

    function flight(){
      start(now);
      s.trial=true;
      s.pickups=[];
      s.weaveCount=s.weaveTotal;
      for(const p of courseData.bridges)p.built=1;
      runway(0);
    }

    function fly(dt,input){
      s.legAge+=dt;
      const finish=s.winds[s.runway].hi;
      if(s.leg==='done')return;
      if(s.leg==='ready'){
        if(!(queuedJump||input.jumpPressed))return;
        s.leg='air';
        s.vx=SPEED;
        coyote=.1;
        queuedJump=true;
      }
      if(s.leg==='land'||s.leg==='miss'){
        if(s.legAge>.96){
          if(s.leg==='miss')runway(s.runway);
          else if(s.runway<2)runway(s.runway+1);
          else {s.leg='done';s.legAge=0;cue('harmony');}
        }
        return;
      }
      motion(dt,{right:true,raise:input.raise,down:input.down},finish+220);
      follow();
      s.progress=(s.x-START)/(BRUSH-START);
      if(s.y>748||s.grounded&&s.x>=finish){
        const lost=s.y>748;
        s.leg=lost?'miss':'land';
        s.legAge=0;
        stop();
        if(lost)cue('splash',.38);
      }
    }

    function river(dt, input) {
      if(s.trial){fly(dt,input);return;}
      if(s.threadQueued>0)s.threadQueued=Math.max(0,s.threadQueued-dt);
      if (s.recovering > 0) {
        s.recovering = Math.max(0, s.recovering - dt);
        if (!s.recovering) restore();
        return;
      }
      if (s.stage === 'brush') {
        if (s.canWeave && hold('brush',input.act,dt,.48)) {
          s.canWeave = false;
          cancelHold();
          cue('grip');
        }
        if (!s.canWeave) {
          s.dialogue = '「你画完，我就能回家了。」';
          s.hint = ['拖动鼠标，给河流上色', '再画一笔，点亮麦田', '最后一笔，画出天空'][s.strokes];
        }
        return;
      }
      updateDecks(dt);
      if(s.canClear){
        if(hold('clear',input.act,dt,.48)&&clearObstacle())cancelHold();
      }else if(s.holdAction==='clear')cancelHold();
      s.hint = s.dialogue = '';
      hintTime = Math.max(0, hintTime - dt);
      if (s.x < 750) s.hint = 'A / D　沿河岸走';
      else if (s.x < 1410) s.hint = '向前跑，按住空格跳远';
      else if (s.x > 6000 && s.x < 6820) s.hint = '跳上高处，去追金线';
      else if (s.x > 22980 && s.x < 23700) s.dialogue = '「看，天快亮了。」';
      if (hintTime) s.hint = s.pressure>.25 ? '先补一梭，再往前跑' : '跑到边缘，按住空格起跳';
      let front = barrier(dt);
      if (s.stage === 'run') front = Math.min(front, BEAM - 96);
      else if (s.stage === 'follow') front = Math.min(front, GATE - 78);
      else if (s.stage === 'clasp') front = CLASP - 57;
      if (s.stage === 'chase' && stageAge < 1.55) {
        s.dialogue = '「这次，一起走。」';
      } else if (s.stage !== 'beam' && s.stage !== 'gate') {
        motion(dt, input, front);
        collect();
      }
      rescue(dt, input);
      teamwork(dt,input);
      follow();
      mark();
      s.progress = clamp((s.x - START) / (BRUSH - START));
      if (s.y >= 778) fall(false);
      else flood(dt);
      pigment(dt);
      if (s.stage === 'chase' && floor && s.x >= BRUSH - 45) {
        stage('brush');
        stop();
        s.progress = 1;
        s.hint = '长按 E　拿起画笔';
      }
    }

    function paint() {
      if (s.phase !== 'river' || s.stage !== 'brush' || s.canWeave) return false;
      s.strokes++;
      cue('paint');
      if (s.strokes === 3) enter('apex');
      return true;
    }

    function lastChoice() {
      enter('awake');
      s.exitProgress = 0;
      s.tension = 0;
      retreat = true;
    }

    function revisitBell() {
      if(s.broken || s.phase!=='he' && s.phase!=='be')return false;
      lastChoice();
      return true;
    }

    function chooseCloth() {
      if (s.phase !== 'awake' || phaseAge < .6) return false;
      enter('be-look');
      return true;
    }

    function ending(dt, input) {
      const walking = input.left || input.right;
      if (s.phase === 'apex') {
        if (phaseAge >= 1.65) lastChoice();
      } else if (s.phase === 'awake') {
        if (!walking) retreat = false;
        if (phaseAge < .6) return;
        if(input.alt){
          if(hold('cloth',true,dt,.75))chooseCloth();
        }else if(hold('leave',input.act,dt,.62)||walking&&!retreat){
          enter('exit');
          cue('bell');
        }
      } else if (s.phase === 'exit') {
        s.moving = Boolean((walking||input.act) && s.exitProgress < 1);
        if (s.moving) {
          s.exitProgress = Math.min(1, s.exitProgress + dt / 2.35);
          stepDistance += dt * 360;
          if (stepDistance > 133) {
            stepDistance -= 133;
            cue('step', .58);
          }
        }
        if (s.exitProgress < 1) return;
        s.hint = 'W　抬头';
        if (queuedUp||hold('sky',input.act,dt,.55)) enter('he');
      } else if (s.phase === 'be-look') {
        if (phaseAge >= 2.1) enter('be');
      }
    }

    function step(delta, time, input = {}) {
      now = time;
      const held = Boolean(input.jump || input.up);
      queuedJump ||= Boolean(input.jumpPressed || input.upPressed || held && !jumpHeld);
      jumpHeld = held;
      queuedUp ||= Boolean(input.upPressed);
      remainder += clamp(delta, 0, .1);
      while (remainder >= TICK) {
        remainder -= TICK;
        clock += TICK;
        phaseAge += TICK;
        stageAge += TICK;
        if (s.phase === 'river') river(TICK, input);
        else ending(TICK, input);
        queuedUp = queuedJump = false;
      }
    }

    function serialize() {
      if (s.phase === 'loom'||s.trial) return null;
      return {
        version: 1, checkpoint: checkpoint.x, weaveCount: s.weaveCount, deaths: s.deaths,
        taken: s.pickups.filter(item => item.taken).map(item => item.id),
        strokes:s.strokes, painting:s.stage==='brush'&&!s.canWeave, bell:!s.broken&&s.phase!=='river',
        lights:s.lanterns.map(l=>l.lit),swallows:s.lanterns.map(l=>l.marks.map(p=>p.hit)),
        broken:s.broken, threadReady:s.threadReady, favours:s.favours,helped:s.helped,harmonies:s.harmonies,
        cleared:s.collapses.filter(c=>c.cleared>=0).map(c=>c.x),
      };
    }

    function resume(data) {
      if (!data || data.version !== 1 || !Array.isArray(data.taken)) return false;
      const saved = courseData.saves.findIndex(item => item.x === data.checkpoint);
      if (saved < 0 || !Number.isInteger(data.weaveCount) || data.weaveCount < 0 || data.weaveCount > s.weaveTotal) return false;
      if (courseData.bridges.slice(data.weaveCount).some(p => p.x < data.checkpoint)) return false;
      if (data.taken.some(id => !Number.isInteger(id) || id < 0 || id >= s.total)) return false;
      if (!Number.isInteger(data.strokes) || data.strokes < 0 || data.strokes > 3) return false;
      if ((data.painting || data.bell) && saved !== courseData.saves.length - 1) return false;
      if (data.bell ? data.strokes !== 3 : data.strokes === 3 || data.strokes && !data.painting) return false;
      start();
      checkpoint = courseData.saves[saved];
      s.weaveCount = data.weaveCount;
      s.deaths = Number.isSafeInteger(data.deaths) && data.deaths > 0 ? data.deaths : 0;
      s.threadReady=data.threadReady!==false;
      for(const lamp of s.lanterns){
        lamp.lit=data.lights?.[lamp.idx]===true;
        if(lamp.lit)s.lights++;
        lamp.marks.forEach((p,i)=>{
          p.hit=data.swallows?.[lamp.idx]?.[i]===true;
          if(p.hit)s.swallows++;
        });
      }
      if(Array.isArray(data.cleared)){
        for(const c of s.collapses)if(data.cleared.includes(c.x))c.cleared=6;
      }
      for (const p of courseData.bridges.slice(0, s.weaveCount)) p.built = 1;
      for (const id of data.taken) s.pickups[id].taken = true;
      s.collected = s.pickups.filter(item => item.taken).length;
      s.favours=Number.isInteger(data.favours)?data.favours&((1<<invitations.length)-1):0;
      s.assists=invitations.filter((v,i)=>s.favours&(1<<i)).length;
      s.harmonies=Number.isInteger(data.harmonies)?clamp(data.harmonies,0,s.assists):0;
      s.helped=Number.isInteger(data.helped)?clamp(data.helped,0,s.collected):0;
      restore();
      hintTime = 0;
      if (data.painting || data.bell) {
        stage('brush');
        s.x = BRUSH - 44;
        s.childX = s.x - 49;
        s.canWeave = false;
        s.progress = 1;
        s.strokes = data.strokes;
        if (data.bell) lastChoice();
      }
      if(data.broken && s.deaths>5){
        s.broken=true;
        s.canWeave=false;
        enter('be');
      }
      return true;
    }

    reset();
    return {state: s, reset, start, flight, setAssist, weave, clearObstacle, pluck, cancelHold, step, paint, chooseCloth, restartCheckpoint, revisitBell, serialize, resume};
  }

  window.createChapter2d = createChapter2d;
})();
