import * as THREE from 'three';
import { ROOM, MONITOR, TABLE, PALETTE, createSeatConfigs } from './constants.js';
import {
  createWoodFloorTextures,
  createBirchTexture,
  createPlasterTextures,
  createFeltTexture,
  createWhiteboardTexture,
  createRoomSignTexture,
  createTechPosterTexture,
  createSeatBadgeTexture,
  createDeskPlateTexture,
  createLaptopScreenTexture,
  createNotebookTexture,
  createNordicSkyTexture,
} from './textures.js';
import {
  createCyberFloorTextures,
  createCyberConcreteWallTexture,
  createCyberBenchTexture,
  createCyberSignTexture,
  createCyberWhiteboardTexture,
  createCyberSocTelemetryTexture,
  createCyberPosterTexture,
  createCyberLaptopTexture,
  createCyberSeatBadgeTexture,
  createCyberDeskPlateTexture,
  createCyberDuskSkyTexture,
} from './cyberTextures.js';

function freezeStatic(obj) {
  obj.updateMatrix();
  obj.updateMatrixWorld(true);
  obj.matrixAutoUpdate = false;
  return obj;
}

export function buildClassroom(scene, variant = 'dev') {
  const isCyber = variant === 'cyber';

  const colliders = {
    boxes: [],
    circles: [],
  };
  const chairs = [];
  const interactiveChairMeshes = [];
  const interactables = [];
  const interactiveObjectMeshes = [];
  const animatables = [];

  const registerInteractable = (item) => {
    interactables.push(item);
    for (const mesh of item.hitMeshes) {
      mesh.userData.interactableId = item.id;
      interactiveObjectMeshes.push(mesh);
    }
    return item;
  };

  // =========================================================================
  // THEME-SPECIFIC OPTIMIZED MATERIALS
  // =========================================================================
  const floorTex = isCyber ? createCyberFloorTextures() : createWoodFloorTextures();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex.map,
    roughnessMap: floorTex.roughnessMap,
    roughness: isCyber ? 0.62 : 0.72,
    metalness: isCyber ? 0.12 : 0.02,
  });

  const wallMat = isCyber
    ? new THREE.MeshStandardMaterial({
        map: createCyberConcreteWallTexture(),
        roughness: 0.88,
        metalness: 0.06,
      })
    : new THREE.MeshStandardMaterial({
        map: createPlasterTextures().map,
        roughness: 0.92,
        metalness: 0.0,
      });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: isCyber ? PALETTE.cyberCeiling : PALETTE.ceilingPlaster,
    roughness: 0.92,
  });

  const primaryWoodOrSteelMat = isCyber
    ? new THREE.MeshStandardMaterial({
        color: 0x3b444d,
        roughness: 0.45,
        metalness: 0.55,
      })
    : new THREE.MeshStandardMaterial({
        map: createBirchTexture(91, 0),
        roughness: 0.56,
        metalness: 0.02,
      });

  const tableTopMat = isCyber
    ? new THREE.MeshStandardMaterial({
        map: createCyberBenchTexture(),
        roughness: 0.42,
        metalness: 0.18,
      })
    : (() => {
        const t = createBirchTexture(142, 6);
        t.repeat.set(1.2, 3.0);
        return new THREE.MeshStandardMaterial({
          map: t,
          roughness: 0.46,
          metalness: 0.03,
        });
      })();

  const chairBackMat = isCyber
    ? new THREE.MeshStandardMaterial({ color: 0x262e36, roughness: 0.52, metalness: 0.25 })
    : primaryWoodOrSteelMat;

  const basaltMat = new THREE.MeshStandardMaterial({
    color: isCyber ? PALETTE.cyberSlateDark : PALETTE.basaltDark,
    roughness: 0.58,
    metalness: 0.28,
  });

  const basaltMetalMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x1c2329 : 0x262c2a,
    roughness: 0.38,
    metalness: 0.72,
  });

  const aluminumMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x8d9ca8 : 0xb9c0bc,
    roughness: 0.32,
    metalness: 0.76,
  });

  const accentMetalMat = new THREE.MeshStandardMaterial({
    color: isCyber ? PALETTE.cyberTeal : PALETTE.brassMatte,
    emissive: isCyber ? 0x093a2e : 0x000000,
    roughness: 0.32,
    metalness: isCyber ? 0.52 : 0.78,
  });

  const leftRowFeltMat = new THREE.MeshStandardMaterial({
    map: createFeltTexture(isCyber ? '#245375' : '#3b5349', 77),
    roughness: 0.92,
  });

  const rightRowFeltMat = new THREE.MeshStandardMaterial({
    map: createFeltTexture(isCyber ? '#99342c' : '#a65d3b', 113),
    roughness: 0.92,
  });

  const acousticBackingMat = isCyber
    ? new THREE.MeshStandardMaterial({
        map: createFeltTexture('#1a2229', 93),
        roughness: 0.95,
      })
    : leftRowFeltMat;

  const radiatorMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x343d46 : PALETTE.radiatorOffWhite,
    roughness: 0.45,
    metalness: 0.45,
  });

  const terracottaMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x3b444c : PALETTE.terracotta,
    roughness: 0.80,
  });

  const stonewareMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x525d66 : PALETTE.stoneware,
    roughness: 0.75,
  });

  const blindFabricMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x1a2026 : 0x303735,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });

  const glassMat = new THREE.MeshBasicMaterial({
    color: isCyber ? 0x5a8ca6 : 0xdcebf4,
    transparent: true,
    opacity: isCyber ? 0.14 : 0.10,
    depthWrite: false,
  });

  const ceilingDiffuserMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0xe5f5fb : 0xfff8ea,
    emissive: isCyber ? 0xbbe6f5 : 0xffdfad,
    emissiveIntensity: isCyber ? 1.65 : 1.5,
    roughness: 0.28,
  });

  const deskLampDiffuserMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0xd9fff4 : 0xfff3db,
    emissive: isCyber ? 0x26d9ad : 0xffce7a,
    emissiveIntensity: isCyber ? 1.5 : 1.35,
    roughness: 0.35,
  });

  // =========================================================================
  // 1. OPTIMIZED LIGHTING RIG (Daylight Studio vs Crisp SOC Control Room)
  // =========================================================================
  const skyDome = freezeStatic(
    new THREE.Mesh(
      new THREE.SphereGeometry(40, 20, 14),
      new THREE.MeshBasicMaterial({
        map: isCyber ? createCyberDuskSkyTexture() : createNordicSkyTexture(),
        side: THREE.BackSide,
        fog: false,
      })
    )
  );
  scene.add(skyDome);

  const hemiLight = new THREE.HemisphereLight(
    isCyber ? 0xd2e6f5 : 0xf1f6fc,
    isCyber ? 0x3b4956 : 0xcabaa3,
    isCyber ? 1.25 : 0.92
  );
  scene.add(hemiLight);

  const ambientFill = new THREE.AmbientLight(
    isCyber ? 0xe0eef7 : 0xf7f1e6,
    isCyber ? 0.52 : 0.30
  );
  scene.add(ambientFill);

  const sunBaseIntensity = isCyber ? 1.45 : 2.35;
  const sunLight = new THREE.DirectionalLight(
    isCyber ? 0xb2d8f0 : 0xfff0d4,
    sunBaseIntensity
  );
  sunLight.position.set(-11.5, 5.8, 1.4);
  sunLight.target.position.set(0.6, 0.5, -0.3);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2.0;
  sunLight.shadow.camera.far = 23.0;
  sunLight.shadow.camera.left = -7.0;
  sunLight.shadow.camera.right = 7.0;
  sunLight.shadow.camera.top = 5.4;
  sunLight.shadow.camera.bottom = -5.4;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const windowBounceBase = isCyber ? 0.42 : 0.62;
  const windowBounce = new THREE.DirectionalLight(
    isCyber ? 0x6ea6c9 : 0xd6e9f8,
    windowBounceBase
  );
  windowBounce.position.set(-6.0, 2.2, -1.2);
  scene.add(windowBounce);

  const ceilingLightBase = isCyber ? 5.2 : 2.25;
  const ceilingLight = new THREE.PointLight(
    isCyber ? 0xe6f6ff : 0xffe9c8,
    ceilingLightBase,
    15.5,
    1.15
  );
  ceilingLight.position.set(0, 2.72, 0.65);
  scene.add(ceilingLight);

  const monitorLight = new THREE.PointLight(
    isCyber ? 0x66dec2 : 0xdce8f4,
    isCyber ? 0.85 : 0.65,
    6.0,
    1.65
  );
  monitorLight.position.set(0, MONITOR.centerY, MONITOR.screenZ + 0.58);
  scene.add(monitorLight);

  // =========================================================================
  // 2. FLOOR, CEILING, BEAMS, CABLE TRAY LADDER (/cyber), LUMINAIRES & AP/CAM
  // =========================================================================
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.length), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(freezeStatic(floor));

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.length), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM.height;
  scene.add(freezeStatic(ceiling));

  const beamGeo = new THREE.BoxGeometry(ROOM.width, 0.16, 0.12);
  [-4.15, -2.45, -0.75, 0.95, 2.65, 4.25].forEach((bz) => {
    const beam = new THREE.Mesh(beamGeo, isCyber ? basaltMetalMat : primaryWoodOrSteelMat);
    beam.position.set(0, ROOM.height - 0.08, bz);
    beam.castShadow = true;
    beam.receiveShadow = true;
    scene.add(freezeStatic(beam));
  });

  // Cyber-exclusive Overhead Industrial Brushed-Steel Cable Tray Ladder (power-plant control room!)
  if (isCyber) {
    buildOverheadCableTray(scene, aluminumMat, basaltMat);
  }

  // 3 Suspended matte-black linear pendant luminaires
  const pendantHousingGeo = new THREE.BoxGeometry(2.55, 0.05, 0.085);
  const pendantDiffuserGeo = new THREE.BoxGeometry(2.48, 0.014, 0.068);
  const pendantRodGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.25, 6);
  [-2.25, 0.90, 3.60].forEach((pz) => {
    const fixture = new THREE.Group();
    fixture.position.set(0, 2.95, pz);
    fixture.add(new THREE.Mesh(pendantHousingGeo, basaltMetalMat));
    const diffuser = new THREE.Mesh(pendantDiffuserGeo, ceilingDiffuserMat);
    diffuser.position.y = -0.025;
    fixture.add(diffuser);
    [-1.02, 1.02].forEach((rx) => {
      const rod = new THREE.Mesh(pendantRodGeo, basaltMetalMat);
      rod.position.set(rx, 0.125, 0);
      fixture.add(rod);
    });
    scene.add(freezeStatic(fixture));
  });

  // Ceiling Wi-Fi 6E AP (and in /cyber: back-corner Security Dome Camera!)
  const wifiAp = new THREE.Group();
  wifiAp.position.set(1.65, ROOM.height - 0.02, 0.1);
  wifiAp.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.032, 14),
      new THREE.MeshStandardMaterial({ color: isCyber ? 0x262f37 : 0xefede7, roughness: 0.4 })
    )
  );
  const wifiLed = new THREE.Mesh(
    new THREE.RingGeometry(0.036, 0.044, 14),
    new THREE.MeshBasicMaterial({ color: isCyber ? PALETTE.cyberTeal : 0x4fd19c, side: THREE.DoubleSide })
  );
  wifiLed.rotation.x = Math.PI / 2;
  wifiLed.position.y = -0.017;
  wifiAp.add(wifiLed);
  scene.add(freezeStatic(wifiAp));

  if (isCyber) {
    // Ceiling Security Dome Camera in rear-left corner
    const camGroup = new THREE.Group();
    camGroup.position.set(-2.85, ROOM.height - 0.06, 4.35);
    camGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12), basaltMetalMat));
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x0b0f13, roughness: 0.12, metalness: 0.6 })
    );
    dome.position.y = -0.025;
    camGroup.add(dome);
    const recLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xeb574a })
    );
    recLed.position.set(0.055, -0.02, -0.055);
    camGroup.add(recLed);
    scene.add(freezeStatic(camGroup));
  }

  // Baseboards
  const addBaseboard = (w, d, x, z) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.095, d),
      isCyber ? basaltMetalMat : primaryWoodOrSteelMat
    );
    b.position.set(x, 0.0475, z);
    b.receiveShadow = true;
    scene.add(freezeStatic(b));
  };
  addBaseboard(ROOM.width, 0.022, 0, -ROOM.halfL + 0.011);
  addBaseboard(ROOM.width, 0.022, 0, ROOM.halfL - 0.011);
  addBaseboard(0.022, ROOM.length, -ROOM.halfW + 0.011, 0);
  addBaseboard(0.022, ROOM.length, ROOM.halfW - 0.011, 0);

  // =========================================================================
  // 3. LEFT WALL (X = -3.5) — 3 WINDOWS, INTERACTIVE ROLLER BLINDS & RADIATORS
  // =========================================================================
  const wallThick = 0.22;
  const winBottom = 0.72;
  const winTop = 2.86;
  const winBays = [
    { z1: -3.65, z2: -1.45 },
    { z1: -0.98, z2: 1.22 },
    { z1: 1.69, z2: 3.89 },
  ];

  const addLeftWallBlock = (z1, z2, y1, y2) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(wallThick, y2 - y1, z2 - z1), wallMat);
    mesh.position.set(-ROOM.halfW - wallThick / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(freezeStatic(mesh));
  };
  addLeftWallBlock(-ROOM.halfL, ROOM.halfL, 0, winBottom);
  addLeftWallBlock(-ROOM.halfL, ROOM.halfL, winTop, ROOM.height);
  [
    [-ROOM.halfL, winBays[0].z1],
    [winBays[0].z2, winBays[1].z1],
    [winBays[1].z2, winBays[2].z1],
    [winBays[2].z2, ROOM.halfL],
  ].forEach(([z1, z2]) => addLeftWallBlock(z1, z2, winBottom, winTop));

  const finCountPerRad = 18;
  const radiatorFinInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.09, 0.44, 0.032),
    radiatorMat,
    winBays.length * finCountPerRad
  );
  radiatorFinInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let finIdx = 0;

  const blindSheets = [];
  const blindHitMeshes = [];
  const blindRollH = winTop - winBottom - 0.04;

  winBays.forEach((bay, idx) => {
    const bw = bay.z2 - bay.z1;
    const bh = winTop - winBottom;
    const cz = (bay.z1 + bay.z2) / 2;
    const cy = (winBottom + winTop) / 2;

    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.038, bw + 0.08),
      isCyber ? basaltMetalMat : primaryWoodOrSteelMat
    );
    sill.position.set(-ROOM.halfW - 0.05, winBottom + 0.019, cz);
    sill.receiveShadow = true;
    scene.add(freezeStatic(sill));

    const topReveal = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick, 0.025, bw),
      isCyber ? basaltMetalMat : primaryWoodOrSteelMat
    );
    topReveal.position.set(-ROOM.halfW - wallThick / 2, winTop - 0.012, cz);
    scene.add(freezeStatic(topReveal));

    const cassette = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, bw - 0.02), basaltMetalMat);
    cassette.position.set(-ROOM.halfW - 0.04, winTop - 0.05, cz);
    scene.add(freezeStatic(cassette));
    blindHitMeshes.push(cassette);

    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.012, blindRollH, bw - 0.06), blindFabricMat);
    sheet.position.set(-ROOM.halfW - 0.04, winTop - 0.085, cz);
    sheet.scale.y = 0.04;
    scene.add(sheet);
    blindSheets.push({ mesh: sheet, topY: winTop - 0.085, fullH: blindRollH });
    blindHitMeshes.push(sheet);

    const mullionX = -ROOM.halfW - 0.14;
    const frameThick = 0.048;
    const addMullion = (sy, sz, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.055, sy, sz), basaltMetalMat);
      m.position.set(mullionX, y, z);
      m.castShadow = true;
      scene.add(freezeStatic(m));
    };
    addMullion(bh, frameThick, cy, bay.z1 + frameThick / 2);
    addMullion(bh, frameThick, cy, bay.z2 - frameThick / 2);
    addMullion(bh, 0.036, cy, cz);
    addMullion(frameThick, bw, winBottom + frameThick / 2 + 0.02, cz);
    addMullion(frameThick, bw, winTop - frameThick / 2, cz);
    addMullion(0.034, bw, winTop - 0.56, cz);

    const pane = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), glassMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(mullionX, cy, cz);
    scene.add(freezeStatic(pane));

    const radSpan = 1.42;
    for (let f = 0; f < finCountPerRad; f++) {
      dummy.position.set(
        -ROOM.halfW + 0.085,
        0.38,
        cz - radSpan / 2 + (f / (finCountPerRad - 1)) * radSpan
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      radiatorFinInst.setMatrixAt(finIdx++, dummy.matrix);
    }

    if (idx === 0) {
      addPottedPlant(scene, -ROOM.halfW + 0.01, winBottom + 0.038, bay.z1 + 0.42, 0.72, terracottaMat);
    } else if (idx === 1) {
      addPottedPlant(scene, -ROOM.halfW + 0.01, winBottom + 0.038, bay.z2 - 0.36, 0.82, stonewareMat);
      addBookStack(
        scene,
        -ROOM.halfW + 0.01,
        winBottom + 0.038,
        bay.z1 + 0.55,
        isCyber ? [0x245375, 0x1c2329, 0x99342c] : [0x3b5349, 0xd8d0c1, 0xb7684b]
      );
    } else {
      addPottedPlant(scene, -ROOM.halfW + 0.01, winBottom + 0.038, cz + 0.25, 0.74, terracottaMat);
    }
  });
  radiatorFinInst.instanceMatrix.needsUpdate = true;
  scene.add(freezeStatic(radiatorFinInst));

  const blindSwitch = buildWallSwitch({
    position: new THREE.Vector3(-ROOM.halfW + 0.012, 1.32, -1.21),
    rotationY: Math.PI / 2,
    basaltMetalMat,
    accentMetalMat,
    indicatorHex: isCyber ? PALETTE.cyberTeal : 0x67b897,
  });
  scene.add(blindSwitch.group);
  blindHitMeshes.push(...blindSwitch.hitMeshes);

  if (isCyber) {
    buildCyberExteriorVista(scene);
  } else {
    buildDevExteriorVista(scene);
  }

  // =========================================================================
  // 4. FRONT WALL (Z = -5.0) — MONITOR PROSCENIUM, SIGN, CREDENZA & INTERACTIVE BOARD
  // =========================================================================
  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + wallThick * 2, ROOM.height, wallThick),
    wallMat
  );
  frontWall.position.set(0, ROOM.height / 2, -ROOM.halfL - wallThick / 2);
  frontWall.receiveShadow = true;
  scene.add(freezeStatic(frontWall));

  const prosceniumW = 3.44;
  const prosceniumH = 2.08;
  const proscenium = new THREE.Mesh(new THREE.BoxGeometry(prosceniumW, prosceniumH, 0.07), basaltMat);
  proscenium.position.set(0, MONITOR.centerY, -ROOM.halfL + 0.035);
  proscenium.receiveShadow = true;
  scene.add(freezeStatic(proscenium));

  [-prosceniumW / 2 - 0.012, prosceniumW / 2 + 0.012].forEach((sx) => {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, prosceniumH, 0.085),
      isCyber ? accentMetalMat : aluminumMat
    );
    trim.position.set(sx, MONITOR.centerY, -ROOM.halfL + 0.042);
    scene.add(freezeStatic(trim));
  });

  const coveStrip = new THREE.Mesh(
    new THREE.BoxGeometry(prosceniumW - 0.1, 0.02, 0.04),
    isCyber ? deskLampDiffuserMat : ceilingDiffuserMat
  );
  coveStrip.position.set(0, MONITOR.centerY + prosceniumH / 2 + 0.018, -ROOM.halfL + 0.05);
  scene.add(freezeStatic(coveStrip));

  const bezelDepth = 0.095;
  const bezelBorder = 0.052;
  const bezelZ = MONITOR.screenZ - bezelDepth / 2 + 0.008;
  const sw = MONITOR.width;
  const sh = MONITOR.height;

  const addBezelBar = (w, h, x, y) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, bezelDepth), basaltMetalMat);
    bar.position.set(x, y, bezelZ);
    bar.castShadow = true;
    scene.add(freezeStatic(bar));
  };
  addBezelBar(sw + bezelBorder * 2, bezelBorder, MONITOR.centerX, MONITOR.centerY + sh / 2 + bezelBorder / 2);
  addBezelBar(sw + bezelBorder * 2, bezelBorder + 0.018, MONITOR.centerX, MONITOR.centerY - sh / 2 - (bezelBorder + 0.018) / 2);
  addBezelBar(bezelBorder, sh, MONITOR.centerX - sw / 2 - bezelBorder / 2, MONITOR.centerY);
  addBezelBar(bezelBorder, sh, MONITOR.centerX + sw / 2 + bezelBorder / 2, MONITOR.centerY);

  const statusLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.008, 0.01),
    new THREE.MeshBasicMaterial({ color: isCyber ? PALETTE.cyberTeal : PALETTE.signalAmber })
  );
  statusLed.position.set(MONITOR.centerX + sw / 2 - 0.08, MONITOR.centerY - sh / 2 - 0.035, MONITOR.screenZ + 0.012);
  scene.add(freezeStatic(statusLed));

  // Depth-accurate WebGL alpha-0 cutout locked to CSS3D YouTube screen
  const screenHoleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(MONITOR.width, MONITOR.height),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0,
      blending: THREE.NoBlending,
      toneMapped: false,
      fog: false,
      side: THREE.FrontSide,
    })
  );
  screenHoleMesh.position.set(MONITOR.centerX, MONITOR.centerY, MONITOR.screenZ);
  screenHoleMesh.name = 'monitor-screen-hole';
  scene.add(freezeStatic(screenHoleMesh));

  // Floating Front Credenza + Theme Hardware (Dev Mac Studio vs Cyber 1U Firewall Appliance)
  const credenza = new THREE.Mesh(
    new THREE.BoxGeometry(3.52, 0.36, 0.42),
    isCyber ? basaltMat : primaryWoodOrSteelMat
  );
  credenza.position.set(0, 0.44, -ROOM.halfL + 0.21);
  credenza.castShadow = true;
  credenza.receiveShadow = true;
  scene.add(freezeStatic(credenza));

  [-0.88, 0, 0.88].forEach((gx) => {
    const seam = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.34, 0.01),
      isCyber ? aluminumMat : basaltMat
    );
    seam.position.set(gx, 0.44, -ROOM.halfL + 0.422);
    scene.add(freezeStatic(seam));
  });

  if (isCyber) {
    // 1U Hardware Firewall Appliance + Dual-Antenna Pentest SDR/Wi-Fi Rig
    const fwBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.28), basaltMetalMat);
    fwBox.position.set(-0.92, 0.658, -ROOM.halfL + 0.22);
    scene.add(freezeStatic(fwBox));

    for (let p = 0; p < 5; p++) {
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.008, 0.008),
        new THREE.MeshBasicMaterial({ color: p === 4 ? 0xeb6a5e : PALETTE.cyberTeal })
      );
      led.position.set(-1.12 + p * 0.055, 0.66, -ROOM.halfL + 0.364);
      scene.add(freezeStatic(led));
    }

    // Hard-shell Pentest Hardware Kit Case (Flipper/USB/Adapter box)
    const kitCase = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.085, 0.20),
      new THREE.MeshStandardMaterial({ color: 0x245375, roughness: 0.55 })
    );
    kitCase.position.set(0.18, 0.662, -ROOM.halfL + 0.23);
    scene.add(freezeStatic(kitCase));
  } else {
    const macStudio = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.22), aluminumMat);
    macStudio.position.set(-1.05, 0.67, -ROOM.halfL + 0.22);
    scene.add(freezeStatic(macStudio));

    const routerBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.042, 0.16), basaltMetalMat);
    routerBody.position.set(-0.62, 0.641, -ROOM.halfL + 0.22);
    scene.add(freezeStatic(routerBody));
    [-0.10, 0.10].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 6), basaltMetalMat);
      ant.position.set(-0.62 + ax, 0.72, -ROOM.halfL + 0.17);
      ant.rotation.x = -0.15;
      scene.add(freezeStatic(ant));
    });
    const routerLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.006, 0.008),
      new THREE.MeshBasicMaterial({ color: 0x52d49a })
    );
    routerLed.position.set(-0.55, 0.642, -ROOM.halfL + 0.302);
    scene.add(freezeStatic(routerLed));
  }

  const credKb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.12), basaltMetalMat);
  credKb.position.set(-0.22, 0.628, -ROOM.halfL + 0.25);
  scene.add(freezeStatic(credKb));

  addBookStack(
    scene,
    0.72,
    0.62,
    -ROOM.halfL + 0.23,
    isCyber ? [0x1c2329, 0x99342c, 0x245375] : [0x2a3531, 0xa65d3b, 0xddd6c7]
  );
  addPottedPlant(scene, 1.32, 0.62, -ROOM.halfL + 0.23, 0.62, stonewareMat);

  // Front-Left Mechanical Split-Flap Studio Sign (IT Lab 04 vs SOC Lab 07)
  const signTex = isCyber ? createCyberSignTexture() : createRoomSignTexture();
  const signFaceMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
    metalness: 0.15,
    ...(isCyber ? { emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.32 } : {}),
  });
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 1.02, 0.045),
    [
      basaltMat,
      basaltMat,
      basaltMat,
      basaltMat,
      signFaceMat,
      basaltMat,
    ]
  );
  signBoard.position.set(-2.56, 1.98, -ROOM.halfL + 0.025);
  scene.add(freezeStatic(signBoard));

  // Front-Right Interactive Whiteboard
  const wbFrontTex0 = isCyber
    ? createCyberWhiteboardTexture('killchain')
    : createWhiteboardTexture('front-arch');
  const wbFrontTex1 = isCyber
    ? createCyberWhiteboardTexture('owasp')
    : createWhiteboardTexture('front-sprint');

  const frontWb = addWhiteboard(scene, {
    width: 1.54,
    height: 1.18,
    position: new THREE.Vector3(2.58, 1.88, -ROOM.halfL + 0.025),
    rotationY: 0,
    texture: wbFrontTex0,
    aluminumMat,
    basaltMat,
    emissiveBoost: isCyber ? 0.35 : 0,
  });

  let frontWbMode = 0;
  registerInteractable({
    id: 'whiteboard-front',
    type: 'whiteboard',
    badge: isCyber ? 'SOC BOARD' : 'DOSKA',
    position: new THREE.Vector3(2.58, 1.65, -ROOM.halfL + 0.15),
    hitMeshes: [frontWb.surface],
    getPrompt: () => {
      if (isCyber) {
        return frontWbMode === 0
          ? 'SOC Doska: OWASP Top 10 & Pentest ga o‘tkazish — [E] yoki bosing'
          : 'SOC Doska: Network Defense & Kill Chain ga qaytish — [E] yoki bosing';
      }
      return frontWbMode === 0
        ? 'Doska: API & Code Review ga o‘tkazish — [E] yoki bosing'
        : 'Doska: Full-Stack Arxitekturaga qaytish — [E] yoki bosing';
    },
    toggle() {
      frontWbMode = frontWbMode === 0 ? 1 : 0;
      const nextTex = frontWbMode === 0 ? wbFrontTex0 : wbFrontTex1;
      frontWb.surface.material.map = nextTex;
      if (isCyber) frontWb.surface.material.emissiveMap = nextTex;
      frontWb.surface.material.needsUpdate = true;
      if (isCyber) return frontWbMode === 0 ? 'Kill Chain & Defense' : 'OWASP Top 10';
      return frontWbMode === 0 ? 'Arxitektura' : 'API & Review';
    },
  });

  // =========================================================================
  // 5. RIGHT WALL (X = +3.5) — ACOUSTIC SLATS, TWIN 42U SOC RACKS (/cyber) OR BOOKSHELF, SIDE BOARD
  // =========================================================================
  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(wallThick, ROOM.height, ROOM.length + wallThick * 2),
    wallMat
  );
  rightWall.position.set(ROOM.halfW + wallThick / 2, ROOM.height / 2, 0);
  rightWall.receiveShadow = true;
  scene.add(freezeStatic(rightWall));

  const acousticBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, ROOM.height - 0.12, 5.05),
    acousticBackingMat
  );
  acousticBacking.position.set(ROOM.halfW - 0.016, ROOM.height / 2 + 0.05, 2.15);
  acousticBacking.receiveShadow = true;
  scene.add(freezeStatic(acousticBacking));

  const slatZs = [];
  for (let z = -0.32; z <= 4.62; z += 0.115) {
    if (z > 0.62 && z < 3.62) continue;
    slatZs.push(z);
  }
  const slatsInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.032, ROOM.height - 0.12, 0.042),
    isCyber ? aluminumMat : primaryWoodOrSteelMat,
    slatZs.length
  );
  slatsInst.receiveShadow = true;
  slatZs.forEach((sz, idx) => {
    dummy.position.set(ROOM.halfW - 0.042, ROOM.height / 2 + 0.05, sz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slatsInst.setMatrixAt(idx, dummy.matrix);
  });
  slatsInst.instanceMatrix.needsUpdate = true;
  scene.add(freezeStatic(slatsInst));

  // Wide right-wall display: Git/CI-CD board (/) OR Live SOC Telemetry Wall (/cyber)
  addWhiteboard(scene, {
    width: 2.38,
    height: 1.24,
    position: new THREE.Vector3(ROOM.halfW - 0.025, 1.82, -2.75),
    rotationY: -Math.PI / 2,
    texture: isCyber ? createCyberSocTelemetryTexture() : createWhiteboardTexture('side-git'),
    aluminumMat,
    basaltMat,
    emissiveBoost: isCyber ? 0.45 : 0,
  });

  // Right-wall storage: Twin 42U SOC Server Cabinets (/cyber) vs Birch Bookshelf (/)
  let blinkLeds = [];
  if (isCyber) {
    blinkLeds = buildTwinSocServerRacks(scene, basaltMetalMat, aluminumMat);
  } else {
    buildBookshelfUnit(scene, primaryWoodOrSteelMat, basaltMetalMat, stonewareMat, terracottaMat, accentMetalMat);
  }

  // =========================================================================
  // 6. BACK WALL (Z = +5.0) — HINGED DOOR, RFID READER (/cyber), SWITCHES, SERVER RACK & POSTERS
  // =========================================================================
  const addBackWallPiece = (x1, x2, y1, y2) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, y2 - y1, wallThick), wallMat);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, ROOM.halfL + wallThick / 2);
    m.receiveShadow = true;
    scene.add(freezeStatic(m));
  };
  addBackWallPiece(-ROOM.halfW - wallThick, -1.66, 0, ROOM.height);
  addBackWallPiece(-1.66, -0.64, 2.36, ROOM.height);
  addBackWallPiece(-0.64, ROOM.halfW + wallThick, 0, ROOM.height);

  const hallway = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 2.8, 1.8),
    new THREE.MeshStandardMaterial({
      color: isCyber ? 0x20272e : 0xd9d6ce,
      roughness: 0.9,
      side: THREE.BackSide,
    })
  );
  hallway.position.set(-1.15, 1.4, ROOM.halfL + 1.05);
  scene.add(freezeStatic(hallway));

  const doorObj = buildEntranceDoor(
    scene,
    isCyber ? chairBackMat : primaryWoodOrSteelMat,
    basaltMetalMat,
    accentMetalMat,
    isCyber
  );
  let doorOpen = false;
  let doorAngle = 0;
  let doorTargetAngle = 0;

  registerInteractable({
    id: 'entry-door',
    type: 'door',
    badge: isCyber ? 'ACCESS' : 'ESHIK',
    position: new THREE.Vector3(-1.15, 1.25, ROOM.halfL - 0.15),
    hitMeshes: doorObj.hitMeshes,
    getPrompt: () =>
      doorOpen ? 'Eshikni yopish — [E] yoki bosing' : 'Eshikni ochish — [E] yoki bosing',
    toggle() {
      doorOpen = !doorOpen;
      doorTargetAngle = doorOpen ? 1.32 : 0;
      return doorOpen;
    },
  });

  animatables.push((dt) => {
    if (Math.abs(doorAngle - doorTargetAngle) > 0.002) {
      doorAngle = THREE.MathUtils.lerp(doorAngle, doorTargetAngle, 1 - Math.exp(-7.5 * dt));
      doorObj.pivot.rotation.y = doorAngle;
      return true;
    }
    return false;
  });

  // Two synced wall light switches
  const switchAccentHex = isCyber ? PALETTE.cyberTeal : PALETTE.signalAmber;
  const lightSwitchBack = buildWallSwitch({
    position: new THREE.Vector3(-0.36, 1.32, ROOM.halfL - 0.012),
    rotationY: Math.PI,
    basaltMetalMat,
    accentMetalMat,
    indicatorHex: switchAccentHex,
  });
  scene.add(lightSwitchBack.group);

  const lightSwitchFront = buildWallSwitch({
    position: new THREE.Vector3(-ROOM.halfW + 0.012, 1.32, -4.18),
    rotationY: Math.PI / 2,
    basaltMetalMat,
    accentMetalMat,
    indicatorHex: switchAccentHex,
  });
  scene.add(lightSwitchFront.group);

  // Back wall mini network cabinet
  const wallRackLed = buildWallServerRack(scene, basaltMetalMat, aluminumMat, isCyber);
  blinkLeds.push(wallRackLed);

  // 2 Framed Editorial Posters on Back Wall
  addFramedPoster(
    scene,
    0.58,
    1.72,
    ROOM.halfL - 0.025,
    Math.PI,
    isCyber ? createCyberPosterTexture(0) : createTechPosterTexture(0),
    basaltMat
  );
  addFramedPoster(
    scene,
    1.48,
    1.72,
    ROOM.halfL - 0.025,
    Math.PI,
    isCyber ? createCyberPosterTexture(1) : createTechPosterTexture(1),
    basaltMat
  );

  addFloorPlanter(scene, -2.92, 4.34, stonewareMat, 1.18);
  addFloorPlanter(scene, 2.86, 4.38, terracottaMat, 0.84);

  // =========================================================================
  // 7. CENTRAL 12-PERSON WORKBENCH + INTERACTIVE LAPTOPS & DESK LAMPS
  // =========================================================================
  const tableItems = buildCenterStudyTable(scene, variant, {
    tableTopMat,
    basaltMat,
    basaltMetalMat,
    accentMetalMat,
    stonewareMat,
    rightRowFeltMat,
    deskLampDiffuserMat,
  });

  let deskLampsOn = true;
  registerInteractable({
    id: 'desk-lamps',
    type: 'desk-lamps',
    badge: 'STOL CHIROQ',
    position: new THREE.Vector3(0, TABLE.height + 0.2, TABLE.centerZ),
    hitMeshes: tableItems.deskLampHitMeshes,
    getPrompt: () =>
      deskLampsOn
        ? 'Stol chiroqlarini o‘chirish — [E] yoki bosing'
        : 'Stol chiroqlarini yoqish — [E] yoki bosing',
    toggle() {
      deskLampsOn = !deskLampsOn;
      deskLampDiffuserMat.emissiveIntensity = deskLampsOn ? (isCyber ? 1.5 : 1.35) : 0.0;
      deskLampDiffuserMat.color.setHex(
        deskLampsOn ? (isCyber ? 0xd9fff4 : 0xfff3db) : 0x454a4d
      );
      return deskLampsOn;
    },
  });

  tableItems.laptops.forEach((lap, idx) => {
    registerInteractable({
      id: `laptop-${idx}`,
      type: 'laptop',
      badge: isCyber ? `TERMINAL ${idx + 1}` : `NOUTBUK ${idx + 1}`,
      position: lap.worldPos,
      hitMeshes: lap.hitMeshes,
      getPrompt: () =>
        lap.isOpen
          ? 'Noutbukni yopish — [E] yoki bosing'
          : 'Noutbukni ochish — [E] yoki bosing',
      toggle() {
        lap.isOpen = !lap.isOpen;
        lap.targetAngle = lap.isOpen ? -0.32 : 1.54;
        return lap.isOpen;
      },
    });
  });

  animatables.push((dt) => {
    let dirty = false;
    for (const lap of tableItems.laptops) {
      if (Math.abs(lap.currentAngle - lap.targetAngle) > 0.003) {
        lap.currentAngle = THREE.MathUtils.lerp(
          lap.currentAngle,
          lap.targetAngle,
          1 - Math.exp(-9.0 * dt)
        );
        lap.lidGroup.rotation.z = lap.currentAngle;
        const openRatio = THREE.MathUtils.clamp((1.54 - lap.currentAngle) / 1.86, 0, 1);
        lap.screenMat.emissiveIntensity = openRatio * (isCyber ? 0.72 : 0.52);
        dirty = true;
      }
    }
    return dirty;
  });

  // =========================================================================
  // LIGHTING & BLINDS INTERACTIVE CONTROLLERS
  // =========================================================================
  let ceilingLightsOn = true;
  let blindsDown = false;
  let lightsBlend = 1.0;
  let blindsBlend = 0.0;

  const ceilingLightsCtrl = registerInteractable({
    id: 'ceiling-lights',
    type: 'lights',
    badge: 'CHIROQ',
    position: new THREE.Vector3(-0.36, 1.32, ROOM.halfL - 0.12),
    hitMeshes: [...lightSwitchBack.hitMeshes, ...lightSwitchFront.hitMeshes],
    getPrompt: () =>
      ceilingLightsOn
        ? 'Shift chiroqlarini o‘chirish — [E] / [L]'
        : 'Shift chiroqlarini yoqish — [E] / [L]',
    toggle() {
      ceilingLightsOn = !ceilingLightsOn;
      lightSwitchBack.setOn(ceilingLightsOn);
      lightSwitchFront.setOn(ceilingLightsOn);
      return ceilingLightsOn;
    },
  });

  const blindsCtrl = registerInteractable({
    id: 'window-blinds',
    type: 'blinds',
    badge: 'JALUZI',
    position: new THREE.Vector3(-ROOM.halfW + 0.15, 1.32, -1.21),
    hitMeshes: blindHitMeshes,
    getPrompt: () =>
      blindsDown
        ? 'Deraza jaluzilarini ko‘tarish — [E] / [B]'
        : 'Deraza jaluzilarini tushirish — [E] / [B]',
    toggle() {
      blindsDown = !blindsDown;
      blindSwitch.setOn(!blindsDown);
      return blindsDown;
    },
  });

  let blinkClock = 0;
  animatables.push((dt) => {
    let shadowDirty = false;
    const targetLights = ceilingLightsOn ? 1.0 : 0.0;
    const targetBlinds = blindsDown ? 1.0 : 0.0;

    if (Math.abs(lightsBlend - targetLights) > 0.002) {
      lightsBlend = THREE.MathUtils.lerp(lightsBlend, targetLights, 1 - Math.exp(-8.5 * dt));
      ceilingDiffuserMat.emissiveIntensity = lightsBlend * (isCyber ? 1.65 : 1.5);
      ceilingDiffuserMat.color.setHex(
        lightsBlend > 0.2 ? (isCyber ? 0xe5f5fb : 0xfff8ea) : 0x454b50
      );
      ceilingLight.intensity = lightsBlend * ceilingLightBase;
    }

    if (Math.abs(blindsBlend - targetBlinds) > 0.002) {
      blindsBlend = THREE.MathUtils.lerp(blindsBlend, targetBlinds, 1 - Math.exp(-5.0 * dt));
      const scaleY = 0.04 + blindsBlend * 0.96;
      for (const b of blindSheets) {
        b.mesh.scale.y = scaleY;
        b.mesh.position.y = b.topY - (b.fullH * scaleY) / 2;
      }
      shadowDirty = true;
    }

    const daylightFactor = 1.0 - blindsBlend * 0.84;
    sunLight.intensity = sunBaseIntensity * daylightFactor;
    windowBounce.intensity = windowBounceBase * daylightFactor;
    hemiLight.intensity = isCyber
      ? 0.22 + daylightFactor * 0.30 + lightsBlend * 0.72
      : 0.20 + daylightFactor * 0.44 + lightsBlend * 0.30;
    ambientFill.intensity = isCyber
      ? 0.12 + daylightFactor * 0.10 + lightsBlend * 0.30
      : 0.12 + daylightFactor * 0.10 + lightsBlend * 0.12;

    // Server rack activity LED pulses
    blinkClock += dt;
    for (let i = 0; i < blinkLeds.length; i++) {
      const mat = blinkLeds[i];
      if (!mat) continue;
      const on = Math.sin(blinkClock * (6.0 + i * 1.9) + i * 2.1) > 0.15;
      mat.color.setHex(on ? (i % 3 === 2 && isCyber ? 0xeb6a5e : 0x1fd1a5) : 0x173630);
    }

    return shadowDirty;
  });

  // =========================================================================
  // 8. 12 INDIVIDUAL NUMBERED CHAIRS (01-06 Blue/Window, 07-12 Red/Shelf)
  // =========================================================================
  const sharedChairGeo = {
    leg: new THREE.CylinderGeometry(0.013, 0.010, 0.43, 8),
    seatShell: new THREE.BoxGeometry(0.45, 0.022, 0.44),
    cushion: new THREE.BoxGeometry(0.43, 0.042, 0.42),
    stay: new THREE.CylinderGeometry(0.010, 0.011, 0.41, 6),
    backMain: new THREE.BoxGeometry(0.40, 0.25, 0.022),
    backWing: new THREE.BoxGeometry(0.085, 0.245, 0.020),
    badge: new THREE.BoxGeometry(0.185, 0.115, 0.012),
    ring: new THREE.RingGeometry(0.32, 0.37, 24),
  };

  createSeatConfigs(variant).forEach((cfg) => {
    const chairObj = buildNumberedChair(cfg, variant, sharedChairGeo, {
      backMat: chairBackMat,
      basaltMetalMat,
      cushionMat: cfg.side === 'left' ? leftRowFeltMat : rightRowFeltMat,
    });
    scene.add(chairObj.group);
    chairs.push(chairObj);
    interactiveChairMeshes.push(...chairObj.hitMeshes);
    colliders.circles.push({ x: cfg.x, z: cfg.z, r: 0.33, chairId: cfg.id });
  });

  // =========================================================================
  // 9. COLLIDERS
  // =========================================================================
  colliders.boxes.push(
    {
      minX: TABLE.centerX - TABLE.width / 2 - 0.04,
      maxX: TABLE.centerX + TABLE.width / 2 + 0.04,
      minZ: TABLE.centerZ - TABLE.length / 2 - 0.04,
      maxZ: TABLE.centerZ + TABLE.length / 2 + 0.04,
    },
    {
      minX: -1.80,
      maxX: 1.80,
      minZ: -ROOM.halfL,
      maxZ: -ROOM.halfL + 0.48,
    },
    {
      minX: ROOM.halfW - 0.50,
      maxX: ROOM.halfW,
      minZ: 0.56,
      maxZ: 3.68,
    }
  );
  colliders.circles.push({ x: -2.92, z: 4.34, r: 0.34 });
  colliders.circles.push({ x: 2.86, z: 4.38, r: 0.30 });

  return {
    screenHoleMesh,
    chairs,
    interactiveChairMeshes,
    interactables,
    interactiveObjectMeshes,
    colliders,
    monitorLight,
    sunLight,
    actions: {
      toggleCeilingLights: () => ceilingLightsCtrl.toggle(),
      toggleBlinds: () => blindsCtrl.toggle(),
      isLightsOn: () => ceilingLightsOn,
      isBlindsDown: () => blindsDown,
    },
    updateAnimations(dt) {
      let shadowDirty = false;
      for (let i = 0; i < animatables.length; i++) {
        if (animatables[i](dt)) shadowDirty = true;
      }
      return shadowDirty;
    },
  };
}

