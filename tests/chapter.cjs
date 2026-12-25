// node --test weaver-2d/tests/chapter.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = global;
window.SAT = require('../vendor/sat.js');
require('../chapter-2d.js');

function play(hz = 60) {
  const sounds = [];
  const game = createChapter2d(name => sounds.push(name));
  const s = game.state;
  let t = 0;
  const tick = (input = {}) => game.step(1 / hz, (t += 1000 / hz), input);
  const wait = (seconds, input = {}) => {
    for (let i = 0; i < seconds * hz; ++i) tick(input);
  };
  const until = (condition, control = () => ({}), seconds = 10) => {
    const timeout = t + seconds * 1000;
    while (!condition()) {
      assert(t < timeout, 'Timeout at ' + [s.stage, s.x, s.y, s.phase, s.hint].join(', '));
      tick(control());
    }
  };
  game.start(0);
  return {s, game, sounds, tick, wait, until};
}

const right = {right: true};
const jump = {right: true, jump: true};

test('jump height, grace after leaving a ledge and jump input buffer', () => {
  const a = play(120), b = play(120);
  a.tick(jump);
  a.wait(.25, right);
  b.wait(.25, jump);
  assert(b.s.y < a.s.y - 60);
  const {until, tick, s, sounds} = play(120);
  until(() => s.x > 1292, () => right);
  assert(!s.grounded);
  tick(jump);
  assert(s.vy < -900);
  until(() => s.vy > 0 && s.y >= 543, () => jump);
  tick(right);
  tick(jump);
  until(() => s.vy < 0, () => jump);
  assert.equal(sounds.filter(name => name === 'jump').length, 2);
});

test('first fall, safe checkpoint, supervisor and resuming a weave', () => {
  const {until, wait, s, game} = play();
  until(() => s.recovering > 0, () => right);
  assert.equal(s.deaths, 1);
  const collected = s.collected;
  wait(1);
  assert.equal(s.x, 340);
  assert.equal(s.collected, collected);
  until(() => s.x > 1150, () => right);
  wait(.5, jump);
  until(() => s.paused, () => right);
  wait(3, right);
  assert.equal(s.patrol, 1);
  assert.equal(s.deaths, 1);
  assert(s.x < 2020);
  assert(game.weave());
  wait(1.2, right);
  assert(s.x > 2100);
  assert(!s.paused);
  assert.equal(s.patrol, 0);
  assert(game.restartCheckpoint());
  assert.equal(s.x, 1506);
  assert.equal(s.weaveCount, 1);
  assert(!game.resume({version: 1, taken: [], checkpoint: 1506, weaveCount: -1}));
});

function route(hz, lead, highPath = false, waitForBridges = false) {
  const sim = play(hz);
  const {s, game, sounds, until} = sim;
  const stages = new Set(), saves = new Map();
  let held = 0;
  const control = () => {
    stages.add(s.stage);
    assert.equal(s.deaths, 0, 'Fell near ' + [s.x, s.y, s.stage, s.checkpoint].join(', '));
    if (!saves.has(s.checkpoint)) saves.set(s.checkpoint, game.serialize());
    if (s.paused || !waitForBridges && s.weaveCount < s.weaveTotal) game.weave();
    const input = {right: true, act: s.stage === 'beam' || s.stage === 'gate' || s.stage === 'clasp' && s.x > 9230};
    if (s.grounded && s.stage !== 'clasp') {
      const p = s.platforms.find(p => p.y === s.y && s.x >= p.x - 17 && s.x < p.x + p.w + 17);
      const end = p && p.x + p.w;
      const gap = end && !s.platforms.some(q => q.x === end);
      if (gap && end - s.x < lead) {
        const duration = end===12090 ? 1.93 : end===19580 ? (highPath ? 3.3 : .4) : end===24595 ? 2.05 : .51;
        held = Math.ceil(hz * duration);
      }
      if (highPath && (s.x > 6460 && s.x < 6570 || s.x > 14125 && s.x < 14220)) held = Math.ceil(hz * .51);
    }
    input.jump = held-- > 0;
    return input;
  };
  until(() => s.stage === 'brush', control, 92);
  assert.equal(s.deaths, 0);
  assert.deepEqual([...stages], ['run', 'beam', 'follow', 'gate', 'clasp', 'chase']);
  assert.equal(s.weaveCount, 6);
  assert.equal(s.holding, true);
  assert.equal(sounds.filter(name => name === 'bounce').length, 3);
  for (const save of saves.values()) {
    const other = play();
    assert(other.game.resume(JSON.parse(JSON.stringify(save))));
    assert.equal(other.s.x, save.checkpoint);
    assert.equal(other.s.collected, save.taken.length);
    assert.equal(other.s.weaveCount, save.weaveCount);
    assert.equal(other.s.holding, save.checkpoint >= 9330);
  }
  return {...sim, saves};
}

