import * as THREE from 'three';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawArrow(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const a = Math.atan2(y2 - y1, x2 - x1);
  const head = 11;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a - 0.42), y2 - head * Math.sin(a - 0.42));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(a + 0.42), y2 - head * Math.sin(a + 0.42));
  ctx.stroke();
}

/**
 * Brushed graphite anti-static ESD raised-floor tiles for SOC control room.
 */
export function createCyberFloorTextures() {
  const size = 512;
  const colorCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const cCtx = colorCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const rand = seededRand(7071);

  const tiles = 4;
  const step = size / tiles;

  // Grout joints
  cCtx.fillStyle = '#14191e';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d8d8d8';
  rCtx.fillRect(0, 0, size, size);

  for (let gx = 0; gx < tiles; gx++) {
    for (let gy = 0; gy < tiles; gy++) {
      const tx = gx * step + 2;
      const ty = gy * step + 2;
      const tw = step - 4;

      const shift = Math.round((rand() - 0.5) * 9);
      const r = 56 + shift;
      const g = 65 + shift;
      const b = 74 + shift;
      cCtx.fillStyle = `rgb(${r},${g},${b})`;
      cCtx.fillRect(tx, ty, tw, tw);

      const rv = Math.round(132 + rand() * 34);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(tx, ty, tw, tw);

      // Anti-static mineral terrazzo speckles
      for (let i = 0; i < 65; i++) {
        const sx = tx + rand() * tw;
        const sy = ty + rand() * tw;
        cCtx.fillStyle =
          rand() > 0.5 ? 'rgba(180, 200, 212, 0.06)' : 'rgba(10, 14, 18, 0.14)';
        cCtx.fillRect(sx, sy, 2, 2);
      }

      // Subtle corner leveling-access dot (authentic data-center raised floor)
      cCtx.fillStyle = 'rgba(20, 25, 30, 0.55)';
      cCtx.fillRect(tx + 5, ty + 5, 3, 3);
    }
  }

  const wrap = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.5, 5.0);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: wrap(colorCanvas, true),
    roughnessMap: wrap(roughCanvas, false),
  };
}

/**
 * Cast architectural slate concrete panels with horizontal formwork seams & tie-rod dots.
 */