// ===========================================================================
// HELPER BUILDERS
// ===========================================================================

function buildOverheadCableTray(scene, steelMat, cableMat) {
  const g = new THREE.Group();
  const trayY = ROOM.height - 0.19;
  const trayX = 1.95;

  // Two longitudinal side rails spanning the full SOC room length
  const railGeo = new THREE.BoxGeometry(0.026, 0.048, ROOM.length - 0.6);
  [-0.18, 0.18].forEach((dx) => {
    const rail = new THREE.Mesh(railGeo, steelMat);
    rail.position.set(trayX + dx, trayY, 0);
    g.add(rail);
  });

  // Instanced ladder rungs (1 draw call!)
  const rungCount = 24;
  const rungs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.014, 0.022), steelMat, rungCount);
  const d = new THREE.Object3D();
  for (let i = 0; i < rungCount; i++) {
    d.position.set(trayX, trayY - 0.012, -4.4 + (i / (rungCount - 1)) * 8.8);
    d.updateMatrix();
    rungs.setMatrixAt(i, d.matrix);
  }
  rungs.instanceMatrix.needsUpdate = true;
  g.add(rungs);

  // Neatly bundled data/fiber trunk conduits lying inside the ladder tray
  const bundleGeo = new THREE.CylinderGeometry(0.022, 0.022, ROOM.length - 0.7, 6);
  [-0.07, 0.0, 0.08].forEach((dx, idx) => {
    const mat =
      idx === 1
        ? new THREE.MeshStandardMaterial({ color: 0x1e6657, roughness: 0.6 })
        : cableMat;
    const cable = new THREE.Mesh(bundleGeo, mat);
    cable.rotation.x = Math.PI / 2;
    cable.position.set(trayX + dx, trayY + 0.006, 0);
    g.add(cable);
  });

  scene.add(freezeStatic(g));
}

