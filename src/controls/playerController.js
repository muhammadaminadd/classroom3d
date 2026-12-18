import * as THREE from 'three';
import { ROOM, PLAYER, MONITOR, SPAWN } from '../scene/constants.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function shortestAngleDiff(from, to) {
  let diff = ((to - from + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function computeYawPitch(fromPos, targetPos) {
  const dx = targetPos.x - fromPos.x;
  const dy = targetPos.y - fromPos.y;
  const dz = targetPos.z - fromPos.z;
  const horiz = Math.hypot(dx, dz) || 0.0001;
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: clamp(Math.atan2(dy, horiz), -1.32, 1.32),
  };
}

const JUMP_VELOCITY = 4.35;
const GRAVITY = 13.5;

export class PlayerController {
  constructor({
    camera,
    domElement,
    chairs,
    interactiveChairMeshes,
    interactables,
    interactiveObjectMeshes,
    colliders,
    avatar,
    roomActions,
    callbacks,
  }) {
    this.camera = camera;
    this.domElement = domElement;
    this.chairs = chairs;
    this.interactiveChairMeshes = interactiveChairMeshes;
    this.interactables = interactables || [];
    this.interactiveObjectMeshes = interactiveObjectMeshes || [];
    this.allPickMeshes = [...this.interactiveChairMeshes, ...this.interactiveObjectMeshes];
    this.colliders = colliders;
    this.avatar = avatar;
    this.roomActions = roomActions || {};
    this.callbacks = callbacks || {};

    this.camera.rotation.order = 'YXZ';

    // Mode: 'walking' | 'seated' | 'focus'
    this.mode = 'walking';
    this.cameraView = 'first'; // 'first' | 'third'
    this.previousModeBeforeFocus = 'walking';
    this.currentChair = null;
    this.targetedChair = null;
    this.targetedInteractable = null;
    this.isPointerLocked = false;

    // Standing position (feet floor X, Z; vertical jump offset Y)
    this.position = new THREE.Vector3(SPAWN.position.x, 0, SPAWN.position.z);
    const initialAngles = computeYawPitch(SPAWN.position, SPAWN.lookAt);
    this.yaw = initialAngles.yaw;
    this.pitch = initialAngles.pitch;

    // Jump & landing physics
    this.jumpY = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.jumpBufferTimer = 0;
    this.landingDip = 0;

    // Seated head-look
    this.seatBaseYaw = 0;
    this.seatBasePitch = 0;
    this.headYaw = 0;
    this.headPitch = 0;

    // Saved standing spot before focus
    this.savedStandPos = new THREE.Vector3(SPAWN.position.x, PLAYER.standEyeY, SPAWN.position.z);
    this.savedStandYaw = this.yaw;
    this.savedStandPitch = this.pitch;

    // Movement & animation
    this.velocity = new THREE.Vector3();
    this.actualHorizSpeed = 0;
    this.bobTimer = 0;
    this.keys = new Set();
    this.transition = null;

    // Pointer & raycast throttle
    this.pointerDown = false;
    this.pointerMoved = 0;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.hasMouseMoved = false;
    this.detectTimer = 0;
    this.dirtyShadowFrames = 2;

    // Reusable scratch vectors (zero per-frame allocations!)
    this.raycaster = new THREE.Raycaster();
    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._moveDir = new THREE.Vector3();
    this._camTarget = new THREE.Vector3();
    this._avatarPos = new THREE.Vector3();

    this.applyCameraImmediate();
    this.updateAvatarVisibility();
    this.bindEvents();
  }

  isTypingInInput() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (this.isTypingInInput()) return;

      const code = e.code;
      this.keys.add(code);

      if (code === 'Space') {
        if (this.mode === 'walking' && !this.transition) {
          e.preventDefault();
          this.jumpBufferTimer = 0.11;
        }
      } else if (code === 'KeyE') {
        e.preventDefault();
        this.triggerPrimaryInteract();
      } else if (code === 'KeyF') {
        e.preventDefault();
        this.toggleFocus();
      } else if (code === 'KeyV') {
        e.preventDefault();
        this.toggleCameraView();
      } else if (code === 'KeyL') {
        e.preventDefault();
        const isOn = this.roomActions.toggleCeilingLights?.();
        this.callbacks.onActionToast?.(
          isOn ? 'Shift chiroqlari yoqildi' : 'Shift chiroqlari o‘chirildi (Kino rejimi)'
        );
        this.callbacks.onRoomStateChange?.();
      } else if (code === 'KeyB') {
        e.preventDefault();
        const isDown = this.roomActions.toggleBlinds?.();
        this.callbacks.onActionToast?.(
          isDown ? 'Deraza jaluzilari tushirildi' : 'Deraza jaluzilari ko‘tarildi'
        );
        this.callbacks.onRoomStateChange?.();
      } else if (code === 'Escape') {
        if (this.mode === 'focus') {
          this.exitFocus();
        }
      } else if (code === 'BracketLeft') {
        if (this.mode === 'seated' && this.currentChair) {
          const prev = this.currentChair.id === 1 ? 12 : this.currentChair.id - 1;
          this.sitInChair(prev);
        }
      } else if (code === 'BracketRight') {
        if (this.mode === 'seated' && this.currentChair) {
          const next = this.currentChair.id === 12 ? 1 : this.currentChair.id + 1;
          this.sitInChair(next);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerDown = false;
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
      this.callbacks.onPointerLockChange?.(this.isPointerLocked);
    });

    document.addEventListener('mousemove', (e) => {
      if (this.isPointerLocked) {
        this.applyLookDelta(e.movementX, e.movementY, 0.0021);
        return;
      }

      const rect = this.domElement.getBoundingClientRect();
      this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.hasMouseMoved = true;

      if (this.pointerDown && !this.transition && this.mode !== 'focus') {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.pointerMoved += Math.hypot(dx, dy);
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.applyLookDelta(dx, dy, 0.0032);
      }
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (this.mode === 'focus') return;
      this.pointerDown = true;
      this.pointerMoved = 0;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.pointerDown) return;
      this.pointerDown = false;

      if (e.button !== 0 || this.mode === 'focus') return;
      if (this.pointerMoved > 6) return;

      const ndcX = this.isPointerLocked ? 0 : this.mouseNdc.x;
      const ndcY = this.isPointerLocked ? 0 : this.mouseNdc.y;
      const picked = this.pickTargetUnderPointer(ndcX, ndcY, 8.5);

      if (picked?.kind === 'interactable') {
        this.activateInteractable(picked.item);
        return;
      }

      if (picked?.kind === 'chair') {
        if (this.mode === 'seated' && this.currentChair?.id === picked.item.id) return;
        this.sitInChair(picked.item.id);
        return;
      }

      // Clicking empty room while standing requests Pointer Lock
      if (this.mode === 'walking' && !this.isPointerLocked && e.target === this.domElement) {
        try {
          this.domElement.requestPointerLock?.();
        } catch {
          // drag-to-look remains available
        }
      }
    });
  }

  triggerPrimaryInteract() {
    if (this.mode === 'focus') {
      this.exitFocus();
      return;
    }
    if (this.mode === 'seated') {
      this.standUp();
      return;
    }
    if (this.targetedInteractable) {
      this.activateInteractable(this.targetedInteractable);
      return;
    }
    if (this.targetedChair) {
      this.sitInChair(this.targetedChair.id);
    }
  }

  activateInteractable(item) {
    if (!item) return;
    const res = item.toggle?.();

    let toast = '';
    if (item.type === 'lights') {
      toast = res ? 'Shift chiroqlari yoqildi' : 'Shift chiroqlari o‘chirildi (Kino rejimi)';
    } else if (item.type === 'blinds') {
      toast = res ? 'Deraza jaluzilari tushirildi' : 'Deraza jaluzilari ko‘tarildi';
    } else if (item.type === 'door') {
      toast = res ? 'Kirish eshigi ochildi' : 'Kirish eshigi yopildi';
    } else if (item.type === 'laptop') {
      toast = res ? `${item.badge}: ochildi` : `${item.badge}: yopildi`;
    } else if (item.type === 'desk-lamps') {
      toast = res ? 'Stol lampalari yoqildi' : 'Stol lampalari o‘chirildi';
    } else if (item.type === 'whiteboard') {
      toast = `Doska almashtirildi: ${res}`;
    }

    if (toast) this.callbacks.onActionToast?.(toast);
    this.callbacks.onRoomStateChange?.();
    this.emitCurrentPrompt();
  }

  toggleCameraView() {
    if (this.mode === 'focus') return;
    this.cameraView = this.cameraView === 'first' ? 'third' : 'first';
    this.updateAvatarVisibility();
    this.callbacks.onCameraViewChange?.(this.cameraView);
    this.callbacks.onActionToast?.(
      this.cameraView === 'third' ? '3-shaxs ko‘rinishi (Personaj)' : '1-shaxs ko‘rinishi'
    );
  }

  updateAvatarVisibility() {
    if (!this.avatar) return;
    this.dirtyShadowFrames = 2;
    if (this.mode === 'focus') {
      this.avatar.setVisibility({ showBody: false, showHead: false });
    } else if (this.cameraView === 'third') {
      this.avatar.setVisibility({ showBody: true, showHead: true });
    } else {
      // First-person: show torso, arms, and legs when looking down or sitting, hide head to prevent clipping
      this.avatar.setVisibility({ showBody: true, showHead: false });
    }
  }

  applyLookDelta(dx, dy, sensitivity) {
    if (this.transition) return;
    if (this.mode === 'walking') {
      this.yaw -= dx * sensitivity;
      this.pitch = clamp(this.pitch - dy * sensitivity, -1.25, 1.25);
    } else if (this.mode === 'seated') {
      this.headYaw = clamp(this.headYaw - dx * sensitivity, -1.02, 1.02);
      this.headPitch = clamp(this.headPitch - dy * sensitivity, -0.44, 0.44);
    }
  }

  pickTargetUnderPointer(ndcX, ndcY, maxDist = PLAYER.rayInteractDist) {
    this.raycaster.setFromCamera({ x: ndcX, y: ndcY }, this.camera);
    this.raycaster.far = maxDist;
    const hits = this.raycaster.intersectObjects(this.allPickMeshes, false);
    if (hits.length === 0) return null;

    const hitObj = hits[0].object;
    if (hitObj.userData.interactableId) {
      const item = this.interactables.find((it) => it.id === hitObj.userData.interactableId);
      if (item) return { kind: 'interactable', item };
    }
    if (hitObj.userData.chairId) {
      const chair = this.chairs.find((c) => c.id === hitObj.userData.chairId);
      if (chair) return { kind: 'chair', item: chair };
    }
    return null;
  }

  startTransition(targetPos, targetYaw, targetPitch, duration, onComplete) {
    this.transition = {
      startPos: this.camera.position.clone(),
      endPos: targetPos.clone(),
      startYaw: this.camera.rotation.y,
      deltaYaw: shortestAngleDiff(this.camera.rotation.y, targetYaw),
      startPitch: this.camera.rotation.x,
      endPitch: targetPitch,
      elapsed: 0,
      duration,
      onComplete,
    };
  }

  computeSeatedCameraPos(chair, outVec) {
    if (this.cameraView === 'first') {
      return outVec.copy(chair.sitEyePos);
    }
    // Third-person framing showing seated avatar torso/chair + clear sightline to monitor
    const lookYaw = this.seatBaseYaw + this.headYaw;
    const dist = 2.05;
    const sideOffset = chair.side === 'left' ? -0.45 : 0.45;
    const x = clamp(chair.x + Math.sin(lookYaw) * dist + sideOffset, -ROOM.halfW + 0.28, ROOM.halfW - 0.28);
    const z = clamp(chair.z + Math.cos(lookYaw) * dist, -ROOM.halfL + 0.28, ROOM.halfL - 0.28);
    return outVec.set(x, 1.72, z);
  }

  sitInChair(chairId) {
    const chair = this.chairs.find((c) => c.id === chairId);
    if (!chair) return;

    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }

    this.callbacks.onFocusInteractiveChange?.(false);
    this.velocity.set(0, 0, 0);
    this.jumpY = 0;
    this.velY = 0;
    this.isGrounded = true;

    this.currentChair = chair;
    this.mode = 'seated';
    this.headYaw = 0;
    this.headPitch = 0;

    const angles = computeYawPitch(chair.sitEyePos, chair.sitLookTarget);
    this.seatBaseYaw = angles.yaw;
    this.seatBasePitch = angles.pitch;

    this.clearTargets();
    this.updateAvatarVisibility();

    const targetCamPos = this.computeSeatedCameraPos(chair, new THREE.Vector3());
    const dur = this.camera.position.distanceTo(targetCamPos) > 2.5 ? 0.78 : 0.58;
    this.startTransition(targetCamPos, angles.yaw, angles.pitch, dur, () => {
      this.yaw = angles.yaw;
      this.pitch = angles.pitch;
    });

    this.callbacks.onSeatChange?.(chair);
    this.callbacks.onModeChange?.('seated', chair);
  }

  standUp() {
    if (!this.currentChair) return;
    const chair = this.currentChair;
    this.callbacks.onFocusInteractiveChange?.(false);

    const standFeetPos = new THREE.Vector3(chair.standPos.x, 0, chair.standPos.z);
    const standEyePos = chair.standPos.clone();
    const lookAngles = computeYawPitch(
      standEyePos,
      new THREE.Vector3(0, 1.55, Math.min(chair.z - 2.4, -3.5))
    );

    this.currentChair = null;
    this.mode = 'walking';
    this.velocity.set(0, 0, 0);
    this.position.copy(standFeetPos);
    this.yaw = lookAngles.yaw;
    this.pitch = lookAngles.pitch;
    this.updateAvatarVisibility();

    const destCam = this.computeWalkingCameraPos(new THREE.Vector3());
    this.startTransition(destCam, lookAngles.yaw, lookAngles.pitch, 0.54, () => {
      this.resolveCollisions(this.position);
    });

    this.callbacks.onSeatChange?.(null);
    this.callbacks.onModeChange?.('walking', null);
  }

  computeDynamicFocusPos() {
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(vFovRad / 2);
    const tanHalfH = tanHalfV * this.camera.aspect;
    const distForHeight = MONITOR.height / 2 / (tanHalfV * 0.74);
    const distForWidth = MONITOR.width / 2 / (tanHalfH * 0.86);
    const dist = Math.max(distForHeight, distForWidth);
    return new THREE.Vector3(MONITOR.centerX, MONITOR.centerY, MONITOR.screenZ + dist);
  }

  enterFocus() {
    if (this.mode === 'focus') return;

    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }

    this.previousModeBeforeFocus = this.mode;
    if (this.mode === 'walking') {
      this.savedStandPos.copy(this.camera.position);
      this.savedStandYaw = this.yaw;
      this.savedStandPitch = this.pitch;
    }

    this.mode = 'focus';
    this.clearTargets();
    this.updateAvatarVisibility();

    const focusPos = this.computeDynamicFocusPos();
    const angles = computeYawPitch(focusPos, MONITOR.focusLookAt);
    this.startTransition(focusPos, angles.yaw, angles.pitch, 0.58, () => {
      if (this.mode === 'focus') {
        this.callbacks.onFocusInteractiveChange?.(true);
      }
    });

    this.callbacks.onModeChange?.('focus', this.currentChair);
  }

  exitFocus() {
    if (this.mode !== 'focus') return;
    this.callbacks.onFocusInteractiveChange?.(false);

    if (this.previousModeBeforeFocus === 'seated' && this.currentChair) {
      this.mode = 'seated';
      this.updateAvatarVisibility();
      const targetPos = this.computeSeatedCameraPos(this.currentChair, new THREE.Vector3());
      const targetYaw = this.seatBaseYaw + this.headYaw;
      const targetPitch = this.seatBasePitch + this.headPitch;
      this.startTransition(targetPos, targetYaw, targetPitch, 0.54);
      this.callbacks.onModeChange?.('seated', this.currentChair);
    } else {
      this.mode = 'walking';
      this.updateAvatarVisibility();
      const targetPos = this.computeWalkingCameraPos(new THREE.Vector3());
      this.startTransition(targetPos, this.savedStandYaw, this.savedStandPitch, 0.54, () => {
        this.yaw = this.savedStandYaw;
        this.pitch = this.savedStandPitch;
      });
      this.callbacks.onModeChange?.('walking', null);
    }
  }

  toggleFocus() {
    if (this.mode === 'focus') this.exitFocus();
    else this.enterFocus();
  }

  clearTargets() {
    if (this.targetedChair) this.targetedChair.setHighlighted(false);
    this.targetedChair = null;
    this.targetedInteractable = null;
    this.emitCurrentPrompt();
  }

  emitCurrentPrompt() {
    if (this.mode !== 'walking') {
      this.callbacks.onTargetPromptChange?.(null);
      return;
    }
    if (this.targetedInteractable) {
      this.callbacks.onTargetPromptChange?.({
        kind: 'interactable',
        badge: this.targetedInteractable.badge,
        text: this.targetedInteractable.getPrompt(),
        item: this.targetedInteractable,
      });
    } else if (this.targetedChair) {
      this.callbacks.onTargetPromptChange?.({
        kind: 'chair',
        badge: this.targetedChair.padded,
        text: `${this.targetedChair.rowName} · O‘tirish — [E] yoki stulga bosing`,
        item: this.targetedChair,
      });
    } else {
      this.callbacks.onTargetPromptChange?.(null);
    }
  }

  resolveCollisions(pos) {
    const r = PLAYER.radius;
    const minRoomX = -ROOM.halfW + r + 0.22;
    const maxRoomX = ROOM.halfW - r - 0.10;
    const minRoomZ = -ROOM.halfL + r + 0.10;
    const maxRoomZ = ROOM.halfL - r - 0.10;

    for (let iter = 0; iter < 3; iter++) {
      pos.x = clamp(pos.x, minRoomX, maxRoomX);
      pos.z = clamp(pos.z, minRoomZ, maxRoomZ);

      for (let i = 0; i < this.colliders.boxes.length; i++) {
        const box = this.colliders.boxes[i];
        const cx = clamp(pos.x, box.minX, box.maxX);
        const cz = clamp(pos.z, box.minZ, box.maxZ);
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const distSq = dx * dx + dz * dz;

        if (distSq < r * r) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = r - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            const dLeft = Math.abs(pos.x - box.minX);
            const dRight = Math.abs(box.maxX - pos.x);
            const dTop = Math.abs(pos.z - box.minZ);
            const dBot = Math.abs(box.maxZ - pos.z);
            const m = Math.min(dLeft, dRight, dTop, dBot);
            if (m === dLeft) pos.x = box.minX - r;
            else if (m === dRight) pos.x = box.maxX + r;
            else if (m === dTop) pos.z = box.minZ - r;
            else pos.z = box.maxZ + r;
          }
        }
      }

      for (let i = 0; i < this.colliders.circles.length; i++) {
        const c = this.colliders.circles[i];
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minDist = r + c.r;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const push = minDist - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        }
      }
    }
  }

  updateTargetDetection() {
    if (this.mode !== 'walking' || this.transition) {
      this.clearTargets();
      return;
    }

    let nextChair = null;
    let nextInteractable = null;

    // 1. Direct aim / cursor raycast
    let picked = null;
    if (this.isPointerLocked) {
      picked = this.pickTargetUnderPointer(0, 0, PLAYER.rayInteractDist);
    } else if (this.hasMouseMoved) {
      picked = this.pickTargetUnderPointer(this.mouseNdc.x, this.mouseNdc.y, 4.8);
    }

    if (picked?.kind === 'interactable') {
      nextInteractable = picked.item;
    } else if (picked?.kind === 'chair') {
      nextChair = picked.item;
    }

    // 2. Proximity fallback: check nearby wall switches/door first, then nearest chair
    if (!nextInteractable && !nextChair) {
      let bestInterDist = 1.65;
      for (let i = 0; i < this.interactables.length; i++) {
        const it = this.interactables[i];
        if (it.type === 'laptop' || it.type === 'desk-lamps') continue;
        const d = Math.hypot(this.position.x - it.position.x, this.position.z - it.position.z);
        if (d < bestInterDist) {
          bestInterDist = d;
          nextInteractable = it;
        }
      }
    }

    if (!nextInteractable && !nextChair) {
      let bestDist = PLAYER.sitProximity;
      for (let i = 0; i < this.chairs.length; i++) {
        const ch = this.chairs[i];
        const d = Math.hypot(this.position.x - ch.x, this.position.z - ch.z);
        if (d < bestDist) {
          bestDist = d;
          nextChair = ch;
        }
      }
    }

    const changed = nextChair !== this.targetedChair || nextInteractable !== this.targetedInteractable;
    if (changed) {
      if (this.targetedChair && this.targetedChair !== nextChair) {
        this.targetedChair.setHighlighted(false);
      }
      this.targetedChair = nextChair;
      this.targetedInteractable = nextInteractable;
      if (this.targetedChair) this.targetedChair.setHighlighted(true);
      this.emitCurrentPrompt();
    }
  }

  computeWalkingCameraPos(outVec) {
    const bobOffset =
      this.isGrounded && this.actualHorizSpeed > 0.15
        ? Math.sin(this.bobTimer) * PLAYER.bobAmp
        : 0;
    const eyeY = PLAYER.standEyeY + this.jumpY + bobOffset - this.landingDip;

    if (this.cameraView === 'first') {
      // Shift eye slightly forward (+0.07m) so looking straight down shows chest/feet cleanly
      return outVec.set(
        this.position.x - Math.sin(this.yaw) * 0.06,
        eyeY,
        this.position.z - Math.cos(this.yaw) * 0.06
      );
    }

    // Third-person full-body over-shoulder camera with safe room-bounds clamping
    const camDist = 2.55;
    const backX = Math.sin(this.yaw) * camDist;
    const backZ = Math.cos(this.yaw) * camDist;
    const shoulderRightX = Math.cos(this.yaw) * 0.34;
    const shoulderRightZ = -Math.sin(this.yaw) * 0.34;

    const cx = clamp(
      this.position.x + backX + shoulderRightX,
      -ROOM.halfW + 0.24,
      ROOM.halfW - 0.24
    );
    const cz = clamp(
      this.position.z + backZ + shoulderRightZ,
      -ROOM.halfL + 0.24,
      ROOM.halfL - 0.24
    );
    const cy = clamp(eyeY + 0.38 - this.pitch * 0.55, 0.80, ROOM.height - 0.24);
    return outVec.set(cx, cy, cz);
  }

  applyCameraImmediate() {
    this.computeWalkingCameraPos(this._camTarget);
    this.camera.position.copy(this._camTarget);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  /**
   * Returns true if the player avatar or position changed (used to trigger on-demand shadow refresh).
   */
  update(dt) {
    const safeDt = Math.min(dt, 0.05);
    let moved = false;
    if (this.dirtyShadowFrames > 0) {
      this.dirtyShadowFrames--;
      moved = true;
    }

    if (this.transition) {
      const tr = this.transition;
      tr.elapsed += safeDt;
      const rawT = clamp(tr.elapsed / tr.duration, 0, 1);
      const t = easeInOutCubic(rawT);

      this.camera.position.lerpVectors(tr.startPos, tr.endPos, t);
      const curYaw = tr.startYaw + tr.deltaYaw * t;
      const curPitch = THREE.MathUtils.lerp(tr.startPitch, tr.endPitch, t);
      this.camera.rotation.set(curPitch, curYaw, 0, 'YXZ');

      if (this.avatar) {
        this._avatarPos.set(this.position.x, this.jumpY, this.position.z);
        this.avatar.update({
          dt: safeDt,
          position: this._avatarPos,
          yaw: this.mode === 'seated' ? this.seatBaseYaw : this.yaw,
          headPitch: this.pitch,
          speed: 0,
          isGrounded: true,
          isSeated: this.mode === 'seated',
          seatChair: this.currentChair,
        });
      }

      if (rawT >= 1) {
        const cb = tr.onComplete;
        this.transition = null;
        cb?.();
      }
      return true;
    }

    if (this.mode === 'walking') {
      // Horizontal movement input
      let forwardInput = 0;
      let rightInput = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forwardInput += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forwardInput -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) rightInput += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) rightInput -= 1;

      this._fwd.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this._moveDir
        .set(0, 0, 0)
        .addScaledVector(this._fwd, forwardInput)
        .addScaledVector(this._right, rightInput);

      const isMoving = this._moveDir.lengthSq() > 0.001;
      const speed =
        this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
          ? PLAYER.sprintSpeed
          : PLAYER.walkSpeed;

      if (isMoving) {
        this._moveDir.normalize();
        const blend = 1 - Math.exp(-PLAYER.accel * safeDt);
        this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, this._moveDir.x * speed, blend);
        this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, this._moveDir.z * speed, blend);
      } else {
        const damp = Math.exp(-PLAYER.damping * safeDt);
        this.velocity.x *= damp;
        this.velocity.z *= damp;
      }

      const prevX = this.position.x;
      const prevZ = this.position.z;
      this.position.x += this.velocity.x * safeDt;
      this.position.z += this.velocity.z * safeDt;
      this.resolveCollisions(this.position);

      this.actualHorizSpeed =
        Math.hypot(this.position.x - prevX, this.position.z - prevZ) / Math.max(safeDt, 0.001);
      if (this.actualHorizSpeed > 0.01) moved = true;

      // Jump physics (Space) with snappy 110ms jump buffer & smooth landing dip
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer -= safeDt;
        if (this.isGrounded) {
          this.velY = JUMP_VELOCITY;
          this.isGrounded = false;
          this.jumpBufferTimer = 0;
          moved = true;
        }
      }

      if (!this.isGrounded) {
        this.velY -= GRAVITY * safeDt;
        this.jumpY += this.velY * safeDt;
        moved = true;
        if (this.jumpY <= 0) {
          this.jumpY = 0;
          this.velY = 0;
          this.isGrounded = true;
          this.landingDip = 0.075; // tactile landing absorption
        }
      }

      if (this.landingDip > 0.0005) {
        this.landingDip *= Math.exp(-16 * safeDt);
        moved = true;
      } else {
        this.landingDip = 0;
      }

      if (this.isGrounded && this.actualHorizSpeed > 0.15) {
        this.bobTimer += safeDt * PLAYER.bobFreq * Math.min(this.actualHorizSpeed / PLAYER.walkSpeed, 1.3);
      } else {
        this.bobTimer = 0;
      }

      this.computeWalkingCameraPos(this._camTarget);
      this.camera.position.copy(this._camTarget);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

      // Update 3D character avatar pose
      if (this.avatar) {
        this._avatarPos.set(this.position.x, this.jumpY, this.position.z);
        this.avatar.update({
          dt: safeDt,
          position: this._avatarPos,
          yaw: this.yaw,
          headPitch: this.pitch,
          speed: this.actualHorizSpeed,
          isGrounded: this.isGrounded,
          isSeated: false,
        });
      }

      // Throttled interaction raycast (~18 Hz) for lower CPU usage
      this.detectTimer += safeDt;
      if (this.detectTimer >= 0.055) {
        this.detectTimer = 0;
        this.updateTargetDetection();
      }
    } else if (this.mode === 'seated' && this.currentChair) {
      const turnSpeed = 1.15;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) {
        this.headYaw = clamp(this.headYaw + turnSpeed * safeDt, -1.02, 1.02);
      }
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) {
        this.headYaw = clamp(this.headYaw - turnSpeed * safeDt, -1.02, 1.02);
      }
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) {
        this.headPitch = clamp(this.headPitch + 0.75 * safeDt, -0.44, 0.44);
      }
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) {
        this.headPitch = clamp(this.headPitch - 0.75 * safeDt, -0.44, 0.44);
      }

      const lookYaw = this.seatBaseYaw + this.headYaw;
      const lookPitch = this.seatBasePitch + this.headPitch;

      this.computeSeatedCameraPos(this.currentChair, this._camTarget);
      this.camera.position.copy(this._camTarget);
      this.camera.rotation.set(lookPitch, lookYaw, 0, 'YXZ');

      if (this.avatar) {
        this._avatarPos.set(this.currentChair.x, 0, this.currentChair.z);
        this.avatar.update({
          dt: safeDt,
          position: this._avatarPos,
          yaw: lookYaw,
          headPitch: lookPitch,
          speed: 0,
          isGrounded: true,
          isSeated: true,
          seatChair: this.currentChair,
        });
      }
    }

    return moved;
  }
}
