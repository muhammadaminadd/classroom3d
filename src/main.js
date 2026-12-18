import * as THREE from 'three';
import './styles.css';
import { getRoomVariant, PALETTE } from './scene/constants.js';
import { buildClassroom } from './scene/buildRoom.js';
import { createPlayerAvatar } from './scene/buildAvatar.js';
import { YouTubeMonitor } from './scene/youtubeMonitor.js';
import { PlayerController } from './controls/playerController.js';
import { createHud } from './ui/hud.js';

const variant = getRoomVariant(); // 'dev' on `/` | 'cyber' on `/cyber`
const isCyber = variant === 'cyber';

const appRoot = document.getElementById('app');
const webglLayer = document.getElementById('webgl-layer');
const css3dLayer = document.getElementById('css3d-layer');

function getViewportSize() {
  return {
    w: appRoot.clientWidth || window.innerWidth,
    h: appRoot.clientHeight || window.innerHeight,
  };
}

const initialSize = getViewportSize();

// 1. WebGL Scene & Camera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  52,
  initialSize.w / initialSize.h,
  0.08,
  75
);

// 2. Optimized WebGLRenderer (alpha: true for NoBlending depth-accurate monitor cutout!)
const webglRenderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
webglRenderer.setSize(initialSize.w, initialSize.h);
webglRenderer.setClearColor(isCyber ? PALETTE.cyberSkyTint : PALETTE.windowSkyTint, 1);
webglRenderer.shadowMap.enabled = true;
webglRenderer.shadowMap.type = THREE.PCFShadowMap;
webglRenderer.shadowMap.autoUpdate = false;
webglRenderer.shadowMap.needsUpdate = true;
webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
webglRenderer.toneMappingExposure = isCyber ? 1.12 : 1.08;
webglRenderer.outputColorSpace = THREE.SRGBColorSpace;
webglLayer.appendChild(webglRenderer.domElement);

// 3. Build Active Classroom Variant ('dev' Full-Stack Lab vs 'cyber' SOC Lab)
const classroom = buildClassroom(scene, variant);

// 4. Build Articulated 3D Student Avatar matching active room variant
const avatar = createPlayerAvatar(scene, variant);

// 5. True 3D CSS3DRenderer YouTube Monitor locked rigidly onto the front wall plane
let hud = null;
const monitor = new YouTubeMonitor({
  container: css3dLayer,
  webglLayer,
  camera,
  variant,
  onStateChange: (state) => {
    hud?.updateMonitorState(state);
    classroom.monitorLight.intensity = state.isPlaying
      ? isCyber ? 1.25 : 1.05
      : isCyber ? 0.60 : 0.45;
  },
});

// 6. First/Third-Person Movement, Jump Physics, Collisions, Seating & Unified Interactions
const controller = new PlayerController({
  camera,
  domElement: webglRenderer.domElement,
  chairs: classroom.chairs,
  interactiveChairMeshes: classroom.interactiveChairMeshes,
  interactables: classroom.interactables,
  interactiveObjectMeshes: classroom.interactiveObjectMeshes,
  colliders: classroom.colliders,
  avatar,
  roomActions: classroom.actions,
  callbacks: {
    onPointerLockChange: (locked) => hud?.updatePointerLock(locked),
    onTargetPromptChange: (prompt) => hud?.updateTargetPrompt(prompt),
    onModeChange: (mode, chair) => hud?.updateMode(mode, chair),
    onCameraViewChange: (view) => hud?.updateCameraView(view),
    onActionToast: (msg) => hud?.showToast(msg),
    onRoomStateChange: () => hud?.syncRoomStateButtons(),
    onFocusInteractiveChange: (interactive) => monitor.setInteractive(interactive),
    onSeatChange: (chair) => {
      if (chair) monitor.autoPlayOnSit();
    },
  },
});

// 7. Wire Minimal Bottom HUD + On-Demand Drawer (including `/` <-> `/cyber` switcher)
hud = createHud({
  chairs: classroom.chairs,
  controller,
  monitor,
  roomActions: classroom.actions,
  variant,
});
hud.updateMode('walking', null);

// 8. Exact Synchronized Resize
function handleResize() {
  const { w, h } = getViewportSize();
  if (w <= 0 || h <= 0) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  webglRenderer.setSize(w, h);
  monitor.setSize(w, h);
}
window.addEventListener('resize', handleResize);
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(handleResize).observe(appRoot);
}

// 9. Frame-Locked Synchronized Render Loop
let prevTime = performance.now();
let shadowWarmupFrames = 2;

function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden) {
    prevTime = now;
    return;
  }

  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;

  const playerMoved = controller.update(dt);
  const roomAnimated = classroom.updateAnimations(dt);

  camera.updateMatrixWorld(true);

  if (shadowWarmupFrames > 0 || playerMoved || roomAnimated) {
    webglRenderer.shadowMap.needsUpdate = true;
    if (shadowWarmupFrames > 0) shadowWarmupFrames--;
  }

  webglRenderer.render(scene, camera);
  monitor.render();
}
requestAnimationFrame(animate);
