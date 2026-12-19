(() => {
  'use strict';

  const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number(n) || 0));
  const tau = Math.PI * 2;
  const cooldown = new Map([
    ['knock', 0.23], ['castoff', .75], ['blast', 0.18], ['wings', 0.25], ['birdHit', 0.095], ['pigeon', 0.55],
    ['start', 0.17], ['brake', 0.155], ['bump', 0.19]
  ]);

  // One revolution of the drive. Integer cycles keep the seam phase-continuous.
  function motor(ctx) {
    const data = ctx.createBuffer(1, 12000, 12000);
    const samples = data.getChannelData(0);
    let grains = 0, rumble = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = tau * i / samples.length;
      const shaft = 73 * t + 0.06 * Math.sin(5 * t);
      grains += 0.32 * (Math.random() * 2 - 1 - grains);
      rumble += 0.09 * (grains - rumble);
      const friction = (grains - rumble) * Math.min(1, i / 192, (samples.length - i) / 192);
      samples[i] = 0.018 * Math.sin(shaft) + 0.012 * Math.sin(2 * shaft)
        + (0.009 + 0.003 * Math.sin(13 * t)) * Math.sin(3 * shaft)
        + 0.004 * Math.sin(6 * shaft + Math.sin(9 * t)) + 0.0016 * Math.sin(881 * t)
        + 0.014 * friction;
    }
    return data;
  }

  // Bake a quiet stereo harbour bed in small passes after the first gesture.
  // Once ready, one looping source plays it without timers or per-frame work.
  function harbor(ctx, ready) {
    const rate = 8000, length = 32 * rate;
    const data = ctx.createBuffer(2, length, rate);
    const left = data.getChannelData(0), right = data.getChannelData(1);
    const laps = [1.87, 7.15, 9.2, 15.8, 18.24, 20.6, 27.2, 30.35];
    let lap = 0;
    let cursor = 0, timer, swell = 0, surge = 0, l = 0, r = 0, roll = 0;
    function fill() {
      const end = Math.min(length, cursor + 8192);
      for (; cursor < end; cursor++) {
        const t = cursor / rate;
        // Slow swell and short wind chop reach the two sides of the pier out of phase.
        if (!(cursor % 40)) {
          swell = (0.51 + 0.31 * Math.sin(1.34 * t + Math.sin(t * 0.75)) + 0.17 * Math.sin(3.11 * t)) ** 2;
          surge = (0.54 + 0.38 * Math.sin(1.91 * t + 0.8) + 0.08 * Math.cos(t * 3.9)) ** 2;
        }
        roll += 0.087 * (Math.random() * 2 - 1 - roll);
        l += 0.57 * (Math.random() * 2 - 1 - l);
        r += 0.45 * (Math.random() * 2 - 1 - r);
        const wash = roll * (0.013 + swell * 0.016 + surge * 0.009);
        let a = wash + l * (0.0021 + swell * 0.009);
        let b = wash + r * (0.0021 + surge * 0.009);
        // Water curls around a pile and drains away on alternate sides.
        const age = t - laps[lap];
        if (age > 0 && age < 1) {
          const pull = Math.min(1, age * 12) * Math.exp(-4.6 * age);
          const flecks = Math.sin(tau * (338 + lap * 19 + age * 370) * age);
          const lapSound = pull * (roll * 0.043 + r * 0.014 + flecks * 0.003);
          a += lapSound * (lap % 2 ? 1 : 0.42);
          b += lapSound * (lap % 2 ? 0.42 : 1);
        } else if (age >= 1) lap++;
        // The distant horn bends slightly as its valve closes.
        if (t > 10.8 && t < 14.5) {
          for (let j = 0; j < 2; j++) {
            const u = t - 10.8 - j * 0.34;
            if (u <= 0) continue;
            const air = Math.min(1, u * 3.8) * Math.exp(-Math.max(0, u - 1.19) * 2.13);
            const phase = tau * (144.8 * u - 0.73 * u * u) + 0.14 * Math.sin(u * 9);
            const horn = air * (0.0051 * Math.sin(phase) + 0.0022 * Math.sin(phase * 2.006)
              + 0.0024 * Math.sin(phase * 1.491));
            a += horn * (j ? 0.36 : 0.66);
            b += horn * (j ? 0.22 : 1);
          }
        }
        // A far winch and two knocks from the loading bay.
        const u = t - (t < 16 ? 3.7 : 22.4);
        if (u > 0 && u < 3.5) {
          const reel = Math.sin(u * Math.PI / 3.5) ** 2;
          const phase = tau * (189 * u + 6.3 * u * u);
          const tick = u - (u < 2.9 ? 2.57 : 2.9);
          let machine = reel * (0.0033 * Math.sin(phase) + 0.0012 * Math.sin(phase * 2.03));
          if (tick > 0) machine += Math.exp(-21 * tick) * (0.009 * Math.sin(tau * 358 * tick) + 0.008 * l);
          a += machine;
          b += machine * 0.52;
        }
        const seam = Math.min(1, cursor / 560, (length - cursor) / 560);
        left[cursor] = a * seam;
        right[cursor] = b * seam;
      }
      if (cursor < length) timer = setTimeout(fill, 1);
      else ready(data);
    }
    timer = setTimeout(fill, 1);
    return () => clearTimeout(timer);
  }

  // Bake each one-shot once. Times are in ms. Positive bends settle down to pitch.
  function clip(ctx, name, hardness) {
    const rate = name === 'blast' || name === 'wings' ? Math.min(ctx.sampleRate, 24000) : ctx.sampleRate;
    const wave = new Float32Array(Math.ceil(rate * (name === 'blast' ? 1.65 : 0.85)));
    let end = 0;
    function layer(at, hz, tail, level, bend = 0, attack = 0.65) {
      const first = Math.round(at * rate / 1000);
      const count = Math.round(tail * rate / 1000);
      const fall = Math.exp(-4.6 / count);
      const rise = 1000 / (attack * rate);
      const band = 1 - Math.exp(-tau * hz / rate);
      let env = 1, phase = 0, fast = 0, mid = 0, low = 0;
      for (let i = 0; i < count; i++) {
        let value;
        if (bend === null) {
          fast += band * (Math.random() * 2 - 1 - fast);
          mid += band * (fast - mid);
          low += band * 0.3 * (mid - low);
          value = mid - low;
        } else {
          phase += tau / rate * (hz + bend * env * env);
          value = Math.sin(phase);
        }
        wave[first + i] += level * value * env * Math.min(1, i * rise, (count - i) * rise);
        env *= fall;
      }
      end = Math.max(end, first + count);
    }
    const scrape = (at, hz, tail, level, attack) => layer(at, hz, tail, level, null, attack);
    function latch(at, weight, pitch) {
      scrape(at, 3200, 42, weight * 0.34);
      layer(at, 460 * pitch, 64, weight * 0.11, 100);
      layer(at + 1, 1471 * pitch, 99, weight * 0.061);
      layer(at + 3, 2253 * pitch, 73, weight * 0.022);
    }
    function chime(at, hz, tail, weight) {
      layer(at, hz, tail, weight, -13, 3);
      layer(at + 1, hz * 2.014, tail * 0.59, weight * 0.16, 0, 4);
      layer(at + 4, hz * 0.5, tail * 0.93, weight * 0.26, 0, 6);
    }
    switch (name) {
      case 'knock':
        // Two short knuckle strikes and a softer shop bell from the back room.
        for(const at of [0,128]){
          const f=at?1.07:1;
          scrape(at,2650,30,.37);layer(at,335*f,118,.57,61);
          layer(at,178*f,166,.38,34);layer(at,970*f,60,.15,98);
        }
        chime(288,1243,379,.096);
        break;
      case 'castoff':
        // A short, slightly detuned two-reed ship whistle.
        for(const hz of [156,157.6,233.8]){
          layer(0,hz,842,.32,1.2,66);layer(15,hz*2,728,.12,2.2,54);
          layer(32,hz*3,619,.11,2.3,59);
        }
        scrape(13,710,690,.12,27);
        break;
      case 'bell':
        chime(0,659,495,.31);chime(138,989,497,.29);
        break;
      case 'fryer':
        // A tin roof buckling, the fryer popping and loose change ringing.
        scrape(0,3900,116,.62);layer(1,79,347,.31,218,2);
        scrape(20,790,462,.74,7);scrape(42,4200,666,.27,25);
        latch(46,.84,.67);chime(165,1350,291,.094);
        for(let i=0;i<16;i++){
          const at=95+i*38+12*Math.random();
          layer(at,285+376*Math.random(),88,.059,412,1);
          scrape(at,2470,45,.19);
        }
        break;
      case 'timber':
        layer(0,107,187,.255,89);scrape(0,1460,116,.58);
        for(const at of [26,71,140,214]){
          scrape(at,3150,86,.25);layer(at,167+at,88,.085,61);
        }
        break;
      case 'glass':
        scrape(0,4630,127,.52);
        for(let i=0;i<11;i++)chime(2+i*i*3,1480+(i*431%1750),107+12*i,.071-i*.004);
        break;
      case 'metal':
        latch(0,1,.63);latch(123,.43,.95);layer(7,292,313,.1,85);
        scrape(32,1670,328,.27,8);
        break;
      case 'short':
        latch(0,.8,1.6);layer(18,112,424,.122,830,7);
        for(let i=0;i<6;i++)scrape(28+i*43,4100,55,.3);
        break;
      case 'horn':
        scrape(0,820,463,.52,34);
        for(const hz of [174,221,349])layer(21,hz,767,.094,-18,52);
        break;
      case 'blast':
        // Initial crack, hull resonance, then scattered fittings reaching the water.
        scrape(0, 2390, 99, 0.63);
        layer(1, 61, 495, 0.27, 159, 3);
        layer(6, 107, 312, 0.13, 106, 5);
        scrape(6, 452, 543, 0.92, 11);
        scrape(64, 183, 707, 0.85, 38);
        latch(82, 0.39, 0.67);
        latch(146, 0.24, 1.12);
        scrape(148, 728, 1240, 0.43, 67);
        scrape(245, 2670, 1380, 0.19, 123);
        scrape(403, 332, 1160, 0.48, 183);
        for (let i = 0; i < 47; i++) {
          const at = 195 + i * 19 + 39 * Math.random();
          const hz = 415 + 1170 * Math.random();
          const volume = (1 - i / 54) * (0.014 + 0.019 * Math.random());
          layer(at, hz, 35 + Math.random() * 75, volume, -hz * 0.34, 2);
          scrape(at, 2130, 60, volume * 1.6);
        }
        break;
      case 'wings':
        for (let bird = 0; bird < 3; bird++) {
          for (let beat = 0; beat < 5; beat++) {
            const at = bird * 41 + beat * (108 + bird * 9) + Math.random() * 13;
            const strength = (1 - beat * 0.154) / (1 + bird * 0.54);
            scrape(at, 865, 112, 0.43 * strength, 15);
            scrape(at + 8, 2710, 69, 0.13 * strength, 8);
            layer(at + 6, 129, 72, 0.028 * strength, 83, 8);
            scrape(at + 57, 1470, 78, 0.13 * strength, 11);
          }
        }
        break;
      case 'swoop':
        // Flapping from the approach side accelerates into the dive.
        for (const at of [0, 206, 385, 532, 673]) {
          scrape(at, 940, 148, .34, 20);
          scrape(at + 8, 3350, 95, .14, 16);
        }
        layer(14, 535, 230, .093, -231, 23);
        layer(162, 686, 258, .11, -268, 28);
        layer(165, 1372, 210, .028, -536, 23);
        break;
      case 'ram':
        latch(4, .73, .82);
        layer(0, 145, 264, .26, 86, 2);
        scrape(3, 635, 205, .46, 6);
        // Fall through to the squawk over the rattle of the crate.
      case 'birdHit':
        // Soft thump, a startled double coo and a pair of wing beats.
        scrape(0, 1950, 80, .5);
        layer(0, 103, 126, .23, 225, 1);
        layer(21, 610, 147, .19, -315, 11);
        layer(23, 1220, 123, .055, -630, 10);
        layer(108, 347, 286, .17, 390, 13);
        layer(110, 694, 221, .052, 780, 13);
        for (const at of [185, 307, 468]) {
          scrape(at, 1120, 128, .42, 12);
          scrape(at + 5, 3200, 77, .18, 7);
        }
        break;
      case 'pigeon':
        for (const [at, tail, hz, level] of [[0, 167, 338, 0.054], [177, 348, 284, 0.065]]) {
          const first = Math.round(at * rate / 1000);
          const count = Math.round(tail * rate / 1000);
          let phase = 0;
          for (let i = 0; i < count; i++) {
            const t = i / count;
            const arch = Math.sin(Math.PI * t);
            phase += tau / rate * (hz + 31 * arch - 24 * t + 4 * Math.sin(19 * t));
            wave[first + i] += level * arch * arch *
              (Math.sin(phase) + 0.18 * Math.sin(2 * phase) + 0.056 * Math.sin(3 * phase));
          }
          scrape(at, 570, tail, 0.057, 43);
        }
        break;
      case 'impact': {
        const h = hardness;
        // Face board, resonating frame, then the small loose fittings.
        layer(0, 86, 235 + 159 * h, 0.28, 72, 2);
        layer(0, 174, 166, 0.153, 36);
        layer(2, 312, 112, 0.088, 28);
        scrape(0, 920 + 1800 * h, 69, 0.46 + 0.33 * h);
        layer(5, 571, 91, 0.074);
        layer(23, 125, 190, 0.09 * h, 46, 3);
        latch(29, 0.22 + 0.34 * h, 0.86);
        if (h > 0.5) {
          latch(77, 0.34 * h, 1.07);
          scrape(102, 1030, 158, 0.15 * h, 3);
        }
        break;
      }
      case 'drop':
        latch(0, 1.06, 1.09);
        layer(5, 172, 118, 0.126, 77);
        latch(49, 0.93, 0.82);
        layer(51, 122, 198, 0.134, 84);
        scrape(56, 2210, 315, 0.51, 13);
        scrape(83, 910, 371, 0.35, 38);
        layer(60, 197, 301, 0.056, 240, 10);
        latch(167, 0.28, 0.63);
        break;
      case 'spawn':
        scrape(0, 1420, 182, 0.21, 23);
        latch(67, 0.56, 0.75);
        layer(74, 162, 143, 0.094, 38);
        break;
      case 'start':
        latch(0, 0.41, 0.69);
        layer(2, 123, 119, 0.079, 56);
        layer(8, 263, 241, 0.044, -159, 21);
        scrape(3, 1050, 143, 0.22, 5);
        break;
      case 'brake':
        scrape(0, 1240, 203, 0.28, 9);
        layer(3, 185, 191, 0.051, 218, 7);
        latch(57, 0.32, 0.59);
        layer(59, 116, 132, 0.079, 48);
        break;
      case 'bump':
        layer(0, 81, 231, 0.214, 86, 2);
        layer(2, 204, 127, 0.137, 34);
        scrape(0, 1250, 151, 0.43, 2);
        latch(8, 0.64, 0.71);
        latch(89, 0.37, 0.69);
        layer(90, 125, 142, 0.08, 17);
        break;
      case 'tilted':
        latch(0, 0.31, 0.67);
        layer(2, 319, 278, 0.123, 149, 5);
        layer(4, 639, 198, 0.03, 293, 5);
        scrape(16, 910, 111, 0.147);
        break;
      case 'land':
      case 'steady':
        chime(0, 470, 221, 0.105);
        chime(103, 705, 294, 0.096);
        break;
      case 'perfect':
        chime(0, 590, 275, 0.114);
        chime(82, 885, 323, 0.103);
        chime(171, 1180, 448, 0.087);
        layer(176, 590, 472, 0.043, 0, 7);
        break;
      case 'over':
        layer(0, 98, 581, 0.18, 216, 12);
        layer(6, 148, 650, 0.064, 305, 10);
        scrape(87, 450, 498, 0.36, 21);
        latch(227, 0.35, 0.66);
        break;
      case 'reset':
        latch(0, 0.51, 0.9);
        layer(14, 431, 207, 0.072, -214, 8);
        break;
      case 'ui':
        layer(0, 670, 69, 0.075, 144);
        scrape(0, 2180, 29, 0.135);
        break;
      default: return null;
    }
    const data = ctx.createBuffer(1, end, rate);
    data.getChannelData(0).set(wave.subarray(0, end));
    return data;
  }

  globalThis.YardSound = class YardSound {
    constructor() {
      this.Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      this.unavailable = !this.Audio;
      this.enabled = true;
      this.paused = false;
      this.clips = new Map();
      this.lastPlay = new Map();
      this.voices = new Set();
      this.onVisibility = () => this.sync();
    }

    unlock() {
      if (this.unavailable) return;
      try {
        if (!this.ctx) {
          const ctx = this.ctx = new this.Audio();
          this.master = ctx.createGain();
          this.master.gain.value = 0;
          // Leave 12 dB of mixing headroom. Only overlapping peaks enter the soft knee.
          this.output = ctx.createWaveShaper();
          this.output.curve = Float32Array.from({length: 2049}, (_, i) => {
            const x = (i - 1024) / 256;
            return Math.abs(x) <= 0.62 ? x :
              Math.sign(x) * (0.62 + 0.27 * Math.tanh((Math.abs(x) - 0.62) / 0.27));
          });
          this.master.connect(this.output);
          this.output.connect(ctx.destination);
          this.hits = ctx.createGain();
          this.hits.connect(this.master);
          this.drive = ctx.createGain();
          this.drive.gain.value = 0;
          this.drive.connect(this.master);
          this.motor = ctx.createBufferSource();
          this.motor.buffer = motor(ctx);
          this.motor.loop = true;
          this.motor.connect(this.drive);
          this.motor.start();
          globalThis.document?.addEventListener('visibilitychange', this.onVisibility);
          return this.sync();
        }
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      } catch {
        this.dispose();
      }
    }

    setEnabled(enabled) {
      this.enabled = !!enabled;
      this.sync();
    }

    setPaused(paused) {
      this.paused = !!paused;
      this.sync();
    }

    sync() {
      const active = this.enabled && !this.paused && !globalThis.document?.hidden;
      if (!this.ctx || this.active === active) return;
      this.active = active;
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(active ? 0.2 : 0, now, 0.004);
      this.rpm = 0;
      this.peak = 0;
      this.lastPlay.clear();
      this.hits.gain.cancelScheduledValues(now);
      this.hits.gain.setTargetAtTime(1, now, 0.01);
      if (!active) {
        this.drive.gain.cancelScheduledValues(now);
        this.drive.gain.setTargetAtTime(0, now, 0.004);
        for (const source of this.voices) source.stop(now + 0.024);
      } else {
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
        if (!this.ambience && !this.cancelHarbor) {
          this.preparePierSounds();
          this.cancelHarbor = harbor(this.ctx, data => {
            this.cancelHarbor = null;
            const bed = this.ambience = this.ctx.createBufferSource();
            bed.buffer = data;
            bed.loop = true;
            bed.connect(this.master);
            bed.start();
          });
        }
      }
    }

    // Build the heavier one-shots between frames, before the first drop.
    // Playback still builds a missing clip immediately if the user beats us to it.
    preparePierSounds() {
      const ctx = this.ctx;
      const names = ['knock','castoff','bell','birdHit', 'blast', 'over', 'wings', 'fryer', 'timber', 'glass', 'short', 'horn', 'metal'];
      const next = () => {
        if (this.ctx !== ctx) return;
        this.bufferFor(names.shift(), 0);
        if (names.length) schedule();
      };
      const schedule = () => {
        if (globalThis.requestIdleCallback) globalThis.requestIdleCallback(next, {timeout: 140});
        else setTimeout(next, 50);
      };
      schedule();
    }

    bufferFor(name, hardness) {
      const key = name + ':' + hardness;
      if (!this.clips.has(key)) {
        const data = clip(this.ctx, name, hardness);
        if (data) this.clips.set(key, data);
      }
      return this.clips.get(key);
    }

    motion(speed, dt = 1 / 60) {
      if (!this.active) return;
      const v = clamp(Math.abs(speed));
      if (!v && !this.rpm && !this.peak) return;
      const now = this.ctx.currentTime;
      this.rpm += (v - this.rpm) * (1 - Math.exp(-clamp(dt, 0, 0.12) / (v > this.rpm ? 0.062 : 0.087)));
      if (this.rpm < 0.002) this.rpm = 0;
      if (v >= 0.065) {
        if (!this.peak) this.play('start', 0.76);
        this.peak = Math.max(v, this.peak);
      } else if (this.peak && v < 0.035) {
        if (now - (this.lastPlay.get('bump') ?? -1) >= 0.12) this.play('brake', 0.44 + this.peak * 0.46);
        this.peak = 0;
      }
      this.motor.playbackRate.setTargetAtTime(0.59 + this.rpm * 0.89, now, 0.019);
      const gain = this.drive.gain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(1.36 * Math.sqrt(this.rpm), now, 0.019);
      gain.setTargetAtTime(0, now + 0.15, 0.044); // Coast to a stop if frames stall.
    }

    play(name, power = 1, pan = 0) {
      const p = clamp(power);
      // Leave room for warning calls when many boxes are rattling at once.
      const cue = name === 'swoop' || name === 'ram' || name === 'birdHit' || name === 'blast';
      if (!this.active || !p || this.voices.size >= (cue ? 15 : 12)) return;
      const ctx = this.ctx;
      const impact = name === 'impact';
      const gap = cooldown.get(name) ?? 0.045;
      if (ctx.currentTime - this.lastPlay.get(name) < gap) return;
      const hardness = impact ? Math.round(3 * p) / 3 : 0;
      const buffer = this.bufferFor(name, hardness);
      if (!buffer) return;
      this.lastPlay.set(name, ctx.currentTime);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (name === 'blast') {
        const now = ctx.currentTime;
        this.hits.gain.cancelScheduledValues(now);
        this.hits.gain.setTargetAtTime(1 - p * 0.68, now, 0.002);
        this.hits.gain.setTargetAtTime(1, now + 0.31, 0.094);
      }
      if (impact || name === 'spawn' || name === 'drop' || name === 'wings' || name === 'pigeon') {
        source.playbackRate.value = 0.96 + Math.random() * 0.08;
      }
      const gain = ctx.createGain();
      gain.gain.value = p ** 0.72;
      const stereo = ctx.createStereoPanner?.();
      source.connect(gain);
      if (stereo) {
        stereo.pan.value = clamp(pan, -1, 1) * 0.78;
        gain.connect(stereo);
      }
      (stereo || gain).connect(impact || name === 'over' ? this.hits : this.master);
      this.voices.add(source);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        stereo?.disconnect();
        this.voices.delete(source);
      };
      source.start();
    }

    dispose() {
      this.unavailable = true;
      this.active = false;
      this.cancelHarbor?.();
      this.cancelHarbor = this.ambience = null;
      globalThis.document?.removeEventListener('visibilitychange', this.onVisibility);
      this.voices.clear();
      this.clips.clear();
      this.lastPlay.clear();
      this.ctx?.close().catch(() => {});
      this.ctx = this.master = this.output = this.hits = this.drive = this.motor = null;
    }
  };
})();