function buildTwinSocServerRacks(scene, basaltMetalMat, aluminumMat) {
  const g = new THREE.Group();
  const rackDepth = 0.44;
  const rackH = 2.48;
  const blinkMats = [];

  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0x101820,
    transparent: true,
    opacity: 0.34,
    roughness: 0.15,
    metalness: 0.5,
  });

  // Two side-by-side 42U SOC Server & Firewall Cabinets along right wall (Z = 1.25 and Z = 2.75)
  [1.30, 2.72].forEach((rz, rIdx) => {
    const rack = new THREE.Group();
    rack.position.set(ROOM.halfW - rackDepth / 2 - 0.03, 0, rz);

    // Steel cabinet chassis
    const body = new THREE.Mesh(new THREE.BoxGeometry(rackDepth, rackH, 1.12), basaltMetalMat);
    body.position.y = rackH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    rack.add(body);

    // Smoked glass front door panel facing -X into the room
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.98, rackH - 0.14), glassDoorMat);
    door.rotation.y = -Math.PI / 2;
    door.position.set(-rackDepth / 2 - 0.004, rackH / 2, 0);
    rack.add(door);

    // Vertical brushed aluminum door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.022), aluminumMat);
    handle.position.set(-rackDepth / 2 - 0.018, 1.24, 0.42);
    rack.add(handle);

    // Instanced server blade faceplates inside rack (12 blades per rack -> 1 draw call!)
    const bladeCount = 12;
    const blades = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.02, 0.11, 0.90),
      new THREE.MeshStandardMaterial({ color: 0x2a333b, roughness: 0.42, metalness: 0.65 }),
      bladeCount
    );
    const d = new THREE.Object3D();
    for (let b = 0; b < bladeCount; b++) {
      const by = 0.28 + b * 0.175;
      d.position.set(-rackDepth / 2 + 0.005, by, 0);
      d.updateMatrix();
      blades.setMatrixAt(b, d.matrix);

      // Status LEDs along left side of selected blades
      if (b % 2 === 0) {
        const ledMat = new THREE.MeshBasicMaterial({
          color: b === 8 && rIdx === 1 ? 0xeb6a5e : PALETTE.cyberTeal,
        });
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.055), ledMat);
        led.position.set(-rackDepth / 2 - 0.008, by + 0.01, -0.34);
        rack.add(led);
        if (b === 2 || b === 6 || b === 8) blinkMats.push(ledMat);
      }
    }
    blades.instanceMatrix.needsUpdate = true;
    rack.add(blades);

    // Top subtle teal ventilation strip
    const topVent = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.018, 0.94),
      new THREE.MeshBasicMaterial({ color: PALETTE.cyberTeal })
    );
    topVent.position.set(-rackDepth / 2 - 0.006, rackH - 0.045, 0);
    rack.add(topVent);

    g.add(rack);
  });

  scene.add(freezeStatic(g));
  return blinkMats;
}

