const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../piecework.js');
test('completed shuttles alone accrue salary, never overfill the clock', () => {
  const calls=[];
  const job=window.createPiecework(n=>calls.push(n)), s=job.s;
  job.tick(11,true);
  job.weave();
  assert.deepEqual([s.picks,s.garments,s.reserve,s.coins],[1,0,7,0]);
  job.weave();
  assert.deepEqual([s.picks,s.garments,s.reserve,s.coins],[2,1,12,3]);
  assert.equal(job.purchase(),false);
  for(let i=0;i<16;i++)job.weave();
  assert.deepEqual([s.garments,s.reserve,s.coins],[9,12,27]);
  assert.equal(calls.filter(x=>x==='wage').length,9);
});
test('warning escalates, two fines, debt stops at zero, work clears the alarm',()=>{
  const job=window.createPiecework(),s=job.s;
  job.weave();job.weave();
  job.tick(12.1,true);
  const low=s.pressure;
  assert(low>0&&s.fines===0);
  job.tick(4,true);
  assert(s.pressure>low&&s.fines===1);
  job.tick(6,true);
  assert.equal(s.coins,1);
  job.tick(20,true);
  assert.deepEqual([s.pressure,s.fines,s.coins],[1,3,0]);
  job.weave();
  assert.deepEqual([s.pressure,s.reserve,s.coins],[0,3,0]);
});
test('a paid break stops the clock, is not stackable and survives save',()=>{
  const job=window.createPiecework(),s=job.s;
  for(let i=0;i<8;i++)job.weave();
  job.tick(16.2,true);assert(job.purchase());assert(!job.purchase());
  job.tick(1,true);
  const serialized=job.serialize();
  job.tick(63,false);assert.deepEqual(job.serialize(),serialized);
  job.restore(8,serialized);
  assert.deepEqual([s.garments,s.paid,s.fines,s.spent,s.coins,s.relief],[4,12,1,4,7,6]);
  job.tick(6,true);assert.equal(s.pressure,0);
  job.tick(1,true);assert(s.pressure>0);job.weave();assert.equal(s.pressure,0);
});

test('a harmony earns four quiet seconds without changing wages or spending coins',()=>{
  const work=window.createPiecework();
  work.tick(5,true);
  work.weave(true);
  assert.equal(work.s.relief,4);
  assert.equal(work.s.coins,0);
  work.tick(3,true);
  assert.equal(work.s.reserve,12);
  work.weave(true);
  assert.equal(work.s.coins,3);
  assert.equal(work.s.spent,0);
  assert.equal(work.s.relief,4);
});
