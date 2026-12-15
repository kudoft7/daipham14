/**
 * 裝甲典藏館 — 2D Tactical Tank Battle Arena (Pure Vanilla JavaScript Canvas)
 * 結合 12 國現役主力戰車真實數據（裝甲、功重比、自動裝彈速度、引擎類型）的實彈對戰模式。
 */
(function (global) {
  'use strict';

  var HIGHSCORE_KEY = 'armor_archive_battle_highscore_v1';
  var CANVAS_W = 1040;
  var CANVAS_H = 580;

  var OBSTACLES = [
    { x: 245, y: 120, w: 96, h: 42, label: '掩體 A' },
    { x: 245, y: 418, w: 96, h: 42, label: '掩體 B' },
    { x: 699, y: 120, w: 96, h: 42, label: '掩體 C' },
    { x: 699, y: 418, w: 96, h: 42, label: '掩體 D' },
    { x: 472, y: 244, w: 96, h: 92, label: '中央堡壘' }
  ];

  var battle = {
    initialized: false,
    state: 'MENU', // 'MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT'
    playerTankId: 'leopard-2a7',
    enemyTankId: 't-90m',
    difficulty: 'standard', // 'standard' | 'elite'
    wave: 1,
    maxWaves: 3,
    score: 0,
    highScore: loadHighScore(),
    shotsFired: 0,
    shotsHit: 0,
    kills: 0,
    canvas: null,
    ctx: null,
    rafId: null,
    lastTime: 0,
    shakeTime: 0,
    shakeStrength: 0,
    mouse: { x: CANVAS_W * 0.7, y: CANVAS_H * 0.5, down: false },
    keys: {},
    player: null,
    enemies: [],
    shells: [],
    particles: [],
    floatingTexts: [],
    tracks: [],
    wrecks: []
  };

  function loadHighScore() {
    try {
      var val = parseInt(global.localStorage.getItem(HIGHSCORE_KEY) || '0', 10);
      return isNaN(val) ? 0 : val;
    } catch (e) {
      return 0;
    }
  }

  function saveHighScore(val) {
    battle.highScore = Math.max(battle.highScore, val);
    try {
      global.localStorage.setItem(HIGHSCORE_KEY, String(battle.highScore));
    } catch (e) {}
  }

  function getData() {
    return global.ARMOR_ARCHIVE_DATA;
  }

  function getTank(id) {
    var data = getData();
    if (!data) return null;
    for (var i = 0; i < data.tanks.length; i++) {
      if (data.tanks[i].id === id) return data.tanks[i];
    }
    return data.tanks[0];
  }

  function computeCombatStats(tank) {
    var hasAutoloader = (tank.loaderType || '').indexOf('自動裝彈') !== -1;
    var maxHp = Math.round(105 + (tank.weightTons - 40) * 2.1);
    var maxSpeed = Math.round(115 + (tank.powerToWeight - 18) * 6.5);
    var turnSpeed = 1.85 + Math.max(0, (tank.powerToWeight - 18) * 0.06);
    var reloadSec = hasAutoloader ? 1.45 : 1.85;
    var shellDamage = (tank.mainGun || '').indexOf('125') !== -1 || (tank.mainGun || '').indexOf('55倍徑') !== -1 ? 36 : 32;
    var shellSpeed = (tank.mainGun || '').indexOf('55倍徑') !== -1 ? 660 : 600;

    return {
      maxHp: maxHp,
      maxSpeed: Math.max(105, Math.min(185, maxSpeed)),
      turnSpeed: turnSpeed,
      reloadSec: reloadSec,
      shellDamage: shellDamage,
      shellSpeed: shellSpeed,
      hasAutoloader: hasAutoloader
    };
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function stepAngle(current, target, maxStep) {
    var diff = normalizeAngle(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  function circleRectCollide(cx, cy, r, rect) {
    var closestX = clamp(cx, rect.x, rect.x + rect.w);
    var closestY = clamp(cy, rect.y, rect.y + rect.h);
    var dx = cx - closestX;
    var dy = cy - closestY;
    return dx * dx + dy * dy < r * r;
  }

  function resolveObstacleCollision(entity, radius) {
    entity.x = clamp(entity.x, radius + 12, CANVAS_W - radius - 12);
    entity.y = clamp(entity.y, radius + 12, CANVAS_H - radius - 12);

    for (var i = 0; i < OBSTACLES.length; i++) {
      var rect = OBSTACLES[i];
      var closestX = clamp(entity.x, rect.x, rect.x + rect.w);
      var closestY = clamp(entity.y, rect.y, rect.y + rect.h);
      var dx = entity.x - closestX;
      var dy = entity.y - closestY;
      var distSq = dx * dx + dy * dy;
      if (distSq < radius * radius) {
        var dist = Math.sqrt(distSq) || 0.001;
        var push = radius - dist;
        entity.x += (dx / dist) * push;
        entity.y += (dy / dist) * push;
      }
    }
  }

  function hasLineOfSight(x1, y1, x2, y2) {
    var steps = 16;
    for (var s = 1; s < steps; s++) {
      var t = s / steps;
      var px = x1 + (x2 - x1) * t;
      var py = y1 + (y2 - y1) * t;
      for (var i = 0; i < OBSTACLES.length; i++) {
        var o = OBSTACLES[i];
        if (px >= o.x && px <= o.x + o.w && py >= o.y && py <= o.y + o.h) {
          return false;
        }
      }
    }
    return true;
  }

  /* --------------------------------------------------------------------------
     Entity Creation & Wave Spawning
     -------------------------------------------------------------------------- */
  function createTankEntity(tankData, x, y, angle, isPlayer, diffScale) {
    var stats = computeCombatStats(tankData);
    var hpScale = isPlayer ? 1 : diffScale;
    var maxHp = Math.round(stats.maxHp * hpScale);
    return {
      isPlayer: isPlayer,
      tankData: tankData,
      stats: stats,
      x: x,
      y: y,
      radius: 22,
      hullAngle: angle,
      turretAngle: angle,
      speed: 0,
      hp: maxHp,
      maxHp: maxHp,
      reloadTimer: isPlayer ? 0 : 1.0,
      recoil: 0,
      boostCooldown: 0,
      boostTimer: 0,
      trackDist: 0,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      aiStrafeTimer: 1.5 + Math.random() * 2,
      bodyColor: isPlayer ? '#3B4A3C' : '#6A3B2D',
      trimColor: isPlayer ? '#232D24' : '#4A261B'
    };
  }

  function spawnWave(waveNum) {
    var data = getData();
    var primaryEnemy = getTank(battle.enemyTankId);
    var count = waveNum === 1 ? 1 : waveNum === 2 ? 2 : 3;
    var diffScale = battle.difficulty === 'elite' ? 1.15 : 0.88;

    var spawnPoints = [
      { x: CANVAS_W - 110, y: CANVAS_H * 0.5 },
      { x: CANVAS_W - 125, y: 110 },
      { x: CANVAS_W - 125, y: CANVAS_H - 110 }
    ];

    battle.enemies = [];
    for (var i = 0; i < count; i++) {
      var chosen = primaryEnemy;
      if (i > 0 && data && data.tanks.length > 2) {
        var pool = data.tanks.filter(function (t) {
          return t.id !== battle.playerTankId;
        });
        chosen = pool[(waveNum * 3 + i * 2) % pool.length];
      }
      var pt = spawnPoints[i % spawnPoints.length];
      var enemy = createTankEntity(chosen, pt.x, pt.y, Math.PI, false, diffScale);
      enemy.reloadTimer = 1.2 + i * 0.55;
      battle.enemies.push(enemy);
    }

    addFloatingText(CANVAS_W / 2, 74, '第 ' + waveNum + ' 波敵軍裝甲接近（' + count + ' 輛）', '#2B362C');
  }

  /* --------------------------------------------------------------------------
     Effects & Combat Helpers
     -------------------------------------------------------------------------- */
  function triggerShake(duration, strength) {
    battle.shakeTime = Math.max(battle.shakeTime, duration);
    battle.shakeStrength = Math.max(battle.shakeStrength, strength);
  }

  function addFloatingText(x, y, text, color) {
    battle.floatingTexts.push({
      x: x,
      y: y,
      vy: -36,
      text: text,
      color: color || '#181715',
      life: 1.0,
      maxLife: 1.0
    });
  }

  function spawnParticles(x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, life) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = speedMin + Math.random() * (speedMax - speedMin);
      battle.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color: color,
        life: life * (0.65 + Math.random() * 0.5),
        maxLife: life
      });
    }
  }

  function fireShell(shooter) {
    if (shooter.reloadTimer > 0) return;
    shooter.reloadTimer = shooter.isPlayer
      ? shooter.stats.reloadSec
      : shooter.stats.reloadSec * (battle.difficulty === 'elite' ? 1.15 : 1.55);
    shooter.recoil = 7.5;

    var barrelLen = 34;
    var mx = shooter.x + Math.cos(shooter.turretAngle) * barrelLen;
    var my = shooter.y + Math.sin(shooter.turretAngle) * barrelLen;

    battle.shells.push({
      fromPlayer: shooter.isPlayer,
      x: mx,
      y: my,
      prevX: mx,
      prevY: my,
      vx: Math.cos(shooter.turretAngle) * shooter.stats.shellSpeed,
      vy: Math.sin(shooter.turretAngle) * shooter.stats.shellSpeed,
      damage: shooter.stats.shellDamage,
      life: 2.2
    });

    if (shooter.isPlayer) {
      battle.shotsFired++;
      triggerShake(0.14, 5.5);
    }

    spawnParticles(mx, my, 10, '#E89B3C', 60, 190, 2.5, 6, 0.28);
    spawnParticles(mx, my, 8, '#78716C', 20, 75, 4, 10, 0.55);

    if (global.TankAudioEngine) {
      global.TankAudioEngine.playCannonFire(shooter.isPlayer);
    }
  }

  function applyDamageToTank(target, shell) {
    // Directional armor angle calculation: frontal armor mitigates damage, flank/rear deals bonus
    var impactAngle = Math.atan2(shell.y - target.y, shell.x - target.x);
    var relAngle = Math.abs(normalizeAngle(impactAngle - target.hullAngle));
    var dmg = shell.damage;
    var label = '-' + dmg;
    var color = '#8E3B23';
    var isRicochet = false;

    if (relAngle < 0.52) {
      // Strong frontal composite armor hit (or occasional ricochet)
      if (Math.random() < 0.22) {
        dmg = Math.round(dmg * 0.25);
        label = '正面跳彈 -' + dmg;
        color = '#57534E';
        isRicochet = true;
      } else {
        dmg = Math.round(dmg * 0.8);
        label = '正面裝甲 -' + dmg;
      }
    } else if (relAngle > 2.25) {
      // Rear engine deck critical penetration
      dmg = Math.round(dmg * 1.35);
      label = '車尾擊穿 -' + dmg;
      color = '#B91C1C';
    } else {
      label = '側面命中 -' + dmg;
    }

    target.hp = Math.max(0, target.hp - dmg);
    addFloatingText(target.x, target.y - 26, label, color);
    spawnParticles(shell.x, shell.y, isRicochet ? 14 : 18, isRicochet ? '#F5D061' : '#D9532F', 80, 240, 2, 5, 0.38);

    if (global.TankAudioEngine) {
      global.TankAudioEngine.playHit(isRicochet);
    }

    if (target.isPlayer) {
      triggerShake(0.18, 7);
    } else {
      battle.shotsHit++;
    }

    if (target.hp <= 0) {
      spawnParticles(target.x, target.y, 34, '#D9532F', 50, 260, 4, 11, 0.78);
      spawnParticles(target.x, target.y, 24, '#292524', 20, 110, 6, 15, 1.15);
      triggerShake(0.32, 11);

      if (global.TankAudioEngine) {
        global.TankAudioEngine.playExplosion();
      }

      if (target.isPlayer) {
        endBattle('DEFEAT');
      } else {
        battle.kills++;
        battle.score += 250 * battle.wave;
        saveHighScore(battle.score);
        battle.wrecks.push({
          x: target.x,
          y: target.y,
          hullAngle: target.hullAngle,
          turretAngle: target.turretAngle + 0.4
        });
      }
    }
  }

  /* --------------------------------------------------------------------------
     Game Loop Update & Rendering
     -------------------------------------------------------------------------- */
  function update(dt) {
    if (battle.state !== 'PLAYING' || !battle.player) return;

    var p = battle.player;

    // 1. Player Controls (WASD / Arrows + Shift Boost)
    var forward = (battle.keys['KeyW'] || battle.keys['ArrowUp'] ? 1 : 0) -
                  (battle.keys['KeyS'] || battle.keys['ArrowDown'] ? 1 : 0);
    var steer = (battle.keys['KeyD'] || battle.keys['ArrowRight'] ? 1 : 0) -
                (battle.keys['KeyA'] || battle.keys['ArrowLeft'] ? 1 : 0);

    if ((battle.keys['ShiftLeft'] || battle.keys['ShiftRight'] || battle.keys['KeyE']) && p.boostCooldown <= 0) {
      p.boostTimer = 1.4;
      p.boostCooldown = 6.0;
      addFloatingText(p.x, p.y - 30, '渦輪增壓加速!', '#2B362C');
    }

    if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);
    if (p.boostCooldown > 0) p.boostCooldown = Math.max(0, p.boostCooldown - dt);

    var boostMult = p.boostTimer > 0 ? 1.42 : 1.0;
    var targetSpeed = forward * p.stats.maxSpeed * boostMult * (forward < 0 ? 0.62 : 1.0);
    p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 6.5);

    if (steer !== 0) {
      p.hullAngle = normalizeAngle(p.hullAngle + steer * p.stats.turnSpeed * dt);
    }

    p.x += Math.cos(p.hullAngle) * p.speed * dt;
    p.y += Math.sin(p.hullAngle) * p.speed * dt;
    resolveObstacleCollision(p, p.radius);

    // Leave subtle tread marks
    p.trackDist += Math.abs(p.speed) * dt;
    if (p.trackDist > 12) {
      p.trackDist = 0;
      battle.tracks.push({ x: p.x, y: p.y, angle: p.hullAngle, alpha: 0.24 });
      if (battle.tracks.length > 260) battle.tracks.shift();
    }

    // Smooth turret tracking toward mouse
    var aimAngle = Math.atan2(battle.mouse.y - p.y, battle.mouse.x - p.x);
    p.turretAngle = stepAngle(p.turretAngle, aimAngle, 3.8 * dt);

    if (p.reloadTimer > 0) p.reloadTimer = Math.max(0, p.reloadTimer - dt);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 28);

    if (battle.mouse.down || battle.keys['Space']) {
      fireShell(p);
    }

    // Update live engine pitch & track audio based on throttle and speed
    if (global.TankAudioEngine) {
      var throttleInput = (forward !== 0 || steer !== 0) ? (p.boostTimer > 0 ? 1.0 : 0.78) : 0.08;
      var speedRatio = Math.min(1, Math.abs(p.speed) / p.stats.maxSpeed);
      global.TankAudioEngine.setThrottle(throttleInput, speedRatio);
    }

    // 2. Enemy Tank AI
    for (var i = battle.enemies.length - 1; i >= 0; i--) {
      var e = battle.enemies[i];
      if (e.hp <= 0) {
        battle.enemies.splice(i, 1);
        continue;
      }

      var dx = p.x - e.x;
      var dy = p.y - e.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var angleToPlayer = Math.atan2(dy, dx);

      // Lead shot slightly on Elite difficulty
      var leadFactor = battle.difficulty === 'elite' ? 0.35 : 0.08;
      var predX = p.x + Math.cos(p.hullAngle) * p.speed * leadFactor;
      var predY = p.y + Math.sin(p.hullAngle) * p.speed * leadFactor;
      var desiredTurret = Math.atan2(predY - e.y, predX - e.x);
      e.turretAngle = stepAngle(e.turretAngle, desiredTurret, (battle.difficulty === 'elite' ? 2.4 : 1.7) * dt);

      e.aiStrafeTimer -= dt;
      if (e.aiStrafeTimer <= 0) {
        e.aiStrafeDir = -e.aiStrafeDir;
        e.aiStrafeTimer = 1.6 + Math.random() * 2.2;
      }

      var desiredHull = angleToPlayer;
      var moveFactor = 0.65;
      if (dist < 220) {
        desiredHull = angleToPlayer + e.aiStrafeDir * (Math.PI * 0.55);
        moveFactor = 0.58;
      } else if (dist < 360) {
        desiredHull = angleToPlayer + e.aiStrafeDir * 0.65;
        moveFactor = 0.62;
      }

      e.hullAngle = stepAngle(e.hullAngle, desiredHull, e.stats.turnSpeed * 0.75 * dt);
      e.speed = e.stats.maxSpeed * moveFactor * (battle.difficulty === 'elite' ? 0.92 : 0.72);
      e.x += Math.cos(e.hullAngle) * e.speed * dt;
      e.y += Math.sin(e.hullAngle) * e.speed * dt;
      resolveObstacleCollision(e, e.radius);

      // Tank-to-tank separation
      var sepDx = e.x - p.x;
      var sepDy = e.y - p.y;
      var sepDist = Math.sqrt(sepDx * sepDx + sepDy * sepDy) || 1;
      var minSep = e.radius + p.radius + 6;
      if (sepDist < minSep) {
        var push = (minSep - sepDist) * 0.5;
        e.x += (sepDx / sepDist) * push;
        e.y += (sepDy / sepDist) * push;
        p.x -= (sepDx / sepDist) * push;
        p.y -= (sepDy / sepDist) * push;
      }

      e.trackDist += Math.abs(e.speed) * dt;
      if (e.trackDist > 16) {
        e.trackDist = 0;
        battle.tracks.push({ x: e.x, y: e.y, angle: e.hullAngle, alpha: 0.2 });
        if (battle.tracks.length > 260) battle.tracks.shift();
      }

      if (e.reloadTimer > 0) e.reloadTimer = Math.max(0, e.reloadTimer - dt);
      if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 28);

      var turretDiff = Math.abs(normalizeAngle(desiredTurret - e.turretAngle));
      if (e.reloadTimer <= 0 && turretDiff < 0.16 && dist < 760 && hasLineOfSight(e.x, e.y, p.x, p.y)) {
        fireShell(e);
      }
    }

    // 3. Shells Physics & Collision
    for (var s = battle.shells.length - 1; s >= 0; s--) {
      var sh = battle.shells[s];
      sh.prevX = sh.x;
      sh.prevY = sh.y;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.life -= dt;

      var hitWall = sh.x < 6 || sh.x > CANVAS_W - 6 || sh.y < 6 || sh.y > CANVAS_H - 6;
      if (!hitWall) {
        for (var o = 0; o < OBSTACLES.length; o++) {
          if (circleRectCollide(sh.x, sh.y, 4, OBSTACLES[o])) {
            hitWall = true;
            break;
          }
        }
      }

      if (hitWall || sh.life <= 0) {
        if (hitWall) {
          spawnParticles(sh.x, sh.y, 8, '#A8A29E', 40, 140, 2, 4.5, 0.3);
        }
        battle.shells.splice(s, 1);
        continue;
      }

      var consumed = false;
      if (sh.fromPlayer) {
        for (var j = 0; j < battle.enemies.length; j++) {
          var en = battle.enemies[j];
          if (en.hp <= 0) continue;
          var edx = sh.x - en.x;
          var edy = sh.y - en.y;
          if (edx * edx + edy * edy <= (en.radius + 4) * (en.radius + 4)) {
            applyDamageToTank(en, sh);
            consumed = true;
            break;
          }
        }
      } else {
        var pdx = sh.x - p.x;
        var pdy = sh.y - p.y;
        if (pdx * pdx + pdy * pdy <= (p.radius + 4) * (p.radius + 4)) {
          applyDamageToTank(p, sh);
          consumed = true;
        }
      }

      if (consumed) {
        battle.shells.splice(s, 1);
      }
    }

    // 4. Particles & Floating Labels
    for (var k = battle.particles.length - 1; k >= 0; k--) {
      var pt = battle.particles[k];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) battle.particles.splice(k, 1);
    }

    for (var f = battle.floatingTexts.length - 1; f >= 0; f--) {
      var ft = battle.floatingTexts[f];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) battle.floatingTexts.splice(f, 1);
    }

    if (battle.shakeTime > 0) {
      battle.shakeTime = Math.max(0, battle.shakeTime - dt);
    }

    // 5. Wave Progression Check
    if (battle.state === 'PLAYING' && battle.enemies.length === 0) {
      if (battle.wave < battle.maxWaves) {
        battle.wave++;
        // Field repair 30% HP between waves
        var heal = Math.round(p.maxHp * 0.3);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        addFloatingText(p.x, p.y - 34, '野戰修復 +' + heal + ' HP', '#2B362C');
        spawnWave(battle.wave);
      } else {
        battle.score += Math.round(p.hp * 4);
        saveHighScore(battle.score);
        endBattle('VICTORY');
      }
    }

    updateHud();
  }

  function drawTankSprite(ctx, tank, isWreck) {
    ctx.save();
    ctx.translate(tank.x, tank.y);

    // Hull
    ctx.save();
    ctx.rotate(tank.hullAngle);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(24, 23, 21, 0.16)';
    ctx.fillRect(-23, -15, 48, 34);

    // Left & right caterpillar tracks
    ctx.fillStyle = isWreck ? '#292524' : '#262421';
    ctx.fillRect(-24, -18, 48, 7);
    ctx.fillRect(-24, 11, 48, 7);

    // Main armored hull body
    ctx.fillStyle = isWreck ? '#44403C' : tank.bodyColor;
    ctx.strokeStyle = isWreck ? '#1C1917' : tank.trimColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -13);
    ctx.lineTo(20, -13);
    ctx.lineTo(25, -8);
    ctx.lineTo(25, 8);
    ctx.lineTo(20, 13);
    ctx.lineTo(-22, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rear engine deck vents
    ctx.fillStyle = 'rgba(24, 23, 21, 0.25)';
    ctx.fillRect(-19, -8, 9, 16);
    ctx.restore();

    // Turret & Main Cannon
    ctx.save();
    ctx.rotate(tank.turretAngle);
    var recoilOffset = isWreck ? 0 : -(tank.recoil || 0);

    // Main 120mm/125mm gun barrel
    ctx.fillStyle = isWreck ? '#292524' : tank.trimColor;
    ctx.fillRect(10 + recoilOffset, -2.8, 28, 5.6);
    // Bore evacuator (fume extractor)
    ctx.fillRect(20 + recoilOffset, -4.2, 7, 8.4);

    // Wedge / Composite Turret silhouette
    ctx.fillStyle = isWreck ? '#57534E' : tank.bodyColor;
    ctx.strokeStyle = isWreck ? '#1C1917' : '#181715';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(8, -10);
    ctx.lineTo(16, -4);
    ctx.lineTo(16, 4);
    ctx.lineTo(8, 10);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Commander cupola & hatch detail
    if (!isWreck) {
      ctx.fillStyle = tank.isPlayer ? '#E7E2D8' : '#D6A596';
      ctx.beginPath();
      ctx.arc(-4, -3.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Enemy overhead HP bar & name label
    if (!isWreck && !tank.isPlayer) {
      var barW = 46;
      var ratio = tank.hp / tank.maxHp;
      ctx.fillStyle = 'rgba(24, 23, 21, 0.65)';
      ctx.fillRect(-barW / 2, -32, barW, 5);
      ctx.fillStyle = ratio > 0.45 ? '#8E3B23' : '#DC2626';
      ctx.fillRect(-barW / 2, -32, barW * ratio, 5);

      ctx.fillStyle = '#181715';
      ctx.font = '500 11px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tank.tankData.name, 0, -37);
    }

    ctx.restore();
  }

  function render() {
    var ctx = battle.ctx;
    if (!ctx) return;

    ctx.save();

    if (battle.shakeTime > 0) {
      var mag = battle.shakeStrength * (battle.shakeTime / 0.25);
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Archival Proving Ground Canvas Surface (Warm Limestone Grid + Contour Rings)
    ctx.fillStyle = '#EDE8DE';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Architectural tactical grid lines
    ctx.strokeStyle = 'rgba(120, 113, 108, 0.14)';
    ctx.lineWidth = 1;
    for (var gx = 52; gx < CANVAS_W; gx += 52) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_H);
      ctx.stroke();
    }
    for (var gy = 52; gy < CANVAS_H; gy += 52) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_W, gy);
      ctx.stroke();
    }

    // Topographic proving-ground rings
    ctx.strokeStyle = 'rgba(43, 54, 44, 0.08)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(CANVAS_W * 0.5, CANVAS_H * 0.5, 190, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CANVAS_W * 0.5, CANVAS_H * 0.5, 310, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Persistent Caterpillar Track Marks
    for (var t = 0; t < battle.tracks.length; t++) {
      var tr = battle.tracks[t];
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.fillStyle = 'rgba(78, 74, 69, ' + tr.alpha + ')';
      ctx.fillRect(-3, -16, 6, 5);
      ctx.fillRect(-3, 11, 6, 5);
      ctx.restore();
    }

    // 3. Destroyed Wrecks
    for (var w = 0; w < battle.wrecks.length; w++) {
      drawTankSprite(ctx, battle.wrecks[w], true);
    }

    // 4. Concrete Architectural Bunkers / Cover Blocks
    for (var o = 0; o < OBSTACLES.length; o++) {
      var ob = OBSTACLES[o];
      ctx.fillStyle = 'rgba(24, 23, 21, 0.1)';
      ctx.fillRect(ob.x + 5, ob.y + 5, ob.w, ob.h);

      ctx.fillStyle = '#D8D1C4';
      ctx.strokeStyle = '#8F877B';
      ctx.lineWidth = 1.5;
      ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
      ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);

      // Subtle architectural crosshatch inside bunker
      ctx.strokeStyle = 'rgba(114, 108, 100, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ob.x + 6, ob.y + 6);
      ctx.lineTo(ob.x + ob.w - 6, ob.y + ob.h - 6);
      ctx.moveTo(ob.x + ob.w - 6, ob.y + 6);
      ctx.lineTo(ob.x + 6, ob.y + ob.h - 6);
      ctx.stroke();
    }

    // 5. Aiming Sight Line & Reticle (when playing)
    if (battle.player && battle.state === 'PLAYING') {
      ctx.save();
      ctx.strokeStyle = 'rgba(43, 54, 44, 0.24)';
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(battle.player.x, battle.player.y);
      ctx.lineTo(battle.mouse.x, battle.mouse.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reticle crosshair
      var rx = battle.mouse.x;
      var ry = battle.mouse.y;
      ctx.strokeStyle = battle.player.reloadTimer <= 0 ? '#2B362C' : '#8E3B23';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rx, ry, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 17, ry);
      ctx.lineTo(rx - 7, ry);
      ctx.moveTo(rx + 7, ry);
      ctx.lineTo(rx + 17, ry);
      ctx.moveTo(rx, ry - 17);
      ctx.lineTo(rx, ry - 7);
      ctx.moveTo(rx, ry + 7);
      ctx.lineTo(rx, ry + 17);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Active Tanks
    if (battle.player && battle.player.hp > 0) {
      drawTankSprite(ctx, battle.player, false);
    }
    for (var e = 0; e < battle.enemies.length; e++) {
      drawTankSprite(ctx, battle.enemies[e], false);
    }

    // 7. Shells & APFSDS Tracer Trails
    for (var s = 0; s < battle.shells.length; s++) {
      var sh = battle.shells[s];
      ctx.strokeStyle = sh.fromPlayer ? '#2B362C' : '#B91C1C';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sh.prevX - sh.vx * 0.025, sh.prevY - sh.vy * 0.025);
      ctx.lineTo(sh.x, sh.y);
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. Particles
    for (var p = 0; p < battle.particles.length; p++) {
      var pt = battle.particles[p];
      var alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. Floating Combat Feedback
    for (var f = 0; f < battle.floatingTexts.length; f++) {
      var ft = battle.floatingTexts[f];
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = ft.color;
      ctx.font = '600 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(timestamp) {
    if (!battle.lastTime) battle.lastTime = timestamp;
    var dt = Math.min(0.05, (timestamp - battle.lastTime) / 1000);
    battle.lastTime = timestamp;

    update(dt);
    render();

    if (battle.state === 'PLAYING') {
      battle.rafId = global.requestAnimationFrame(loop);
    } else {
      battle.rafId = null;
    }
  }

  /* --------------------------------------------------------------------------
     HUD & Overlay State Management
     -------------------------------------------------------------------------- */
  function updateHud() {
    var hpText = document.getElementById('hud-hp-text');
    var hpBar = document.getElementById('hud-hp-fill');
    var reloadText = document.getElementById('hud-reload-text');
    var reloadBar = document.getElementById('hud-reload-fill');
    var waveText = document.getElementById('hud-wave-text');
    var scoreText = document.getElementById('hud-score-text');
    var speedText = document.getElementById('hud-speed-text');

    if (!battle.player) return;
    var p = battle.player;
    var hpRatio = clamp((p.hp / p.maxHp) * 100, 0, 100);
    var statusLabel = hpRatio > 55 ? '裝甲穩定' : hpRatio > 25 ? '裝甲受損' : '危急狀態';

    if (hpText) hpText.textContent = p.hp + ' / ' + p.maxHp + ' · ' + statusLabel;
    if (hpBar) {
      hpBar.style.width = hpRatio.toFixed(1) + '%';
      hpBar.classList.toggle('is-danger', hpRatio <= 30);
    }

    var reloadRatio = p.reloadTimer <= 0 ? 100 : clamp(((p.stats.reloadSec - p.reloadTimer) / p.stats.reloadSec) * 100, 0, 100);
    if (reloadText) {
      reloadText.textContent = p.reloadTimer <= 0 ? '主砲就緒' : '裝填中 ' + p.reloadTimer.toFixed(1) + 's';
    }
    if (reloadBar) reloadBar.style.width = reloadRatio.toFixed(1) + '%';

    if (waveText) waveText.textContent = '第 ' + battle.wave + ' / ' + battle.maxWaves + ' 波 · 敵車 ' + battle.enemies.length;
    if (scoreText) scoreText.textContent = battle.score + ' 分（最高 ' + battle.highScore + '）';

    var kmh = Math.round((Math.abs(p.speed) / p.stats.maxSpeed) * p.tankData.maxSpeedKmh);
    var engLabel = global.TankAudioEngine ? global.TankAudioEngine.getEngineLabel(p.tankData) : '柴油引擎';
    if (speedText) speedText.textContent = kmh + ' km/h · ' + engLabel;
  }

  function syncOverlayVisibility() {
    var menuEl = document.getElementById('battle-overlay-menu');
    var pauseEl = document.getElementById('battle-overlay-pause');
    var endEl = document.getElementById('battle-overlay-end');
    var pauseBtn = document.getElementById('battle-pause-btn');

    if (menuEl) menuEl.hidden = battle.state !== 'MENU';
    if (pauseEl) pauseEl.hidden = battle.state !== 'PAUSED';
    if (endEl) endEl.hidden = battle.state !== 'VICTORY' && battle.state !== 'DEFEAT';

    if (pauseBtn) {
      pauseBtn.disabled = battle.state !== 'PLAYING' && battle.state !== 'PAUSED';
      pauseBtn.textContent = battle.state === 'PAUSED' ? '繼續作戰' : '暫停';
    }
  }

  function startBattle() {
    var playerData = getTank(battle.playerTankId);
    if (!playerData) return;

    battle.wave = 1;
    battle.score = 0;
    battle.shotsFired = 0;
    battle.shotsHit = 0;
    battle.kills = 0;
    battle.shells = [];
    battle.particles = [];
    battle.floatingTexts = [];
    battle.tracks = [];
    battle.wrecks = [];
    battle.keys = {};
    battle.mouse.down = false;

    battle.player = createTankEntity(playerData, 110, CANVAS_H * 0.5, 0, true, 1);
    spawnWave(1);

    battle.state = 'PLAYING';
    battle.lastTime = 0;
    syncOverlayVisibility();
    updateHud();

    var playerBadge = document.getElementById('hud-player-tank');
    if (playerBadge) playerBadge.textContent = playerData.name + '（' + playerData.country + '）';

    if (global.TankAudioEngine) {
      global.TankAudioEngine.startEngine(playerData);
      global.TankAudioEngine.setThrottle(0.15, 0);
    }

    if (battle.rafId) global.cancelAnimationFrame(battle.rafId);
    battle.rafId = global.requestAnimationFrame(loop);
  }

  function togglePause() {
    if (battle.state === 'PLAYING') {
      battle.state = 'PAUSED';
      if (battle.rafId) {
        global.cancelAnimationFrame(battle.rafId);
        battle.rafId = null;
      }
      if (global.TankAudioEngine) global.TankAudioEngine.stopEngine();
      syncOverlayVisibility();
    } else if (battle.state === 'PAUSED') {
      battle.state = 'PLAYING';
      battle.lastTime = 0;
      syncOverlayVisibility();
      if (global.TankAudioEngine && battle.player) {
        global.TankAudioEngine.startEngine(battle.player.tankData);
      }
      battle.rafId = global.requestAnimationFrame(loop);
    }
  }

  function pauseIfPlaying() {
    if (battle.state === 'PLAYING') {
      togglePause();
    } else if (global.TankAudioEngine) {
      global.TankAudioEngine.stopEngine();
    }
  }

  function returnToMenu() {
    battle.state = 'MENU';
    if (battle.rafId) {
      global.cancelAnimationFrame(battle.rafId);
      battle.rafId = null;
    }
    if (global.TankAudioEngine) global.TankAudioEngine.stopEngine();
    syncOverlayVisibility();
    render();
  }

  function endBattle(outcome) {
    battle.state = outcome;
    if (battle.rafId) {
      global.cancelAnimationFrame(battle.rafId);
      battle.rafId = null;
    }
    if (global.TankAudioEngine) global.TankAudioEngine.stopEngine();

    var titleEl = document.getElementById('battle-end-title');
    var summaryEl = document.getElementById('battle-end-summary');
    var statsEl = document.getElementById('battle-end-stats');
    var acc = battle.shotsFired > 0 ? Math.round((battle.shotsHit / battle.shotsFired) * 100) : 0;

    if (titleEl) {
      titleEl.textContent = outcome === 'VICTORY' ? '演習勝利 — 全面壓制敵方裝甲' : '機體癱瘓 — 實彈演練結束';
    }
    if (summaryEl) {
      summaryEl.textContent =
        outcome === 'VICTORY'
          ? '成功以「' + battle.player.tankData.name + '」完成全部三波跨國裝甲實彈對抗。'
          : '「' + battle.player.tankData.name + '」於第 ' + battle.wave + ' 波遭遇重創，可隨時重新出擊或更換機體。';
    }
    if (statsEl) {
      statsEl.innerHTML =
        '<div class="end-stat-box"><span>最終得分</span><strong class="tabular">' + battle.score + '</strong></div>' +
        '<div class="end-stat-box"><span>歷史最高</span><strong class="tabular">' + battle.highScore + '</strong></div>' +
        '<div class="end-stat-box"><span>擊毀敵車</span><strong class="tabular">' + battle.kills + ' 輛</strong></div>' +
        '<div class="end-stat-box"><span>主砲命中率</span><strong class="tabular">' + acc + '%</strong></div>';
    }

    syncOverlayVisibility();
    render();
  }

  function updateHangarPreview() {
    var tank = getTank(battle.playerTankId);
    var previewEl = document.getElementById('battle-hangar-preview');
    if (!tank || !previewEl) return;

    var stats = computeCombatStats(tank);
    var engLabel = global.TankAudioEngine ? global.TankAudioEngine.getEngineLabel(tank) : '重型柴油引擎';

    previewEl.innerHTML =
      '<div class="hangar-tank-card">' +
      '<img src="' + tank.image + '" alt="' + tank.name + '" referrerpolicy="no-referrer" />' +
      '<div class="hangar-tank-info">' +
      '<p class="hangar-kicker">' + tank.accession + ' · ' + tank.country + ' · ' + engLabel + '</p>' +
      '<h3 class="hangar-tank-name">' + tank.name + '</h3>' +
      '<p class="hangar-stats-line tabular">裝甲 ' + stats.maxHp + ' HP · 射速 ' + stats.reloadSec.toFixed(2) + 's · 單發 ' + stats.shellDamage + ' 傷害 · 極速 ' + tank.maxSpeedKmh + ' km/h</p>' +
      '</div>' +
      '</div>';
  }

  function populateSelects() {
    var data = getData();
    var pSelect = document.getElementById('battle-player-select');
    var eSelect = document.getElementById('battle-enemy-select');
    if (!data || !pSelect || !eSelect) return;

    pSelect.innerHTML = '';
    eSelect.innerHTML = '';

    data.tanks.forEach(function (t) {
      var o1 = document.createElement('option');
      o1.value = t.id;
      o1.textContent = t.accession + ' · ' + t.name + '（' + t.country + '）';
      if (t.id === battle.playerTankId) o1.selected = true;
      pSelect.appendChild(o1);

      var o2 = document.createElement('option');
      o2.value = t.id;
      o2.textContent = t.accession + ' · ' + t.name + '（' + t.country + '）';
      if (t.id === battle.enemyTankId) o2.selected = true;
      eSelect.appendChild(o2);
    });

    updateHangarPreview();
  }

  function selectPlayerTank(tankId) {
    if (!getTank(tankId)) return;
    battle.playerTankId = tankId;
    var pSelect = document.getElementById('battle-player-select');
    if (pSelect) pSelect.value = tankId;
    if (battle.enemyTankId === tankId) {
      battle.enemyTankId = tankId === 't-90m' ? 'leopard-2a7' : 't-90m';
      var eSelect = document.getElementById('battle-enemy-select');
      if (eSelect) eSelect.value = battle.enemyTankId;
    }
    updateHangarPreview();
    if (battle.state !== 'MENU') {
      returnToMenu();
    }
  }

  function bindBattleEvents() {
    var canvas = battle.canvas;

    function updateMouseCoords(e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = CANVAS_W / rect.width;
      var scaleY = CANVAS_H / rect.height;
      battle.mouse.x = (e.clientX - rect.left) * scaleX;
      battle.mouse.y = (e.clientY - rect.top) * scaleY;
    }

    canvas.addEventListener('pointermove', updateMouseCoords);
    canvas.addEventListener('pointerdown', function (e) {
      updateMouseCoords(e);
      if (battle.state === 'PLAYING') {
        battle.mouse.down = true;
        if (battle.player) fireShell(battle.player);
      }
    });
    global.addEventListener('pointerup', function () {
      battle.mouse.down = false;
    });

    global.addEventListener('keydown', function (e) {
      if (battle.state !== 'PLAYING' && battle.state !== 'PAUSED') return;

      if (e.code === 'KeyP') {
        togglePause();
        return;
      }

      if (battle.state === 'PLAYING') {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) !== -1) {
          e.preventDefault();
        }
        battle.keys[e.code] = true;
      }
    });

    global.addEventListener('keyup', function (e) {
      battle.keys[e.code] = false;
    });

    var pSelect = document.getElementById('battle-player-select');
    var eSelect = document.getElementById('battle-enemy-select');
    var dSelect = document.getElementById('battle-difficulty-select');
    var startBtn = document.getElementById('battle-start-btn');
    var revBtn = document.getElementById('battle-rev-engine-btn');
    var pauseBtn = document.getElementById('battle-pause-btn');
    var resumeBtn = document.getElementById('battle-resume-btn');
    var backMenuBtn = document.getElementById('battle-back-menu-btn');
    var replayBtn = document.getElementById('battle-replay-btn');
    var changeTankBtn = document.getElementById('battle-change-tank-btn');
    var muteBtn = document.getElementById('battle-mute-btn');

    if (pSelect) {
      pSelect.addEventListener('change', function (e) {
        battle.playerTankId = e.target.value;
        updateHangarPreview();
      });
    }
    if (eSelect) {
      eSelect.addEventListener('change', function (e) {
        battle.enemyTankId = e.target.value;
      });
    }
    if (dSelect) {
      dSelect.addEventListener('change', function (e) {
        battle.difficulty = e.target.value;
      });
    }
    if (startBtn) startBtn.addEventListener('click', startBattle);
    if (pauseBtn) pauseBtn.addEventListener('click', togglePause);
    if (resumeBtn) resumeBtn.addEventListener('click', togglePause);
    if (backMenuBtn) backMenuBtn.addEventListener('click', returnToMenu);
    if (replayBtn) replayBtn.addEventListener('click', startBattle);
    if (changeTankBtn) changeTankBtn.addEventListener('click', returnToMenu);

    if (revBtn) {
      revBtn.addEventListener('click', function () {
        if (!global.TankAudioEngine) return;
        var tank = getTank(battle.playerTankId);
        revBtn.disabled = true;
        revBtn.textContent = '引擎運轉試聽中...';
        global.TankAudioEngine.playEngineRevPreview(tank, function () {
          revBtn.disabled = false;
          revBtn.textContent = '啟動引擎試聽';
        });
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', function () {
        if (!global.TankAudioEngine) return;
        var nextMuted = !global.TankAudioEngine.isMuted();
        global.TankAudioEngine.setMuted(nextMuted);
        muteBtn.textContent = nextMuted ? '音效：靜音' : '音效：開啟';
        muteBtn.setAttribute('aria-pressed', nextMuted ? 'true' : 'false');
      });
    }
  }

  function initBattleMode() {
    if (battle.initialized) return;
    battle.canvas = document.getElementById('battle-canvas');
    if (!battle.canvas) return;
    battle.ctx = battle.canvas.getContext('2d');
    battle.canvas.width = CANVAS_W;
    battle.canvas.height = CANVAS_H;

    populateSelects();
    bindBattleEvents();
    syncOverlayVisibility();
    render();
    battle.initialized = true;
  }

  global.ArmorBattleMode = {
    init: initBattleMode,
    selectPlayerTank: selectPlayerTank,
    pauseIfPlaying: pauseIfPlaying,
    returnToMenu: returnToMenu
  };
})(window);