export function createCyberConcreteWallTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = seededRand(8801);

  ctx.fillStyle = '#485460';
  ctx.fillRect(0, 0, size, size);

  // Subtle concrete tonal variation clouds
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 44;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const light = rand() > 0.5;
    grad.addColorStop(0, light ? 'rgba(120, 134, 148, 0.12)' : 'rgba(26, 32, 38, 0.12)');
    grad.addColorStop(1, 'rgba(72, 84, 96, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Architectural formwork panel seams
  ctx.strokeStyle = 'rgba(18, 22, 27, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, size - 2, size / 2 - 2);
  ctx.strokeRect(1, size / 2 + 1, size - 2, size / 2 - 2);

  // Form-tie dimples
  ctx.fillStyle = 'rgba(16, 20, 24, 0.55)';
  for (const [dx, dy] of [
    [32, 32],
    [size - 32, 32],
    [32, size / 2 + 32],
    [size - 32, size / 2 + 32],
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Matte graphite-slate ESD laboratory workbench surface texture.
 */
export function createCyberBenchTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rand = seededRand(5150);

  ctx.fillStyle = '#313b44';
  ctx.fillRect(0, 0, size, size);

  // Fine brushed directional lines
  for (let i = 0; i < 120; i++) {
    const y = rand() * size;
    ctx.strokeStyle =
      rand() > 0.5 ? 'rgba(170, 195, 210, 0.035)' : 'rgba(10, 14, 18, 0.07)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Subtle calibration border rule
  ctx.strokeStyle = 'rgba(31, 209, 165, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.2, 3.0);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Front-left Mechanical Split-Flap SOC Wall Board (SOC Lab · 07).
 */
export function createCyberSignTexture() {
  const w = 640;
  const h = 480;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#12171c';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#29343e';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);

  // Subtle signal-teal top status strip
  ctx.fillStyle = '#1fd1a5';
  ctx.fillRect(14, 14, w - 28, 6);

  // Corner steel bolts
  ctx.fillStyle = '#7d8a96';
  for (const [rx, ry] of [
    [28, 34],
    [w - 28, 34],
    [28, h - 28],
    [w - 28, h - 28],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#edf3f7';
  ctx.font = '700 50px monospace';
  ctx.fillText('SOC Lab · 07', 44, 102);

  ctx.fillStyle = '#8fa0ad';
  ctx.font = '500 22px sans-serif';
  ctx.fillText('Kiberxavfsizlik va Pentest Markazi', 44, 142);

  const rows = [
    { label: 'YO‘NALISH', flap: 'RED / BLUE TEAM', accent: '#1fd1a5' },
    { label: 'AMALIYOT', flap: 'KALI · SIEM · WAF', accent: '#5db4e8' },
    { label: 'TARKIB', flap: '06 BLUE · 06 RED', accent: '#eb6a5e' },
    { label: 'LAB NET', flap: 'ISOLATED · VLAN 99', accent: '#1fd1a5' },
  ];

  rows.forEach((row, idx) => {
    const ry = 196 + idx * 62;
    ctx.fillStyle = '#7e8f9c';
    ctx.font = '600 16px monospace';
    ctx.fillText(row.label, 44, ry + 30);

    const fx = 205;
    const fw = 385;
    const fh = 46;
    ctx.fillStyle = '#0b0e12';
    ctx.fillRect(fx, ry, fw, fh);
    ctx.strokeStyle = '#253039';
    ctx.lineWidth = 2;
    ctx.strokeRect(fx, ry, fw, fh);

    ctx.fillStyle = row.accent;
    ctx.font = '600 22px monospace';
    ctx.fillText(row.flap, fx + 18, ry + 31);

    // Split-flap crease
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(fx, ry + fh / 2 - 1, fw, 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Interactive Front-Right Cybersecurity Glass Whiteboard:
 * - 'killchain': Defense Topology + MITRE ATT&CK Kill Chain
 * - 'owasp': OWASP Top 10 & Pentest Lab Methodology
 */
export function createCyberWhiteboardTexture(mode = 'killchain') {
  const w = 1024;
  const h = 640;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Smoked dark-glass backlit tactical board (readable, crisp, authentic SOC control room)
  ctx.fillStyle = '#141a20';
  ctx.fillRect(0, 0, w, h);

  // Fine telemetry dot grid
  ctx.fillStyle = 'rgba(130, 165, 185, 0.14)';
  for (let x = 32; x < w; x += 32) {
    for (let y = 32; y < h; y += 32) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Subtle horizontal telemetry scanline accent (antialgorithm: glitched video frame trace)
  ctx.fillStyle = 'rgba(31, 209, 165, 0.06)';
  ctx.fillRect(0, 92, w, 4);
  ctx.fillRect(0, 396, w, 2);

  if (mode === 'killchain') {
    ctx.fillStyle = '#1fd1a5';
    ctx.font = '700 26px monospace';
    ctx.fillText('SOC LAB 07 // NETWORK DEFENSE & KILL CHAIN', 42, 66);

    const drawNode = (x, y, bw, bh, title, sub, strokeCol) => {
      ctx.fillStyle = '#1b232b';
      ctx.fillRect(x, y, bw, bh);
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, bw, bh);
      ctx.fillStyle = '#edf3f7';
      ctx.font = '700 19px monospace';
      ctx.fillText(title, x + 14, y + 32);
      ctx.fillStyle = '#97a8b5';
      ctx.font = '500 14px monospace';
      ctx.fillText(sub, x + 14, y + 58);
    };

    drawNode(44, 130, 180, 80, 'INTERNET', 'Untrusted WAN', '#eb6a5e');
    drawNode(284, 130, 210, 80, 'NGFW / WAF', 'L7 Filter · TLS', '#1fd1a5');
    drawNode(554, 130, 195, 80, 'DMZ PROXY', 'Nginx · Rate-Lim', '#5db4e8');
    drawNode(808, 130, 174, 80, 'VLAN 20', 'Internal App', '#5db4e8');

    ctx.strokeStyle = '#97a8b5';
    ctx.lineWidth = 3;
    drawArrow(ctx, 224, 170, 280, 170);
    drawArrow(ctx, 494, 170, 550, 170);
    drawArrow(ctx, 749, 170, 804, 170);

    // SIEM / IDS below monitoring all segments
    drawNode(284, 272, 465, 76, 'IDS / SIEM (WAZUH + SURICATA)', 'Log Correlation · Anomaly Alerting · SOAR', '#1fd1a5');
    ctx.strokeStyle = '#1fd1a5';
    ctx.setLineDash([6, 5]);
    drawArrow(ctx, 389, 210, 389, 268);
    drawArrow(ctx, 650, 210, 650, 268);
    ctx.setLineDash([]);

    // MITRE ATT&CK / Kill Chain phases at bottom
    ctx.fillStyle = '#edf3f7';
    ctx.font = '700 20px monospace';
    ctx.fillText('CYBER KILL CHAIN BOSQICHLARI:', 44, 428);

    const phases = ['1. RECON', '2. WEAPON', '3. EXPLOIT', '4. PERSIST', '5. CONTAIN'];
    phases.forEach((p, idx) => {
      const px = 44 + idx * 190;
      const py = 456;
      ctx.fillStyle = idx === 4 ? '#15443a' : idx === 2 ? '#441f1c' : '#1c242c';
      ctx.fillRect(px, py, 162, 54);
      ctx.strokeStyle = idx === 4 ? '#1fd1a5' : idx === 2 ? '#eb6a5e' : '#40505e';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, 162, 54);
      ctx.fillStyle = '#edf3f7';
      ctx.font = '700 17px monospace';
      ctx.fillText(p, px + 18, py + 33);
    });

    ctx.fillStyle = '#8fa0ad';
    ctx.font = '500 18px monospace';
    ctx.fillText('Blue Team (01–06): Detect & Block   |   Red Team (07–12): Audit & Report', 44, 572);
  } else {
    ctx.fillStyle = '#eb6a5e';
    ctx.font = '700 26px monospace';
    ctx.fillText('OWASP TOP 10 // PENTEST LAB CHECKLIST', 42, 66);

    const vulns = [
      ['A01', 'Broken Access Control', 'IDOR, RBAC bypass tekshiruvi', '#eb6a5e'],
      ['A02', 'Cryptographic Failures', 'TLS 1.3, bcrypt/Argon2, secrets', '#5db4e8'],
      ['A03', 'Injection (SQLi / XSS)', 'Parameterized queries + CSP', '#eb6a5e'],
      ['A07', 'Auth Failures', 'MFA, rate-limiting, JWT expiry', '#1fd1a5'],
    ];

    vulns.forEach(([code, title, desc, col], i) => {
      const y = 130 + i * 82;
      ctx.fillStyle = col;
      ctx.fillRect(44, y, 76, 46);
      ctx.fillStyle = '#0e1318';
      ctx.font = '700 21px monospace';
      ctx.fillText(code, 60, y + 30);

      ctx.fillStyle = '#edf3f7';
      ctx.font = '700 21px monospace';
      ctx.fillText(title, 140, y + 22);
      ctx.fillStyle = '#97a8b5';
      ctx.font = '500 17px sans-serif';
      ctx.fillText(desc, 140, y + 46);
    });

    ctx.strokeStyle = '#1fd1a5';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 480, 936, 108);
    ctx.fillStyle = '#1fd1a5';
    ctx.font = '700 19px monospace';
    ctx.fillText('ASOSIY VOSITALAR:  Nmap · Burp Suite · Wireshark · Metasploit · Wazuh', 66, 522);
    ctx.fillStyle = '#d8e3eb';
    ctx.font = '500 18px sans-serif';
    ctx.fillText('Etik xakerlik qoidasi: barcha testlar faqat izolyatsiya qilingan VLAN 99 labda bajariladi.', 66, 560);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Wide Right-Wall SOC Telemetry & Live SIEM Wall Display.
 */
export function createCyberSocTelemetryTexture() {
  const w = 1024;
  const h = 640;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#10151a';
  ctx.fillRect(0, 0, w, h);

  // Header strip
  ctx.fillStyle = '#182028';
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = '#1fd1a5';
  ctx.fillRect(0, 62, w, 3);
  ctx.font = '700 24px monospace';
  ctx.fillText('SOC TELEMETRY // VLAN 99 SANDBOX MONITOR', 32, 41);

  ctx.fillStyle = '#eb6a5e';
  ctx.font = '700 18px monospace';
  ctx.fillText('● LIVE LAB FEED', 810, 40);

  // Left panel: VLAN Subnet cards
  const nets = [
    ['10.10.0.0/24', 'DMZ EDGE', 'WAF ACTIVE', '#1fd1a5'],
    ['10.10.20.0/24', 'BLUE SOC', '6 SENSORS OK', '#5db4e8'],
    ['10.10.99.0/24', 'RED SANDBOX', 'CTF TARGETS', '#eb6a5e'],
  ];
  nets.forEach(([cidr, name, st, col], i) => {
    const y = 96 + i * 110;
    ctx.fillStyle = '#171f27';
    ctx.fillRect(32, y, 320, 90);
    ctx.fillStyle = col;
    ctx.fillRect(32, y, 7, 90);
    ctx.font = '700 22px monospace';
    ctx.fillStyle = '#edf3f7';
    ctx.fillText(cidr, 54, y + 34);
    ctx.font = '600 16px monospace';
    ctx.fillStyle = '#8fa0ad';
    ctx.fillText(name, 54, y + 60);
    ctx.fillStyle = col;
    ctx.fillText(st, 200, y + 60);
  });

  // Right panel: SIEM Alert Stream + Traffic Graph
  ctx.fillStyle = '#151c23';
  ctx.fillRect(382, 96, 610, 310);
  ctx.strokeStyle = '#283440';
  ctx.lineWidth = 2;
  ctx.strokeRect(382, 96, 610, 310);

  ctx.fillStyle = '#97a8b5';
  ctx.font = '700 17px monospace';
  ctx.fillText('RECENT SIEM EVENTS (SURICATA / WAZUH)', 404, 130);

  const logs = [
    ['[BLOCK]', '185.220.101.4 -> :22 SSH brute-force dropped', '#eb6a5e'],
    ['[WAF  ]', 'SQLi pattern UNION SELECT neutralized /login', '#eb6a5e'],
    ['[SCAN ]', '10.10.99.14 Nmap SYN scan detected (Red #08)', '#5db4e8'],
    ['[TLS  ]', 'Cert pin verified api.lab.local (TLS 1.3)', '#1fd1a5'],
    ['[AUTH ]', 'MFA hardware key verified blue-analyst-03', '#1fd1a5'],
    ['[OK   ]', 'IDS ruleset ET-Open synced (42,190 sigs)', '#8fa0ad'],
  ];
  ctx.font = '15px monospace';
  logs.forEach(([tag, msg, col], i) => {
    const ly = 172 + i * 36;
    ctx.fillStyle = col;
    ctx.fillText(tag, 404, ly);
    ctx.fillStyle = '#d7e2ea';
    ctx.fillText(msg, 486, ly);
  });

  // Bottom packet throughput sparkline + common ports bar
  ctx.fillStyle = '#151c23';
  ctx.fillRect(32, 434, 960, 110);
  ctx.strokeStyle = '#1fd1a5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const pts = [68, 62, 54, 72, 40, 26, 48, 56, 32, 22, 44, 58, 36, 49, 60, 30, 42, 52, 64, 46];
  pts.forEach((p, idx) => {
    const gx = 52 + (idx / (pts.length - 1)) * 920;
    const gy = 450 + p;
    if (idx === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  });
  ctx.stroke();

  // Glitch offset echo line (seed method: glitched video frame)
  ctx.strokeStyle = 'rgba(235, 106, 94, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const gx = 58 + (idx / (pts.length - 1)) * 920;
    const gy = 452 + p;
    if (idx === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  });
  ctx.stroke();

  // Bottom port legend
  ctx.fillStyle = '#1fd1a5';
  ctx.font = '700 17px monospace';
  ctx.fillText('PORTS:', 32, 594);
  ctx.fillStyle = '#b9c7d2';
  ctx.fillText('22 SSH · 53 DNS · 80 HTTP · 443 HTTPS · 3306 MYSQL · 5432 PG · 6379 REDIS', 112, 594);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Framed Editorial Cybersecurity Posters (Zero Trust & OSI 7 Layers).
 */
export function createCyberPosterTexture(variant = 0) {
  const w = 384;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  if (variant === 0) {
    ctx.fillStyle = '#13181e';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#1fd1a5';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Bold minimalist geometric shield/lock mark built from typography/lines
    ctx.strokeStyle = '#1fd1a5';
    ctx.lineWidth = 6;
    ctx.strokeRect(128, 76, 128, 96);
    ctx.beginPath();
    ctx.arc(192, 76, 38, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#eb6a5e';
    ctx.beginPath();
    ctx.arc(192, 124, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1fd1a5';
    ctx.font = '700 15px monospace';
    ctx.fillText('SOC LAB · 07 PRINCIPLE', 38, 224);

    ctx.fillStyle = '#edf3f7';
    ctx.font = '700 44px monospace';
    ctx.fillText('ZERO', 38, 286);
    ctx.fillText('TRUST', 38, 336);

    ctx.fillStyle = '#8fa0ad';
    ctx.font = '500 17px sans-serif';
    ctx.fillText('Hech kimga avtomatik ishonma,', 38, 384);
    ctx.fillText('har bir so‘rovni tekshir.', 38, 410);

    ctx.fillStyle = '#5db4e8';
    ctx.font = '600 14px monospace';
    ctx.fillText('LEAST PRIVILEGE · MFA · AUDIT', 38, 460);
  } else {
    ctx.fillStyle = '#182028';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1fd1a5';
    ctx.fillRect(22, 22, w - 44, 58);
    ctx.fillStyle = '#0e1419';
    ctx.font = '700 24px monospace';
    ctx.fillText('OSI 7 QATLAMI', 42, 60);

    const layers = [
      ['L7', 'Application', 'HTTPS · DNS · SSH'],
      ['L6', 'Presentation', 'TLS / SSL · Encoding'],
      ['L5', 'Session', 'Sockets · RPC'],
      ['L4', 'Transport', 'TCP · UDP · Ports'],
      ['L3', 'Network', 'IPv4/6 · ICMP · BGP'],
      ['L2', 'Data Link', 'MAC · ARP · VLAN'],
      ['L1', 'Physical', 'Fiber · Ethernet'],
    ];
    layers.forEach(([id, name, proto], i) => {
      const y = 100 + i * 56;
      ctx.fillStyle = i < 3 ? '#1e333f' : i === 3 ? '#173c36' : '#252d36';
      ctx.fillRect(22, y, w - 44, 46);
      ctx.fillStyle = i === 3 ? '#1fd1a5' : '#5db4e8';
      ctx.font = '700 17px monospace';
      ctx.fillText(id, 34, y + 29);
      ctx.fillStyle = '#edf3f7';
      ctx.font = '600 16px monospace';
      ctx.fillText(name, 74, y + 21);
      ctx.fillStyle = '#97a8b5';
      ctx.font = '500 13px monospace';
      ctx.fillText(proto, 74, y + 39);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Cybersecurity Laptop Workstation Screens (Kali Nmap, Wireshark Capture, SIEM Dashboard).
 */
export function createCyberLaptopTexture(variant = 0) {
  const w = 384;
  const h = 240;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  if (variant === 0) {
    // Kali Linux Terminal (Nmap + Gobuster)
    ctx.fillStyle = '#0c1014';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#18212a';
    ctx.fillRect(0, 0, w, 20);
    ctx.fillStyle = '#1fd1a5';
    ctx.font = '10px monospace';
    ctx.fillText('kali@soc-lab07: ~/pentest', 10, 14);

    const lines = [
      ['#1fd1a5', '$ nmap -sV -sC 10.10.99.10'],
      ['#8fa0ad', 'Starting Nmap 7.95 ( https://nmap.org )'],
      ['#edf3f7', 'PORT     STATE SERVICE VERSION'],
      ['#5db4e8', '22/tcp   open  ssh     OpenSSH 9.6'],
      ['#5db4e8', '80/tcp   open  http    nginx 1.25'],
      ['#eb6a5e', '443/tcp  open  ssl/tls TLSv1.3'],
      ['#1fd1a5', '$ gobuster dir -u https://10.10.99.10'],
      ['#edf3f7', '/admin     (Status: 403) [Size: 153]'],
      ['#eb6a5e', '/api/v1    (Status: 200) [Size: 842]'],
    ];
    ctx.font = '11px monospace';
    lines.forEach(([col, txt], i) => {
      ctx.fillStyle = col;
      ctx.fillText(txt, 12, 42 + i * 21);
    });
  } else if (variant === 1) {
    // Wireshark Packet Capture
    ctx.fillStyle = '#131920';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1e2833';
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = '#5db4e8';
    ctx.font = '10px monospace';
    ctx.fillText('Wireshark · eth0 (tls || http)', 10, 15);

    const pkts = [
      ['#1b3446', '104  10.10.99.14  10.10.0.5   TCP   SYN'],
      ['#1b3446', '105  10.10.0.5    10.10.99.14 TCP   SYN,ACK'],
      ['#153830', '106  10.10.99.14  10.10.0.5   TLS   Client Hello'],
      ['#3d1f21', '107  10.10.99.14  10.10.0.5   HTTP  GET /admin'],
      ['#153830', '108  10.10.0.5    10.10.99.14 HTTP  403 Forbidden'],
    ];
    ctx.font = '10px monospace';
    pkts.forEach(([bg, txt], i) => {
      const py = 28 + i * 24;
      ctx.fillStyle = bg;
      ctx.fillRect(6, py, w - 12, 20);
      ctx.fillStyle = '#e5eef5';
      ctx.fillText(txt, 12, py + 14);
    });

    // Bottom hex packet dump
    ctx.fillStyle = '#0b0f14';
    ctx.fillRect(6, 156, w - 12, 76);
    ctx.fillStyle = '#8fa0ad';
    ctx.fillText('0000  45 00 00 3c 1c 46 40 00 40 06  E..<.F@.@.', 12, 178);
    ctx.fillText('0010  0a 0a 63 0e 0a 0a 00 05 d4 31  ..c......1', 12, 198);
    ctx.fillStyle = '#1fd1a5';
    ctx.fillText('0020  01 bb 9f 2e a1 00 00 00 00 a0  ..........', 12, 218);
  } else {
    // SIEM Security Dashboard
    ctx.fillStyle = '#0f1419';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#19222b';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#1fd1a5';
    ctx.font = '700 11px monospace';
    ctx.fillText('WAZUH SIEM · ALERT OVERVIEW', 12, 16);

    // Metric tiles
    ctx.fillStyle = '#18222c';
    ctx.fillRect(12, 34, 112, 54);
    ctx.fillRect(136, 34, 112, 54);
    ctx.fillRect(260, 34, 112, 54);

    ctx.fillStyle = '#1fd1a5';
    ctx.font = '700 20px monospace';
    ctx.fillText('12/12', 24, 62);
    ctx.fillStyle = '#5db4e8';
    ctx.fillText('482', 148, 62);
    ctx.fillStyle = '#eb6a5e';
    ctx.fillText('03', 272, 62);

    ctx.fillStyle = '#8fa0ad';
    ctx.font = '10px monospace';
    ctx.fillText('AGENTS UP', 24, 80);
    ctx.fillText('BLOCKED/H', 148, 80);
    ctx.fillText('HIGH ALERTS', 272, 80);

    // Bar chart
    const bars = [42, 68, 34, 92, 55, 76, 48, 64, 86, 52, 38, 60];
    bars.forEach((bh, i) => {
      ctx.fillStyle = bh > 80 ? '#eb6a5e' : '#1fd1a5';
      ctx.fillRect(16 + i * 30, 216 - bh, 18, bh);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Blue Team (01-06) / Red Team (07-12) mechanical chair seat badge.
 */
export function createCyberSeatBadgeTexture(paddedNum, side, highlighted = false) {
  const w = 192;
  const h = 120;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = highlighted ? '#112a27' : '#12171c';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = highlighted ? '#1fd1a5' : '#2e3a45';
  ctx.lineWidth = highlighted ? 6 : 4;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = side === 'left' ? '#3482b5' : '#d94f43';
  ctx.fillRect(10, 10, 11, h - 20);

  ctx.fillStyle = side === 'left' ? '#7ec3f0' : '#f28b80';
  ctx.font = '700 15px monospace';
  ctx.fillText(side === 'left' ? 'BLUE' : 'RED', 34, 30);

  ctx.fillStyle = highlighted ? '#3af0c3' : '#edf3f7';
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
 * Brushed steel tabletop Blue/Red seat plate.
 */
export function createCyberDeskPlateTexture(paddedNum, side) {
  const w = 96;
  const h = 48;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141a20';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1fd1a5';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  ctx.fillStyle = side === 'left' ? '#3482b5' : '#d94f43';
  ctx.fillRect(6, 6, 6, h - 12);

  ctx.fillStyle = '#edf3f7';
  ctx.font = '700 27px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(paddedNum, w / 2 + 4, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Deep twilight coastal Taiwan tech-park dusk sky gradient.
 */
export function createCyberDuskSkyTexture() {
  const w = 256;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#0d1520');
  grad.addColorStop(0.40, '#1a293a');
  grad.addColorStop(0.58, '#2b4052');
  grad.addColorStop(0.68, '#3b4e5a');
  grad.addColorStop(1.0, '#161d24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
