import * as THREE from 'three';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

/**
 * Pale Nordic ash/birch plank wood floor (optimized 512x512 with crisp plank detail).
 */
export function createWoodFloorTextures() {
  const w = 512;
  const h = 512;
  const colorCanvas = makeCanvas(w, h);
  const roughCanvas = makeCanvas(w, h);

  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const rand = seededRand(4041);
  const rows = 10;
  const plankH = h / rows;

  const baseTones = [
    [219, 203, 178],
    [212, 194, 167],
    [224, 210, 187],
    [206, 187, 159],
    [216, 200, 174],
  ];

  cCtx.fillStyle = '#9c8b74';
  cCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, w, h);

  for (let row = 0; row < rows; row++) {
    const y = row * plankH;
    const offset = (row * 163) % w;
    const segments = [
      { x: 0, len: offset },
      { x: offset, len: w - offset },
    ].filter((s) => s.len > 4);

    for (const seg of segments) {
      const tone = baseTones[Math.floor(rand() * baseTones.length)];
      const drift = (rand() - 0.5) * 10;
      const r = Math.min(255, Math.max(0, Math.round(tone[0] + drift)));
      const g = Math.min(255, Math.max(0, Math.round(tone[1] + drift * 0.9)));
      const b = Math.min(255, Math.max(0, Math.round(tone[2] + drift * 0.8)));

      const px = seg.x + 1;
      const py = y + 1;
      const pw = Math.max(1, seg.len - 2);
      const ph = plankH - 2;

      cCtx.fillStyle = `rgb(${r},${g},${b})`;
      cCtx.fillRect(px, py, pw, ph);

      const roughVal = Math.round(145 + rand() * 34);
      rCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rCtx.fillRect(px, py, pw, ph);

      const fiberCount = Math.max(10, Math.floor(pw / 18));
      for (let f = 0; f < fiberCount; f++) {
        const fy = py + 2 + rand() * (ph - 4);
        const alpha = 0.03 + rand() * 0.06;
        cCtx.strokeStyle =
          rand() > 0.35
            ? `rgba(128, 102, 72, ${alpha})`
            : `rgba(246, 238, 224, ${alpha * 0.9})`;
        cCtx.lineWidth = 0.8 + rand() * 1.1;
        cCtx.beginPath();
        cCtx.moveTo(px, fy);
        cCtx.lineTo(px + pw, fy + (rand() - 0.5) * 2);
        cCtx.stroke();
      }
    }
  }

  const configure = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 5.0);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: configure(colorCanvas, true),
    roughnessMap: configure(roughCanvas, false),
  };
}

/**
 * Fine pale Scandinavian birch wood grain (optimized 256x256).
 */