function buildCyberExteriorVista(scene) {
  // Wet twilight concrete courtyard outside windows
  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 34),
    new THREE.MeshStandardMaterial({ color: 0x1d252e, roughness: 0.72, metalness: 0.15 })
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(-15.5, -0.06, 0);
  scene.add(freezeStatic(yard));

  // Distant Taiwan tech-park industrial skyline silhouettes with crisp illuminated window grids
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x19232d, roughness: 0.85 });
  const winGlowWarm = new THREE.MeshBasicMaterial({ color: 0xdfbe84 });
  const winGlowCool = new THREE.MeshBasicMaterial({ color: 0x6ec9b8 });

  [
    [-19.0, -5.0, 5.2, 10.5, 6.0],
    [-21.5, 1.5, 5.8, 13.5, 6.2],
    [-18.5, 7.2, 4.8, 8.6, 5.4],
  ].forEach(([x, z, w, h, d], tIdx) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    body.position.y = h / 2 - 1.0;
    tg.add(body);

    // Subtle illuminated office floor strips
    for (let row = 0; row < 4; row++) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(d * 0.72, 0.32),
        (row + tIdx) % 2 === 0 ? winGlowCool : winGlowWarm
      );
      strip.rotation.y = Math.PI / 2;
      strip.position.set(w / 2 + 0.03, 1.8 + row * 1.65, 0);
      tg.add(strip);
    }
    scene.add(freezeStatic(tg));
  });
}

