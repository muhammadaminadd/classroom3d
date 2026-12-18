import * as THREE from 'three';

/**
 * Detects active classroom variant from URL pathname:
 * - `/cyber` (or `/cyber/...`) -> 'cyber' (Cybersecurity SOC Lab)
 * - `/` (default)              -> 'dev'   (Full-Stack / Front-Back Dev Lab)
 */
export function getRoomVariant() {
  const path = (window.location.pathname || '/').toLowerCase();
  if (path === '/cyber' || path.startsWith('/cyber/')) {
    return 'cyber';
  }
  return 'dev';
}

export const ROOM = {
  width: 7.0,
  length: 10.0,
  height: 3.2,
  halfW: 3.5,
  halfL: 5.0,
};

export const PLAYER = {
  standEyeY: 1.65,
  sitEyeY: 1.15,
  radius: 0.30,
  walkSpeed: 2.65,
  sprintSpeed: 3.65,
  accel: 14.0,
  damping: 10.0,
  bobFreq: 8.8,
  bobAmp: 0.026,
  sitProximity: 1.85,
  rayInteractDist: 3.80,
};

export const MONITOR = {
  width: 3.04,
  height: 1.71,
  centerX: 0.0,
  centerY: 1.975,
  screenZ: -4.835,
  iframeWidth: 1280,
  iframeHeight: 720,
  worldToCss: 1280 / 3.04,
  defaultVideoId: 'jD6IDd6i86M',
  focusLookAt: new THREE.Vector3(0.0, 1.975, -4.835),
};

export const TABLE = {
  centerX: 0.0,
  centerZ: 0.90,
  width: 1.46,
  length: 5.10,
  height: 0.75,
  thickness: 0.045,
  spineWidth: 0.18,
};

export const SPAWN = {
  position: new THREE.Vector3(-2.05, PLAYER.standEyeY, 3.05),
  lookAt: new THREE.Vector3(0.15, 1.56, -2.8),
};

const CHAIR_JITTER = [
  { dx: -0.02, dz: 0.01, drot: 0.04 },
  { dx: 0.03, dz: -0.02, drot: -0.03 },
  { dx: -0.01, dz: 0.02, drot: 0.02 },
  { dx: 0.02, dz: -0.01, drot: -0.05 },
  { dx: -0.03, dz: 0.01, drot: 0.03 },
  { dx: 0.01, dz: 0.02, drot: -0.02 },
  { dx: 0.02, dz: -0.01, drot: -0.04 },
  { dx: -0.02, dz: 0.02, drot: 0.03 },
  { dx: 0.01, dz: -0.02, drot: -0.02 },
  { dx: -0.03, dz: 0.01, drot: 0.05 },
  { dx: 0.02, dz: 0.01, drot: -0.03 },
  { dx: -0.01, dz: -0.02, drot: 0.02 },
];

export function createSeatConfigs(variant = 'dev') {
  const isCyber = variant === 'cyber';
  const configs = [];
  const startZ = -1.125;
  const pitchZ = 0.81;

  for (let i = 0; i < 12; i++) {
    const isLeft = i < 6;
    const rowIndex = isLeft ? i : i - 6;
    const number = i + 1;
    const padded = String(number).padStart(2, '0');
    const jitter = CHAIR_JITTER[i];

    const baseX = isLeft ? -1.12 : 1.12;
    const baseZ = startZ + rowIndex * pitchZ;
    const x = baseX + jitter.dx;
    const z = baseZ + jitter.dz;

    const monitorAngleBias = 0.28 - rowIndex * 0.022;
    const rotY = isLeft
      ? Math.PI / 2 + monitorAngleBias + jitter.drot
      : -Math.PI / 2 - monitorAngleBias + jitter.drot;

    const sitEyePos = new THREE.Vector3(
      x + (isLeft ? 0.06 : -0.06),
      PLAYER.sitEyeY,
      z - 0.03
    );

    const standPos = new THREE.Vector3(
      isLeft ? -1.92 : 1.92,
      PLAYER.standEyeY,
      z
    );

    configs.push({
      id: number,
      number,
      padded,
      side: isLeft ? 'left' : 'right',
      rowName: isCyber
        ? isLeft
          ? 'Blue Team (Himoya)'
          : 'Red Team (Pentest)'
        : isLeft
          ? 'Deraza qatori'
          : 'Javon qatori',
      x,
      z,
      rotY,
      sitEyePos,
      sitLookTarget: new THREE.Vector3(
        MONITOR.centerX,
        MONITOR.centerY - 0.04,
        MONITOR.screenZ
      ),
      standPos,
    });
  }

  return configs;
}

export const PALETTE = {
  // Dev Lab (/) Nordic Daylight Studio
  plasterWall: 0xece8df,
  ceilingPlaster: 0xf2efe8,
  basaltDark: 0x202524,
  basaltMid: 0x303735,
  mossFelt: 0x3b5349,
  ochreFelt: 0xa65d3b,
  birchLight: 0xdcc7a5,
  birchWarm: 0xcab08a,
  brassMatte: 0xc89b46,
  signalAmber: 0xeda934,
  terracotta: 0xb7684b,
  stoneware: 0xcbc6bc,
  radiatorOffWhite: 0xe3dfd6,
  windowSkyTint: 0xdbe7f0,

  // Cyber Lab (/cyber) Industrial Control-Room SOC Palette (antialgorithm: Taiwan power-plant dusk + single teal hue)
  cyberConcrete: 0x303840,
  cyberCeiling: 0x22282e,
  cyberFloor: 0x252c32,
  cyberSlateDark: 0x161b20,
  cyberSteel: 0x7d8a96,
  cyberWalnut: 0x4b3f36,
  cyberTeal: 0x1fd1a5,
  cyberBlueTeam: 0x245375,
  cyberRedTeam: 0x99342c,
  cyberSkyTint: 0x1b2634,
};