test('full run at varied frame rates, optional high routes and mid-run weaving', () => {
  for (const hz of [24, 30, 60, 90, 144]) route(hz, 70, false, true);
  for (const lead of [10, 35, 90, 110]) route(60, lead);
  const low = route(60, 75);
  const high = route(60, 75, true);
  assert(high.s.collected > low.s.collected);
  assert.equal(high.s.total, high.s.collected);
});

test('assist survives restart and save import, protects the pair, keeps ordinary falls', () => {
  const {s, game, saves, until, wait, tick} = route(60, 70);
  assert(!s.assist);
  game.setAssist(true);
  game.start();
  assert(s.assist);
  until(() => s.x > 1320, () => right);
  tick(jump);
  assert(s.vy < -900);
  assert(game.resume(saves.get(14216)));
  wait(22);
  assert.equal(s.deaths, 0);
  assert(s.assist && s.holding && s.x - s.floodX >= 230);
  until(() => s.recovering, () => right);
  wait(.9);
  assert.equal(s.x, 14216);
  assert.equal(s.deaths, 1);
  assert(s.holding);
  game.setAssist(false);
  until(() => s.recovering);
  assert.equal(s.deaths, 2);
});

test('turn around mid-jump, return to a platform and fall back from above a spring', () => {
  const {s, game, tick, until, wait, saves} = route(60, 70);
  assert(game.resume(saves.get(10266)));
  game.setAssist(true);
  until(() => s.x > 10645, () => right);
  wait(.19, jump);
  until(() => s.grounded, () => ({left: true, jump: true}));
  assert(s.x < 10780 && s.x > 10150 && s.holding);
  assert.equal(s.facing, -1);
  assert(s.childX > s.x);
  until(() => s.x > 10705, () => right);
  wait(.51, jump);
  until(() => s.bounceTime > 0, () => right);
  const first = s.bounceTime;
  until(() => s.bounceTime > first);
  tick(right);
  until(() => s.grounded, () => right);
  assert(s.x > 11316 && s.y === 402);
  assert.equal(s.deaths, 0);
  assert(s.holding);
});

test('a blocked crossing can flood, the new checkpoint leaves time to repair', () => {
  const {s, game, wait, until, saves} = route(60, 70, false, true);
  assert(game.resume(saves.get(12941)));
  s.pressure=1;
  until(()=>s.paused,()=>right);
  until(()=>s.recovering>0,()=>right);
  assert(s.holding);
  assert.equal(s.deaths, 1);
  wait(.75);
  assert.equal(s.x,12941);
  s.pressure=0;
  assert(game.weave());
  until(() => s.x > 14216, () => right);
  assert.equal(s.checkpoint, 14216);
  assert(s.holding && !s.paused);
});

test('swept away, restore with child, finish painting, bell and both endings', () => {
  const {s, game, saves, until, tick, wait} = route(60, 65);
  const other = play();
  assert(other.game.resume(saves.get(10266)));
  other.until(() => other.s.recovering > 0);
  other.wait(.8);
  assert(other.s.holding);
  assert.equal(other.s.x, 10266);
  assert(!game.paint());
  tick({act:true});
  wait(.12);
  assert(s.canWeave);
  wait(.54,{act:true});
  assert(!s.canWeave);
  assert(game.paint());
  assert(game.paint());
  assert(game.resume(game.serialize()));
  assert.equal(s.strokes, 2);
  assert(game.paint());
  assert.equal(s.phase, 'apex');
  wait(1.52, right);
  assert.equal(s.phase, 'apex');
  wait(1.1, right);
  assert.equal(s.phase, 'awake');
  tick();
  until(() => s.exitProgress === 1, () => right);
  tick({upPressed: true});
  assert.equal(s.phase, 'he');
  assert(game.revisitBell());
  wait(.7);
  assert(game.chooseCloth());
  assert.equal(s.phase, 'be-look');
  wait(4.4);
  assert.equal(s.phase, 'be');
  assert(game.resume(game.serialize()));
  assert.equal(s.phase, 'awake');
});