function buildDevExteriorVista(scene) {
  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 34),
    new THREE.MeshStandardMaterial({ color: 0xc9c6be, roughness: 0.96 })
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(-15.5, -0.06, 0);
  scene.add(freezeStatic(yard));

  const lowWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 1.35, 22),
    new THREE.MeshStandardMaterial({ color: 0xbcbab3, roughness: 0.92 })
  );
  lowWall.position.set(-10.5, 0.62, 0);
  scene.add(freezeStatic(lowWall));

  const buildNordicHouse = (x, z, w, h, d, wallHex, roofHex) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.78 })
    );
    body.position.y = h / 2;
    g.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.58 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + 1.1;
    g.add(roof);
    scene.add(freezeStatic(g));
  };
  buildNordicHouse(-18.5, -3.5, 6.0, 4.4, 7.2, 0x7e918a, 0x2e3534);
  buildNordicHouse(-19.5, 5.2, 5.5, 3.9, 6.4, 0xc9b498, 0x3b4240);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0xd8d2c7, roughness: 0.88 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x627c63, roughness: 0.85 });
  const puffGeo = new THREE.DodecahedronGeometry(1.0, 0);
  [
    [-8.2, -3.2, 1.05],
    [-9.1, 0.8, 1.25],
    [-7.8, 3.8, 0.95],
  ].forEach(([tx, tz, sc]) => {
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * sc, 0.13 * sc, 3.4 * sc, 6), trunkMat);
    trunk.position.y = 1.7 * sc;
    tree.add(trunk);

    [
      [0, 3.5, 0, 1.05],
      [0.55, 2.9, 0.45, 0.78],
    ].forEach(([cx, cy, cz, r]) => {
      const puff = new THREE.Mesh(puffGeo, foliageMat);
      puff.scale.setScalar(r * sc);
      puff.position.set(cx * sc, cy * sc, cz * sc);
      tree.add(puff);
    });
    scene.add(freezeStatic(tree));
  });
}