export function createBirchTexture(seed = 91, toneShift = 0) {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = seededRand(seed);

  ctx.fillStyle = `rgb(${224 + toneShift},${204 + toneShift},${173 + toneShift})`;
  ctx.fillRect(0, 0, size, size);

  const strips = 6;
  const sh = size / strips;
  for (let i = 0; i < strips; i++) {
    const d = (rand() - 0.5) * 8;
    ctx.fillStyle = `rgba(${d > 0 ? 255 : 155},${d > 0 ? 245 : 128},${d > 0 ? 230 : 98},${Math.abs(d) / 140})`;
    ctx.fillRect(0, i * sh, size, sh);
    ctx.fillStyle = 'rgba(145, 118, 86, 0.11)';
    ctx.fillRect(0, i * sh, size, 1);
  }

  for (let i = 0; i < 85; i++) {
    const y = rand() * size;
    const alpha = 0.03 + rand() * 0.055;
    ctx.strokeStyle =
      rand() > 0.4 ? `rgba(148,118,82,${alpha})` : `rgba(250,242,228,${alpha})`;
    ctx.lineWidth = 0.7 + rand() * 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (rand() - 0.5) * 4);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Warm pumice-chalk lime-wash mineral plaster texture for walls.
 */
export function createPlasterTextures() {
  const size = 256;
  const colorCanvas = makeCanvas(size, size);
  const cCtx = colorCanvas.getContext('2d');
  const rand = seededRand(2026);

  cCtx.fillStyle = '#ece8df';
  cCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 14 + rand() * 44;
    const light = rand() > 0.48;
    const grad = cCtx.createRadialGradient(x, y, 2, x, y, rad);
    grad.addColorStop(
      0,
      light ? 'rgba(250, 247, 241, 0.075)' : 'rgba(184, 176, 163, 0.065)'
    );
    grad.addColorStop(1, 'rgba(236, 232, 223, 0)');
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  return { map };
}

/**
 * Woven wool acoustic felt texture.
 */
export function createFeltTexture(hexColor = '#3b5349', seed = 77) {
  const size = 128;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = seededRand(seed);

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 5;
    const angle = rand() * Math.PI;
    ctx.strokeStyle =
      rand() > 0.5 ? 'rgba(255, 250, 240, 0.06)' : 'rgba(12, 16, 15, 0.09)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawArrow(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = 11;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle - 0.42), y2 - head * Math.sin(angle - 0.42));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(angle + 0.42), y2 - head * Math.sin(angle + 0.42));
  ctx.stroke();
}

function drawBoxNode(ctx, x, y, w, h, title, sub, strokeCol, fillCol) {
  ctx.fillStyle = fillCol;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#1b211f';
  ctx.font = '700 20px monospace';
  ctx.fillText(title, x + 14, y + 32);
  ctx.fillStyle = '#4c5752';
  ctx.font = '500 15px monospace';
  ctx.fillText(sub, x + 14, y + 58);
}

/**
 * IT Bootcamp Glass Whiteboards:
 * - 'front-arch': Full-Stack System Architecture + Sprint Kanban
 * - 'front-sprint': Daily Standup / API Endpoints & Deploy checklist (toggleable!)
 * - 'side-git': Git Branching, CI/CD Pipeline & HTTP Status Codes
 */
export function createWhiteboardTexture(variant = 'front-arch') {
  const w = 1024;
  const h = 640;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Soft warm ceramic glass surface
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f5f4ef');
  grad.addColorStop(1, '#eae8e1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural dot grid
  ctx.fillStyle = 'rgba(42, 54, 49, 0.11)';
  for (let x = 32; x < w; x += 32) {
    for (let y = 32; y < h; y += 32) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  if (variant === 'front-arch') {
    ctx.fillStyle = '#1d2422';
    ctx.font = '700 28px monospace';
    ctx.fillText('IT LAB 04 // FULL-STACK ARXITEKTURA', 42, 68);

    ctx.strokeStyle = '#3b5349';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(42, 84);
    ctx.lineTo(640, 84);
    ctx.stroke();

    // System design nodes
    drawBoxNode(ctx, 46, 130, 210, 82, 'FRONTEND', 'React · Vue · TS', '#3b5349', '#edf4f0');
    drawBoxNode(ctx, 336, 130, 230, 82, 'API GATEWAY', 'REST / JWT Auth', '#b45a36', '#f9efe9');
    drawBoxNode(ctx, 646, 130, 326, 82, 'BACKEND SERVICES', 'Node.js · Python · Go', '#222826', '#efefea');

    ctx.strokeStyle = '#222826';
    ctx.lineWidth = 3;
    drawArrow(ctx, 256, 171, 332, 171);
    drawArrow(ctx, 566, 171, 642, 171);

    // Databases below Backend
    drawBoxNode(ctx, 646, 286, 152, 78, 'POSTGRES', 'Primary DB', '#3b5349', '#edf4f0');
    drawBoxNode(ctx, 820, 286, 152, 78, 'REDIS', 'Cache / Queue', '#b45a36', '#f9efe9');
    drawArrow(ctx, 722, 212, 722, 282);
    drawArrow(ctx, 896, 212, 896, 282);

    // Sprint Kanban box on lower-left
    ctx.strokeStyle = '#2a322f';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(46, 272, 520, 290);
    ctx.fillStyle = '#202624';
    ctx.fillRect(46, 272, 520, 44);
    ctx.fillStyle = '#f2ede3';
    ctx.font = '600 20px monospace';
    ctx.fillText('SPRINT #06  —  AMALIY LOYIHA', 66, 301);

    ctx.font = '500 21px monospace';
    ctx.fillStyle = '#3b5349';
    ctx.fillText('[✓] UI komponentlar & Routing', 68, 362);
    ctx.fillText('[✓] Auth API + JWT Refresh', 68, 404);
    ctx.fillStyle = '#b45a36';
    ctx.fillText('[→] WebSocket chat & real-time', 68, 446);
    ctx.fillStyle = '#343d3a';
    ctx.fillText('[ ] Docker + Nginx deploy', 68, 488);
    ctx.fillText('[ ] Unit testlar (Vitest / Jest)', 68, 530);

    // Bottom right code note
    ctx.fillStyle = '#262e2b';
    ctx.font = '600 18px monospace';
    ctx.fillText('$ git checkout -b feat/api-v2', 646, 442);
    ctx.fillStyle = '#3b5349';
    ctx.fillText('$ docker compose up -d', 646, 480);
    ctx.fillStyle = '#b45a36';
    ctx.fillText('Deadline: Juma · 18:00 (Demo Day)', 646, 536);
  } else if (variant === 'front-sprint') {
    // Alternate toggleable board: API Endpoints & Clean Code Rules
    ctx.fillStyle = '#1d2422';
    ctx.font = '700 28px monospace';
    ctx.fillText('API ENDPOINTS & CODE REVIEW', 42, 68);
    ctx.strokeStyle = '#b45a36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(42, 84);
    ctx.lineTo(540, 84);
    ctx.stroke();

    const endpoints = [
      ['POST', '/api/v1/auth/login', '200 OK · JWT token', '#3b5349'],
      ['GET ', '/api/v1/courses', '200 OK · Kurslar ro‘yxati', '#255c6e'],
      ['POST', '/api/v1/projects/submit', '201 Created · Uy ishi', '#b45a36'],
      ['PUT ', '/api/v1/users/me', '200 OK · Profil yangilash', '#7a5c28'],
    ];

    endpoints.forEach(([method, path, desc, col], idx) => {
      const y = 138 + idx * 78;
      ctx.fillStyle = col;
      ctx.fillRect(46, y, 86, 44);
      ctx.fillStyle = '#f5f4ef';
      ctx.font = '700 20px monospace';
      ctx.fillText(method, 64, y + 29);

      ctx.fillStyle = '#1e2422';
      ctx.font = '600 22px monospace';
      ctx.fillText(path, 152, y + 29);

      ctx.fillStyle = '#53605b';
      ctx.font = '500 18px sans-serif';
      ctx.fillText(desc, 520, y + 29);
    });

    ctx.strokeStyle = '#3b5349';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(46, 466, 920, 120);
    ctx.fillStyle = '#202624';
    ctx.font = '700 21px monospace';
    ctx.fillText('CODE REVIEW QOIDALARI:', 70, 504);
    ctx.font = '500 19px sans-serif';
    ctx.fillStyle = '#313a37';
    ctx.fillText('1) Har bir PR 200 satrdan oshmasin   2) ESLint + Prettier 0 xato   3) .env faylni git ga qo‘shmang!', 70, 548);
  } else {
    // Wide right-wall whiteboard: Git Flow + CI/CD Pipeline + HTTP Status Codes
    ctx.fillStyle = '#1d2422';
    ctx.font = '700 28px monospace';
    ctx.fillText('GIT WORKFLOW & CI/CD PIPELINE', 44, 68);

    // Git branch lines
    const drawBranch = (y, label, color, dots) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(190, y);
      ctx.lineTo(890, y);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = '700 21px monospace';
      ctx.fillText(label, 44, y + 7);

      dots.forEach((dx) => {
        ctx.fillStyle = '#f5f4ef';
        ctx.beginPath();
        ctx.arc(dx, y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.stroke();
      });
    };

    drawBranch(150, 'main', '#202624', [240, 560, 850]);
    drawBranch(235, 'develop', '#3b5349', [310, 460, 690, 790]);
    drawBranch(320, 'feat/ui', '#b45a36', [370, 500, 620]);

    // Merge connectors
    ctx.strokeStyle = '#b45a36';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(310, 235);
    ctx.lineTo(370, 320);
    ctx.moveTo(620, 320);
    ctx.lineTo(690, 235);
    ctx.stroke();

    ctx.strokeStyle = '#3b5349';
    ctx.beginPath();
    ctx.moveTo(790, 235);
    ctx.lineTo(850, 150);
    ctx.stroke();

    // CI/CD pipeline stages
    const stages = ['1. PUSH', '2. LINT', '3. TEST', '4. BUILD', '5. DEPLOY'];
    stages.forEach((st, i) => {
      const bx = 46 + i * 190;
      const by = 415;
      ctx.fillStyle = i === 4 ? '#3b5349' : '#222826';
      ctx.fillRect(bx, by, 156, 54);
      ctx.fillStyle = '#f2ede3';
      ctx.font = '700 19px monospace';
      ctx.fillText(st, bx + 20, by + 34);
      if (i < 4) {
        ctx.strokeStyle = '#b45a36';
        ctx.lineWidth = 3;
        drawArrow(ctx, bx + 158, by + 27, bx + 186, by + 27);
      }
    });

    // HTTP Status Cheat-Sheet along bottom
    ctx.fillStyle = '#202624';
    ctx.font = '700 18px monospace';
    ctx.fillText('HTTP:', 46, 545);
    ctx.fillStyle = '#3b5349';
    ctx.fillText('200 OK · 201 Created', 120, 545);
    ctx.fillStyle = '#8f631c';
    ctx.fillText('301 Redirect · 400 Bad Req', 385, 545);
    ctx.fillStyle = '#b45a36';
    ctx.fillText('401 Unauth · 404 Not Found · 500 Err', 690, 545);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Architectural Split-Flap IT Bootcamp Wall Board (front-left).
 */
export function createRoomSignTexture() {
  const w = 640;
  const h = 480;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#161a19';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#313835';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Corner brass rivets
  ctx.fillStyle = '#c89b46';
  for (const [rx, ry] of [
    [28, 28],
    [w - 28, 28],
    [28, h - 28],
    [w - 28, h - 28],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Editorial Old-Style Serif + IT Lab identity
  ctx.fillStyle = '#f2ede3';
  ctx.font = '600 54px Georgia, serif';
  ctx.fillText('IT Lab · 04', 44, 102);

  ctx.fillStyle = '#9aa59f';
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillText('Dasturlash va muhandislik markazi', 44, 142);

  const rows = [
    { label: 'YO‘NALISH', flap: 'FULL-STACK DEV', accent: '#eda934' },
    { label: 'STEK', flap: 'JS · TS · NODE · DB', accent: '#7ab39b' },
    { label: 'ISH O‘RNI', flap: '12 DASTURCHI', accent: '#df8558' },
    { label: 'TARMOQ', flap: 'WIFI-6 · 1 GBPS', accent: '#eda934' },
  ];

  rows.forEach((row, idx) => {
    const ry = 196 + idx * 62;
    ctx.fillStyle = '#8b948f';
    ctx.font = '600 16px monospace';
    ctx.fillText(row.label, 44, ry + 30);

    const fx = 205;
    const fw = 385;
    const fh = 46;
    ctx.fillStyle = '#0e1110';
    ctx.fillRect(fx, ry, fw, fh);
    ctx.strokeStyle = '#2d3330';
    ctx.lineWidth = 2;
    ctx.strokeRect(fx, ry, fw, fh);

    ctx.fillStyle = row.accent;
    ctx.font = '600 23px monospace';
    ctx.fillText(row.flap, fx + 18, ry + 31);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(fx, ry + fh / 2 - 1, fw, 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Framed Editorial IT Poster textures for back/side studio walls (non-cliché print look!).
 */
export function createTechPosterTexture(variant = 0) {
  const w = 384;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  if (variant === 0) {
    // Clean Code / Architecture Nordic Print Poster
    ctx.fillStyle = '#181d1b';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#3b5349';
    ctx.fillRect(26, 26, w - 52, 196);

    // Minimalist bracket graphic { }
    ctx.fillStyle = '#f2ede3';
    ctx.font = '700 132px monospace';
    ctx.fillText('{ }', 74, 168);

    ctx.fillStyle = '#eda934';
    ctx.font = '600 16px monospace';
    ctx.fillText('IT ACADEMY · LAB 04', 28, 266);

    ctx.fillStyle = '#f2ede3';
    ctx.font = '500 40px Georgia, serif';
    ctx.fillText('Toza kod —', 28, 326);
    ctx.fillText('jamoa tili.', 28, 374);

    ctx.strokeStyle = '#3b5349';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 405);
    ctx.lineTo(w - 28, 405);
    ctx.stroke();

    ctx.fillStyle = '#9aa39d';
    ctx.font = '500 15px monospace';
    ctx.fillText('READABLE · TESTED · SHIPPED', 28, 444);
    ctx.fillText('REACT / NODE / DOCKER / SQL', 28, 472);
  } else {
    // Terminal / Keyboard Shortcuts Reference Poster
    ctx.fillStyle = '#ece6d9';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#181c1b';
    ctx.fillRect(24, 24, w - 48, 86);
    ctx.fillStyle = '#eda934';
    ctx.font = '700 28px monospace';
    ctx.fillText('$_ DEV STACK', 46, 78);

    const items = [
      ['01', 'HTML / CSS / JS', 'Web asoslari'],
      ['02', 'TypeScript + React', 'Frontend muhandislik'],
      ['03', 'Node.js & Python', 'Backend & REST API'],
      ['04', 'PostgreSQL + Redis', 'Ma’lumotlar bazasi'],
      ['05', 'Git & Docker CI', 'Production deploy'],
    ];

    items.forEach(([num, title, sub], i) => {
      const y = 148 + i * 68;
      ctx.fillStyle = i % 2 === 0 ? '#3b5349' : '#b45a36';
      ctx.fillRect(26, y, 42, 42);
      ctx.fillStyle = '#f5f2eb';
      ctx.font = '700 19px monospace';
      ctx.fillText(num, 35, y + 27);

      ctx.fillStyle = '#181c1b';
      ctx.font = '700 20px monospace';
      ctx.fillText(title, 82, y + 19);
      ctx.fillStyle = '#5a635e';
      ctx.font = '500 16px sans-serif';
      ctx.fillText(sub, 82, y + 41);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Mechanical split-flap chair badge (01..12).
 */
export function createSeatBadgeTexture(paddedNum, side, highlighted = false) {
  const w = 192;
  const h = 120;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = highlighted ? '#292214' : '#151817';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = highlighted ? '#eda934' : '#38403c';
  ctx.lineWidth = highlighted ? 6 : 4;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = side === 'left' ? '#5e8876' : '#c97149';
  ctx.fillRect(10, 10, 11, h - 20);

  ctx.fillStyle = '#9aa39e';
  ctx.font = '600 15px monospace';
  ctx.fillText(side === 'left' ? 'DEV-A' : 'DEV-B', 34, 30);

  ctx.fillStyle = highlighted ? '#ffc252' : '#f2ede3';
  ctx.font = '700 62px monospace';
  ctx.fillText(paddedNum, 34, 96);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
  ctx.fillRect(28, 69, w - 40, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Small tabletop seat number plate (01..12).
 */
export function createDeskPlateTexture(paddedNum, side) {
  const w = 96;
  const h = 48;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b1f1e';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c89b46';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.fillStyle = side === 'left' ? '#5e8876' : '#c97149';
  ctx.fillRect(6, 6, 6, h - 12);

  ctx.fillStyle = '#f2ede3';
  ctx.font = '700 27px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(paddedNum, w / 2 + 4, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Realistic IT Developer Laptop Screen Textures (VS Code, Web App DevTools, Docker Terminal).
 */
export function createLaptopScreenTexture(variant = 0) {
  const w = 384;
  const h = 240;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  if (variant === 0) {
    // VS Code TypeScript API Editor + Integrated Terminal
    ctx.fillStyle = '#131817';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c2321';
    ctx.fillRect(0, 0, 62, h); // sidebar
    ctx.fillRect(0, 0, w, 20); // top bar
    ctx.fillStyle = '#c97149';
    ctx.fillRect(8, 6, 7, 7);
    ctx.fillStyle = '#eda934';
    ctx.fillRect(19, 6, 7, 7);
    ctx.fillStyle = '#5e8876';
    ctx.fillRect(30, 6, 7, 7);

    const lines = [
      ['#7ea695', 'app.post("/api/auth", async (req, res) => {'],
      ['#e8e3d9', '  const { email, pass } = req.body;'],
      ['#eda934', '  const user = await db.users.find(email);'],
      ['#e8e3d9', '  const token = signJwt(user.id);'],
      ['#7ea695', '  return res.json({ ok: true, token });'],
      ['#e8e3d9', '});'],
    ];
    ctx.font = '11px monospace';
    lines.forEach(([col, txt], i) => {
      ctx.fillStyle = col;
      ctx.fillText(txt, 72, 44 + i * 21);
    });

    // Bottom terminal split
    ctx.fillStyle = '#0c0f0e';
    ctx.fillRect(62, 174, w - 62, 66);
    ctx.strokeStyle = '#2d3633';
    ctx.strokeRect(62, 174, w - 62, 66);
    ctx.fillStyle = '#6db38b';
    ctx.fillText('✓ API server listening on :4000', 72, 198);
    ctx.fillStyle = '#eda934';
    ctx.fillText('✓ PostgreSQL pool connected (12ms)', 72, 218);
  } else if (variant === 1) {
    // Web App Dashboard + Chrome DevTools Network tab
    ctx.fillStyle = '#f2efe7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c2220';
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = '#9aa39d';
    ctx.font = '10px monospace';
    ctx.fillText('localhost:5173/dashboard', 14, 14);

    // Clean app UI mockup on left
    ctx.fillStyle = '#3b5349';
    ctx.fillRect(14, 34, 190, 44);
    ctx.fillStyle = '#f2efe7';
    ctx.font = '700 13px sans-serif';
    ctx.fillText('LMS · Student Portal', 24, 60);

    ctx.fillStyle = '#e0d9cb';
    ctx.fillRect(14, 88, 90, 62);
    ctx.fillRect(114, 88, 90, 62);
    ctx.fillStyle = '#b45a36';
    ctx.fillRect(14, 160, 190, 64);

    // Dark DevTools pane on right
    ctx.fillStyle = '#161b1a';
    ctx.fillRect(216, 22, w - 216, h - 22);
    ctx.fillStyle = '#eda934';
    ctx.font = '10px monospace';
    ctx.fillText('DevTools · Network', 226, 42);
    const reqs = ['GET /courses  200', 'GET /profile  200', 'POST /submit  201', 'WS  /live     101'];
    reqs.forEach((r, i) => {
      ctx.fillStyle = i === 2 ? '#eda934' : '#76b595';
      ctx.fillText(r, 226, 70 + i * 24);
    });
  } else {
    // Docker + Git CLI Terminal
    ctx.fillStyle = '#101413';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d2422';
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = '#9aa39d';
    ctx.font = '10px monospace';
    ctx.fillText('zsh — it-lab-04/backend', 12, 14);

    const rows = [
      ['#eda934', '$ docker ps --format "table {{.Names}} {{.Status}}"'],
      ['#7ea695', 'api-gateway      Up 4 hours (healthy)'],
      ['#7ea695', 'postgres-16      Up 4 hours (healthy)'],
      ['#7ea695', 'redis-cache      Up 4 hours (healthy)'],
      ['#eda934', '$ git log --oneline -n 3'],
      ['#e8e3d9', 'a92f41c feat: realtime classroom sync'],
      ['#e8e3d9', '6c1d880 fix: jwt token rotation'],
      ['#9aa39d', '3b0e112 chore: docker multi-stage build'],
    ];
    ctx.font = '11px monospace';
    rows.forEach(([col, txt], i) => {
      ctx.fillStyle = col;
      ctx.fillText(txt, 14, 46 + i * 22);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Open developer notebook with wireframe UI sketch & API notes.
 */
export function createNotebookTexture() {
  const w = 192;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f5f1e6';
  ctx.fillRect(0, 0, w, h);

  // Subtle dot grid (developer dot-grid journal!)
  ctx.fillStyle = 'rgba(59, 83, 73, 0.25)';
  for (let x = 12; x < w; x += 14) {
    for (let y = 16; y < h; y += 14) {
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  }

  // Center crease
  ctx.fillStyle = 'rgba(60, 50, 40, 0.16)';
  ctx.fillRect(w / 2 - 2, 0, 4, h);

  // Left page checklist notes
  ctx.strokeStyle = 'rgba(34, 42, 40, 0.65)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < 190; y += 18) {
    ctx.strokeRect(14, y - 6, 8, 8);
    ctx.beginPath();
    ctx.moveTo(28, y - 2);
    ctx.lineTo(78, y - 2);
    ctx.stroke();
  }

  // Right page UI wireframe boxes
  ctx.strokeStyle = '#b45a36';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(108, 30, 70, 20);
  ctx.strokeStyle = '#3b5349';
  ctx.strokeRect(108, 60, 32, 48);
  ctx.strokeRect(146, 60, 32, 48);
  ctx.strokeRect(108, 118, 70, 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp Nordic afternoon sky dome gradient.
 */
export function createNordicSkyTexture() {
  const w = 256;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#7ca7cc');
  grad.addColorStop(0.38, '#bcd5e6');
  grad.addColorStop(0.56, '#eae6dd');
  grad.addColorStop(0.65, '#f2d9b8');
  grad.addColorStop(1.0, '#c6c9c4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
