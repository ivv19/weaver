// Run with a local Playwright installation, or put its node_modules on NODE_PATH.
// node weaver-2d/tests/playthrough.cjs [screenshot-directory]
// Exercise the intro skip, interrupted and successful picks, the six bridges,
// concurrent piecework, rescues, wind routes, restored colours and both endings.
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

const entry = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
const out = path.resolve(process.argv[2] || path.join(os.tmpdir(), 'weaver-playthrough'));
const frame = 40;

async function run() {
  await mkdir(out, {recursive: true});
  const channel = process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined);
  const browser = await chromium.launch({
    headless: true, channel: channel === 'bundled' ? undefined : channel,
  });
  const page = await browser.newPage({viewport: {width: 1672, height: 941}, offline: true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('requestfailed', req => {
    if (req.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(req.url());
  });
  const canvas = page.locator('#loom');
  const read = () => page.evaluate(() => ({...document.querySelector('#loom').dataset}));
  const screenshot = async name => {
    const state = await read();
    console.log(name, state.phase, state.stage, state.playerX, state.rows);
    await page.screenshot({path: path.join(out, name + '.png')});
  };
  async function step(ms = frame) {
    while (ms > 0) {
      await page.clock.fastForward(Math.min(frame, ms));
      ms -= frame;
    }
    if (errors.length) throw Error(errors.join('\n'));
    return read();
  }
  async function until(predicate, label, ms = 6000) {
    let s = await read();
    for (let n = 0; n < ms && !predicate(s); n += frame) s = await step();
    assert(predicate(s), label + ' timed out ' + JSON.stringify(s));
    return s;
  }
  const phase = name => until(s => s.phase === name, name);
  async function interact(key, action, complete, name, testRelease = false) {
    await page.keyboard.down(key);
    const partial = await step(240);
    assert.equal(partial.action, action);
    assert(+partial.hold > 0 && +partial.hold < 100, action + ' missing hold progress');
    if (testRelease) {
      await page.keyboard.up(key);
      const canceled = await step(120);
      assert(!complete(canceled) && +canceled.hold === 0, action + ' did not cancel');
      await page.keyboard.down(key);
      await step(240);
    }
    if (action === 'beam') await step(520);
    if (action === 'winch') await step(460);
    await screenshot(name);
    await until(complete, action);
    await page.keyboard.up(key);
  }
  async function film(kind, moments) {
    let elapsed = 0;
    for (const [ms, name] of moments) {
      const state = await step(ms - elapsed);
      elapsed = ms;
      assert.equal(state.ending, kind);
      assert.equal(state.broken, 'false', 'Accidental injury during chosen ending');
      assert(await page.locator('#credits').isHidden(), 'Credits covered the animation');
      await screenshot(name);
    }
    await step(1400);
    assert(await page.locator('#revisit').isVisible());
  }
  async function clickButton(selector) {
    const box = await page.locator(selector).boundingBox();
    assert(box && box.width && box.height, 'Missing action ' + selector);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  async function checkWages(rows) {
    const count = Math.floor(rows / 2);
    assert.equal(Number(await page.locator('#pieces').textContent()), count, 'Garment count');
    assert.equal(Number(await page.locator('#balance').textContent()), count * 3, 'Uninterrupted wages');
  }
  async function bounds() {
    const b = await canvas.boundingBox();
    assert(b && b.width > 0 && b.height > 0);
    return b;
  }
  async function drag(points, holdFrame = false) {
    const b = await bounds();
    const move = ([x, y], steps) => page.mouse.move(b.x + x * b.width, b.y + y * b.height, {steps});
    await move(points[0], 1);
    await page.mouse.down();
    for (let i = 1; i < points.length; i++) {
      await move(points[i], 12);
      await step();
      if (holdFrame && i === 2) await screenshot('03-weave');
    }
    await page.mouse.up();
    return step(120);
  }
  async function weave(interrupted = false) {
    const s = await read();
    assert(s.weavePath && s.canWeave !== 'false', JSON.stringify(s));
    const points = s.weavePath.trim().split(/\s+/).map(pair => pair.split(',').map(Number));
    assert.equal(points.length, 4);
    const rows = Number(s.rows);
    const result = await drag(interrupted ? points.slice(0, 2) : points, !interrupted && rows === 2);
    assert.equal(Number(result.rows), rows + Number(!interrupted), 'Stroke at row ' + rows);
    if (result.phase !== 'unfold') await checkWages(Number(result.rows));
  }

  // Move once per simulation frame while the keyboard still drives the hero.
  // The central diagonal needs a shorter time than either long straight.
  let pick, nextPick = 4500, earned = 0;
  async function work(ms, s) {
    if (!pick) {
      if (ms < nextPick || !['run','follow','chase'].includes(s.stage)) return;
      const b = await bounds();
      const path = s.weavePath.split(' ').map(pair => {
        const [x,y] = pair.split(',').map(Number);
        return [b.x + x*b.width, b.y + y*b.height];
      });
      await page.mouse.move(...path[0]);
      await page.mouse.down();
      pick = {path, rows:Number(s.rows), n:0};
      nextPick = ms + 5000;
    }
    const {path, rows} = pick;
    const n = ++pick.n;
    const i = n <= 10 ? 0 : n <= 14 ? 1 : 2;
    const u = i === 0 ? n/10 : i === 1 ? (n-10)/4 : (n-14)/10;
    await page.mouse.move(...path[i].map((v,j) => v + u*(path[i+1][j]-v)));
    if (n === 24) {
      await page.mouse.up();
      assert.equal(Number((await read()).rows), rows + 1, 'Missed a pick at ' + s.playerX);
      pick = null;
      earned++;
    }
  }

  try {
    const origin = new Date('2026-12-13T06:00:00Z');
    await page.clock.install({time: origin});
    await page.clock.pauseAt(new Date(+origin + 1000));
    await page.goto(entry);
    await canvas.waitFor({state: 'attached'});
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await phase('title');
    await step(1000);
    await screenshot('01-title');
    await page.keyboard.press('Enter');
    await phase('intro');
    await step(1600);
    await screenshot('01-atelier');
    await clickButton('#skip');
    await phase('loom');
    await step(900);
    await screenshot('02-loom');
    await weave(true);
    for (let i = 0; i < 6; i++) await weave();
    await step(520);
    await screenshot('04-unfold');
    const dream = await step(8980);
    assert.equal(dream.phase, 'unfold');
    assert.equal(dream.garments, '3');
    await screenshot('04-brush');
    const reveal = await step(5840);
    assert.equal(dream.reserve, reveal.reserve);
    await screenshot('04-paint');
    await step(3620);
    await screenshot('04-paper');
    await phase('river');
    await step(500);
    await screenshot('05-river');
    await page.keyboard.press('h');
    await screenshot('guide');
    await page.keyboard.press('Escape');
    for (let i = 0; i < 6; i++) await weave();
    await step(600);

    // World-space launch points. Only actual keyboard events control the hero.
    // The two routes part at the awnings and the second wind corridor.
    const high = !process.env.LOW_ROUTE;
    const launches = [
      1170, 3210, 3820, 4480,
      ...(high ? [6460, 6950, 7380] : [7150, 7560]),
      8190, 10710, 12020,
      ...(high ? [14125, 14620, 15130] : [14650, 15140]),
      15810, 16330, 18280, 19510, ...(high ? [] : [20122, 20710]),
      22710, 23280, 24525,
    ];
    const durations = new Map([[12020,1930], [19510,high ? 3300 : 400], [24525,2050]]);
    const moments = [
      [1270, '06-canal'], [1340, '06-first-jump'], [2510, '06-pile'], [2980, '06-cleared'],
      [3550, '06-loss'], [3890, '06-lookout'], [4320, '06-crumbling'],
      [4800, '06-collapse'], [5030, '06-trapped'],
      [6830, '08-child'], [11290, '11-bounce'], [11760, '11-flag'], [12500, '11-wind'],
      [15030, '12-rooftops'], [16020, '12-collapse'], [19030, '13-chase'],
      high ? [20400, '13-glide'] : [20030, '13-raft'],
      [24010, '14-sunrise'], [25000, '14-glide'],
    ];
    const lightRun=high&&process.env.LANTERNS==='1';
    let s = await read(), hold = 0, previous = 0, jumped = 0, helping=false,steering='';
    const captured=new Set();
    const visited = new Set();
    await page.keyboard.down('d');
    for (let ms = 0; ms < 95000 && s.stage !== 'brush'; ms += frame) {
      const x = Number(s.playerX);
      assert(Number.isFinite(x), 'Missing player position');
      assert(x >= previous - 100, 'Unexpected checkpoint restart near ' + previous);
      previous = x;
      if (hold && (hold -= frame) <= 0) {
        if(steering){await page.keyboard.up(steering);steering='';}
        await page.keyboard.up('Space');
        hold = 0;
      }
      const liftEdge = launches[0] === 20122;
      if (launches.length && x >= launches[0] && !hold && (s.grounded === 'true' || liftEdge)) {
        const target = launches.shift();
        assert(x < target + 90, 'Missed takeoff ' + target);
        await page.keyboard.down('Space');
        hold = durations.get(target) || 520;
        if(lightRun&&durations.has(target)){
          steering=target===19510?'s':'w';
          await page.keyboard.down(steering);
        }
        jumped++;
      }
      if((!high||lightRun)&&s.signal&&!helping){
        if(s.signal==='wind'&&x<13000)await screenshot('before-wind');
        await page.keyboard.down('e');helping=true;
      }
      if(helping&&!s.signal){
        await page.keyboard.up('e');helping=false;
      }
      if(!high&&s.teamMove&&!captured.has(s.assists)){
        if((s.teamMove==='boat'&&(x>5980&&x<6500||x>17280))||(s.teamMove==='wind'&&(x>11970&&x<12825||x>19620&&x<21010||x>24555))){
          await screenshot('team-'+s.assists);
          captured.add(s.assists);
        }
      }
      await work(ms, s);
      if (moments.length && x >= moments[0][0]) {
        const [, name] = moments.shift();
        if (name === '06-pile') assert.equal(s.obstacle, '2990');
        if (name === '06-cleared') {
          assert.equal(s.rows, '13');
          assert.equal(s.obstacle, '0', 'A fresh pick should sweep away the first obstacle');
        }
        if (name === '11-flag') assert.equal(s.gliding, 'false');
        if (name === '13-raft') assert.equal(s.grounded, 'true', 'Expected the lower wind route');
        if (['11-wind','13-glide','14-glide'].includes(name)) assert.equal(s.gliding, 'true', name);
        if (name === '06-crumbling') assert(Number(s.color) < .2, 'The river did not fade');
        if (name === '14-sunrise') assert(Number(s.color) > .93, 'Colour did not return');
        await screenshot(name);
      }
      if (!high && s.obstacle === '6890' && s.action === 'clear') {
        await interact('e', 'clear', v => v.obstacle === '0', '08-push');
        visited.add('push');
      } else if (s.stage === 'beam' && !visited.has('beam')) {
        visited.add('beam');
        await interact('e', 'beam', v => v.stage === 'follow', '07-rescue');
      } else if (s.stage === 'gate' && !visited.has('gate')) {
        visited.add('gate');
        await until(s=>s.winchReady==='true','child at the far rope');
        if(high)await screenshot('09-sluice');
        await interact('e','winch',v=>v.stage==='clasp','09-winch',true);
      } else if (s.stage === 'clasp' && x > 9230) {
        await interact('e', 'clasp', v => v.stage === 'chase', '10-clasp', true);
        visited.add('clasp');
        await step(640);
        await screenshot('10-handhold');
      }
      s = await step();
    }
    await page.keyboard.up('d');
    await page.keyboard.up('Space');
    assert.equal(s.stage, 'brush', JSON.stringify(s));
    assert.deepEqual([...visited], high ? ['beam', 'gate', 'clasp'] : ['beam', 'push', 'gate', 'clasp']);
    assert.deepEqual(launches, []);
    assert.deepEqual(moments, []);
    assert.equal(Number(s.deaths),0);
    assert.equal(Number(s.fines),0);
    assert(earned >= 9, 'Expected continuous work along the route');
    assert.equal(Number(s.rows),12 + earned);
    await checkWages(Number(s.rows));
    if (pick) await page.mouse.up();
    if(lightRun){assert.equal(+s.lights,3);assert.equal(+s.swallows,9);}
    if(!high||lightRun){
      assert.equal(+s.assists,5);
      assert(+s.harmonies>0&&+s.helped>0);
    }
    console.log('Route complete', {jumped, earned, state: s});
    await screenshot('15-brush');
    await interact('e', 'brush', v => v.canWeave === 'false', '15-hold', true);
    await step(500);
    await screenshot('15-charcoal');
    const paints = [
      [[.16,.82],[.27,.78],[.42,.77]],
      [[.62,.7],[.79,.58],[.91,.52]],
      [[.2,.29],[.48,.15],[.7,.14]],
    ];
    for (const [i, stroke] of paints.entries()) {
      await drag(stroke);
      assert.equal(Number((await step(740)).strokes), i+1, 'Painting did not progress');
      if(i < 2) await screenshot('15-paint-' + (i+1));
    }
    await phase('apex');
    await screenshot('16-apex');
    await phase('awake');
    await step(1000);
    await screenshot('17-choice');
    await page.mouse.click(835,730);
    assert.equal((await step(130)).phase,'awake','Tapping the cloth should not choose an ending');
    // Canvas silently ignores invalid transforms, leaving detached limbs
    // on an otherwise complete frame. Check the actual ending animations.
    await canvas.evaluate(c => {
      const ctx = c.getContext('2d');
      for (const method of ['translate', 'rotate', 'scale']) {
        const original = ctx[method];
        ctx[method] = function (...values) {
          if (!values.every(Number.isFinite)) throw Error('Invalid ending ' + method + ': ' + values);
          return original.apply(this, values);
        };
      }
    });
    await page.keyboard.down('e');
    await phase('exit');
    await screenshot('17-bell');
    await until(v => v.phase === 'he', 'held E to leave', 4000);
    await page.keyboard.up('e');
    await film('he', [[2200, '18-sky'], [8850, '18-book'], [14320, '18-he']]);
    await clickButton('#revisit');
    await phase('awake');
    await step(1200);
    await interact('q', 'cloth', v => v.phase === 'be-look', '19-last-weave', true);
    await phase('be');
    await film('be', [[900, '20-hand'], [3380, '20-gray'], [7150, '20-window'], [12600, '20-be']]);
    await screenshot('21-results');
    const end=await read();
    if(+end.lights||+end.swallows){
      const result=await page.locator('#count').textContent();
      assert(result.includes('河灯 '+end.lights+' / 3')&&result.includes('纸燕 '+end.swallows+' / 9'),result);
    }
    assert.deepEqual(errors, []);
    console.log('Both endings verified. Screenshots in', out);
  } catch (e) {
    console.error(await read().catch(() => ({})));
    await screenshot('failed').catch(() => {});
    throw e;
  } finally {
    await browser.close();
  }
}
run().catch(err => { console.error(err); process.exitCode = 1; });