function buildWallSwitch({ position, rotationY, basaltMetalMat, accentMetalMat, indicatorHex }) {
  const group = new THREE.Group();
  group.position.copy(position);
  group.rotation.y = rotationY;

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.018), basaltMetalMat);
  group.add(plate);

  const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.072, 0.026), accentMetalMat);
  rocker.position.set(0, 0.005, 0.012);
  rocker.rotation.x = -0.22;
  group.add(rocker);

  const ledMat = new THREE.MeshBasicMaterial({ color: indicatorHex });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), ledMat);
  led.position.set(0, -0.052, 0.012);
  group.add(led);

  return {
    group,
    hitMeshes: [plate, rocker],
    setOn(on) {
      rocker.rotation.x = on ? -0.22 : 0.22;
      ledMat.color.setHex(on ? indicatorHex : 0x3b403e);
    },
  };
}

function buildWallServerRack(scene, basaltMetalMat, aluminumMat, isCyber) {
  const g = new THREE.Group();
  g.position.set(2.58, 2.02, ROOM.halfL - 0.20);

  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.36), basaltMetalMat));

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x101414, roughness: 0.2, metalness: 0.4 })
  );
  face.rotation.y = Math.PI;
  face.position.z = -0.182;
  g.add(face);

  const barGeo = new THREE.BoxGeometry(0.50, 0.065, 0.02);
  [-0.14, -0.04, 0.06, 0.16].forEach((ry) => {
    const u = new THREE.Mesh(barGeo, aluminumMat);
    u.position.set(0, ry, -0.185);
    g.add(u);
  });

  const led1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.012, 0.01),
    new THREE.MeshBasicMaterial({ color: isCyber ? 0xeb6a5e : PALETTE.signalAmber })
  );
  led1.position.set(0.18, 0.16, -0.198);
  g.add(led1);

  const blinkMat = new THREE.MeshBasicMaterial({ color: 0x1fd1a5 });
  const greenLed = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.01), blinkMat);
  greenLed.position.set(0.12, 0.06, -0.198);
  g.add(greenLed);

  scene.add(freezeStatic(g));
  return blinkMat;
}

function addFramedPoster(scene, x, y, z, rotY, texture, frameMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.88, 0.028), frameMat));

  const print = new THREE.Mesh(
    new THREE.PlaneGeometry(0.60, 0.82),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.65 })
  );
  print.position.z = 0.016;
  g.add(print);

  scene.add(freezeStatic(g));
}

function addWhiteboard(scene, { width, height, position, rotationY, texture, aluminumMat, basaltMat, emissiveBoost = 0 }) {
  const group = new THREE.Group();
  group.position.copy(position);
  group.rotation.y = rotationY;

  const matOpts = {
    map: texture,
    roughness: 0.22,
    metalness: 0.04,
  };
  if (emissiveBoost > 0) {
    matOpts.emissiveMap = texture;
    matOpts.emissive = new THREE.Color(0xffffff);
    matOpts.emissiveIntensity = emissiveBoost;
  }

  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial(matOpts)
  );
  surface.position.z = 0.015;
  group.add(surface);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.045, height + 0.045, 0.022), basaltMat);
  frame.receiveShadow = true;
  group.add(frame);

  const tray = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 0.024, 0.075), aluminumMat);
  tray.position.set(0, -height / 2 - 0.012, 0.042);
  group.add(tray);

  const markerGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.125, 6);
  [0x202524, 0x1fd1a5, 0xc94a3f].forEach((col, i) => {
    const marker = new THREE.Mesh(markerGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
    marker.rotation.z = Math.PI / 2;
    marker.position.set(-0.22 + i * 0.16, -height / 2 + 0.008, 0.052);
    group.add(marker);
  });

  scene.add(freezeStatic(group));
  return { group, surface };
}