test('a broken board falls away and comes back intact at the checkpoint', () => {
  const {game,s,until,wait,saves} = route(60,70);
  assert(game.resume(saves.get(2696)));
  game.setAssist(true);
  until(()=>s.x>3210,()=>right);
  wait(.52,jump);
  until(()=>s.grounded,()=>right);
  const board = s.platforms.find(p=>p.x===3440);
  assert(board.cracked && board.built);
  until(()=>board.built===0);
  assert(!s.grounded);
  until(()=>s.recovering);
  wait(.8);
  assert.equal(s.x,2696);
  assert.equal(board.cracked,0);
  assert.equal(board.built,1);
  assert.equal(s.deaths,1);
});

test('a brief release keeps the first sail up but the fork permits a deliberate landing', () => {
  const {game,s,until,wait,saves}=route(60,70);
  for(const [save,spring,edge] of [[10266,10710,12020],[17846,18280,19510]]){
    assert(game.resume(saves.get(save)));
    until(()=>s.x>=spring,()=>right);
    wait(.5,jump);
    until(()=>s.x>=edge,()=>right);
    until(()=>s.gliding,()=>jump);
    if(save===10266) {
      wait(.2,jump);
      wait(.1,right);
      assert(s.gliding);
      until(()=>s.grounded,()=>jump);
      assert(s.x>=12825 && !s.gliding);
    }else{
      wait(.15,right);
      assert(!s.gliding);
      until(()=>s.grounded||s.recovering>0,()=>right);
      assert(s.x>19740 && s.x<20240 && s.grounded);
    }
    assert.equal(s.deaths,0);
  }
});

test('pressure raises the water and drains pigment while replacement work grants relief', () => {
  const {saves}=route(60,70);
  function sample(pressure,relief) {
    const {game,s,wait}=play();
    assert(game.resume(saves.get(17846)));
    s.pressure=pressure;
    s.relief=relief;
    wait(1.65);
    return {speed:s.floodSpeed, color:s.color, x:s.floodX};
  }
  const normal=sample(0,0), fast=sample(1,0), rest=sample(0,5);
  assert(fast.speed>2*normal.speed);
  assert(rest.speed<normal.speed*.5);
  assert(fast.x>normal.x && normal.x>rest.x);
  assert(fast.color<.08 && normal.color>.8);
  assert.equal(rest.color,1);
});

test('red yarn catches a missed jump and must be spun again',()=>{
  const {game,s,until,wait}=play();
  until(()=>s.y>645,()=>right);
  assert(game.pluck());
  assert(!s.threadReady&&!game.pluck());
  until(()=>s.grounded,()=>right);
  assert(s.x>1390&&s.deaths===0);
  assert(game.resume(game.serialize()));
  assert(!s.threadReady);
  assert(game.weave()&&s.threadReady);
  wait(.1);
});

test('a sixth fall cuts directly to the injury film, with no bell or final choice',()=>{
  const {s,game,until,wait,sounds}=play();
  for(let n=1;n<=5;n++){
    until(()=>s.recovering>0,()=>right);
    wait(.72);
    assert.equal(s.phase,'river');
    assert.equal(s.deaths,n);
  }
  assert(game.resume(game.serialize()));
  until(()=>s.phase==='be',()=>right);
  assert(s.broken&&!game.weave()&&!game.revisitBell());
  assert.equal(s.deaths,6);
  assert(!sounds.includes('bell'));
  const copy=play();
  assert(copy.game.resume(game.serialize()));
  assert(copy.s.broken&&copy.s.phase==='be');
});

test('short taps cancel, held E rings once, Q chooses cloth without a bell',()=>{
  const {game,s,wait,sounds}=play();
  const finished={version:1,checkpoint:25556,weaveCount:6,deaths:5,taken:[],strokes:3,painting:true,bell:true};
  assert(game.resume(finished));
  wait(1);
  wait(.2,{act:true});
  wait(.1);
  assert.equal(s.phase,'awake');
  assert.equal(s.holdProgress,0);
  wait(.8,{alt:true});
  wait(2.3);
  assert.equal(s.phase,'be');
  assert(!sounds.includes('bell'));
  assert(game.revisitBell());
  wait(5,{act:true});
  assert.equal(s.phase,'he');
  assert.equal(sounds.filter(x=>x==='bell').length,1);
});

