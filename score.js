(() => {
'use strict';
// An original score for Weaver. The intervals heard in the shuttle are also
// the opening of the melody, the flood figure and the tune after the bell.
const MAP = new Map([
  ['title', [76, 0, 0.08]],
  ['intro', [72, 0, 0]],
  ['loom', [76, 0.43, 0.68]],
  ['unfold', [86, 0.63, 0.43]],
  ['wander', [83, 0.79, 0.14]],
  ['flood', [110, 0.89, 0.11]],
  ['brush', [76, 0.92, 0.02]],
  ['apex', [64, 0.98, 0.01]],
  ['awake', [76, 0, 0.68]],
  ['exit', [72, 0, 0.55]],
  ['he', [66, 0.56, 0.15]],
  ['be-look', [65, 0.16, 0.68]],
  ['be', [65, 0.12, 0.68]],
]);

const MOTIF = [62, 69, 65, 64, 62, 60, 65, 64];
// Dm(add9), Bbmaj7, F/C, C(add9), Dm, Gm, Bbmaj7, A
const VERSE = [
  [38, 50, 57, 60, 64], [34, 53, 57, 58, 62],
  [36, 53, 57, 60, 65], [36, 52, 55, 60, 62],
  [38, 53, 57, 62, 65], [43, 50, 55, 58, 62],
  [34, 53, 57, 58, 62], [33, 52, 57, 61, 64],
];
const VERSE_MELODY = [
  [62, null, 69, 65], [64, null, 62, null],
  [60, 65, 64, null], [62, null, 55, 57],
  [62, null, 69, 72], [70, null, 69, 65],
  [65, 62, 57, null], [64, null, 61, null],
];
const INVERSE = [60, 57, 60, 55, 57, 55, 53, 55];
const FLOOD_BASS = [38, 38, 34, 35, 38, 36, 34, 33];
const FLOOD_TREM = [[57, 62], [58, 62], [57, 61], [54, 60], [57, 62], [55, 62], [58, 65], [57, 61]];
const LANDING = [[41, 48, 53, 57, 60], [36, 52, 55, 60, 64], [38, 53, 57, 62, 64], [34, 53, 57, 58, 62]];
const HUSH = [65, null, null, 60, 62, null, 57, null, 60, null, 65, null, 64, null, null, null];
const BRUSH_LINES = ['weave', 'shuttle', 'thread', 'weave-good', 'stitch'];
const ERROR_LINES = ['miss', 'mistake', 'bad-weave', 'weave-bad'];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const pitch = (note) => 440 * (2 ** ((note - 69) / 12));

function createScore() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  let context = null;
  let audio = null;
  let phase = 'title';
  let phaseAt = 0;
  let bellAt = -100;
  let cursor = 0;
  let nextBeat = 0;
  let lastMix = -1;
  let weaveIndex = 0;
  let goldIndex = 0;
  let lastGold = -10;
  let lastGlide = -10;
  let reveal = 0;
  let tension = 0;
  let muted = false;
  let stalled = false;
  let pressure = 0, nextWarning = 0;
  let intro = null;
  let sceneTime=-1;
  let voiceTimeouts = [];
  let voices = [];
  const live = new Set();

  function set(parameter, value, time, softness = 0.12) {
    parameter.setTargetAtTime(value, time, softness);
  }

  function makeNoise(length, random = Math.random) {
    const result = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
    const data = result.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = 2 * random() - 1;
    return result;
  }

  function boot() {
    context = new Context();
    const dry = context.createGain();
    const music = context.createGain();
    const room = context.createGain();
    const effects = context.createGain();
    const warning = context.createGain();
    const compressor = context.createDynamicsCompressor();
    const master = context.createGain();
    const reverb = context.createConvolver();
    const wet = context.createGain();
    compressor.threshold.value = -19;
    compressor.knee.value = 16;
    compressor.ratio.value = 3.8;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.19;
    master.gain.value = muted ? 0 : 0.88;
    music.gain.value = 0;
    room.gain.value = 0;
    wet.gain.value = 0.23;
    dry.connect(music);
    dry.connect(reverb);
    reverb.connect(wet);
    wet.connect(music);
    music.connect(compressor);
    room.connect(compressor);
    effects.connect(compressor);
    warning.gain.value = 0;
    warning.connect(compressor);
    compressor.connect(master);
    master.connect(context.destination);

    const decay = 1.65;
    const ir = context.createBuffer(2, Math.floor(context.sampleRate * decay), context.sampleRate);
    let seed = 10813;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let channel = 0; channel < ir.numberOfChannels; channel++) {
      const data = ir.getChannelData(channel);
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        data[i] = i < 660 ? 0 : (random() * 2 - 1) * (1 - t) ** 4.2 * 0.47;
      }
    }
    reverb.buffer = ir;

    const noise = makeNoise(1.8, random);
    const motor = context.createBufferSource();
    const motorShape = context.createBiquadFilter();
    const motorLevel = context.createGain();
    motor.buffer = noise;
    motor.loop = true;
    motorShape.type = 'lowpass';
    motorShape.frequency.value = 157;
    motorShape.Q.value = 0.72;
    motorLevel.gain.value = 0.18;
    motor.connect(motorShape);
    motorShape.connect(motorLevel);
    motorLevel.connect(room);
    motor.start();

    const hum = context.createOscillator();
    const humLevel = context.createGain();
    hum.type = 'triangle';
    hum.frequency.value = 49;
    humLevel.gain.value = 0.026;
    hum.connect(humLevel);
    humLevel.connect(room);
    hum.start();

    const bowWave = context.createPeriodicWave(
      Float32Array.of(0, 1, 0.4, 0.27, 0.18, 0.09, 0.05, 0.04, 0.017),
      Float32Array.of(0, 0, 0.25, -0.13, 0, 0.1, 0, 0.02, -0.01)
    );
    // A second, narrower band of machinery leaks through when the quota falls behind.
    const grinding = context.createBiquadFilter();
    grinding.type = 'bandpass';
    grinding.frequency.value = 270;
    grinding.Q.value = 1.8;
    const machinery = context.createGain();
    machinery.gain.value = .23;
    motor.connect(grinding);
    grinding.connect(machinery);
    machinery.connect(warning);
    audio = {dry, music, room, effects, master, motor, motorLevel, hum, motorShape, noise, bowWave,
      warning, grinding};
    cursor = 0;
    phaseAt = context.currentTime;
    nextBeat = phaseAt + 0.07;
    lastMix = -1;
    shapeMix(phaseAt);
  }

  function track(source, end) {
    live.add(source);
    source.addEventListener('ended', () => live.delete(source), {once: true});
    source.stop(end);
  }

  function note(midi, at, length, volume, kind = 'bow', bus = audio.dry) {
    const envelope = context.createGain();
    const filter = context.createBiquadFilter();
    const bow = kind === 'bow' || kind === 'trem';
    const attack = kind === 'bow' ? Math.min(0.34, length * 0.37) : kind === 'trem' ? 0.031 : 0.012;
    const release = bow ? 0.48 : 0.23;
    const hz = pitch(midi);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(kind === 'bass' ? 240 : kind === 'reed' ? 1520 : bow ? 2190 : 2420, at);
    filter.Q.value = bow ? 0.58 : 0.42;
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), at + attack);
    envelope.gain.setTargetAtTime(volume * (bow ? 0.83 : 0.23), at + attack, bow ? 0.31 : 0.15);
    envelope.gain.setTargetAtTime(0.0001, at + length, release / 4);
    envelope.connect(filter);
    filter.connect(bus);

    const voices = bow ? [[-5.2, 0.67], [5.3, 0.33]] : [[0, 1]];
    for (const [detune, gain] of voices) {
      const osc = context.createOscillator();
      const level = context.createGain();
      osc.frequency.setValueAtTime(hz, at);
      osc.detune.value = detune;
      if (bow) osc.setPeriodicWave(audio.bowWave);
      else osc.type = kind === 'bell' ? 'sine' : kind === 'reed' ? 'triangle' : 'sine';
      if (kind === 'bow') {
        osc.detune.linearRampToValueAtTime(detune + 3.5, at + length * 0.63);
        osc.detune.linearRampToValueAtTime(detune - 1.7, at + length + 0.08);
      }
      level.gain.value = gain;
      osc.connect(level);
      level.connect(envelope);
      osc.start(at);
      track(osc, at + length + release);
    }
  }

  function thud(at, hz = 64, volume = 0.1, length = 0.22, bus = audio.effects) {
    const osc = context.createOscillator();
    const amt = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, hz * 0.42), at + length * 0.7);
    amt.gain.setValueAtTime(0.0001, at);
    amt.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    amt.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(amt);
    amt.connect(bus);
    osc.start(at);
    track(osc, at + length + 0.01);
  }

  function grain(at, frequency, volume, length, bus = audio.effects, type = 'bandpass') {
    const source = context.createBufferSource();
    const shape = context.createBiquadFilter();
    const amt = context.createGain();
    source.buffer = audio.noise;
    shape.type = type;
    shape.frequency.value = frequency;
    shape.Q.value = type === 'bandpass' ? 1.25 : 0.55;
    amt.gain.setValueAtTime(0.0001, at);
    amt.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    amt.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(shape);
    shape.connect(amt);
    amt.connect(bus);
    source.start(at, Math.random() * 0.35);
    track(source, at + length + 0.009);
  }

  function chord(tones, at, length, volume, style = 'bow', bus = audio.dry) {
    for (let i = 0; i < tones.length; i++) {
      note(tones[i], at + i * 0.044, length - i * 0.013, volume * (i === 0 ? 0.93 : 0.63), i === 0 ? 'bass' : style, bus);
    }
  }

  // Schedule against the picture clock, so an interrupted film never
  // accumulates unseen cues. All its sound passes through one cut bus.
  function makeIntro() {
    const bus = context.createGain();
    bus.connect(audio.effects);
    const scenes = [];
    const add = (time, render) => scenes.push({time, render});
    let i = 0;

    function stereo(at, length, left, right = left) {
      if (!context.createStereoPanner) return bus;
      const node = context.createStereoPanner();
      node.pan.setValueAtTime(left, at);
      node.pan.linearRampToValueAtTime(right, at + length);
      node.connect(bus);
      return node;
    }

    // The same envelope shapes soft air, sleeves, paper and steam.
    function sweep(at, length, start, end, gain, attack, out, kind = 'air', q = 1) {
      const amp = context.createGain();
      let source, frequency;
      if (kind === 'air') {
        source = context.createBufferSource();
        source.buffer = audio.noise;
        source.loop = true;
        const color = context.createBiquadFilter();
        color.type = 'bandpass';
        color.Q.value = q;
        frequency = color.frequency;
        source.connect(color);
        color.connect(amp);
      } else {
        source = context.createOscillator();
        source.type = kind;
        frequency = source.frequency;
        source.connect(amp);
      }
      frequency.setValueAtTime(start, at);
      frequency.exponentialRampToValueAtTime(end, at + length);
      amp.gain.setValueAtTime(0, at);
      amp.gain.linearRampToValueAtTime(gain, at + length * attack);
      amp.gain.exponentialRampToValueAtTime(.0001, at + length);
      amp.connect(out);
      if (kind === 'air') source.start(at, (at * 7.3) % 1.75);
      else source.start(at);
      track(source, at + length + .015);
    }

    // Studio. Three long dry strokes and a china jar at the windowsill.
    add(0, at => {
      sweep(at, 9.1, 415, 265, .088, .31, stereo(at, 9, -.72, .53), 'air', .62);
      chord([38, 57, 60, 65], at, 3.4, .052, 'bow', bus);
    });
    add(3.45, at => chord([34, 53, 62, 69], at, 3.35, .052, 'bow', bus));
    for (const [index, midi] of [74, 81, 77, 76, 74, 72, 69].entries()) {
      add(.41 + index * .82, at => {
        note(midi, at, .7, .049, 'bell', bus);
        note(midi + 12.05, at, .4, .013, 'bell', bus);
      });
    }
    for (const [time, length, side] of [[1.15, 1.25, -.3], [2.8, 1.85, .28], [5.05, .80, -.23]]) {
      add(time, at => {
        const pan = stereo(at, length, side, -side);
        sweep(at, length, 830, 1750, .102, .4, pan);
        for (let n = 0; n < length - .08; n += .076) {
          grain(at + n, 2800 + 830 * Math.sin(n * 14), .046, .12, pan);
        }
      });
    }
    add(2.56, at => note(89, at, .094, .052, 'bell', bus));
    // The view lifts and the music drops two octaves into the passing drone.
    add(5.2, at => {
      const pan = stereo(at, 6.07, -.96, .98);
      sweep(at, 6.04, 359, 155, .51, .67, pan, 'air', .63);
      for (const hz of [91, 94.8, 187, 279]) {
        sweep(at, 6.02, hz, hz * .72, .056, .64, pan, 'triangle');
      }
    });
    add(7.18, at => {
      const pan = stereo(at, 4.27, -.92, .97);
      for (let n = 1; n < 46; n++) {
        grain(at + n * .089, 245 + 37 * Math.sin(n), .27 * Math.sin(n * Math.PI / 46), .164, pan);
      }
    });
    add(10.30, at => {
      sweep(at, 1.13, 1480, 311, .045, .82, bus, 'sine');
      sweep(at, 1.13, 2696, 502, .20, .84, bus);
    });
    for (const [time, side, level] of [[11.35, -.68, .8], [12.25, .52, .92], [13.42, -.28, 1], [19.2, 0, 1.35]]) {
      add(time, at => {
        const out = stereo(at, 1, side);
        thud(at, 96, .31 * level, 1.43, out);
        grain(at, 2970, .28 * level, .24, out);
        grain(at, 957, .46 * level, .7, out);
        sweep(at, 1.85, 184, 76, 1.29 * level, .036, out, 'air', .57);
        for (let k = 1; k <= 14; k++) {
          const tap = at + .07 + k * k * .006;
          grain(tap, 1920 + 1590 * Math.sin(k * 7), .12 * level, .19, out);
          if (k % 3 === 0) note(71 + k, tap, .09, .027, 'bell', out);
        }
      });
    }
    // Alternating footfalls, chest resonance, a short draw and a longer exhale.
    for (let n = 0; n < 16; n++) {
      add(14 + n * .327, at => {
        const foot = stereo(at, .3, n % 2 ? -.22 : .22);
        thud(at, n % 2 ? 107 : 95, .154, .235, foot);
        grain(at + .01, 396, .19, .18, foot);
        grain(at + .043, 2170, .092, .195, foot);
      });
    }
    for (const t of [14.03, 15.21, 16.32, 17.35, 18.29]) {
      add(t, at => {
        sweep(at, .41, 842, 1970, .245, .59, bus, 'air', 1.85);
        sweep(at, .43, 488, 753, .175, .66, bus);
        sweep(at + .45, .57, 792, 372, .26, .18, bus);
        sweep(at + .45, .56, 1590, 591, .14, .26, bus);
        sweep(at + .47, .39, 129, 100, .028, .17, bus, 'triangle');
      });
    }
    add(20.18, at => {
      thud(at, 85, .38, .6, bus);
      grain(at, 230, .37, .56, bus);
      sweep(at + .16, 3.9, 1652, 1615, .021, .10, bus, 'sine');
    });
    for (const t of [20.66, 21.36, 22.19, 23.18, 24.36]) {
      add(t, at => {
        thud(at, 83, .152, .29, bus);
        thud(at + .144, 75, .084, .19, bus);
      });
    }
    // Overtime. Match the last heartbeat to the first drive stroke.
    for (let n = 0; n < 22; n++) {
      add(24.5 + n * .697, at => {
        const level = n < 6 ? 1 : .34;
        thud(at, 98, .19 * level, .33, bus);
        grain(at, 691, .21 * level, .23, bus);
        grain(at + .263, 412, .19 * level, .13, bus);
        note(65, at + .266, .22, .034 * level, 'bell', bus);
        sweep(at + .22, .43, 1642, 950, .15 * level, .24, bus);
      });
    }
    add(24.5, at => {
      sweep(at, 3.6, 870, 1670, .224, .39, stereo(at, 3.6, .67, -.62));
      chord([26, 38, 45, 53], at, 3.9, .062, 'bow', bus);
    });
    for (const t of [28.81, 29.55, 30.08]) {
      add(t, at => sweep(at, .63, 350, 1782, .222, .38, bus, 'air', .61));
    }
    add(30.65, at => chord([34, 45, 53, 57], at, 2.9, .051, 'bow', bus));
    add(33.05, at => {
      grain(at, 3562, .21, .37, bus);
      sweep(at, .65, 2780, 890, .15, .46, bus);
      thud(at + .26, 148, .11, .23, bus);
    });
    add(33.73, at => chord([33, 45, 52, 61], at, 4.25, .061, 'bow', bus));
    add(36.1, at => {
      for (let n = 0; n < 12; n++) {
        grain(at + .109 * n, 2800 + 1300 * Math.sin(n * 2.5), .109, .22, bus);
      }
    });
    add(38.2, at => {
      grain(at, 1080, .26, .19, bus);
      thud(at, 122, .27, .28, bus);
      note(38, at, .91, .11, 'bass', bus);
      note(50, at, .7, .041, 'bow', bus);
    });

    scenes.sort((a, b) => a.time - b.time);
    return {
      advance(time, now) {
        while (i < scenes.length && scenes[i].time <= time + .1) {
          const scene = scenes[i++];
          if (scene.time >= time - .14) scene.render(now + Math.max(.004, scene.time - time));
        }
      },
      fade(at) { set(bus.gain, 0, at, .016); },
    };
  }

  function warn(at) {
    if (pressure <= 0) {
      nextWarning = 0;
      return;
    }
    if (nextWarning > at) return;
    nextWarning = at + 3.1 - 2.12 * pressure;
    const interval = pressure > .55 ? .165 : .255;
    for (const [pos, midi] of [70, 65].entries()) {
      const hit = at + .012 + interval * pos;
      grain(hit, 840, .14, .102, audio.warning);
      note(midi, hit, .16, .125, 'reed', audio.warning);
      note(midi + 11.7, hit, .15, .024, 'bell', audio.warning);
    }
    if (pressure > .74) thud(at + .335, 80, .147, .19, audio.warning);
  }

  function arrange(at, duration) {
    if (stalled) return;
    const bar = Math.floor(cursor / 4) % 8;
    const pulse = cursor % 4;
    if (phase === 'loom') {
      if (pulse === 0 || pulse === 2) {
        grain(at, pulse === 0 ? 340 : 527, 0.071, 0.099, audio.dry);
        thud(at, 123, pulse === 0 ? 0.036 : 0.021, 0.18, audio.dry);
      }
      if (pulse === 2) note(MOTIF[bar], at + 0.028, duration * 0.42, 0.042, 'reed');
      if (pulse === 0 && bar % 2 === 0) note(38, at, duration * 2.7, 0.068, 'bass');
      return;
    }
    if (phase === 'unfold' || phase === 'wander') {
      if(phase==='unfold'&&sceneTime>5.57&&sceneTime<9.24)return;
      if (pulse === 0) chord(VERSE[bar], at, duration * 3.94, 0.062 + reveal * 0.028);
      const melody = VERSE_MELODY[bar][pulse];
      if (melody !== null) note(melody, at + 0.027, duration * (pulse === 0 ? 1.67 : 0.82), 0.057 + 0.025 * reveal, 'reed');
      if (phase === 'wander' && pulse === 2) note(INVERSE[bar], at + duration * 0.54, duration * 1.3, 0.046, 'bow');
      if (phase === 'unfold' || pulse % 2 === 0) grain(at, pulse === 0 ? 387 : 540, 0.037, 0.1, audio.dry);
      return;
    }
    if (phase === 'flood') {
      const bass = FLOOD_BASS[bar];
      note(bass, at, duration * (pulse % 2 === 0 ? 0.81 : 0.35), 0.103 + tension * 0.055, 'bass');
      thud(at, pulse === 0 ? 77 : 68, (pulse % 2 === 0 ? 0.17 : 0.085) * (0.67 + tension * 0.55), 0.27, audio.dry);
      if (pulse === 2 || tension > 0.61) {
        grain(at + 0.03, 390 + tension * 140, 0.1, 0.16, audio.dry);
      }
      const trem = FLOOD_TREM[bar];
      note(trem[pulse % 2], at, duration * 0.45, 0.058 + tension * 0.04, 'trem');
      note(trem[(pulse + 1) % 2], at + duration * 0.54, duration * 0.38, 0.043 + tension * 0.031, 'trem');
      if (pulse === 0 && bar % 2 === 0) note(MOTIF[bar] + 12, at, duration * 1.5, 0.041, 'bow');
      return;
    }
    if (phase === 'brush') {
      if (pulse === 0) chord(LANDING[bar % 4], at, duration * 3.9, 0.087);
      if (pulse === 0 || pulse === 3) note(MOTIF[(bar * 2 + (pulse === 3 ? 1 : 0)) % 8] + 12, at, duration * 1.36, 0.08, 'bow');
      if (pulse === 2) note(LANDING[bar % 4][2] + 12, at + 0.07, duration * 0.72, 0.048, 'reed');
      return;
    }
    if (phase === 'apex') {
      if (cursor === 0) {
        chord([41, 48, 53, 57, 60, 64, 65, 69], at, 4.1, 0.12);
        const climb = [60, 65, 69, 72, 77];
        for (let i = 0; i < climb.length; i++) note(climb[i], at + i * 0.172, 1.8 - i * 0.13, 0.068 + i * 0.009, 'bow');
        thud(at + 0.04, 54, 0.13, 0.48, audio.dry);
      }
      return;
    }
    if (phase === 'he') {
      if (pulse === 0) chord(LANDING[bar % 4].slice(0, 4), at, duration * 3.8, 0.043);
      const melody = HUSH[cursor % HUSH.length];
      if (melody !== null) note(melody, at, duration * 1.55, 0.060, 'reed');
    }
    if ((phase === 'be' || phase === 'be-look') && pulse === 0) {
      note(38, at, 2.3, 0.10, 'bass');
      note(39, at + 0.26, 1.7, 0.048, 'bow');
    }
  }

  function shapeMix(at) {
    const [, score, room] = MAP.get(phase) || MAP.get('title');
    set(audio.music.gain, score * (1 - pressure * .36) * (stalled ? 0.23 : phase === 'flood' ? 0.85 + tension * 0.15 : 1), at, score ? 0.22 : 0.035);
    set(audio.room.gain, stalled ? room * 0.30 : room, at, 0.24);
    set(audio.motorLevel.gain, stalled ? 0 : 0.18, at, 0.10);
    set(audio.motorShape.frequency, 151 + (phase === 'flood' ? tension * 110 : reveal * 38), at, 0.25);
    set(audio.warning.gain, pressure ? .34 + pressure * .61 : 0, at, pressure ? .10 : .035);
    set(audio.grinding.frequency, 190 + pressure * 510, at, .16);
  }

  function bell() {
    if (!context || context.currentTime < bellAt + 0.4) return;
    const at = context.currentTime + 0.003;
    bellAt = at;
    audio.music.gain.cancelScheduledValues(at);
    set(audio.music.gain, 0, at, 0.025);
    // Unequal partials, not a musical chord: two physical hits and metal tail.
    for (const offset of [0, 0.29]) {
      const beat = at + offset;
      grain(beat, 769, 0.15, 0.24);
      for (const [interval, length, volume] of [[66, 1.33, 0.17], [75.24, 1.14, 0.087], [86.3, 0.81, 0.058], [94.1, 0.39, 0.03]]) {
        note(interval, beat, length, volume * (offset ? 0.83 : 1), 'bell', audio.effects);
      }
    }
  }

  function silenceVoices() {
    for (const timer of voiceTimeouts) clearTimeout(timer);
    voiceTimeouts = [];
    for (const voice of voices) {
      voice.pause();
      voice.currentTime = 0;
    }
    voices = [];
  }

  function speech(parts, canSpeak) {
    if (typeof Audio !== 'function') return;
    silenceVoices();
    for (const [delay, clip, volume, rate] of parts) {
      voiceTimeouts.push(setTimeout(() => {
        if (muted || !canSpeak()) return;
        const voice = new Audio(`assets/voices/${clip}.wav`);
        voice.volume = volume;
        voice.playbackRate = rate;
        voices.push(voice);
        voice.addEventListener('ended', () => { voices = voices.filter((item) => item !== voice); }, {once: true});
        voice.play().catch(() => { voices = voices.filter((item) => item !== voice); });
      }, delay));
    }
  }

  // Trigger on the film's clock so that pausing freezes the next sound.
  function scene(t,at) {
    const cross=x=>sceneTime<x&&t>=x;
    if(phase==='unfold'){
      for(const hit of [.65,1.24,1.74,2.14,2.48,2.77,3.04,3.28,3.53,3.82,4.19,4.75,5.62]){
        if(!cross(hit))continue;
        grain(at,1430,.095,.15);thud(at+.04,104,.14,.13);
        grain(at+.078,4900,.046,.046);
      }
      if(cross(6.18))grain(at,270,.095,1.26);
      if(cross(7.52))grain(at,410,.048,1.02);
      if(cross(9.32))cue('dye',.52);
      if(cross(17.94))cue('boat',.62);
      for(const start of [11.4,13.4,15.5]){
        if(cross(start)){
          grain(at,1900,.14,.59);
          grain(at+.1,490,.21,1.04);
          grain(at+.16,2800,.042,1.2);
        }
      }
    }
    if(phase==='he'||phase==='unfold'){
      const wind=phase==='he'?1.25:18.25;
      if(cross(wind)){
        grain(at,620,.19,1.63);
        for(let i=0;i<5;i++)note([98,101,96,105,103][i],at+.158*i,.11,.022,'reed',audio.effects);
      }
    }
    if(phase==='he'){
      if(cross(3.55))cue('clasp',.56);
      if(cross(5.1)){grain(at,1200,.14,.34);grain(at+.15,2700,.094,.5);}
      for(let i=0;i<16;i++)if(cross(7+i*.212))grain(at,2550+(i%3)*750,.046,.19);
      if(cross(10.8))cue('dye',.72);
      if(cross(12.4))grain(at,810,.18,1.9);
    }
    if(phase==='be'){
      if(cross(.15))grain(at,1350,.137,.38);
      if(cross(.62)){
        thud(at,123,.124,.105);
        grain(at,2600,.046,.16);
        note(83,at,1.24,.026,'bell',audio.effects);
      }
      if(cross(2.05))thud(at,247,.056,.158);
      if(cross(3.15))grain(at,462,.092,1.83);
      if(cross(5.1))grain(at,1130,.055,1.85);
      if(cross(6.18))cue('boat',.52);
      if(cross(9.02))chord([50,57,64],at,3.6,.045,'bow');
    }
    sceneTime=t;
  }

  function start() {
    if (!Context) return Promise.resolve(false);
    if (!context || context.state === 'closed') boot();
    if (context.state === 'running') return Promise.resolve(true);
    return context.resume().then(() => true, () => false);
  }

  function cue(name, strength = 1, x=.5) {
    if (!context || !audio || context.state !== 'running') return;
    const at = context.currentTime + 0.008;
    const force = clamp(Number(strength) || 1, 0.2, 1.25);
    if (name === 'bell') {
      bell();
    } else if(name==='swallow'){
      const pitch=force<.75?81:force<.87?84:88;
      note(pitch,at,.3,.064,'bell',audio.effects);
      grain(at,2410,.055,.115);
      grain(at+.09,1490,.038,.106);
    } else if(name==='lantern'){
      [62,69,77,81].forEach((m,i)=>note(m,at+.097*i,1.35,.084*force,'bell',audio.effects));
      chord([50,57,65],at+.08,1.73,.058,'bow');
      grain(at,578,.116,.82);
    } else if(name==='boat'||name==='wind'||name==='harmony'){
      const music=name==='boat'?[74,81,77]:name==='wind'?[74,77,81]:[65,72,77,81,86];
      music.forEach((m,i)=>note(m,at+.15*i,.74,.058*force,i===0?'reed':'bell',audio.effects));
      if(name!=='harmony')grain(at+.23,name==='boat'?398:1180,.089*force,1.08);
    } else if(name==='crumble'){
      thud(at,53,.25*force,.64);
      for(let i=0;i<7;i++){
        grain(at+i*.063,240+225*i,force*(.225-.024*i),.26);
        thud(at+.04+i*.078,89+i*21,.093*force,.12);
      }
    } else if(name==='clear'||name==='pluck'){
      if(name==='clear')grain(at,325,.21*force,.53);
      [50,62,69,76].forEach((v,i)=>note(v,at+i*.039,.38,.087*force,'bell',audio.effects));
      thud(at,127,.15,.21);
    } else if (name === 'wage') {
      for (const [k, midi] of [76, 83, 88].entries()) {
        const strike = at + .068 * k;
        note(midi, strike, .27, .092 * force, 'bell', audio.effects);
        note(midi + 15.26, strike, .165, .031 * force, 'bell', audio.effects);
        grain(strike, 4100, .047 * force, .065);
      }
    } else if (name === 'fine') {
      thud(at, 124, .18, .21);
      note(58, at, .19, .115, 'reed', audio.effects);
      note(51, at + .13, .34, .114, 'reed', audio.effects);
    } else if (name === 'relief') {
      grain(at, 1660, .143, .88);
      chord([38, 53, 57, 64], at, 1.31, .068, 'bow', audio.effects);
    } else if (name === 'dye') {
      [62, 65, 69, 74, 81].forEach((n, i) =>
        note(n, at + i * .085, .58, .064 * force, 'bell', audio.effects));
    } else if (name === 'sail') {
      grain(at, 540, .24 * force, .16);
      grain(at + .072, 1620, .16 * force, .22);
      thud(at + .102, 133, .13 * force, .34);
      for (let i = 0; i < 6; i++) {
        grain(at + .143 * i, 390 + 310 * i, (.19 - i * .02) * force, .78);
      }
    } else if (name === 'collect') {
      goldIndex = at-lastGold>.89 ? 0 : (goldIndex+1)%6;
      lastGold=at;
      const gold=[74,77,81,84,86,89][goldIndex];
      note(gold,at,.32,.087*force,'bell');
      note(gold+12,at+.025,.18,.035*force,'bell');
      grain(at,5500,.021,.065);
    } else if (['pickUp','glide','catch','tension','ringTouch'].includes(name)) {
      if(name==='glide'&&at-lastGlide<.044)return;
      let out=audio.effects;
      if(context.createStereoPanner){
        const pan=context.createStereoPanner();
        pan.pan.setValueAtTime(clamp((x-.5)*1.66,-.72,.72),at);
        pan.connect(out);
        out=pan;
      }
      if(name==='pickUp'){
        thud(at,185,.108*force,.099,out);
        grain(at+.019,1250,.068*force,.099,out);
      }else if(name==='glide'){
        lastGlide=at;
        grain(at,620+870*x,.106*force,.154,out);
        grain(at,3200,.037*force,.078,out);
      }else if(name==='tension'){
        grain(at,460,.145*force,.22,out);
        note(52,at+.017,.19,.083*force,'reed',out);
      }else if(name==='catch'){
        thud(at,257,.137*force,.088,out);
        grain(at+.028,2100,.112*force,.092,out);
      }else{
        note(81,at,.245,.065*force,'bell',out);
        thud(at,154,.109*force,.13,out);
      }
    } else if (name === 'bounce') {
      thud(at,172,.15,.34);
      [50,57,62,69].forEach((m,i)=>note(m,at+i*.038,.28,.047,'reed'));
      grain(at,812,.1,.39);
    } else if (name === 'splash') {
      thud(at,87,.13,.42);
      [256,640,950,2800].forEach((hz,i)=>grain(at+i*.045,hz,.18-i*.023,.54));
    } else if (name === 'supervisor') {
      speech([[0,'supervisor',.38,1.035],[2830,'apology',.31,1.13]], () => ['loom','wander','flood'].includes(phase));
    } else if (BRUSH_LINES.includes(name)) {
      grain(at, 1830, 0.108 * force, 0.17, audio.effects, 'lowpass');
      grain(at + 0.065, 498, 0.16 * force, 0.083);
      thud(at + 0.064, weaveIndex % 2 ? 109 : 96, 0.16 * force, 0.15);
      if (phase === 'loom' || phase === 'unfold') {
        note(MOTIF[weaveIndex % MOTIF.length], at + 0.052, 0.23, 0.057 * force, 'reed');
      }
      weaveIndex++;
    } else if (ERROR_LINES.includes(name)) {
      grain(at, 820, 0.17 * force, 0.16);
      thud(at + 0.04, 72, 0.085 * force, 0.17);
    } else if (['release', 'pull', 'beam', 'gate', 'lever', 'brace', 'failure', 'danger'].includes(name)) {
      const heaviest = ['beam', 'gate', 'failure'].includes(name);
      grain(at, heaviest ? 290 : 960, (heaviest ? 0.19 : 0.105) * force, heaviest ? 0.4 : 0.18);
      thud(at + 0.025, heaviest ? 66 : 112, (heaviest ? 0.21 : 0.11) * force, 0.25);
    } else if (['rescue', 'grip', 'clasp', 'hold', 'hand', 'link'].includes(name)) {
      grain(at, 573, 0.083 * force, 0.14);
      [50, 57, 62].forEach((midi, index) => note(midi, at + 0.1 * index, 0.49, 0.066 * force, 'bow'));
    } else if (['brush', 'stroke', 'paint'].includes(name)) {
      grain(at, 1662, 0.11 * force, 0.39);
      [64, 69, 72].forEach((midi, index) => note(midi, at + 0.065 * index, 0.68, 0.055 * force, 'reed'));
    } else if(name==='silkStep'){
      grain(at,1930,.084*force,.12);
      note(69,at,.16,.034*force,'reed',audio.effects);
    } else if(name==='boardStep'){
      thud(at,173,.099*force,.12);
      grain(at+.022,1180,.048*force,.107);
    } else if(name==='land'){
      thud(at,76,.116*force,.204);
      grain(at+.035,780,.108*force,.166);
    } else if(name==='strain'){
      thud(at,152,.086*force,.142);
      grain(at,648,.096*force,.151);
    } else if (['step', 'slide', 'jump'].includes(name)) {
      grain(at, 325, 0.07 * force, 0.12);
      thud(at, 101, 0.065 * force, 0.13);
    }
  }

  function update(state) {
    stalled = Boolean(state.paused);
    reveal = clamp(Number(state.reveal) || 0, 0, 1);
    tension = clamp(Number(state.tension) || 0, 0, 1);
    const next = MAP.has(state.phase) ? state.phase : 'title';
    const canWork = next === 'loom' || next === 'wander' || next === 'flood';
    const previousPressure = pressure;
    pressure = canWork ? clamp(Number(state.pressure) || 0, 0, 1) : 0;
    if (!!previousPressure !== !!pressure) lastMix = -1;
    if (!context || !audio || context.state === 'closed') {
      phase = next;
      return;
    }
    const at = context.currentTime;
    if (next !== phase) {
      sceneTime=-1;
      if (intro) {
        intro.fade(at);
        intro = null;
      }
      phase = next;
      phaseAt = at;
      cursor = 0;
      nextBeat = at + 0.028;
      lastMix = -1;
      if (['title','he','be','awake','unfold'].includes(phase)) silenceVoices();
    }
    if (context.state !== 'running') return;
    if (at - lastMix > 0.085) {
      lastMix = at;
      shapeMix(at);
    }
    warn(at);
    if(phase==='he'||phase==='be'||phase==='unfold')scene(state.introTime||0,at);
    if (phase === 'intro') {
      intro ??= makeIntro();
      intro.advance(Math.max(0, Number(state.introTime) || 0), at);
      return;
    }
    // Returning from a background tab skips overdue events. At most a short
    // lookahead is in flight when a narrative cut changes the arrangement.
    if (nextBeat < at - 0.16) nextBeat = Math.max(phaseAt + 0.028, at + 0.029);
    const bpm = (MAP.get(phase) || MAP.get('title'))[0] + (phase === 'flood' ? 22 * tension : 0);
    const duration = 60 / bpm;
    while (nextBeat < at + 0.12) {
      arrange(nextBeat, duration);
      cursor++;
      nextBeat += duration;
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (muted) silenceVoices();
    if (audio && context) set(audio.master.gain, muted ? 0 : 0.88, context.currentTime, 0.044);
    return muted;
  }

  function reset() {
    silenceVoices();
    weaveIndex = 0;
    lastGold = lastGlide = -10;
    pressure = nextWarning = 0;
    cursor = 0;
    bellAt = -100;
    reveal = 0;
    tension = 0;
    phase = 'title';
    stalled = false;
    if (!context || !audio) return;
    const at = context.currentTime;
    if (intro) {
      intro.fade(at);
      intro = null;
    }
    for (const item of live) {
      // Sources already scheduled or naturally done can both be silenced here.
      try { item.stop(at + 0.01); } catch { /* ended */ }
    }
    live.clear();
    phaseAt = at;
    nextBeat = at + 0.03;
    lastMix = -1;
    shapeMix(at);
  }

  function stop() {
    reset();
    if (!context || !audio) return;
    audio.motor.stop();
    audio.hum.stop();
    context.close().catch(() => {});
    context = null;
    audio = null;
  }

  function suspend() {
    silenceVoices();
    if (context && context.state==='running') context.suspend();
  }

  return {start, update, cue, setMuted, reset, stop, suspend};
}

window.createWeaverScore = createScore;
})();