function buildBookshelfUnit(scene, birchMat, basaltMetalMat, stonewareMat, terracottaMat, brassMat) {
  const group = new THREE.Group();
  const zCenter = 2.12;
  const totalLen = 3.0;
  const depth = 0.36;
  const height = 2.58;
  group.position.set(ROOM.halfW - depth / 2 - 0.03, 0, zCenter);

  const uprightGeo = new THREE.BoxGeometry(depth, height, 0.032);
  [-1.5, -0.5, 0.5, 1.5].forEach((uz) => {
    const side = new THREE.Mesh(uprightGeo, birchMat);
    side.position.set(0, height / 2, uz);
    side.receiveShadow = true;
    group.add(side);
  });

  const shelfGeo = new THREE.BoxGeometry(depth, 0.028, totalLen);
  [0.12, 0.56, 1.00, 1.52, 2.02, 2.56].forEach((sy) => {
    const shelf = new THREE.Mesh(shelfGeo, birchMat);
    shelf.position.set(0, sy, 0);
    shelf.receiveShadow = true;
    group.add(shelf);
  });

  const spinePalette = [0x3b5349, 0xa65d3b, 0x252c2a, 0xd8cfc0, 0x5c727d, 0xc89b46, 0x6f5547];
  const bookShelves = [
    { y: 0.574, zStart: -1.38, count: 11, seed: 3 },
    { y: 0.574, zStart: 0.62, count: 10, seed: 7 },
    { y: 1.534, zStart: -1.35, count: 12, seed: 11 },
    { y: 1.534, zStart: -0.32, count: 8, seed: 15 },
    { y: 2.034, zStart: -0.38, count: 11, seed: 19 },
    { y: 2.034, zStart: 0.65, count: 9, seed: 23 },
  ];
  const totalBooks = bookShelves.reduce((acc, s) => acc + s.count, 0);
  const booksInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
    totalBooks
  );
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let bIdx = 0;

  bookShelves.forEach(({ y, zStart, count, seed }) => {
    let cursorZ = zStart;
    for (let i = 0; i < count; i++) {
      const thick = 0.026 + ((seed + i * 7) % 4) * 0.008;
      const bh = 0.21 + ((seed + i * 11) % 6) * 0.018;
      const bd = 0.18 + ((seed + i * 5) % 4) * 0.016;
      const tilt = i === count - 1 ? 0.14 : 0;

      dummy.position.set(-0.02, y + bh / 2, cursorZ + thick / 2 + (tilt ? 0.025 : 0));
      dummy.rotation.set(tilt, 0, 0);
      dummy.scale.set(bd, bh, thick);
      dummy.updateMatrix();
      booksInst.setMatrixAt(bIdx, dummy.matrix);
      color.setHex(spinePalette[(seed + i * 3) % spinePalette.length]);
      booksInst.setColorAt(bIdx, color);
      bIdx++;
      cursorZ += thick + 0.004;
    }
  });
  booksInst.instanceMatrix.needsUpdate = true;
  if (booksInst.instanceColor) booksInst.instanceColor.needsUpdate = true;
  group.add(booksInst);

  const hwBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.11, 0.30),
    new THREE.MeshStandardMaterial({ color: 0x262c2a, roughness: 0.7 })
  );
  hwBox.position.set(0, 0.134 + 0.055, -0.05);
  group.add(hwBox);

  const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.15, 10), basaltMetalMat);
  kettleBody.position.set(0, 1.014 + 0.075, -0.05);
  group.add(kettleBody);

  const kettleKnob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), brassMat);
  kettleKnob.position.set(0, 1.014 + 0.16, -0.05);
  group.add(kettleKnob);

  [0.14, 0.26].forEach((mz) => {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.088, 10), stonewareMat);
    mug.position.set(-0.02, 1.014 + 0.044, mz);
    group.add(mug);
  });

  addPottedPlant(group, -0.02, 1.534, 1.08, 0.55, terracottaMat);
  addPottedPlant(group, -0.02, 2.034, -0.95, 0.52, stonewareMat);

  scene.add(freezeStatic(group));
}

function buildEntranceDoor(scene, doorSlabMat, basaltMetalMat, accentMetalMat, isCyber) {
  const frameGroup = new THREE.Group();
  frameGroup.position.set(-1.15, 0, ROOM.halfL - 0.02);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.08), basaltMetalMat);
  topBar.position.set(0, 2.35, 0);
  frameGroup.add(topBar);
  [-0.53, 0.53].forEach((dx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.38, 0.08), basaltMetalMat);
    jamb.position.set(dx, 1.19, 0);
    frameGroup.add(jamb);
  });

  const sidelightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.38, 0.065), basaltMetalMat);
  sidelightFrame.position.set(-0.78, 1.19, 0);
  frameGroup.add(sidelightFrame);

  const frostedGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 2.26),
    new THREE.MeshStandardMaterial({
      color: isCyber ? 0x2a3b47 : 0xe6edf1,
      emissive: isCyber ? 0x162d38 : 0xdbe6ec,
      emissiveIntensity: 0.30,
      roughness: 0.55,
    })
  );
  frostedGlass.rotation.y = Math.PI;
  frostedGlass.position.set(-0.78, 1.19, -0.036);
  frameGroup.add(frostedGlass);

  // Cyber-only RFID Security Badge Reader & Keypad beside door
  if (isCyber) {
    const reader = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.145, 0.026), basaltMetalMat);
    reader.position.set(0.65, 1.16, -0.02);
    frameGroup.add(reader);
    const okLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.012, 0.008),
      new THREE.MeshBasicMaterial({ color: PALETTE.cyberTeal })
    );
    okLed.position.set(0.65, 1.21, -0.035);
    frameGroup.add(okLed);
  }

  scene.add(freezeStatic(frameGroup));

  const pivot = new THREE.Group();
  pivot.position.set(-1.64, 0, ROOM.halfL - 0.03);

  const doorSlab = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.30, 0.046), doorSlabMat);
  doorSlab.position.set(0.49, 1.15, 0);
  doorSlab.castShadow = true;
  doorSlab.receiveShadow = true;
  pivot.add(doorSlab);

  const handlePlate = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.06), basaltMetalMat);
  handlePlate.position.set(0.88, 1.02, 0);
  pivot.add(handlePlate);

  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.025), accentMetalMat);
  lever.position.set(0.83, 1.02, -0.052);
  pivot.add(lever);

  scene.add(pivot);
  return { pivot, hitMeshes: [doorSlab, handlePlate, lever] };
}

function buildCenterStudyTable(scene, variant, mats) {
  const isCyber = variant === 'cyber';
  const group = new THREE.Group();
  group.position.set(TABLE.centerX, 0, TABLE.centerZ);

  const halfSlabW = (TABLE.width - TABLE.spineWidth) / 2;
  const topY = TABLE.height - TABLE.thickness / 2;

  const slabGeo = new THREE.BoxGeometry(halfSlabW, TABLE.thickness, TABLE.length);
  [-1, 1].forEach((dir) => {
    const slab = new THREE.Mesh(slabGeo, mats.tableTopMat);
    slab.position.set(dir * (TABLE.spineWidth / 2 + halfSlabW / 2), topY, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);
  });

  const spineBase = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE.spineWidth, 0.025, TABLE.length - 0.04),
    mats.basaltMat
  );
  spineBase.position.set(0, TABLE.height - 0.032, 0);
  spineBase.receiveShadow = true;
  group.add(spineBase);

  const grommetGeo = new THREE.BoxGeometry(0.11, 0.008, 0.22);
  const stemGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.16, 8);
  const hoodGeo = new THREE.BoxGeometry(0.12, 0.026, 0.34);
  const glowGeo = new THREE.BoxGeometry(0.09, 0.008, 0.30);

  const deskLampHitMeshes = [];
  [-1.62, 0.0, 1.62].forEach((lz) => {
    const grommet = new THREE.Mesh(grommetGeo, mats.accentMetalMat);
    grommet.position.set(0, TABLE.height - 0.017, lz);
    group.add(grommet);

    const stem = new THREE.Mesh(stemGeo, mats.basaltMetalMat);
    stem.position.set(0, TABLE.height + 0.06, lz);
    group.add(stem);

    const hood = new THREE.Mesh(hoodGeo, isCyber ? mats.basaltMetalMat : mats.accentMetalMat);
    hood.position.set(0, TABLE.height + 0.145, lz);
    hood.castShadow = true;
    group.add(hood);
    deskLampHitMeshes.push(hood);

    const glow = new THREE.Mesh(glowGeo, mats.deskLampDiffuserMat);
    glow.position.set(0, TABLE.height + 0.13, lz);
    group.add(glow);
  });

  const legH = TABLE.height - TABLE.thickness;
  const legGeo = new THREE.BoxGeometry(0.055, legH, 0.055);
  const crossGeo = new THREE.BoxGeometry(1.12, 0.04, 0.045);
  [-2.12, 0.0, 2.12].forEach((lz) => {
    [-1, 1].forEach((dir) => {
      const leg = new THREE.Mesh(legGeo, mats.basaltMetalMat);
      leg.position.set(dir * 0.54, legH / 2, lz);
      leg.rotation.z = dir * 0.08;
      leg.castShadow = true;
      group.add(leg);
    });
    const cross = new THREE.Mesh(crossGeo, mats.basaltMetalMat);
    cross.position.set(0, legH - 0.06, lz);
    group.add(cross);
  });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.30), mats.basaltMetalMat);
  rail.position.set(0, legH - 0.06, 0);
  group.add(rail);

  const plateGeo = new THREE.PlaneGeometry(0.082, 0.042);
  createSeatConfigs(variant).forEach((cfg) => {
    const plate = new THREE.Mesh(
      plateGeo,
      new THREE.MeshStandardMaterial({
        map: isCyber
          ? createCyberDeskPlateTexture(cfg.padded, cfg.side)
          : createDeskPlateTexture(cfg.padded, cfg.side),
        roughness: 0.4,
        metalness: 0.25,
      })
    );
    plate.rotation.x = -Math.PI / 2;
    plate.rotation.z = cfg.side === 'left' ? -Math.PI / 2 : Math.PI / 2;
    plate.position.set(
      cfg.side === 'left' ? -TABLE.width / 2 + 0.065 : TABLE.width / 2 - 0.065,
      TABLE.height + 0.0015,
      cfg.z - TABLE.centerZ
    );
    group.add(plate);
  });

  const laptopTex0 = isCyber ? createCyberLaptopTexture(0) : createLaptopScreenTexture(0);
  const laptopTex1 = isCyber ? createCyberLaptopTexture(1) : createLaptopScreenTexture(1);
  const laptopTex2 = isCyber ? createCyberLaptopTexture(2) : createLaptopScreenTexture(2);
  const notebookTex = createNotebookTexture();

  const laptops = [
    addLaptop(group, -0.42, TABLE.height, -1.20, 0.16, laptopTex0, mats.basaltMetalMat, isCyber),
    addLaptop(group, -0.43, TABLE.height, 1.24, -0.12, laptopTex1, mats.basaltMetalMat, isCyber),
    addLaptop(group, 0.43, TABLE.height, -1.16, Math.PI - 0.18, laptopTex2, mats.basaltMetalMat, isCyber),
    addLaptop(group, 0.42, TABLE.height, 1.18, Math.PI + 0.14, laptopTex0, mats.basaltMetalMat, isCyber),
  ];

  const mouseGeo = new THREE.BoxGeometry(0.056, 0.022, 0.095);
  [
    [-0.45, -0.92],
    [-0.46, 1.52],
    [0.45, -1.44],
    [0.46, 0.90],
  ].forEach(([mx, mz]) => {
    const mouse = new THREE.Mesh(mouseGeo, mats.basaltMetalMat);
    mouse.position.set(mx, TABLE.height + 0.011, mz);
    group.add(mouse);
  });

  addOpenNotebook(group, -0.44, TABLE.height, -0.40, 0.08, notebookTex);
  addOpenNotebook(group, 0.44, TABLE.height, 0.42, -0.14, notebookTex);
  addClosedNotebook(group, -0.46, TABLE.height, -2.02, 0.18, isCyber ? 0x245375 : 0x3b5349);
  addClosedNotebook(group, 0.45, TABLE.height, -2.05, -0.10, isCyber ? 0x99342c : 0xa65d3b);

  const mugGeo = new THREE.CylinderGeometry(0.036, 0.033, 0.086, 10);
  [
    [-0.28, -0.18, mats.stonewareMat],
    [0.29, -0.54, mats.rightRowFeltMat],
    [0.31, 1.92, mats.stonewareMat],
  ].forEach(([mx, mz, mat]) => {
    const mug = new THREE.Mesh(mugGeo, mat);
    mug.position.set(mx, TABLE.height + 0.043, mz);
    group.add(mug);
  });

  const bottle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.033, 0.033, 0.21, 10),
    new THREE.MeshStandardMaterial({
      color: isCyber ? 0x1e6657 : 0x3b5349,
      roughness: 0.35,
      metalness: 0.45,
    })
  );
  bottle.position.set(-0.27, TABLE.height + 0.105, -2.18);
  group.add(bottle);

  scene.add(group);
  return { laptops, deskLampHitMeshes };
}

