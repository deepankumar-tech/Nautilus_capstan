(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const titleScreen = document.getElementById('title-screen');
  const instructionsScreen = document.getElementById('instructions-screen');
  const levelsScreen = document.getElementById('levels-screen');
  const levelCompleteScreen = document.getElementById('level-complete-screen');
  const completeTitle = document.getElementById('complete-title');
  const completeStats = document.getElementById('complete-stats');
  const tutorialBanner = document.getElementById('tutorial-banner');
  const tutorialText = document.getElementById('tutorial-text');
  const hud = document.getElementById('hud');
  const hudLevel = document.getElementById('hud-level');
  const hudTimer = document.getElementById('hud-timer');
  const hudDistance = document.getElementById('hud-distance');
  const hudDepth = document.getElementById('hud-depth');
  const hudRotation = document.getElementById('hud-rotation');
  const hudTension = document.getElementById('hud-tension');
  const tensionMeterFill = document.getElementById('tension-meter-fill');
  const hudChainState = document.getElementById('hud-chain-state');
  const hudBarge = document.getElementById('hud-barge');
  const levelProgressFill = document.getElementById('level-progress-fill');
  const hudRatchet = document.getElementById('hud-ratchet');
  const hudStation = document.getElementById('hud-station');
  const hudBallast = document.getElementById('hud-ballast');
  const hudPressure = document.getElementById('hud-pressure');
  const hudCurrent = document.getElementById('hud-current');
  const hudAction = document.getElementById('hud-action');
  const hudCombo = document.getElementById('hud-combo');
  const hudScore = document.getElementById('hud-score');
  const controlDeck = document.getElementById('control-deck');
  const ctrlReverse = document.getElementById('ctrl-reverse');
  const ctrlBrake = document.getElementById('ctrl-brake');
  const ctrlForward = document.getElementById('ctrl-forward');
  const ctrlReelIn = document.getElementById('ctrl-reel-in');
  const ctrlReelOut = document.getElementById('ctrl-reel-out');
  const ctrlBallastDown = document.getElementById('ctrl-ballast-down');
  const ctrlBallastUp = document.getElementById('ctrl-ballast-up');
  const ctrlStation = document.getElementById('ctrl-station');

  const btnPlay = document.getElementById('btn-play');
  const btnInstructions = document.getElementById('btn-instructions');
  const btnLevels = document.getElementById('btn-levels');
  const btnBackInstructions = document.getElementById('btn-back-instructions');
  const btnBackLevels = document.getElementById('btn-back-levels');
  const btnMenu = document.getElementById('btn-menu');
  const btnNextLevel = document.getElementById('btn-next-level');
  const btnReplayLevel = document.getElementById('btn-replay-level');
  const btnCompleteMenu = document.getElementById('btn-complete-menu');
  const levelCards = document.querySelectorAll('.level-card');

  const LEVELS = [
    { name: 'Level 1: Training Trench', baseDepth: 1200, ventColor: '#ff7b00', bgTop: '#031d38', bgBottom: '#010812', maxCurrent: 68, deliveries: 4, crushingDepth: false },
    { name: 'Level 2: Crushing Depth Trench', baseDepth: 2800, ventColor: '#ff4d00', bgTop: '#02152b', bgBottom: '#01060e', maxCurrent: 85, deliveries: 4, crushingDepth: true },
    { name: 'Level 3: Midnight Vents', baseDepth: 4500, ventColor: '#ff2a55', bgTop: '#020e1f', bgBottom: '#01040a', maxCurrent: 95, deliveries: 4, crushingDepth: true },
    { name: 'Level 4: Hadal Abyss', baseDepth: 7900, ventColor: '#b5179e', bgTop: '#010814', bgBottom: '#000205', maxCurrent: 115, deliveries: 5, crushingDepth: true }
  ];

  const state = {
    mode: 'title', // 'title' | 'playing'
    levelIndex: 0,
    score: 0,
    timer: 120,
    distanceTravelled: 0,
    deliveries: 0,
    targetDeliveries: 2,
    tutorialStep: 0,
    time: 0,
    width: 0,
    height: 0,
    keys: {},
    mouseControls: {
      forward: false,
      reverse: false,
      brake: false,
      reelIn: false,
      reelOut: false,
      ballastDown: false,
      ballastUp: false,
      draggingCapstan: false,
      dragDir: 0
    },
    activeAction: 'IDLE',
    capstan: {
      angle: 0,
      angularVelocity: 0,
      chainOffset: 0,
      tension: 25,
      cableLength: 180,
      minCable: 80,
      maxCable: 420,
      notchSize: Math.PI / 6,
      lastNotch: 0,
      clickTimer: 0,
      resistanceTimer: 0,
      ratchetState: 'LOCKED'
    },
    sub: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 18,
      sonarPulse: 0
    },
    particles: [],
    bubbles: [],
    debris: [],
    vents: [],
    relics: [],
    trenchLeft: [],
    trenchRight: [],
    chain: {
      segments: [],
      numSegments: 14,
      snagged: false,
      status: 'NORMAL'
    },
    barge: {
      x: 160,
      y: 0,
      vx: 0,
      mass: 3.2,
      width: 96,
      height: 34,
      startX: 160,
      destX: 0,
      deliveredTimer: 0
    },
    ballast: {
      level: 50,
      pressure: 50,
      wavePhase: 0
    },
    current: {
      force: 40,
      targetForce: 45,
      timer: 6,
      streaks: []
    },
    combo: {
      count: 0,
      multiplier: 1,
      flashTimer: 0,
      lostTension: false,
      usedStabilizer: false
    },
    achievement: {
      title: '',
      timer: 0
    },
    stations: {
      active: 0, // 0 = Main Pull, 1 = Stabilizer
      stabAngle: 0,
      stabTension: 35,
      stabLocked: false
    },
    obstacles: [],
    envEvent: {
      type: 'NONE', // 'NONE' | 'SURGE' | 'PRESSURE_SPIKE'
      timer: 8,
      duration: 0
    }
  };

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * dpr);
    canvas.height = Math.floor(state.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initEnvironment();
  }

  function initEnvironment() {
    const w = state.width;
    const h = state.height;

    // Water particles
    state.particles = Array.from({ length: 75 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2 + 0.6,
      vx: (Math.random() - 0.5) * 12,
      vy: Math.random() * 14 + 4,
      alpha: Math.random() * 0.45 + 0.15
    }));

    // Bubbles
    state.bubbles = Array.from({ length: 32 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 4.5 + 1.5,
      vy: -(Math.random() * 32 + 18),
      wobble: Math.random() * Math.PI * 2
    }));

    // Floating debris
    state.debris = Array.from({ length: 18 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: Math.random() * 8 + 4,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.8,
      vx: (Math.random() - 0.5) * 10,
      vy: Math.random() * 10 + 5
    }));

    // Glowing hydrothermal vents along the bottom
    state.vents = Array.from({ length: 5 }, (_, i) => ({
      x: (w * 0.18) + i * (w * 0.16) + (Math.random() - 0.5) * 40,
      y: h - 18,
      width: 26 + Math.random() * 16,
      height: 28 + Math.random() * 24,
      phase: Math.random() * Math.PI * 2
    }));

    // Directional underwater current streaks
    state.current.streaks = Array.from({ length: 28 }, () => ({
      x: Math.random() * w,
      y: 120 + Math.random() * (h - 180),
      len: 24 + Math.random() * 40,
      alpha: 0.15 + Math.random() * 0.25
    }));

    // Distant trench walls (polygonal silhouettes)
    state.trenchLeft = [];
    state.trenchRight = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const y = (h / steps) * i;
      state.trenchLeft.push({ x: 35 + Math.sin(i * 1.1) * 28 + Math.random() * 18, y });
      state.trenchRight.push({ x: w - (35 + Math.cos(i * 1.2) * 28 + Math.random() * 18), y });
    }

    // Dynamic depth gradient obstacle zones along the route
    state.obstacles = [
      { x: w * 0.38, width: 84, phase: 0, active: false },
      { x: w * 0.64, width: 84, phase: Math.PI, active: false }
    ];

    // Collectible relics
    spawnRelics();

    // Reset submarine & barge positions
    state.sub.x = w / 2;
    state.sub.y = 70 + state.capstan.cableLength;
    state.barge.startX = 150;
    state.barge.x = state.barge.startX;
    state.barge.y = h - 92;
    state.barge.vx = 0;
    state.barge.destX = Math.max(320, w - 150);
    initChain(w / 2, 82, state.barge.x, state.barge.y - 12);
  }

  function initChain(x1, y1, x2, y2) {
    const n = state.chain.numSegments;
    state.chain.segments = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      state.chain.segments.push({ x, y, oldX: x, oldY: y });
    }
  }

  function spawnRelics() {
    const w = state.width;
    const h = state.height;
    state.relics = Array.from({ length: 5 }, () => ({
      x: Math.max(90, Math.min(w - 90, w * 0.2 + Math.random() * (w * 0.6))),
      y: Math.max(150, Math.min(h - 90, 160 + Math.random() * (h - 260))),
      r: 9,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function showOverlay(target) {
    [titleScreen, instructionsScreen, levelsScreen, levelCompleteScreen].forEach(el => el.classList.remove('active'));
    if (target) target.classList.add('active');
  }

  function startGame(levelIdx = state.levelIndex) {
    state.levelIndex = levelIdx;
    state.mode = 'playing';
    state.score = 0;
    state.timer = 120;
    state.distanceTravelled = 0;
    state.deliveries = 0;
    state.targetDeliveries = LEVELS[levelIdx].deliveries;
    state.tutorialStep = levelIdx === 0 ? 0 : 3;
    state.current.force = levelIdx === 0 ? 18 : 40;
    state.current.targetForce = levelIdx === 0 ? 22 : 45;
    state.capstan.cableLength = Math.min(200, state.height * 0.35);
    state.sub.x = state.width / 2;
    state.sub.y = 70 + state.capstan.cableLength;
    state.sub.vx = 0;
    state.sub.vy = 0;
    state.barge.x = state.barge.startX;
    state.barge.vx = 0;
    state.barge.deliveredTimer = 0;
    initChain(state.width / 2, 82, state.barge.x, state.barge.y - 12);
    spawnRelics();

    hudLevel.textContent = LEVELS[levelIdx].name;
    hudScore.textContent = '0';
    hud.classList.remove('hidden');
    controlDeck.classList.remove('hidden');
    tutorialBanner.classList.toggle('hidden', levelIdx !== 0);
    if (levelIdx === 0) {
      tutorialText.innerHTML = 'Step 1: Hold <strong>D / ►</strong> or <strong>Forward</strong> to rotate the capstan.';
    }
    showOverlay(null);
  }

  function returnToMenu() {
    state.mode = 'title';
    hud.classList.add('hidden');
    controlDeck.classList.add('hidden');
    tutorialBanner.classList.add('hidden');
    showOverlay(titleScreen);
  }

  // Event Listeners
  btnPlay.addEventListener('click', () => startGame(state.levelIndex));
  btnInstructions.addEventListener('click', () => showOverlay(instructionsScreen));
  btnLevels.addEventListener('click', () => showOverlay(levelsScreen));
  btnBackInstructions.addEventListener('click', () => showOverlay(titleScreen));
  btnBackLevels.addEventListener('click', () => showOverlay(titleScreen));
  btnMenu.addEventListener('click', returnToMenu);
  btnNextLevel.addEventListener('click', () => {
    const next = (state.levelIndex + 1) % LEVELS.length;
    startGame(next);
  });
  btnReplayLevel.addEventListener('click', () => startGame(state.levelIndex));
  btnCompleteMenu.addEventListener('click', returnToMenu);

  levelCards.forEach(card => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.level);
      startGame(idx);
    });
  });

  window.addEventListener('keydown', e => {
    state.keys[e.code] = true;
    if (e.code === 'Space' && state.mode === 'playing') {
      state.sub.sonarPulse = 1;
    }
    if (e.code === 'Tab' && state.mode === 'playing') {
      e.preventDefault();
      state.stations.active = state.stations.active === 0 ? 1 : 0;
    }
  });

  window.addEventListener('keyup', e => {
    state.keys[e.code] = false;
  });

  window.addEventListener('resize', resizeCanvas);

  // Interactive Mouse Controls for Control Deck
  function bindHoldButton(btn, prop) {
    const start = e => { e.preventDefault(); state.mouseControls[prop] = true; };
    const end = () => { state.mouseControls[prop] = false; };
    btn.addEventListener('mousedown', start);
    btn.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('mouseup', end);
    window.addEventListener('touchend', end);
  }
  bindHoldButton(ctrlReverse, 'reverse');
  bindHoldButton(ctrlBrake, 'brake');
  bindHoldButton(ctrlForward, 'forward');
  bindHoldButton(ctrlReelIn, 'reelIn');
  bindHoldButton(ctrlReelOut, 'reelOut');
  bindHoldButton(ctrlBallastDown, 'ballastDown');
  bindHoldButton(ctrlBallastUp, 'ballastUp');
  ctrlStation.addEventListener('click', () => {
    state.stations.active = state.stations.active === 0 ? 1 : 0;
  });

  // Direct mouse drag on capstan wheel
  canvas.addEventListener('mousedown', e => {
    if (state.mode !== 'playing') return;

    // Countdown timer
    state.timer = Math.max(0, state.timer - dt);
    const mins = Math.floor(state.timer / 60);
    const secs = Math.floor(state.timer % 60);
    hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    hudTimer.style.color = state.timer <= 20 ? '#ff595e' : '#7ee8fa';
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    if (Math.hypot(mx - state.width / 2, my - 64) < 70) {
      state.mouseControls.draggingCapstan = true;
      state.mouseControls.dragDir = mx >= state.width / 2 ? 1 : -1;
    }
  });
  canvas.addEventListener('mousemove', e => {
    if (!state.mouseControls.draggingCapstan) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    state.mouseControls.dragDir = mx >= state.width / 2 ? 1 : -1;
  });
  window.addEventListener('mouseup', () => {
    state.mouseControls.draggingCapstan = false;
    state.mouseControls.dragDir = 0;
  });

  // Update Loop
  function update(dt) {
    state.time += dt;
    const w = state.width;
    const h = state.height;

    // Update water particles
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > h) { p.y = -4; p.x = Math.random() * w; }
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
    }

    // Update bubbles
    for (const b of state.bubbles) {
      b.y += b.vy * dt;
      b.x += Math.sin(state.time * 2.5 + b.wobble) * 14 * dt;
      if (b.y < -10) {
        b.y = h + 10;
        b.x = Math.random() * w;
      }
    }

    // Update floating debris
    for (const d of state.debris) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += d.spin * dt;
      if (d.y > h + 20) {
        d.y = -20;
        d.x = Math.random() * w;
      }
      if (d.x < -20) d.x = w + 20;
      if (d.x > w + 20) d.x = -20;
    }

    if (state.mode !== 'playing') return;

    // Countdown timer
    state.timer = Math.max(0, state.timer - dt);
    const mins = Math.floor(state.timer / 60);
    const secs = Math.floor(state.timer % 60);
    hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    hudTimer.style.color = state.timer <= 20 ? '#ff595e' : '#7ee8fa';

    // Capstan & Submersible Controls (Keyboard + Mouse)
    const left = state.keys['ArrowLeft'] || state.keys['KeyA'] || state.mouseControls.reverse || state.mouseControls.dragDir < 0;
    const right = state.keys['ArrowRight'] || state.keys['KeyD'] || state.mouseControls.forward || state.mouseControls.dragDir > 0;
    const up = state.keys['ArrowUp'] || state.keys['KeyW'] || state.mouseControls.reelIn;
    const down = state.keys['ArrowDown'] || state.keys['KeyS'] || state.mouseControls.reelOut;
    const ballastDown = state.keys['KeyQ'] || state.mouseControls.ballastDown;
    const ballastUp = state.keys['KeyE'] || state.mouseControls.ballastUp;
    const brake = state.keys['KeyB'] || state.keys['ShiftLeft'] || state.keys['ShiftRight'] || state.mouseControls.brake;

    // Immediate visual feedback on control deck buttons
    ctrlReverse.classList.toggle('active-action', Boolean(left && !brake));
    ctrlForward.classList.toggle('active-action', Boolean(right && !brake));
    ctrlBrake.classList.toggle('active-action', Boolean(brake));
    ctrlReelIn.classList.toggle('active-action', Boolean(up && !brake));
    ctrlReelOut.classList.toggle('active-action', Boolean(down && !brake));
    ctrlBallastDown.classList.toggle('active-action', Boolean(ballastDown));
    ctrlBallastUp.classList.toggle('active-action', Boolean(ballastUp));

    // Chamber Ballast adjustment
    if (ballastDown) state.ballast.level = Math.max(0, state.ballast.level - 38 * dt);
    if (ballastUp) state.ballast.level = Math.min(100, state.ballast.level + 38 * dt);
    state.ballast.wavePhase += dt * (2.5 + Math.abs(state.barge.vx) * 0.04);
    state.ballast.pressure = Math.round(25 + state.ballast.level * 0.75 + (state.capstan.cableLength / 420) * 30);

    let targetVel = 0;
    if (brake) {
      state.activeAction = 'BRAKING';
      state.capstan.angularVelocity *= Math.pow(0.01, dt);
      state.sub.vx *= Math.pow(0.01, dt);
    } else {
      if (left) {
        state.sub.vx -= 340 * dt;
        targetVel -= 2.4;
      }
      if (right) {
        state.sub.vx += 340 * dt;
        targetVel += 2.4;
      }
      if (up) {
        state.capstan.cableLength = Math.max(state.capstan.minCable, state.capstan.cableLength - 150 * dt);
        targetVel -= 3.2;
      }
      if (down) {
        state.capstan.cableLength = Math.min(Math.min(state.capstan.maxCable, h - 120), state.capstan.cableLength + 150 * dt);
        targetVel += 3.2;
      }

      if (right) state.activeAction = 'FORWARD';
      else if (left) state.activeAction = 'REVERSE';
      else if (up) state.activeAction = 'REEL IN';
      else if (down) state.activeAction = 'LET OUT';
      else state.activeAction = 'IDLE';
    }

    // Smooth mechanical inertia & ratchet-driven rotation
    if (!brake) {
      // Incorrect (reverse) rotation creates mechanical resistance
      if (left && !right) {
        targetVel *= 0.45;
        state.capstan.resistanceTimer = 0.25;
        state.capstan.ratchetState = 'RESISTANCE';
      }
      state.capstan.angularVelocity += (targetVel - state.capstan.angularVelocity) * Math.min(1, dt * 8);
    }
    state.capstan.angle += state.capstan.angularVelocity * dt;
    state.capstan.chainOffset += state.capstan.angularVelocity * 18 * dt;

    // Ratchet tooth interval detection & mechanical click
    const currentNotch = Math.floor(state.capstan.angle / state.capstan.notchSize);
    if (currentNotch > state.capstan.lastNotch) {
      state.capstan.lastNotch = currentNotch;
      state.capstan.clickTimer = 0.16;
      state.capstan.ratchetState = 'CLICK-LOCK';
    } else if (currentNotch < state.capstan.lastNotch) {
      state.capstan.lastNotch = currentNotch;
    }

    if (state.capstan.clickTimer > 0) {
      state.capstan.clickTimer = Math.max(0, state.capstan.clickTimer - dt);
    }
    if (state.capstan.resistanceTimer > 0) {
      state.capstan.resistanceTimer = Math.max(0, state.capstan.resistanceTimer - dt);
    } else if (state.capstan.clickTimer === 0) {
      state.capstan.ratchetState = Math.abs(state.capstan.angularVelocity) < 0.15 || brake ? 'LOCKED' : 'ENGAGED';
    }

    // Calculate chain tension from cable length, lateral offset, and reeling speed
    const lateralLoad = Math.abs(state.sub.x - w / 2) / (w * 0.5);
    const cableRatio = (state.capstan.cableLength - state.capstan.minCable) / (state.capstan.maxCable - state.capstan.minCable);
    const speedLoad = Math.abs(state.capstan.angularVelocity) * 6;
    const rawTension = Math.min(100, Math.max(12, Math.round(20 + cableRatio * 45 + lateralLoad * 25 + speedLoad)));
    state.capstan.tension += (rawTension - state.capstan.tension) * Math.min(1, dt * 6);

    // Apply drag & tether constraint
    state.sub.vx *= Math.pow(0.08, dt);
    state.sub.x += state.sub.vx * dt;
    state.sub.x = Math.max(85, Math.min(w - 85, state.sub.x));

    const targetY = 70 + state.capstan.cableLength;
    state.sub.y += (targetY - state.sub.y) * Math.min(1, dt * 8);

    // Unpredictable environmental events (Levels 2+)
    if (state.levelIndex >= 1) {
      if (state.envEvent.duration > 0) {
        state.envEvent.duration = Math.max(0, state.envEvent.duration - dt);
        if (state.envEvent.duration === 0) state.envEvent.type = 'NONE';
      } else {
        state.envEvent.timer -= dt;
        if (state.envEvent.timer <= 0) {
          state.envEvent.timer = 7 + Math.random() * 5;
          state.envEvent.type = Math.random() < 0.5 ? 'SURGE' : 'PRESSURE_SPIKE';
          state.envEvent.duration = 3.5;
        }
      }
    }

    // Dynamic underwater current shifts
    state.current.timer -= dt;
    if (state.current.timer <= 0) {
      state.current.timer = 5 + Math.random() * 4;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const maxC = LEVELS[state.levelIndex].maxCurrent * (1 + state.deliveries * 0.15);
      state.current.targetForce = dir * (maxC * 0.45 + Math.random() * maxC * 0.55);
    }
    state.current.force += (state.current.targetForce - state.current.force) * Math.min(1, dt * 1.4);

    const surgeMult = state.envEvent.type === 'SURGE' ? 1.45 : 1;
    for (const s of state.current.streaks) {
      s.x += state.current.force * surgeMult * 2.2 * dt;
      if (s.x > w + 60) s.x = -60;
      if (s.x < -60) s.x = w + 60;
    }

    // Multi-node station coordination
    if (state.stations.active === 1) {
      state.combo.usedStabilizer = true;
      state.stations.stabLocked = brake || Math.abs(state.capstan.angularVelocity) < 0.15;
      if (right) state.stations.stabAngle += 2.0 * dt;
      if (left) state.stations.stabAngle -= 2.0 * dt;
    } else {
      state.stations.stabAngle += state.capstan.angularVelocity * 0.6 * dt;
    }
    state.stations.stabTension = Math.min(100, Math.max(15, Math.round(30 + Math.abs(state.current.force) * 0.45 + (state.stations.stabLocked ? 20 : 0))));

    // Heavy Cargo Barge Physics (acceleration, hydrodynamic resistance, momentum, current)
    // Ratchet prevents back-slippage when idle/locked; stabilizer station counters current drift
    let pullForce = state.capstan.angularVelocity * 115;
    if (state.capstan.ratchetState === 'LOCKED' && pullForce < 0) {
      pullForce = 0;
    } else if (state.capstan.resistanceTimer > 0) {
      pullForce -= 85;
    }
    const effectiveCurrent = (state.stations.stabLocked ? state.current.force * 0.35 : state.current.force * 0.85) * (state.envEvent.type === 'SURGE' ? 1.4 : 1);
    const waterResistance = -state.barge.vx * (1.8 + (state.ballast.level / 100) * 0.8);
    const effectiveMass = state.barge.mass + (state.ballast.level / 100) * 2.4;
    const accel = (pullForce + waterResistance + effectiveCurrent) / effectiveMass;
    state.barge.vx += accel * dt;
    if (brake || (state.capstan.ratchetState === 'LOCKED' && state.barge.vx < 0)) {
      state.barge.vx *= Math.pow(0.05, dt);
    }
    state.barge.x += state.barge.vx * dt;
    state.barge.x = Math.max(110, Math.min(w - 110, state.barge.x));
    state.distanceTravelled += Math.abs(state.barge.vx) * dt * 0.25;
    hudDistance.textContent = `${Math.round(state.distanceTravelled)}m`;
    const stabilityBob = Math.sin(state.time * 2.6) * (1 - state.ballast.level / 100) * 7;
    state.barge.y = h - 92 + stabilityBob;

    if (state.barge.deliveredTimer > 0) {
      state.barge.deliveredTimer = Math.max(0, state.barge.deliveredTimer - dt);
    }

    // Check barge destination docking
    if (Math.abs(state.barge.x - state.barge.destX) < 28) {
      if (!state.combo.lostTension) {
        state.combo.count += 1;
        state.combo.multiplier = Math.min(5, 1 + state.combo.count);
        state.combo.flashTimer = 2.0;
        const nodeBonus = state.combo.usedStabilizer ? 250 : 0;
        const timeBonus = state.combo.usedStabilizer ? 20 : 15;
        state.timer += timeBonus;
        state.score += nodeBonus;

        if (state.combo.usedStabilizer) {
          state.achievement = { title: 'ACHIEVEMENT: MULTI-NODE MASTER (+250)', timer: 2.8 };
        } else if (state.combo.multiplier === 2) {
          state.achievement = { title: 'ACHIEVEMENT: IRON RATCHET (2x COMBO)', timer: 2.8 };
        } else if (state.combo.multiplier >= 4) {
          state.achievement = { title: 'ACHIEVEMENT: ABYSSAL HAULER (4x+)', timer: 2.8 };
        }
      } else {
        state.combo.count = 0;
        state.combo.multiplier = 1;
      }
      state.combo.lostTension = false;
      state.combo.usedStabilizer = false;
      state.score += 500 * state.combo.multiplier;
      state.deliveries += 1;
      hudScore.textContent = String(state.score);
      state.barge.deliveredTimer = 2.2;
      state.barge.x = state.barge.startX;
      state.barge.vx = 0;

      if (state.deliveries >= state.targetDeliveries) {
        state.mode = 'complete';
        hud.classList.add('hidden');
        controlDeck.classList.add('hidden');
        tutorialBanner.classList.add('hidden');
        completeTitle.textContent = `${LEVELS[state.levelIndex].name} Complete!`;
        completeStats.textContent = `Score: ${state.score} • Distance: ${Math.round(state.distanceTravelled)}m • Combo: ${state.combo.multiplier}x`;
        showOverlay(levelCompleteScreen);
      }
    }

    // Level 1 Tutorial Progression
    if (state.levelIndex === 0 && state.tutorialStep < 3) {
      if (state.tutorialStep === 0 && state.capstan.angularVelocity > 0.5) {
        state.tutorialStep = 1;
        tutorialText.innerHTML = 'Step 2: Keep <strong>Chain Tension</strong> steady &amp; watch the <strong>Ratchet</strong> lock!';
      } else if (state.tutorialStep === 1 && state.capstan.tension > 35) {
        state.tutorialStep = 2;
        tutorialText.innerHTML = 'Step 3: Haul the barge into the <strong>DOCK</strong> against the gentle current!';
      } else if (state.tutorialStep === 2 && state.deliveries >= 1) {
        state.tutorialStep = 3;
        tutorialText.innerHTML = 'Great job! Deliver one more barge to complete the Training Trench.';
      }
    }

    // Update dynamic depth gradient obstacles
    if (LEVELS[state.levelIndex].crushingDepth) {
      for (const ob of state.obstacles) {
        ob.active = Math.sin(state.time * 0.9 + ob.phase) > 0.15;
        if (ob.active && Math.abs(state.barge.x - ob.x) < ob.width * 0.5 && state.ballast.level < 65) {
          state.barge.vx *= Math.pow(0.08, dt);
        }
      }
    }
    if (state.combo.flashTimer > 0) {
      state.combo.flashTimer = Math.max(0, state.combo.flashTimer - dt);
    }
    if (state.achievement.timer > 0) {
      state.achievement.timer = Math.max(0, state.achievement.timer - dt);
    }

    // Update Verlet anchor chain physics connected to the barge
    updateChainPhysics(dt, w / 2, 82);

    if (state.sub.sonarPulse > 0) {
      state.sub.sonarPulse = Math.max(0, state.sub.sonarPulse - dt * 1.4);
    }

    // Check relic collection
    for (let i = state.relics.length - 1; i >= 0; i--) {
      const r = state.relics[i];
      const dx = state.sub.x - r.x;
      const dy = state.sub.y - r.y;
      if (Math.hypot(dx, dy) < state.sub.radius + r.r + 4) {
        state.score += 100;
        hudScore.textContent = String(state.score);
        state.relics.splice(i, 1);
      }
    }
    if (state.relics.length === 0) {
      spawnRelics();
    }

    // Update HUD telemetry
    const currentDepth = LEVELS[state.levelIndex].baseDepth + Math.round(state.capstan.cableLength * 2.5);
    hudDepth.textContent = `${currentDepth.toLocaleString()}m`;
    const deg = ((Math.round((state.capstan.angle * 180) / Math.PI) % 360) + 360) % 360;
    hudRotation.textContent = `${deg}°`;
    const tensionPct = Math.round(state.capstan.tension);
    hudTension.textContent = `${tensionPct}%`;
    tensionMeterFill.style.width = `${tensionPct}%`;
    tensionMeterFill.style.backgroundColor = tensionPct >= 75 ? '#ff595e' : tensionPct <= 28 ? '#ffbe0b' : '#48c6ef';
    hudChainState.textContent = state.chain.status;
    hudChainState.style.color = state.chain.status === 'TIGHT' || state.chain.status === 'SNAGGED'
      ? '#ff595e'
      : state.chain.status === 'LOOSE'
        ? '#ffbe0b'
        : '#7ee8fa';
    const progress = Math.max(0, Math.min(100, Math.round(
      ((state.barge.x - state.barge.startX) / Math.max(1, state.barge.destX - state.barge.startX)) * 100
    )));
    const levelPct = Math.min(100, Math.round(((state.deliveries + progress / 100) / state.targetDeliveries) * 100));
    hudBarge.textContent = `${levelPct}%`;
    levelProgressFill.style.width = `${levelPct}%`;
    hudRatchet.textContent = state.capstan.ratchetState;
    hudStation.textContent = state.stations.active === 0 ? '1: PULL' : '2: STABILIZE';
    hudStation.style.color = state.stations.active === 1 ? '#ffbe0b' : '#7ee8fa';
    hudBallast.textContent = `${Math.round(state.ballast.level)}%`;
    hudPressure.textContent = `${state.ballast.pressure} PSI`;
    const curDir = state.current.force >= 0 ? '►' : '◄';
    hudCurrent.textContent = `${curDir} ${Math.abs(Math.round(state.current.force))} kt`;
    hudCurrent.style.color = Math.abs(state.current.force) > 75 ? '#ffbe0b' : '#7ee8fa';
    hudRatchet.style.color = state.capstan.ratchetState === 'RESISTANCE'
      ? '#ff595e'
      : state.capstan.ratchetState === 'CLICK-LOCK'
        ? '#ffbe0b'
        : '#7ee8fa';
    hudAction.textContent = state.activeAction;
    hudCombo.textContent = `${state.combo.multiplier}x`;
    hudCombo.style.color = state.combo.multiplier > 1 ? '#ffbe0b' : '#7ee8fa';
  }

  function updateChainPhysics(dt, capX, capY) {
    const segs = state.chain.segments;
    if (segs.length === 0) return;

    const gravity = 360 * dt * dt;
    const damping = 0.96;
    const swingForce = (state.capstan.angularVelocity * 18 + state.current.force * 0.9) * dt * dt;

    for (let i = 1; i < segs.length - 1; i++) {
      const s = segs[i];
      const vx = (s.x - s.oldX) * damping;
      const vy = (s.y - s.oldY) * damping;
      s.oldX = s.x;
      s.oldY = s.y;
      s.x += vx + swingForce;
      s.y += vy + gravity;
    }

    const segLen = state.capstan.cableLength / (segs.length - 1);
    state.chain.snagged = false;

    for (let iter = 0; iter < 6; iter++) {
      segs[0].x = capX;
      segs[0].y = capY;
      segs[segs.length - 1].x = state.barge.x;
      segs[segs.length - 1].y = state.barge.y - 14;

      for (let i = 0; i < segs.length - 1; i++) {
        const a = segs[i];
        const b = segs[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const diff = (segLen - dist) / dist;
        if (i !== 0) {
          a.x -= dx * diff * 0.5;
          a.y -= dy * diff * 0.5;
        }
        if (i + 1 !== segs.length - 1) {
          b.x += dx * diff * 0.5;
          b.y += dy * diff * 0.5;
        }
      }

      // Collision detection against trench walls & vents
      for (let i = 1; i < segs.length - 1; i++) {
        const s = segs[i];
        if (s.x < 65) { s.x = 65; state.chain.snagged = true; }
        if (s.x > state.width - 65) { s.x = state.width - 65; state.chain.snagged = true; }
        for (const v of state.vents) {
          if (Math.hypot(s.x - v.x, s.y - (v.y - v.height * 0.5)) < 26) {
            s.y = v.y - v.height * 0.5 - 26;
            state.chain.snagged = true;
          }
        }
      }
    }

    if (state.chain.snagged) {
      state.chain.status = 'SNAGGED';
      state.combo.lostTension = true;
    } else if (state.capstan.tension >= 75) {
      state.chain.status = 'TIGHT';
    } else if (state.capstan.tension <= 28) {
      state.chain.status = 'LOOSE';
      state.combo.lostTension = true;
    } else {
      state.chain.status = 'NORMAL';
    }
  }

  // Render Loop
  function render() {
    const w = state.width;
    const h = state.height;
    const lvl = LEVELS[state.levelIndex];

    // Subtle screen shake during pressure spike or high chain tension
    ctx.save();
    if (state.mode === 'playing' && (state.envEvent.type === 'PRESSURE_SPIKE' || state.capstan.tension > 88)) {
      const shake = state.envEvent.type === 'PRESSURE_SPIKE' ? 2.5 : 1.2;
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Abyssal background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, lvl.bgTop);
    bgGrad.addColorStop(1, lvl.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant trench walls
    drawTrenchWalls(w, h);

    // Glowing hydrothermal vents
    drawVents(lvl.ventColor);

    // Water particles
    for (const p of state.particles) {
      ctx.fillStyle = `rgba(144, 224, 239, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Directional underwater current streaks
    ctx.lineWidth = 1.5;
    for (const s of state.current.streaks) {
      ctx.strokeStyle = `rgba(126, 232, 250, ${s.alpha})`;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + (state.current.force >= 0 ? s.len : -s.len), s.y);
      ctx.stroke();
    }

    // Floating debris
    ctx.strokeStyle = 'rgba(138, 180, 208, 0.35)';
    ctx.fillStyle = 'rgba(20, 48, 74, 0.55)';
    for (const d of state.debris) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.beginPath();
      ctx.rect(-d.size / 2, -d.size / 3, d.size, d.size * 0.66);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Bubbles
    for (const b of state.bubbles) {
      ctx.strokeStyle = 'rgba(173, 232, 244, 0.5)';
      ctx.fillStyle = 'rgba(173, 232, 244, 0.12)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (state.mode === 'playing') {
      if (lvl.crushingDepth) {
        drawCrushingDepthEffects(w, h);
      }
      drawRelics();
      drawBargeAndDestination();
      drawCapstanAndSub(w);
      drawBallastChamber();

      if (state.envEvent.type !== 'NONE') {
        ctx.save();
        ctx.fillStyle = state.envEvent.type === 'SURGE' ? '#48cae4' : '#ff595e';
        ctx.font = 'bold 14px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        const msg = state.envEvent.type === 'SURGE' ? '🌊 CURRENT SURGE!' : '⚠ ABYSSAL PRESSURE SPIKE!';
        ctx.fillText(msg, w / 2, 146);
        ctx.restore();
      }
      if (state.achievement.timer > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 190, 11, ${Math.min(1, state.achievement.timer)})`;
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`★ ${state.achievement.title} ★`, w / 2, 172);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawCrushingDepthEffects(w, h) {
    const pulse = 0.55 + 0.45 * Math.sin(state.time * 4);
    const dangerZoneY = h * 0.62;

    // Active crushing depth gradient
    const crushGrad = ctx.createLinearGradient(0, dangerZoneY, 0, h);
    crushGrad.addColorStop(0, 'rgba(181, 23, 158, 0)');
    crushGrad.addColorStop(1, `rgba(255, 42, 85, ${0.22 * pulse})`);
    ctx.fillStyle = crushGrad;
    ctx.fillRect(0, dangerZoneY, w, h - dangerZoneY);

    // Depth indicator line
    ctx.save();
    ctx.strokeStyle = `rgba(255, 89, 94, ${0.45 * pulse})`;
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(70, dangerZoneY);
    ctx.lineTo(w - 70, dangerZoneY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(255, 130, 140, 0.85)';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('CRUSHING DEPTH THRESHOLD', w - 80, dangerZoneY - 6);

    if (state.sub.y > dangerZoneY) {
      ctx.fillStyle = `rgba(255, 89, 94, ${0.7 + 0.3 * pulse})`;
      ctx.font = 'bold 16px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ CRUSHING DEPTH — REEL IN!', w / 2, 124);
    }

    // Dynamic obstacle zones along the route
    for (const ob of state.obstacles) {
      ctx.save();
      if (ob.active) {
        ctx.fillStyle = `rgba(255, 42, 85, ${0.18 + 0.12 * pulse})`;
        ctx.fillRect(ob.x - ob.width / 2, dangerZoneY, ob.width, h - dangerZoneY);
        ctx.strokeStyle = `rgba(255, 89, 94, ${0.7 * pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(ob.x - ob.width / 2, dangerZoneY, ob.width, h - dangerZoneY);

        // Warning light beacon
        ctx.fillStyle = '#ff595e';
        ctx.beginPath();
        ctx.arc(ob.x, dangerZoneY + 12, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(72, 198, 239, 0.08)';
        ctx.fillRect(ob.x - ob.width / 2, dangerZoneY, ob.width, h - dangerZoneY);
        ctx.fillStyle = '#48c6ef';
        ctx.beginPath();
        ctx.arc(ob.x, dangerZoneY + 12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (state.achievement.timer > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 190, 11, ${Math.min(1, state.achievement.timer)})`;
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`★ ${state.achievement.title} ★`, w / 2, 172);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawBallastChamber() {
    const x = 22;
    const y = 76;
    const w = 86;
    const h = 118;

    ctx.save();
    // Chamber frame
    ctx.fillStyle = 'rgba(4, 16, 30, 0.85)';
    ctx.strokeStyle = 'rgba(72, 198, 239, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // Animated water inside ballast tank
    const fillRatio = state.ballast.level / 100;
    const waterH = Math.max(4, (h - 28) * fillRatio);
    const waterTop = y + h - 8 - waterH;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 20, w - 12, h - 28, 6);
    ctx.clip();

    ctx.fillStyle = 'rgba(0, 180, 216, 0.48)';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + h);
    for (let px = 0; px <= w - 12; px += 6) {
      const wy = waterTop + Math.sin(state.ballast.wavePhase + px * 0.14) * 3;
      ctx.lineTo(x + 6 + px, wy);
    }
    ctx.lineTo(x + w - 6, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#7ee8fa';
    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BALLAST', x + w / 2, y + 14);

    // Pressure Gauge below tank
    const gx = x + w / 2;
    const gy = y + h + 34;
    ctx.fillStyle = 'rgba(4, 16, 30, 0.88)';
    ctx.strokeStyle = 'rgba(72, 198, 239, 0.5)';
    ctx.beginPath();
    ctx.arc(gx, gy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pAngle = -Math.PI * 0.75 + (state.ballast.pressure / 130) * Math.PI * 1.5;
    ctx.strokeStyle = state.ballast.pressure > 95 ? '#ff595e' : '#ffbe0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(pAngle) * 17, gy + Math.sin(pAngle) * 17);
    ctx.stroke();
    ctx.restore();
  }

  function drawBargeAndDestination() {
    const b = state.barge;

    // Destination dock beacon
    ctx.save();
    ctx.strokeStyle = 'rgba(126, 232, 250, 0.7)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(b.destX - 52, b.y - 24, 104, 48);
    ctx.setLineDash([]);
    ctx.fillStyle = '#7ee8fa';
    ctx.font = 'bold 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCK', b.destX, b.y - 30);
    ctx.restore();

    // Heavy underwater cargo barge with realistic velocity tilt
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.max(-0.1, Math.min(0.1, b.vx * 0.0012)));
    ctx.fillStyle = '#1f364d';
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-b.width / 2, -b.height / 2);
    ctx.lineTo(b.width / 2, -b.height / 2);
    ctx.lineTo(b.width / 2 - 10, b.height / 2);
    ctx.lineTo(-b.width / 2 + 10, b.height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cargo containers on barge
    ctx.fillStyle = '#0077b6';
    ctx.fillRect(-30, -b.height / 2 - 10, 26, 10);
    ctx.fillStyle = '#ff7b00';
    ctx.fillRect(4, -b.height / 2 - 10, 26, 10);

    // Anchor tow ring
    ctx.fillStyle = '#ffbe0b';
    ctx.beginPath();
    ctx.arc(0, -14, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (b.deliveredTimer > 0) {
      ctx.save();
      ctx.fillStyle = '#7ee8fa';
      ctx.font = 'bold 20px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      const bonusText = state.combo.multiplier > 1
        ? `CLEAN PASS! ${state.combo.multiplier}x COMBO (+${500 * state.combo.multiplier} | +15s)`
        : 'BARGE DELIVERED! +500';
      ctx.fillText(bonusText, state.width / 2, state.height * 0.42);
      ctx.restore();
    }

    // Update dynamic depth gradient obstacles
    if (LEVELS[state.levelIndex].crushingDepth) {
      for (const ob of state.obstacles) {
        ob.active = Math.sin(state.time * 0.9 + ob.phase) > 0.15;
        if (ob.active && Math.abs(state.barge.x - ob.x) < ob.width * 0.5 && state.ballast.level < 65) {
          state.barge.vx *= Math.pow(0.08, dt);
        }
      }
    }
      const r = (2.0 - state.combo.flashTimer) * 70 + 20;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 190, 11, ${state.combo.flashTimer * 0.45})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.destX, b.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTrenchWalls(w, h) {
    ctx.fillStyle = '#020914';
    // Left wall
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const pt of state.trenchLeft) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Right wall
    ctx.beginPath();
    ctx.moveTo(w, 0);
    for (const pt of state.trenchRight) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  function drawVents(ventColor) {
    for (const v of state.vents) {
      const pulse = 0.7 + 0.3 * Math.sin(state.time * 3 + v.phase);
      const glow = ctx.createRadialGradient(v.x, v.y - v.height, 2, v.x, v.y - v.height, 55 * pulse);
      glow.addColorStop(0, ventColor);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(v.x, v.y - v.height, 55 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0b1624';
      ctx.beginPath();
      ctx.moveTo(v.x - v.width / 2, v.y + 20);
      ctx.lineTo(v.x - v.width * 0.25, v.y - v.height);
      ctx.lineTo(v.x + v.width * 0.25, v.y - v.height);
      ctx.lineTo(v.x + v.width / 2, v.y + 20);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawRelics() {
    for (const r of state.relics) {
      const glow = 0.65 + 0.35 * Math.sin(state.time * 4 + r.phase);
      ctx.fillStyle = `rgba(126, 232, 250, ${glow})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawGear(cx, cy, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;

    const outerR = radius + 5;
    const innerR = radius - 3;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.85) / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = '#071526';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawAnchorChainPhysics() {
    const segs = state.chain.segments;
    if (segs.length < 2) return;

    const status = state.chain.status;
    const color = status === 'TIGHT'
      ? '#ff595e'
      : status === 'SNAGGED'
        ? '#ffbe0b'
        : status === 'LOOSE'
          ? '#48cae4'
          : '#90e0ef';

    ctx.strokeStyle = color;
    ctx.lineWidth = status === 'TIGHT' ? 2.6 : 2;

    for (let i = 0; i < segs.length - 1; i++) {
      const a = segs[i];
      const b = segs[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const len = Math.hypot(b.x - a.x, b.y - a.y);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, len * 0.45), 3.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCapstanAndSub(w) {
    const capX = w / 2;
    const capY = 64;
    const a = state.capstan.angle;

    // Multi-node capstan system: right guide node + left stabilizer node (Level 2+)
    const node2X = Math.min(w - 110, capX + 190);
    const node2Y = 64;
    ctx.strokeStyle = 'rgba(126, 232, 250, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(capX + 28, capY);
    ctx.lineTo(node2X, node2Y);
    ctx.moveTo(node2X, node2Y + 14);
    ctx.lineTo(state.barge.x + 28, state.barge.y - 12);
    ctx.stroke();
    drawGear(node2X, node2Y, 16, 8, a * 1.2, '#122c44', '#48c6ef');

    if (state.levelIndex >= 1) {
      const node3X = Math.max(110, capX - 190);
      const node3Y = 64;
      ctx.strokeStyle = state.stations.stabLocked ? 'rgba(255, 190, 11, 0.7)' : 'rgba(126, 232, 250, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(capX - 28, capY);
      ctx.lineTo(node3X, node3Y);
      ctx.moveTo(node3X, node3Y + 14);
      ctx.lineTo(state.barge.x - 28, state.barge.y - 12);
      ctx.stroke();
      drawGear(node3X, node3Y, 16, 8, state.stations.stabAngle, '#122c44', state.stations.active === 1 ? '#ffbe0b' : '#48c6ef');

      // Individual tension meter above Stabilizer station
      ctx.fillStyle = 'rgba(4, 16, 30, 0.8)';
      ctx.fillRect(node3X - 22, node3Y - 30, 44, 6);
      ctx.fillStyle = state.stations.stabTension > 75 ? '#ff595e' : '#ffbe0b';
      ctx.fillRect(node3X - 22, node3Y - 30, 44 * (state.stations.stabTension / 100), 6);
    }

    // Main chamber housing
    ctx.fillStyle = 'rgba(7, 22, 38, 0.9)';
    ctx.strokeStyle = 'rgba(72, 198, 239, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(capX - 96, 14, 192, 86, 12);
    ctx.fill();
    ctx.stroke();

    // Visible meshing gears
    drawGear(capX - 54, capY - 6, 20, 10, -a * 1.5, '#122c44', '#48c6ef');
    drawGear(capX + 54, capY - 6, 20, 10, -a * 1.5 + 0.3, '#122c44', '#48c6ef');

    // Connecting ropes to side pulleys
    ctx.strokeStyle = 'rgba(202, 240, 248, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(capX - 54, capY - 6);
    ctx.lineTo(state.sub.x - 14, state.sub.y);
    ctx.moveTo(capX + 54, capY - 6);
    ctx.lineTo(state.sub.x + 14, state.sub.y);
    ctx.stroke();

    // Anchor chain to submersible (Verlet physics)
    drawAnchorChainPhysics();

    // Ratchet wheel & teeth
    ctx.save();
    ctx.translate(capX, capY);
    ctx.rotate(a);
    ctx.fillStyle = '#1b3a57';
    ctx.strokeStyle = '#7ee8fa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ratchet teeth
    const teeth = 12;
    for (let i = 0; i < teeth; i++) {
      const ta = (i / teeth) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ta) * 28, Math.sin(ta) * 28);
      ctx.lineTo(Math.cos(ta + 0.12) * 34, Math.sin(ta + 0.12) * 34);
      ctx.lineTo(Math.cos(ta + 0.25) * 28, Math.sin(ta + 0.25) * 28);
      ctx.stroke();
    }

    // Capstan wheel spokes
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(25, 0);
      ctx.stroke();
      if (state.achievement.timer > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 190, 11, ${Math.min(1, state.achievement.timer)})`;
        ctx.font = 'bold 15px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`★ ${state.achievement.title} ★`, w / 2, 172);
        ctx.restore();
      }
    }
    ctx.restore();

    // Ratchet pawl with mechanical click animation
    const pawlKick = state.capstan.clickTimer > 0 ? -0.35 : 0;
    ctx.save();
    ctx.translate(capX + 36, capY - 22);
    ctx.rotate(pawlKick);
    ctx.fillStyle = state.capstan.resistanceTimer > 0
      ? '#ff595e'
      : state.capstan.clickTimer > 0
        ? '#fff3b0'
        : state.activeAction === 'BRAKING'
          ? '#ff595e'
          : '#ffbe0b';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(-12, 8);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Visual feedback ring for active rotation / braking
    if (state.activeAction !== 'IDLE') {
      ctx.strokeStyle = state.activeAction === 'BRAKING'
        ? 'rgba(255, 89, 94, 0.85)'
        : state.activeAction === 'REVERSE'
          ? 'rgba(255, 190, 11, 0.75)'
          : 'rgba(126, 232, 250, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(capX, capY, 37, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sonar pulse
    if (state.sub.sonarPulse > 0) {
      const radius = (1 - state.sub.sonarPulse) * 140 + 20;
      ctx.strokeStyle = `rgba(126, 232, 250, ${state.sub.sonarPulse * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.sub.x, state.sub.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Submersible
    ctx.save();
    ctx.translate(state.sub.x, state.sub.y);
    ctx.fillStyle = '#00b4d8';
    ctx.strokeStyle = '#caf0f8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Viewport
    ctx.fillStyle = '#ffea00';
    ctx.beginPath();
    ctx.arc(8, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  let lastTime = performance.now();
  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(gameLoop);
  }

  resizeCanvas();
  requestAnimationFrame(gameLoop);
})();
