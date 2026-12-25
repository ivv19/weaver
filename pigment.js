// The red thread survives the wash. Each brushstroke brings a different
// part of the original painting back, starting at the player's own marks.
(() => {
  'use strict';
  const W = 1672, H = 941, cols = 558, rows = 314;
  const {sin, cos, min, max, floor, ceil, abs, hypot} = Math;
  const clamp = x => max(0, min(1, x));
  const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const hash = i => {
    const x = sin(i * 14.97 + .621) * 89041.51;
    return x - floor(x);
  };
  const plate = (w = W, h = H) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d');
  };

  // Hand-traced contours of the masonry, river bank and the ears of wheat.
  // Only these vector shapes are sampled. Local file:// artwork stays unread.
  const bank = 'M0 566 L193 535 473 500 830 463 915 471 960 483 957 464 974 488 990 507 '
    + '964 460 1004 518 1024 535 1008 474 1051 568 1072 622 1043 611 1022 590 '
    + '1065 663 1036 639 1000 601 948 597 905 603 954 642 987 684 949 711 '
    + '923 696 900 744 860 731 829 739 810 761 792 753 741 765 699 787 684 864 '
    + '660 844 632 880 609 872 582 906 516 914 485 941 H0Z';
  const field = 'M475 941 L509 908 578 902 607 868 633 873 652 838 681 854 694 778 800 743 '
    + '855 720 946 677 898 610 968 612 922 486 900 472 965 455 1080 430 1253 385 '
    + '1460 340 1574 318 1612 263 1672 246 V941Z';
  const ribbon = 'M0 709 C163 673 239 651 354 553 Q461 459 526 477 C610 488 653 448 698 407 '
    + 'L703 410 Q633 490 529 483 C423 462 378 566 271 626 Q179 692 0 723Z';

  function paper(mask) {
    const n = cols * rows;
    const zone = new Uint8Array(n), grain = new Float32Array(n);
    mask.save();
    mask.scale(cols / W, rows / H);
    mask.fillStyle = '#fff';
    mask.fillRect(0, 0, W, H);
    mask.fillStyle = '#888';
    mask.fill(new Path2D(field));
    mask.fillStyle = '#000';
    mask.fill(new Path2D(bank));
    mask.restore();
    const pixels = mask.getImageData(0, 0, cols, rows);
    for (let i = 0; i < n; i++) zone[i] = Math.round(pixels.data[i * 4] / 128);

    // Multi-scale, anisotropic paper fibres change the local wicking speed.
    // Keep the pattern stationary so the wet edge never crawls when paused.
    const samples = Float32Array.from({length:4096}, (_, i) => hash(i) - .5);
    for (const [dx, dy, strength] of [[33,20,48], [11,8,24], [5,3,14], [1,1,8]]) {
      for (let y = 0, i = 0; y < rows; y++) {
        const v = y / dy, fy = smooth(v - floor(v)), row = floor(v) * 117;
        for (let x = 0; x < cols; x++, i++) {
          const u = x / dx - .4 * v, fx = smooth(u - floor(u)), p = row + floor(u);
          const a = samples[p & 4095] * (1 - fx) + samples[(p + 1) & 4095] * fx;
          const b = samples[(p + 117) & 4095] * (1 - fx) + samples[(p + 118) & 4095] * fx;
          grain[i] += ((1 - fy) * a + fy * b) * strength;
        }
      }
    }
    return {zone, grain, pixels, distance: new Float32Array(n), arrival: new Float32Array(n)};
  }

  // Two chamfer sweeps measure distance from the entire brush trail, even
  // for a loop or a backtracking stroke. Work is linear in mask size.
  function spread(sheet, path, part, now) {
    const {zone, grain, arrival, distance: d} = sheet;
    d.fill(1e4);
    let last = path[0];
    for (const point of path) {
      const dx = point.x - last.x, dy = point.y - last.y;
      const steps = max(1, ceil(hypot(dx, dy) / 2.8));
      for (let i = 1; i <= steps; i++) {
        const x = floor((last.x + dx * i / steps) * cols / W);
        const y = floor((last.y + dy * i / steps) * rows / H);
        if (x >= 0 && x < cols && y >= 0 && y < rows) d[y * cols + x] = 0;
      }
      last = point;
    }
    for (let i = 0; i < d.length; i++) {
      const x = i % cols;
      if (x) d[i] = min(d[i], d[i - 1] + 1);
      if (i < cols) continue;
      d[i] = min(d[i], d[i - cols] + 1.24,
        x ? d[i - cols - 1] + 1.55 : 1e4, x < cols - 1 ? d[i - cols + 1] + 1.55 : 1e4);
    }
    let far = 0;
    for (let i = d.length - 1; i >= 0; i--) {
      const x = i % cols;
      if (x < cols - 1) d[i] = min(d[i], d[i + 1] + 1);
      if (i < d.length - cols) d[i] = min(d[i], d[i + cols] + 1.24,
        x ? d[i + cols - 1] + 1.55 : 1e4, x < cols - 1 ? d[i + cols + 1] + 1.55 : 1e4);
      if (zone[i] === part) far = max(far, d[i]);
    }
    // A stroke drawn far from its target still reaches it in time.
    const pace = (part === 2 ? 760 : 670) / (far + 40);
    for (let i = 0; i < d.length; i++) {
      if (zone[i] === part) arrival[i] = now + pace * (d[i] + grain[i] - 16);
    }
  }

  function createPigment(c, art) {
    let ash, mask, color, sheet, hand;
    let count, drying, trail, lift, pending, stamp;
    function reset() {
      count = -1;
      drying = skyAt = -Infinity;
      trail = lift = pending = stamp = null;
    }
    function prepare() {
      mask = plate(cols, rows);
      sheet = paper(mask);
      color = plate();
      ash = plate();
      ash.filter = 'grayscale(1) contrast(.9) brightness(.92)';
      ash.drawImage(art.reunion, 0, 0, W, H);
      ash.filter = 'none';
      ash.fillStyle = '#26375029';
      ash.fillRect(0, 0, W, H);
      ash.save();
      ash.clip(new Path2D(ribbon));
      ash.drawImage(art.reunion, 0, 0, W, H);
      ash.restore();
      if (art['intro-brush']) {
        hand = plate(1060, 1060);
        hand.scale(.4, .4);
        if (art.sleeve) {
          hand.save();
          hand.translate(939, 922);
          hand.rotate(Math.PI / 4);
          hand.scale(1.44, .68);
          hand.rotate(-Math.PI / 4);
          hand.drawImage(art.sleeve, 0, 0, 1254, 1254);
          hand.restore();
        }
        hand.drawImage(art['intro-brush'], 0, 0, 1254, 1254);
      }
    }

    function track(drag) {
      if (!trail || trail.start !== drag.start) trail = {start:drag.start, path:[drag.start]};
      // The input ring can drop early samples during a long, slow drag.
      const path = trail.path, points = drag.points;
      const start = points.lastIndexOf(path[path.length - 1]) + 1;
      for (let i = start; i < points.length; i++) path.push(points[i]);
      if (path.length > 512) trail.path = path.filter((p, i) => !(i % 2) || i === path.length - 1);
    }
    function commit(drag) {
      if (drag) track(drag);
      pending = trail;
    }

    // Break the edges with individual bristles and flecks. The pigment
    // beneath the tip is the original full-resolution paint, never a tint.
    function bristles(path, alpha) {
      mask.save();
      mask.scale(cols / W, rows / H);
      mask.globalAlpha = alpha;
      mask.lineCap = mask.lineJoin = 'round';
      mask.strokeStyle = mask.fillStyle = 'white';
      const marks = new Path2D();
      marks.moveTo(path[0].x, path[0].y);
      for (const p of path) marks.lineTo(p.x, p.y);
      mask.lineWidth = 83;
      mask.stroke(marks);
      for (let k = 0; k < 18; k++) {
        const angle = k * 2.4, radius = 42 + hash(k) * 24;
        mask.save();
        mask.translate(radius * cos(angle), radius * sin(angle));
        mask.lineWidth = 3 + hash(k + 77) * 9;
        mask.stroke(marks);
        mask.restore();
      }
      mask.beginPath();
      for (let i = 0; i < path.length; i++) {
        const p = path[i];
        for (let j = 0; j < 5; j++) {
          const a = 6.28 * hash(i * 89 + j), r = 32 + hash(i * 19 + j) ** 2 * 65;
          const x = p.x + r * cos(a), y = p.y + r * sin(a);
          mask.moveTo(x, y);
          mask.arc(x, y, 2 + hash(i * 31 + j) * 6, 0, 6.29);
        }
      }
      mask.fill();
      mask.restore();
    }

    function reveal(now) {
      const {pixels, arrival} = sheet;
      for (let i = 0; i < arrival.length; i++) {
        const t = now - arrival[i];
        pixels.data[4 * i + 3] = t >= 34 ? 255 : t <= -34 ? 0 : 128 + t * 3.75;
      }
      mask.putImageData(pixels, 0, 0);
      if (lift) bristles(lift.path, 1 - smooth((now - lift.at) / 365));
      if (trail) bristles(trail.path, 1);
      color.globalCompositeOperation = 'source-over';
      color.drawImage(art.reunion, 0, 0, W, H);
      color.globalCompositeOperation = 'destination-in';
      color.drawImage(mask.canvas, 0, 0, W, H);
    }

    function brush(now, path, progress) {
      if (!hand || progress >= 1) return;
      const p = path[path.length - 1];
      c.save();
      c.globalAlpha = 1 - smooth(progress);
      c.translate(p.x + 46 * progress, p.y - 39 * progress);
      c.rotate(.27 * (.6 - p.x / W) + sin(now * .0037) * .018 + progress * .12);
      c.drawImage(hand.canvas, -21, -9);
      c.restore();
    }

    function breathe(now) {
      const t = now * .001;
      c.save();
      c.globalCompositeOperation = 'lighter';
      const wet = (x, y) => smooth((now - sheet.arrival[floor(x * cols / W) + cols * floor(y * rows / H)]) / 220);
      // Tiny streaks of reflected sunlight flicker between the bridge piers.
      for (let i = 1; i <= 104; i++) {
        const x = 112 + hash(i) * 536 + cos(t + i * 3) * 9, y = 735 + hash(i + 93) * 193;
        const pulse = max(0, sin(t * (2 + hash(i) * 4) + i * 91));
        c.globalAlpha = wet(x, y) * pulse ** 4 * .63;
        c.fillStyle = '#fff0a0';
        c.fillRect(x, y, 3 + pulse * hash(i + 5) * 23, 1 + hash(i) ** 3 * 3);
      }
      // Drifting pollen stays anchored to the lit part of the field.
      for (let i = 0; i < 104; i++) {
        const q = (hash(i + 9) + t * (.05 + hash(i) * .06)) % 1;
        const x = 846 + (hash(i) * 770 + q * 230) % 801, y = 908 - 553 * q;
        c.globalAlpha = wet(x, y) * sin(q * Math.PI) * (.48 + .31 * sin(i + t * 3));
        c.fillStyle = '#ffe782';
        c.beginPath();
        c.ellipse(x, y, 1 + 5 * hash(i), 1.6, t + i, 0, Math.PI * 2);
        c.fill();
      }
      const sun = wet(527, 105);
      if (sun) {
        const g = c.createRadialGradient(527, 105, 8, 527, 105, 326);
        g.addColorStop(0, '#f5cc83');
        g.addColorStop(1, '#f6b84c00');
        c.globalAlpha = (.17 + sin(t * 2) * .035) * sun;
        c.fillStyle = g;
        c.fillRect(194, 0, 660, 440);
      }
      c.restore();
    }

    // The skiffs sit at three depths below the left arch. The first wash
    // reaches them in brush order, even when painted against the current.
    const skiffs = [
      {x:147, y:845, scale:1.12, hue:'#c93727', angle:-.025},
      {x:350, y:792, scale:.87, hue:'#295e72', angle:.068},
      {x:557, y:742, scale:.69, hue:'#ab4725', angle:-.07}
    ];
    let skyAt;
    function facet(path, color, edge, width=1.6) {
      const shape = new Path2D(path);
      if (color) { c.fillStyle=color; c.fill(shape); }
      if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(shape); }
    }
    function skiff(i, now) {
      const boat = skiffs[i], t = now*.001 + 1.94*i;
      const px = floor(boat.x*cols/W) + cols*floor(boat.y*rows/H);
      const wet = smooth((now-sheet.arrival[px]-25)/316);
      if (!wet) return;
      const wave = sin(t*2.52), flicker = sin(9*t)+.41*cos(16*t);
      const x = boat.x + 14*sin(.54*t) - 27*(1-wet);
      const y = boat.y + wave*2.6 + 6*(1-wet);
      c.save();
      c.translate(x,y);
      c.scale(boat.scale,boat.scale);
      c.globalAlpha *= wet;
      c.lineCap=c.lineJoin='round';

      // Broken horizontal fragments carry the lantern and hull colours down
      // the reflected column. A darker stroke grounds the keel on the water.
      c.save();
      c.fillStyle='#19183594';
      c.beginPath();c.ellipse(0,1,49,5,0,0,Math.PI*2);c.fill();
      for (let j=0;j<29;j++) {
        const u=j/29, light=hash(j+11);
        const warp=(8+u*9)*sin(j*2.8+t*2.5)+5*cos(j*4.1+t);
        const w=(j<6 ? 42 : 19)*(1-u*.63)*(.39+light);
        c.globalAlpha=wet*(1-u)*(.73+.23*sin(t*3.1+j));
        c.fillStyle=j<4 ? boat.hue : j%4===0 ? '#fa812b' : j%2 ? '#fff7b9' : '#ffa532';
        c.fillRect(warp-w,j*2.53+2,w*2,1.5+light*1.2);
        if(j%4===3)c.fillRect(warp+w+9,2.53*j+3,12*light,1.45);
      }
      c.restore();

      c.rotate(boat.angle+.036*wave);
      if(i===1)c.scale(-1,1);
      const glow=c.createRadialGradient(-6,-32,3,-6,-32,78);
      glow.addColorStop(0,'#fffcb9ec');
      glow.addColorStop(.38,'#ffb12983');
      glow.addColorStop(1,'#ff922500');
      c.fillStyle=glow;
      c.fillRect(-85,-110,162,158);
      facet('M-64 -32L-22 -41L62 -34L24 -10L-31 -11Z','#e5902b','#703122');
      facet('M-56 -31L-15 -35L58 -33L21 -8L-31 -9Z','#8a3826');
      c.save();
      c.scale(1,.35+.65*wet);
      facet('M-38 -13L-7 -63L27 -14Z','#fff5b7','#763422');
      facet('M-7 -63L-6 -12L27 -14Z','#f8ac31');
      facet('M-7 -63L-6 -13M-35 -16L-7 -63L27 -14',null,'#fffcd4',1.8);
      c.translate(-6,-27);
      c.rotate(.11*flicker);
      c.scale(1,.89+.09*flicker);
      facet('M0 4Q-14 0 -2 -15L2 -25Q15 -4 0 4Z','#fffbe0','#ffbf37');
      c.restore();
      facet('M-64 -32L-5 -17L62 -34L38 -2L-37 0Z','#ffd261','#482239',2.6);
      facet('M-63 -31L-5 -17L-37 -1Z','#fff4b9','#b77336',1);
      facet('M-5 -17L61 -33L37 -3Z','#f59c31','#b5652c',1.1);
      facet('M-61 -31L-5 -17L60 -33M-35 -2L37 -4',null,'#fff9c4',2.2);
      facet('M-51 -20L-34 -6L34 -8L50 -24',null,boat.hue,3.3);
      for(let k=0;k<=i;k++){
        c.save();
        c.translate((k-i*.5)*13,-9);
        facet('M-6 0L0 -5L6 0L0 5Z','#fff7c7',boat.hue,1.6);
        c.restore();
      }
      c.restore();
    }
    function paperSwallows(now) {
      const u=(now-skyAt)/1000;
      if (u<0 || u>1.65) return;
      c.save();
      c.lineJoin='round';
      for(let k=0;k<5;k++){
        const travel=(u-.13-.067*k)/1.21;
        if(travel<0 || travel>1)continue;
        const x=82+1460*travel, y=251-86*sin(Math.PI*travel)-150*travel+37*sin(k*2.74);
        const flap=sin(u*14.3+k*1.66);
        c.save();
        c.translate(x,y+7*flap);
        c.rotate(-.11-.18*cos(Math.PI*travel)+.11*flap);
        const size=.70+.43*hash(k+62);
        c.scale(size,size);
        c.globalAlpha=smooth(travel*8)*smooth((1-travel)*7);
        c.save();c.scale(1,.83+.43*flap);
        facet('M-9 -3L-28 -31L-3 -17L8 -4Z','#3c4d6a','#29283e');
        facet('M-26 -30L-3 -17L8 -4Z','#f8d492');
        c.restore();
        facet('M-36 -4L8 -8L21 -6L29 -3L13 -1L1 4L-32 10L-11 0Z','#fff0ce','#362339');
        facet('M-28 8L-7 0L21 -6L7 2Z','#bc5722');
        c.save();c.scale(1,-flap);
        facet('M-6 1L-24 31L3 16L11 -1Z','#fef6cf','#4e3540');
        facet('M-6 1L-24 31L3 16Z','#577190');
        c.restore();c.restore();
      }
      c.restore();
    }
    function riverLights(s, now) {
      if (!count || !s.lanterns) return;
      let lights=0;
      for (const lamp of s.lanterns) {
        if (lamp.lit && skiffs[lamp.idx]) lights |= 1 << lamp.idx;
      }
      for (let i=0;i<skiffs.length;i++) if (lights & (1 << i)) skiff(i,now);
      if (lights===7 && count===3) paperSwallows(now);
    }

    function draw(s, now, drag) {
      if (!sheet) prepare();
      const n = s.strokes;
      if (count < 0 || n < count || n > count + 1) {
        // A checkpoint already owns its dry pigments. Never replay old strokes.
        for (let i = 0; i < sheet.zone.length; i++) sheet.arrival[i] = sheet.zone[i] < n ? -Infinity : Infinity;
        count = n;
        skyAt = -Infinity;
        stamp = null;
      }
      if (count < n) {
        const path = pending?.path || trail?.path || [{x:W/2, y:H/2}];
        spread(sheet, path, count++, now);
        if (count === 3) skyAt = now;
        drying = now + 850;
        lift = {path, at:now};
        trialEnd();
      } else if (trail && !drag) {
        lift = {path:trail.path, at:now};
        trialEnd();
      }
      if (drag) track(drag);
      if (lift && now - lift.at > 365) lift = null;
      const still = !trail && !lift && now > drying;
      if (!still || stamp !== count) {
        reveal(now);
        stamp = still ? count : null;
      }
      c.save();
      c.scale(c.canvas.width / W, c.canvas.height / H);
      c.drawImage(ash.canvas, 0, 0);
      c.drawImage(color.canvas, 0, 0);
      breathe(now);
      riverLights(s, now);
      if (trail) brush(now, trail.path, 0);
      else if (lift) brush(now, lift.path, (now - lift.at) / 190);
      c.restore();
    }
    function trialEnd() { trail = pending = null; }
    reset();
    return {draw, reset, commit};
  }
  window.createPigment = createPigment;
})();