function addLaptop(parent, x, y, z, rotY, screenTex, metalMat, isCyber) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.003, 0.56),
    new THREE.MeshStandardMaterial({ color: isCyber ? 0x141a20 : 0x222726, roughness: 0.92 })
  );
  pad.position.set(0, 0.0015, 0.05);
  g.add(pad);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.011, 0.31), metalMat);
  base.position.y = 0.008;
  base.castShadow = true;
  g.add(base);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0.108, 0.012, 0);
  lidGroup.rotation.z = -0.32;

  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.20, 0.31), metalMat);
  lidBack.position.set(0, 0.10, 0);
  lidBack.castShadow = true;
  lidGroup.add(lidBack);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: 0xffffff,
    emissiveIntensity: isCyber ? 0.72 : 0.52,
    roughness: 0.25,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.288, 0.18), screenMat);
  screen.rotation.y = -Math.PI / 2;
  screen.position.set(-0.0055, 0.10, 0);
  lidGroup.add(screen);

  g.add(lidGroup);
  parent.add(g);

  return {
    lidGroup,
    screenMat,
    hitMeshes: [base, lidBack, screen],
    worldPos: new THREE.Vector3(TABLE.centerX + x, y + 0.12, TABLE.centerZ + z),
    isOpen: true,
    currentAngle: -0.32,
    targetAngle: -0.32,
  };
}

function addOpenNotebook(parent, x, y, z, rotY, pageTex) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d2 });
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.21), [
    edgeMat,
    edgeMat,
    new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.9 }),
    edgeMat,
    edgeMat,
    edgeMat,
  ]);
  book.position.y = 0.006;
  g.add(book);
  parent.add(g);
}

function addClosedNotebook(parent, x, y, z, rotY, colorHex) {
  const book = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.016, 0.22),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 })
  );
  book.position.set(x, y + 0.008, z);
  book.rotation.y = rotY;
  parent.add(book);
}

function addBookStack(parent, x, y, z, colors) {
  let curY = y;
  colors.forEach((col, i) => {
    const h = 0.026 + (i % 2) * 0.008;
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.21 - i * 0.012, h, 0.27 - i * 0.01),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 })
    );
    book.position.set(x, curY + h / 2, z);
    book.rotation.y = (i - 1) * 0.11;
    parent.add(book);
    curY += h;
  });
}

function addPottedPlant(parent, x, y, z, scale, potMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.19, 10), potMat);
  pot.position.y = 0.095;
  g.add(pot);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b6048, roughness: 0.64, side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(0.085, 6, 4);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(0.75, 0.22, 1.55);
    leaf.position.set(Math.cos(angle) * 0.085, 0.24 + (i % 2) * 0.045, Math.sin(angle) * 0.085);
    leaf.rotation.y = -angle + Math.PI / 2;
    leaf.rotation.x = -0.4;
    g.add(leaf);
  }
  parent.add(freezeStatic(g));
}

function addFloorPlanter(scene, x, z, potMat, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.44, 12), potMat);
  pot.position.y = 0.22;
  pot.castShadow = true;
  g.add(pot);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x455843, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x32553f, roughness: 0.58, side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(0.145, 6, 5);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = 0.48 + (i % 3) * 0.15;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, h, 5), stemMat);
    stem.position.set(Math.cos(a) * 0.08, 0.42 + h / 2, Math.sin(a) * 0.08);
    stem.rotation.z = -Math.cos(a) * 0.24;
    stem.rotation.x = Math.sin(a) * 0.24;
    g.add(stem);

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(0.82, 0.16, 1.35);
    leaf.position.set(Math.cos(a) * 0.20, 0.42 + h * 0.94, Math.sin(a) * 0.20);
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = -0.45;
    leaf.castShadow = true;
    g.add(leaf);
  }
  scene.add(freezeStatic(g));
}

function buildNumberedChair(cfg, variant, geo, { backMat, basaltMetalMat, cushionMat }) {
  const isCyber = variant === 'cyber';
  const group = new THREE.Group();
  group.position.set(cfg.x, 0, cfg.z);
  group.rotation.y = cfg.rotY;

  const hitMeshes = [];
  const register = (mesh) => {
    mesh.userData.chairId = cfg.id;
    hitMeshes.push(mesh);
    return mesh;
  };

  [
    [-0.19, -0.19, 0.06, 0.06],
    [0.19, -0.19, -0.06, 0.06],
    [-0.19, 0.19, 0.06, -0.06],
    [0.19, 0.19, -0.06, -0.06],
  ].forEach(([lx, lz, rz, rx]) => {
    const leg = new THREE.Mesh(geo.leg, basaltMetalMat);
    leg.position.set(lx, 0.215, lz);
    leg.rotation.set(rx, 0, rz);
    group.add(register(leg));
  });

  const seatShell = new THREE.Mesh(geo.seatShell, backMat);
  seatShell.position.y = 0.435;
  seatShell.castShadow = true;
  group.add(register(seatShell));

  const cushion = new THREE.Mesh(geo.cushion, cushionMat);
  cushion.position.y = 0.468;
  cushion.receiveShadow = true;
  group.add(register(cushion));

  [-0.14, 0.14].forEach((bx) => {
    const stay = new THREE.Mesh(geo.stay, basaltMetalMat);
    stay.position.set(bx, 0.64, -0.215);
    stay.rotation.x = -0.12;
    group.add(register(stay));
  });

  const backMain = new THREE.Mesh(geo.backMain, backMat);
  backMain.position.set(0, 0.725, -0.232);
  backMain.rotation.x = -0.10;
  backMain.castShadow = true;
  group.add(register(backMain));

  [-1, 1].forEach((dir) => {
    const wing = new THREE.Mesh(geo.backWing, backMat);
    wing.position.set(dir * 0.228, 0.725, -0.212);
    wing.rotation.y = -dir * 0.48;
    wing.rotation.x = -0.09;
    group.add(register(wing));
  });

  const normalTex = isCyber
    ? createCyberSeatBadgeTexture(cfg.padded, cfg.side, false)
    : createSeatBadgeTexture(cfg.padded, cfg.side, false);
  const highlightTex = isCyber
    ? createCyberSeatBadgeTexture(cfg.padded, cfg.side, true)
    : createSeatBadgeTexture(cfg.padded, cfg.side, true);

  const badgeFrontMat = new THREE.MeshStandardMaterial({
    map: normalTex,
    roughness: 0.42,
    metalness: 0.22,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const badge = new THREE.Mesh(geo.badge, [
    basaltMetalMat,
    basaltMetalMat,
    basaltMetalMat,
    basaltMetalMat,
    basaltMetalMat,
    badgeFrontMat,
  ]);
  badge.position.set(0, 0.728, -0.248);
  badge.rotation.x = -0.10;
  group.add(register(badge));

  const ringMat = new THREE.MeshBasicMaterial({
    color: isCyber ? PALETTE.cyberTeal : PALETTE.signalAmber,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const highlightRing = new THREE.Mesh(geo.ring, ringMat);
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.007;
  group.add(highlightRing);

  return {
    ...cfg,
    group,
    hitMeshes,
    badgeFrontMat,
    normalTex,
    highlightTex,
    ringMat,
    isHighlighted: false,
    setHighlighted(active) {
      if (this.isHighlighted === active) return;
      this.isHighlighted = active;
      this.badgeFrontMat.map = active ? this.highlightTex : this.normalTex;
      this.badgeFrontMat.emissive.setHex(
        active ? (isCyber ? 0x0a3d31 : 0x3b2606) : 0x000000
      );
      this.badgeFrontMat.emissiveIntensity = active ? 0.85 : 0;
      this.badgeFrontMat.needsUpdate = true;
      this.ringMat.opacity = active ? 0.65 : 0.0;
    },
  };
}
