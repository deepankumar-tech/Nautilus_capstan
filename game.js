(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const titleScreen = document.getElementById('title-screen');
  const instructionsScreen = document.getElementById('instructions-screen');
  const levelsScreen = document.getElementById('levels-screen');
  const hud = document.getElementById('hud');
  const hudLevel = document.getElementById('hud-level');
  const hudDepth = document.getElementById('hud-depth');
  const hudScore = document.getElementById('hud-score');

  const btnPlay = document.getElementById('btn-play');
  const btnInstructions = document.getElementById('btn-instructions');
  const btnLevels = document.getElementById('btn-levels');
  const btnBackInstructions = document.getElementById('btn-back-instructions');
  const btnBackLevels = document.getElementById('btn-back-levels');
  const btnMenu = document.getElementById('btn-menu');
  const levelCards = document.querySelectorAll('.level-card');

  const LEVELS = [
    { name: 'Level 1: Sunlight Dropoff', baseDepth: 1200, ventColor: '#ff7b00', bgTop: '#031d38', bgBottom: '#010812' },
    { name: 'Level 2: Twilight Ridge', baseDepth: 2800, ventColor: '#ff4d00', bgTop: '#02152b', bgBottom: '#01060e' },
    { name: 'Level 3: Midnight Vents', baseDepth: 4500, ventColor: '#ff2a55', bgTop: '#020e1f', bgBottom: '#01040a' },
    { name: 'Level 4: Hadal Abyss', baseDepth: 7900, ventColor: '#b5179e', bgTop: '#010814', bgBottom: '#000205' }
  ];

  const state = {
    mode: 'title', // 'title' | 'playing'
    levelIndex: 0,
    score: 0,
    time: 0,
    width: 0,
    height: 0,
    keys: {},
    capstan: {
      angle: 0,
      cableLength: 180,
      minCable: 80,
      maxCable: 420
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
    trenchRight: []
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

    // Distant trench walls (polygonal silhouettes)
    state.trenchLeft = [];
    state.trenchRight = [];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const y = (h / steps) * i;
      state.trenchLeft.push({ x: 35 + Math.sin(i * 1.1) * 28 + Math.random() * 18, y });
      state.trenchRight.push({ x: w - (35 + Math.cos(i * 1.2) * 28 + Math.random() * 18), y });
    }

    // Collectible relics
    spawnRelics();

    // Reset submarine position
    state.sub.x = w / 2;
    state.sub.y = 70 + state.capstan.cableLength;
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
    [titleScreen, instructionsScreen, levelsScreen].forEach(el => el.classList.remove('active'));
    if (target) target.classList.add('active');
  }

  function startGame(levelIdx = state.levelIndex) {
    state.levelIndex = levelIdx;
    state.mode = 'playing';
    state.score = 0;
    state.capstan.cableLength = Math.min(200, state.height * 0.35);
    state.sub.x = state.width / 2;
    state.sub.y = 70 + state.capstan.cableLength;
    state.sub.vx = 0;
    state.sub.vy = 0;
    spawnRelics();

    hudLevel.textContent = LEVELS[levelIdx].name;
    hudScore.textContent = '0';
    hud.classList.remove('hidden');
    showOverlay(null);
  }

  function returnToMenu() {
    state.mode = 'title';
    hud.classList.add('hidden');
    showOverlay(titleScreen);
  }

  // Event Listeners
  btnPlay.addEventListener('click', () => startGame(state.levelIndex));
  btnInstructions.addEventListener('click', () => showOverlay(instructionsScreen));
  btnLevels.addEventListener('click', () => showOverlay(levelsScreen));
  btnBackInstructions.addEventListener('click', () => showOverlay(titleScreen));
  btnBackLevels.addEventListener('click', () => showOverlay(titleScreen));
  btnMenu.addEventListener('click', returnToMenu);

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
  });

  window.addEventListener('keyup', e => {
    state.keys[e.code] = false;
  });

  window.addEventListener('resize', resizeCanvas);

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

    // Capstan & Submersible Controls
    const left = state.keys['ArrowLeft'] || state.keys['KeyA'];
    const right = state.keys['ArrowRight'] || state.keys['KeyD'];
    const up = state.keys['ArrowUp'] || state.keys['KeyW'];
    const down = state.keys['ArrowDown'] || state.keys['KeyS'];

    if (left) {
      state.sub.vx -= 340 * dt;
      state.capstan.angle -= 2.4 * dt;
    }
    if (right) {
      state.sub.vx += 340 * dt;
      state.capstan.angle += 2.4 * dt;
    }
    if (up) {
      state.capstan.cableLength = Math.max(state.capstan.minCable, state.capstan.cableLength - 150 * dt);
      state.capstan.angle -= 3.2 * dt;
    }
    if (down) {
      state.capstan.cableLength = Math.min(Math.min(state.capstan.maxCable, h - 120), state.capstan.cableLength + 150 * dt);
      state.capstan.angle += 3.2 * dt;
    }

    // Apply drag & tether constraint
    state.sub.vx *= Math.pow(0.08, dt);
    state.sub.x += state.sub.vx * dt;
    state.sub.x = Math.max(85, Math.min(w - 85, state.sub.x));

    const targetY = 70 + state.capstan.cableLength;
    state.sub.y += (targetY - state.sub.y) * Math.min(1, dt * 8);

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

    // Update HUD depth
    const currentDepth = LEVELS[state.levelIndex].baseDepth + Math.round(state.capstan.cableLength * 2.5);
    hudDepth.textContent = `${currentDepth.toLocaleString()}m`;
  }

  // Render Loop
  function render() {
    const w = state.width;
    const h = state.height;
    const lvl = LEVELS[state.levelIndex];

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
      drawRelics();
      drawCapstanAndSub(w);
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

  function drawCapstanAndSub(w) {
    const capX = w / 2;
    const capY = 58;

    // Tether cable
    ctx.strokeStyle = '#7ee8fa';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(capX, capY);
    ctx.lineTo(state.sub.x, state.sub.y);
    ctx.stroke();

    // Capstan winch drum
    ctx.save();
    ctx.translate(capX, capY);
    ctx.rotate(state.capstan.angle);
    ctx.fillStyle = '#1b3a57';
    ctx.strokeStyle = '#48c6ef';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
    }
    ctx.restore();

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