test('a falling Q can catch the arriving pick, without a delayed jump after landing',()=>{
  for(const catchIt of [true,false]){
    const {s,game,until,sounds,wait}=play(120);
    assert(game.pluck());
    until(()=>s.vy>130);
    assert(!game.pluck());
    assert(s.threadQueued>0);
    if(!catchIt)until(()=>s.grounded);
    assert(game.weave());
    wait(.03);
    assert.equal(s.threadReady,!catchIt);
    assert.equal(s.grounded,!catchIt);
    assert.equal(sounds.filter(e=>e==='pluck').length,catchIt?2:1);
    assert.equal(s.threadQueued,0);
  }
});

test('the child waits for a shared pull and can be helped by the loom',()=>{
  const {game,s,until,wait,saves}=route(60,70);
  assert(game.resume(saves.get(8536)));
  until(()=>s.winchReady,()=>right);
  wait(4,right);
  assert.equal(s.stage,'gate');
  assert(!s.workActive&&s.gateLift<.2);
  wait(.42,{act:true});assert(s.gateLift>.2);
  wait(.45);assert(s.gateLift<.2);
  assert(game.weave());
  assert.equal(s.stage,'clasp');
  assert.equal(s.gateLift,1);
});

test('paper boat resists the current, release cancels and used favours survive reload',()=>{
  const {s,game,wait,saves}=route(60,70);
  assert(game.resume(saves.get(16726)));
  wait(.18,{act:true});assert(s.holdProgress>0);
  wait(.08);assert.equal(s.holdProgress,0);
  const prior=s.floodSpeed;
  wait(.52,{act:true});
  assert.equal(s.teamMove,'boat');
  assert(s.floodSpeed<prior);
  assert.equal(s.assists,1);
  assert(game.resume(game.serialize()));
  wait(.5,{act:true});
  assert.equal(s.signal,'');
  assert.equal(s.assists,1);
});

test('flight practice resets a failed leg and never saves over a story',()=>{
  const {game,s,tick,wait,until}=play(120);
  game.flight();
  tick({jumpPressed:true,jump:true});wait(.03,{jump:true});
  until(()=>s.leg==='miss');
  until(()=>s.leg==='ready');
  assert.equal(s.attempt,2);assert.equal(s.deaths,0);
  for(const i of [0,1,2]){
    assert.equal(s.runway,i);assert.equal(s.workActive,false);
    const control=()=>({jump:true,raise:i!==1,down:i===1});
    until(()=>s.leg==='land',control);
    assert.equal(s.lights,i+1);
    until(()=>s.leg==='done'||s.leg==='ready');
  }
  assert.equal(s.swallows,9);
  assert.equal(s.leg,'done');assert.equal(game.serialize(),null);
});

test('all lanterns are reachable in the story, survive saves, and missed ones stay dark',()=>{
  for(const hz of [24,60,144]){
    const {game,s,until,wait,saves}=route(hz,70);
    for(const [i,base,edge,lip] of [[0,10266,10710,12020],[1,17846,18280,19510],[2,22256,22710,24525]]){
      const data=saves.get(base);
      assert(game.resume(data));
      until(()=>s.x>=edge,()=>right);
      wait(.5,jump);
      if(i===2){until(()=>s.x>=23280,()=>right);wait(.5,jump);}
      until(()=>s.x>=lip,()=>right);
      until(()=>s.x>=s.lanterns[i].x+65,()=>({...jump,raise:i!==1,down:i===1}));
      assert(s.lanterns[i].lit);
      const snapshot=game.serialize();
      assert(game.resume(snapshot));assert(s.lanterns[i].lit);
      assert.equal(s.lights,1);
      delete snapshot.lights;delete snapshot.swallows;
      assert(game.resume(snapshot));assert.equal(s.lights,0);assert.equal(s.swallows,0);
    }
  }
});

test('the rescue hold cannot spend the first paper boat without a fresh answer',()=>{
  const {s,game,saves,until,wait}=route(60,70);
  assert(game.resume(saves.get(4786)));
  until(()=>s.stage==='beam',()=>right);
  until(()=>s.stage==='follow',()=>({act:true}));
  until(()=>s.x>5590,()=>({...right,act:true}));
  assert.equal(s.assists,0);
  assert.equal(s.signal,'boat');
  wait(.1);wait(.45,{act:true});assert.equal(s.assists,1);
});
