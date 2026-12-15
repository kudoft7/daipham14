/**
 * 裝甲典藏館 — Pure Web Audio API Tank Engine & Combat Sound Synthesizer
 * 無須外部音檔，純瀏覽器即時合成燃氣渦輪引擎、V12/V8 柴油引擎、履帶行進聲、
 * 主砲擊發、裝填聲、裝甲跳彈與爆炸音效。
 */
(function (global) {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var muted = false;
  var noiseBuffer = null;

  var engineState = {
    running: false,
    type: 'diesel',
    nodes: null,
    throttle: 0,
    previewTimer: null
  };

  function ensureContext() {
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);
      noiseBuffer = createNoiseBuffer(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx) {
    var length = audioCtx.sampleRate * 2;
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    var lastOut = 0;
    for (var i = 0; i < length; i++) {
      var white = Math.random() * 2 - 1;
      // Warm pink/brown tinted noise for deep mechanical exhaust
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    return buffer;
  }

  function createWhiteNoiseBuffer(audioCtx) {
    var length = audioCtx.sampleRate * 1.2;
    var buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function detectEngineType(tank) {
    if (!tank) return 'diesel';
    var eng = (tank.engine || '').toLowerCase();
    if (eng.indexOf('渦輪引擎') !== -1 || eng.indexOf('agt1500') !== -1 || eng.indexOf('turbine') !== -1) {
      return 'turbine';
    }
    if (tank.powerHp && tank.powerHp <= 1250) {
      return 'v8-diesel';
    }
    return 'diesel';
  }

  function getEngineLabel(tank) {
    var type = detectEngineType(tank);
    if (type === 'turbine') return '燃氣渦輪引擎';
    if (type === 'v8-diesel') return 'V8 渦輪柴油引擎';
    return 'V12 重型柴油引擎';
  }

  /* --------------------------------------------------------------------------
     Continuous Tank Engine Synthesizer
     -------------------------------------------------------------------------- */
  function startEngine(tank) {
    var audioCtx = ensureContext();
    if (!audioCtx) return false;

    stopEngine();

    var type = detectEngineType(tank);
    var now = audioCtx.currentTime;

    var engineGain = audioCtx.createGain();
    engineGain.gain.setValueAtTime(0.001, now);
    engineGain.gain.linearRampToValueAtTime(0.28, now + 0.35);
    engineGain.connect(masterGain);

    var nodes = {
      engineGain: engineGain,
      stopList: []
    };

    if (type === 'turbine') {
      // M1A2 Abrams AGT1500 Gas Turbine: dual whine harmonics + roaring jet exhaust
      var whine1 = audioCtx.createOscillator();
      var whine2 = audioCtx.createOscillator();
      whine1.type = 'sine';
      whine2.type = 'triangle';
      whine1.frequency.setValueAtTime(640, now);
      whine2.frequency.setValueAtTime(1280, now);

      var whineGain = audioCtx.createGain();
      whineGain.gain.setValueAtTime(0.11, now);

      var exhaust = audioCtx.createBufferSource();
      exhaust.buffer = noiseBuffer;
      exhaust.loop = true;

      var exhaustFilter = audioCtx.createBiquadFilter();
      exhaustFilter.type = 'bandpass';
      exhaustFilter.frequency.setValueAtTime(240, now);
      exhaustFilter.Q.setValueAtTime(1.1, now);

      var exhaustGain = audioCtx.createGain();
      exhaustGain.gain.setValueAtTime(0.45, now);

      whine1.connect(whineGain);
      whine2.connect(whineGain);
      whineGain.connect(engineGain);

      exhaust.connect(exhaustFilter);
      exhaustFilter.connect(exhaustGain);
      exhaustGain.connect(engineGain);

      whine1.start(now);
      whine2.start(now);
      exhaust.start(now);

      nodes.whine1 = whine1;
      nodes.whine2 = whine2;
      nodes.whineGain = whineGain;
      nodes.exhaustFilter = exhaustFilter;
      nodes.exhaustGain = exhaustGain;
      nodes.stopList.push(whine1, whine2, exhaust);
    } else {
      // Heavy V12 / V8 Diesel: deep cylinder chug + sub-bass + turbo whistle
      var baseFreq = type === 'v8-diesel' ? 42 : 34;

      var subOsc = audioCtx.createOscillator();
      subOsc.type = 'sawtooth';
      subOsc.frequency.setValueAtTime(baseFreq, now);

      var harmOsc = audioCtx.createOscillator();
      harmOsc.type = 'triangle';
      harmOsc.frequency.setValueAtTime(baseFreq * 2.01, now);

      // Cylinder combustion LFO pulse
      var lfo = audioCtx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(type === 'v8-diesel' ? 14 : 11.5, now);

      var lfoDepth = audioCtx.createGain();
      lfoDepth.gain.setValueAtTime(0.16, now);

      var pulseGain = audioCtx.createGain();
      pulseGain.gain.setValueAtTime(0.52, now);

      var lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(175, now);
      lowpass.Q.setValueAtTime(2.6, now);

      // Exhaust mechanical rumble
      var rumble = audioCtx.createBufferSource();
      rumble.buffer = noiseBuffer;
      rumble.loop = true;

      var rumbleFilter = audioCtx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.setValueAtTime(135, now);

      var rumbleGain = audioCtx.createGain();
      rumbleGain.gain.setValueAtTime(0.36, now);

      // Turbocharger spool whistle
      var turbo = audioCtx.createOscillator();
      turbo.type = 'sine';
      turbo.frequency.setValueAtTime(860, now);

      var turboGain = audioCtx.createGain();
      turboGain.gain.setValueAtTime(0.004, now);

      subOsc.connect(lowpass);
      harmOsc.connect(lowpass);
      lowpass.connect(pulseGain);
      lfo.connect(lfoDepth);
      lfoDepth.connect(pulseGain.gain);
      pulseGain.connect(engineGain);

      rumble.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(engineGain);

      turbo.connect(turboGain);
      turboGain.connect(engineGain);

      subOsc.start(now);
      harmOsc.start(now);
      lfo.start(now);
      rumble.start(now);
      turbo.start(now);

      nodes.baseFreq = baseFreq;
      nodes.subOsc = subOsc;
      nodes.harmOsc = harmOsc;
      nodes.lfo = lfo;
      nodes.lowpass = lowpass;
      nodes.rumbleGain = rumbleGain;
      nodes.turbo = turbo;
      nodes.turboGain = turboGain;
      nodes.stopList.push(subOsc, harmOsc, lfo, rumble, turbo);
    }

    // Track clatter layer (activated only when moving)
    var trackNoise = audioCtx.createBufferSource();
    trackNoise.buffer = noiseBuffer;
    trackNoise.loop = true;

    var trackFilter = audioCtx.createBiquadFilter();
    trackFilter.type = 'bandpass';
    trackFilter.frequency.setValueAtTime(420, now);
    trackFilter.Q.setValueAtTime(3.2, now);

    var trackLfo = audioCtx.createOscillator();
    trackLfo.type = 'square';
    trackLfo.frequency.setValueAtTime(9, now);

    var trackLfoGain = audioCtx.createGain();
    trackLfoGain.gain.setValueAtTime(0.05, now);

    var trackGain = audioCtx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);

    trackNoise.connect(trackFilter);
    trackFilter.connect(trackGain);
    trackLfo.connect(trackLfoGain);
    trackLfoGain.connect(trackGain.gain);
    trackGain.connect(engineGain);

    trackNoise.start(now);
    trackLfo.start(now);

    nodes.trackGain = trackGain;
    nodes.trackLfo = trackLfo;
    nodes.stopList.push(trackNoise, trackLfo);

    engineState.running = true;
    engineState.type = type;
    engineState.nodes = nodes;
    engineState.throttle = 0;

    return true;
  }

  function setThrottle(throttle, speedRatio) {
    if (!engineState.running || !engineState.nodes || !ctx) return;
    var t = Math.max(0, Math.min(1, throttle || 0));
    var sp = Math.max(0, Math.min(1, typeof speedRatio === 'number' ? speedRatio : t));
    var now = ctx.currentTime;
    var n = engineState.nodes;
    engineState.throttle = t;

    if (engineState.type === 'turbine') {
      n.whine1.frequency.setTargetAtTime(640 + t * 540, now, 0.08);
      n.whine2.frequency.setTargetAtTime(1280 + t * 920, now, 0.08);
      n.whineGain.gain.setTargetAtTime(0.11 + t * 0.14, now, 0.08);
      n.exhaustFilter.frequency.setTargetAtTime(240 + t * 480, now, 0.09);
      n.exhaustGain.gain.setTargetAtTime(0.42 + t * 0.36, now, 0.09);
    } else {
      var f = n.baseFreq * (1 + t * 1.15);
      n.subOsc.frequency.setTargetAtTime(f, now, 0.07);
      n.harmOsc.frequency.setTargetAtTime(f * 2.01, now, 0.07);
      n.lfo.frequency.setTargetAtTime(11 + t * 18, now, 0.07);
      n.lowpass.frequency.setTargetAtTime(175 + t * 310, now, 0.08);
      n.rumbleGain.gain.setTargetAtTime(0.35 + t * 0.32, now, 0.08);
      n.turbo.frequency.setTargetAtTime(860 + t * 1150, now, 0.12);
      n.turboGain.gain.setTargetAtTime(0.004 + t * 0.042, now, 0.12);
    }

    if (n.trackGain && n.trackLfo) {
      n.trackGain.gain.setTargetAtTime(sp > 0.04 ? 0.04 + sp * 0.12 : 0.0001, now, 0.06);
      n.trackLfo.frequency.setTargetAtTime(7 + sp * 16, now, 0.06);
    }
  }

  function stopEngine() {
    if (engineState.previewTimer) {
      global.clearTimeout(engineState.previewTimer);
      engineState.previewTimer = null;
    }
    if (!engineState.running || !engineState.nodes) {
      engineState.running = false;
      engineState.nodes = null;
      return;
    }
    var n = engineState.nodes;
    try {
      if (ctx && n.engineGain) {
        var now = ctx.currentTime;
        n.engineGain.gain.cancelScheduledValues(now);
        n.engineGain.gain.setTargetAtTime(0.0001, now, 0.05);
      }
      var stops = n.stopList.slice();
      global.setTimeout(function () {
        for (var i = 0; i < stops.length; i++) {
          try {
            stops[i].stop();
            stops[i].disconnect();
          } catch (e) {}
        }
        try {
          if (n.engineGain) n.engineGain.disconnect();
        } catch (e) {}
      }, 180);
    } catch (e) {}

    engineState.running = false;
    engineState.nodes = null;
  }

  /**
   * 3.2-second Engine Rev Preview (for Dossier Modal & Hangar)
   */
  function playEngineRevPreview(tank, onEnd) {
    var ok = startEngine(tank);
    if (!ok) {
      if (onEnd) onEnd();
      return;
    }
    setThrottle(0.1, 0);

    var t1 = global.setTimeout(function () {
      setThrottle(0.95, 0.25);
    }, 380);

    var t2 = global.setTimeout(function () {
      setThrottle(0.55, 0.15);
    }, 1500);

    var t3 = global.setTimeout(function () {
      setThrottle(0.9, 0.2);
    }, 2050);

    var t4 = global.setTimeout(function () {
      setThrottle(0.05, 0);
    }, 2650);

    engineState.previewTimer = global.setTimeout(function () {
      global.clearTimeout(t1);
      global.clearTimeout(t2);
      global.clearTimeout(t3);
      global.clearTimeout(t4);
      stopEngine();
      if (onEnd) onEnd();
    }, 3300);
  }

  /* --------------------------------------------------------------------------
     Combat Sound FX: 120mm/125mm Cannon, Reload Clank, Armor Hit, Explosion
     -------------------------------------------------------------------------- */
  function playCannonFire(isPlayer) {
    var audioCtx = ensureContext();
    if (!audioCtx || muted) return;
    var now = audioCtx.currentTime;
    var vol = isPlayer ? 0.92 : 0.55;

    // 1. Sub-bass muzzle concussion thump
    var osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isPlayer ? 155 : 130, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.34);

    var thumpGain = audioCtx.createGain();
    thumpGain.gain.setValueAtTime(vol, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(thumpGain);
    thumpGain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.44);

    // 2. High-energy blast crack + acoustic echo
    var whiteBuf = createWhiteNoiseBuffer(audioCtx);
    var noise = audioCtx.createBufferSource();
    noise.buffer = whiteBuf;

    var filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlayer ? 2400 : 1400, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.52);

    var blastGain = audioCtx.createGain();
    blastGain.gain.setValueAtTime(vol * 0.95, now);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(filter);
    filter.connect(blastGain);
    blastGain.connect(masterGain);
    noise.start(now);
    noise.stop(now + 0.58);

    // 3. Breech recoil metallic clank (player only)
    if (isPlayer) {
      global.setTimeout(function () {
        playReloadClank();
      }, 420);
    }
  }

  function playReloadClank() {
    var audioCtx = ensureContext();
    if (!audioCtx || muted) return;
    var now = audioCtx.currentTime;

    var osc = audioCtx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);

    var bandpass = audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(980, now);
    bandpass.Q.setValueAtTime(4.5, now);

    var gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    osc.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playHit(isRicochet) {
    var audioCtx = ensureContext();
    if (!audioCtx || muted) return;
    var now = audioCtx.currentTime;

    if (isRicochet) {
      // Metallic armor ricochet ping
      var ping = audioCtx.createOscillator();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(1650 + Math.random() * 450, now);
      ping.frequency.exponentialRampToValueAtTime(580, now + 0.24);

      var pGain = audioCtx.createGain();
      pGain.gain.setValueAtTime(0.26, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      ping.connect(pGain);
      pGain.connect(masterGain);
      ping.start(now);
      ping.stop(now + 0.28);
    } else {
      // Heavy armor penetration crunch
      var impact = audioCtx.createOscillator();
      impact.type = 'sawtooth';
      impact.frequency.setValueAtTime(220, now);
      impact.frequency.exponentialRampToValueAtTime(48, now + 0.18);

      var iGain = audioCtx.createGain();
      iGain.gain.setValueAtTime(0.45, now);
      iGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      impact.connect(iGain);
      iGain.connect(masterGain);
      impact.start(now);
      impact.stop(now + 0.22);
    }
  }

  function playExplosion() {
    var audioCtx = ensureContext();
    if (!audioCtx || muted) return;
    var now = audioCtx.currentTime;

    var boom = audioCtx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(92, now);
    boom.frequency.exponentialRampToValueAtTime(18, now + 0.78);

    var boomGain = audioCtx.createGain();
    boomGain.gain.setValueAtTime(0.95, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    boom.connect(boomGain);
    boomGain.connect(masterGain);
    boom.start(now);
    boom.stop(now + 0.9);

    var debris = audioCtx.createBufferSource();
    debris.buffer = createWhiteNoiseBuffer(audioCtx);

    var filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + 0.95);

    var dGain = audioCtx.createGain();
    dGain.gain.setValueAtTime(0.72, now);
    dGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    debris.connect(filter);
    filter.connect(dGain);
    dGain.connect(masterGain);
    debris.start(now);
    debris.stop(now + 1.05);
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.04);
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  global.TankAudioEngine = {
    detectEngineType: detectEngineType,
    getEngineLabel: getEngineLabel,
    startEngine: startEngine,
    setThrottle: setThrottle,
    stopEngine: stopEngine,
    playEngineRevPreview: playEngineRevPreview,
    playCannonFire: playCannonFire,
    playReloadClank: playReloadClank,
    playHit: playHit,
    playExplosion: playExplosion,
    setMuted: setMuted,
    isMuted: isMuted
  };
})(window);
