import * as THREE from 'three';

/**
 * Builds an articulated stylized 3D IT-student avatar (1.76m tall, eye height ~1.65m).
 * Supports smooth walking gait, airborne jump pose, seated chair posture,
 * first-person body visibility (head hidden to avoid camera clip), and full third-person view.
 */
export function createPlayerAvatar(scene, variant = 'dev') {
  const isCyber = variant === 'cyber';
  const root = new THREE.Group();
  root.name = 'player-avatar';

  // Shared materials matching active room palette (Dev moss/amber vs Cyber graphite/teal)
  const hoodieMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x202830 : 0x2e453d,
    roughness: 0.85,
  });
  const teeMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0xcad6df : 0xece6da,
    roughness: 0.88,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x1b2026 : 0x262b2d,
    roughness: 0.86,
  });
  const sneakerMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x39444e : 0xe4dfd4,
    roughness: 0.65,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e2326, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdcb290, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x221d1a, roughness: 0.82 });
  const glassesMat = new THREE.MeshStandardMaterial({ color: 0x161918, roughness: 0.3, metalness: 0.5 });
  const badgeMat = new THREE.MeshStandardMaterial({
    color: isCyber ? 0x1fd1a5 : 0xeda934,
    emissive: isCyber ? 0x0b4a3b : 0x000000,
    roughness: 0.42,
    metalness: 0.25,
  });

  // Pelvis root moves vertically between standing (0.90m) and seated (0.52m)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.90;
  root.add(pelvis);

  // ---------------- TORSO ----------------
  const torso = new THREE.Group();
  pelvis.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.50, 0.21), hoodieMat);
  chest.position.y = 0.27;
  chest.castShadow = true;
  torso.add(chest);

  // Subtle shoulders rounding
  const shoulderGeo = new THREE.SphereGeometry(0.088, 8, 6);
  [-0.18, 0.18].forEach((sx) => {
    const sh = new THREE.Mesh(shoulderGeo, hoodieMat);
    sh.position.set(sx, 0.48, 0);
    sh.castShadow = true;
    torso.add(sh);
  });

  // Collar tee trim & folded back hood
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.095, 0.05, 10), teeMat);
  collar.position.y = 0.53;
  torso.add(collar);

  const hoodBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.08), hoodieMat);
  hoodBack.position.set(0, 0.49, 0.115);
  hoodBack.rotation.x = 0.22;
  torso.add(hoodBack);

  // Small IT Academy lanyard badge on chest (local -Z is forward!)
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.008), badgeMat);
  badge.position.set(0.075, 0.34, -0.11);
  torso.add(badge);

  // Hip block
  const hips = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.13, 0.195), pantsMat);
  hips.position.y = -0.02;
  hips.castShadow = true;
  pelvis.add(hips);

  // ---------------- HEAD (hidden in 1st-person to prevent clipping) ----------------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.08, 8), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 10), skinMat);
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.position.y = 0.155;
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Modern sculpted hair cap
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.116, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairTop.scale.set(0.96, 1.06, 1.02);
  hairTop.position.set(0, 0.172, 0.012);
  headGroup.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.11, 0.09), hairMat);
  hairBack.position.set(0, 0.15, 0.075);
  headGroup.add(hairBack);

  // Minimalist IT-dev glasses facing forward (-Z)
  const lensGeo = new THREE.BoxGeometry(0.048, 0.026, 0.008);
  [-0.038, 0.038].forEach((gx) => {
    const frame = new THREE.Mesh(lensGeo, glassesMat);
    frame.position.set(gx, 0.165, -0.106);
    headGroup.add(frame);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.007, 0.008), glassesMat);
  bridge.position.set(0, 0.168, -0.106);
  headGroup.add(bridge);

  // ---------------- ARMS ----------------
  const upperArmGeo = new THREE.CylinderGeometry(0.048, 0.044, 0.27, 8);
  const foreArmGeo = new THREE.CylinderGeometry(0.042, 0.034, 0.26, 8);
  const handGeo = new THREE.SphereGeometry(0.038, 7, 6);

  const buildArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.225, 0.48, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(upperArmGeo, hoodieMat);
    upper.position.y = -0.135;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(foreArmGeo, hoodieMat);
    fore.position.y = -0.13;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.y = -0.275;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // ---------------- LEGS ----------------
  const thighGeo = new THREE.CylinderGeometry(0.072, 0.058, 0.43, 8);
  const shinGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.42, 8);
  const shoeUpperGeo = new THREE.BoxGeometry(0.095, 0.062, 0.225);
  const shoeSoleGeo = new THREE.BoxGeometry(0.10, 0.022, 0.235);

  const buildLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.10, -0.05, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.215;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.43;
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.y = -0.21;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(shoeUpperGeo, sneakerMat);
    shoe.position.set(0, -0.41, -0.042);
    shoe.castShadow = true;
    knee.add(shoe);

    const sole = new THREE.Mesh(shoeSoleGeo, soleMat);
    sole.position.set(0, -0.445, -0.042);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  scene.add(root);

  // Animation state
  let walkCycle = 0;
  let sitBlend = 0;
  let airBlend = 0;
  let currentYaw = 0;

  return {
    root,
    headGroup,

    setVisibility({ showBody, showHead }) {
      root.visible = showBody;
      headGroup.visible = showHead;
    },

    update({ dt, position, yaw, headYawOffset = 0, headPitch = 0, speed = 0, isGrounded = true, isSeated = false, seatChair = null }) {
      const k = 1 - Math.exp(-12 * dt);

      // Smoothly blend pose states
      sitBlend = THREE.MathUtils.lerp(sitBlend, isSeated ? 1 : 0, k);
      airBlend = THREE.MathUtils.lerp(airBlend, !isSeated && !isGrounded ? 1 : 0, k);

      if (isSeated && seatChair) {
        // Position avatar centered cleanly on the chair cushion facing the table/monitor
        root.position.set(seatChair.x, 0, seatChair.z);
        // Chair local +Z faces inward toward table, whereas avatar local -Z is forward!
        const chairForwardYaw = seatChair.rotY + Math.PI;
        currentYaw = chairForwardYaw;
        root.rotation.y = chairForwardYaw;
        pelvis.position.y = THREE.MathUtils.lerp(0.90, 0.50, sitBlend);

        // Seated posture: thighs horizontal forward (+X rotates local -Y forward toward -Z!), shins vertical down
        leftLeg.hip.rotation.x = 1.48 * sitBlend;
        rightLeg.hip.rotation.x = 1.48 * sitBlend;
        leftLeg.knee.rotation.x = -1.45 * sitBlend;
        rightLeg.knee.rotation.x = -1.45 * sitBlend;

        // Arms relaxed forward toward the desk
        leftArm.shoulder.rotation.x = 0.58 * sitBlend;
        rightArm.shoulder.rotation.x = 0.58 * sitBlend;
        leftArm.shoulder.rotation.z = 0.08;
        rightArm.shoulder.rotation.z = -0.08;
        leftArm.elbow.rotation.x = 0.62 * sitBlend;
        rightArm.elbow.rotation.x = 0.62 * sitBlend;

        // Head turns naturally toward the monitor & follows seated head-look!
        let relHeadYaw = yaw - chairForwardYaw;
        relHeadYaw = ((relHeadYaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        headGroup.rotation.y = THREE.MathUtils.clamp(relHeadYaw, -1.05, 1.05);
        headGroup.rotation.x = THREE.MathUtils.clamp(headPitch, -0.45, 0.45);
        torso.rotation.x = 0.06 * sitBlend;
      } else {
        // Standing / walking / jumping
        root.position.set(position.x, position.y, position.z);
        currentYaw = yaw;
        root.rotation.y = currentYaw;

        const moveRatio = THREE.MathUtils.clamp(speed / 2.65, 0, 1.35);
        if (moveRatio > 0.06 && isGrounded) {
          walkCycle += dt * 9.2 * Math.max(0.7, moveRatio);
        } else {
          // Decay stride gently toward neutral
          walkCycle = THREE.MathUtils.lerp(walkCycle, Math.round(walkCycle / Math.PI) * Math.PI, 1 - Math.exp(-8 * dt));
        }

        const swing = Math.sin(walkCycle) * 0.58 * Math.min(moveRatio, 1.1) * (1 - airBlend);
        const strideBob = Math.abs(Math.sin(walkCycle)) * 0.025 * Math.min(moveRatio, 1.0) * (1 - airBlend);

        pelvis.position.y = 0.90 + strideBob - airBlend * 0.04;
        torso.rotation.x = 0.04 * moveRatio + airBlend * 0.08;

        // Legs: bipedal stride + jump knee tuck
        const tuckL = airBlend * 0.42;
        const tuckR = airBlend * 0.24;
        leftLeg.hip.rotation.x = swing + tuckL;
        rightLeg.hip.rotation.x = -swing + tuckR;
        leftLeg.knee.rotation.x = -Math.max(0, -swing) * 0.85 - airBlend * 0.65;
        rightLeg.knee.rotation.x = -Math.max(0, swing) * 0.85 - airBlend * 0.45;

        // Arms: opposite-phase walk swing + subtle balance lift in air
        leftArm.shoulder.rotation.x = -swing * 0.72 + airBlend * 0.35;
        rightArm.shoulder.rotation.x = swing * 0.72 + airBlend * 0.35;
        leftArm.shoulder.rotation.z = 0.06 + airBlend * 0.22;
        rightArm.shoulder.rotation.z = -0.06 - airBlend * 0.22;
        leftArm.elbow.rotation.x = Math.max(0.12, -swing * 0.35) + airBlend * 0.42;
        rightArm.elbow.rotation.x = Math.max(0.12, swing * 0.35) + airBlend * 0.42;

        // Head tracks pitch smoothly
        headGroup.rotation.y = headYawOffset;
        headGroup.rotation.x = THREE.MathUtils.clamp(headPitch * 0.75, -0.5, 0.5);
      }
    },
  };
}
