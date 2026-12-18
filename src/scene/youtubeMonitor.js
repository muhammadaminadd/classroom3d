import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { MONITOR } from './constants.js';

/**
 * Extracts a clean 11-character YouTube video ID from any common YouTube URL format.
 */
export function parseYouTubeVideoId(rawInput) {
  const input = (rawInput || '').trim();
  if (!input) {
    return { ok: false, error: 'YouTube havolasini kiriting.' };
  }

  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return { ok: true, videoId: input };
  }

  let url;
  try {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    url = new URL(normalized);
  } catch {
    return { ok: false, error: 'Havola formati noto‘g‘ri.' };
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();
  let candidate = null;

  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] || null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (url.pathname === '/watch') {
      candidate = url.searchParams.get('v');
    } else {
      const parts = url.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live', 'v'].includes(parts[0]) && parts[1]) {
        candidate = parts[1];
      }
    }
  }

  if (candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate)) {
    return { ok: true, videoId: candidate };
  }

  return {
    ok: false,
    error: 'Yaroqli YouTube havolasi topilmadi (youtube.com/watch?v=... yoki youtu.be/...).',
  };
}

let ytApiPromise = null;
function loadYouTubeIframeAPI() {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve(window.YT);
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => reject(new Error('YouTube IFrame API yuklanmadi'));
      document.head.appendChild(tag);
    }

    setTimeout(() => {
      if (!(window.YT && window.YT.Player)) {
        reject(new Error('YouTube API javob bermadi'));
      }
    }, 12000);
  });

  return ytApiPromise;
}

export class YouTubeMonitor {
  constructor({ container, webglLayer, camera, variant = 'dev', onStateChange }) {
    this.container = container;
    this.webglLayer = webglLayer;
    this.camera = camera;
    this.variant = variant;
    this.onStateChange = onStateChange || (() => {});

    this.currentVideoId = MONITOR.defaultVideoId;
    this.player = null;
    this.isReady = false;
    this.isPlaying = false;
    this.isMuted = false;
    this.autoplayMutedNotice = false;
    this.pendingAutoPlay = false;
    this.watchdogTimer = null;

    // True 3D CSS3DRenderer locked at scale 1.0 (WORLD_TO_CSS = 1280 / 3.04)
    // Mathematically bolted onto the front wall plane Z = MONITOR.screenZ with true 3D perspective!
    this.cssScene = new THREE.Scene();
    this.cssCamera = new THREE.PerspectiveCamera(
      camera.fov,
      camera.aspect,
      camera.near * MONITOR.worldToCss,
      camera.far * MONITOR.worldToCss
    );

    this.cssRenderer = new CSS3DRenderer();
    this.cssRenderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.cssRenderer.domElement.style.position = 'absolute';
    this.cssRenderer.domElement.style.top = '0';
    this.cssRenderer.domElement.style.left = '0';
    this.container.appendChild(this.cssRenderer.domElement);

    // 1280x720 native-scale YouTube screen shell fixed statically to the front monitor wall
    this.shell = document.createElement('div');
    this.shell.className = 'yt-screen-shell';

    this.playerMount = document.createElement('div');
    this.playerMount.id = 'yt-player-mount';
    this.shell.appendChild(this.playerMount);

    this.fallback = document.createElement('div');
    this.fallback.className = 'yt-screen-fallback';
    const roomTag = variant === 'cyber' ? 'SOC LAB 07 · MONITOR' : 'IT LAB 04 · MONITOR';
    this.fallback.innerHTML = `<small>${roomTag}</small><span>YouTube ekran ulanmoqda…</span>`;
    this.shell.appendChild(this.fallback);

    this.cssObject = new CSS3DObject(this.shell);
    this.cssObject.position.set(
      MONITOR.centerX * MONITOR.worldToCss,
      MONITOR.centerY * MONITOR.worldToCss,
      MONITOR.screenZ * MONITOR.worldToCss
    );
    this.cssObject.rotation.set(0, 0, 0);
    this.cssObject.scale.set(1, 1, 1);
    this.cssObject.updateMatrix();
    this.cssObject.updateMatrixWorld(true);
    this.cssObject.matrixAutoUpdate = false;
    this.cssScene.add(this.cssObject);

    this.initPlayer();
  }

  setInteractive(enabled) {
    // In Focus Mode, pass clicks cleanly through WebGL directly to YouTube IFrame controls
    this.webglLayer?.classList.toggle('passthrough', Boolean(enabled));
  }

  async initPlayer() {
    try {
      const YT = await loadYouTubeIframeAPI();
      this.player = new YT.Player(this.playerMount, {
        width: String(MONITOR.iframeWidth),
        height: String(MONITOR.iframeHeight),
        videoId: this.currentVideoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => this.handleReady(),
          onStateChange: (ev) => this.handlePlayerState(ev),
          onError: (ev) => this.handlePlayerError(ev),
        },
      });
    } catch {
      this.fallback.classList.remove('is-hidden');
      this.fallback.innerHTML =
        '<small>TARMOQ XATOSI</small><span>YouTube IFrame API yuklanmadi.<br/>Internet aloqasini tekshiring.</span>';
      this.emitState({ statusText: 'OFFLAYN', error: 'YouTube API yuklanmadi.' });
    }
  }

  handleReady() {
    this.isReady = true;
    const iframe = this.player?.getIframe?.();
    if (iframe) {
      iframe.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
      );
      iframe.setAttribute('title', 'IT Lab 04 3D Monitor YouTube video');
    }

    this.fallback.classList.add('is-hidden');
    this.isMuted = Boolean(this.player.isMuted?.());
    this.emitState({ statusText: 'TAYYOR' });

    if (this.pendingAutoPlay) {
      this.pendingAutoPlay = false;
      this.autoPlayOnSit();
    }
  }

  handlePlayerState(event) {
    const YT = window.YT;
    if (!YT) return;
    const st = event.data;

    if (st === YT.PlayerState.PLAYING) {
      clearTimeout(this.watchdogTimer);
      this.isPlaying = true;
      this.isMuted = Boolean(this.player?.isMuted?.());
      this.fallback.classList.add('is-hidden');
      this.emitState({ statusText: this.isMuted ? 'OVOZ O‘CHIQ' : 'IJRODA' });
    } else if (st === YT.PlayerState.PAUSED) {
      this.isPlaying = false;
      this.emitState({ statusText: 'PAUZA' });
    } else if (st === YT.PlayerState.BUFFERING) {
      this.emitState({ statusText: 'YUKLANMOQDA' });
    } else if (st === YT.PlayerState.ENDED) {
      this.isPlaying = false;
      this.emitState({ statusText: 'TUGADI' });
    } else if (st === YT.PlayerState.CUED) {
      this.isPlaying = false;
      this.emitState({ statusText: 'TAYYOR' });
    }
  }

  handlePlayerError(event) {
    clearTimeout(this.watchdogTimer);
    this.isPlaying = false;
    const code = event.data;
    const msg =
      code === 101 || code === 150
        ? 'Bu video muallifi tomonidan embed qilish cheklangan. Boshqa havola kiriting.'
        : `YouTube ijro xatosi (kod: ${code}). Boshqa havola sinab ko‘ring.`;

    this.fallback.classList.remove('is-hidden');
    this.fallback.innerHTML = `<small>VIDEO XATOSI · ${code}</small><span>${msg}</span>`;
    this.emitState({ statusText: 'XATO', error: msg });
  }

  autoPlayOnSit() {
    if (!this.isReady || !this.player) {
      this.pendingAutoPlay = true;
      return;
    }

    const YT = window.YT;
    const curState = this.player.getPlayerState?.();
    if (YT && curState === YT.PlayerState.PLAYING) {
      return;
    }

    clearTimeout(this.watchdogTimer);
    this.autoplayMutedNotice = false;

    try {
      this.player.playVideo();
    } catch {
      // handled by watchdog fallback
    }

    this.watchdogTimer = setTimeout(() => {
      if (!this.player || !window.YT) return;
      const state = this.player.getPlayerState?.();
      if (state !== window.YT.PlayerState.PLAYING && state !== window.YT.PlayerState.BUFFERING) {
        try {
          this.player.mute();
          this.isMuted = true;
          this.autoplayMutedNotice = true;
          this.player.playVideo();
          this.emitState({
            statusText: 'OVOZ O‘CHIQ',
            feedbackOk: 'Avto-ijro ovozsiz boshlandi — «Ovoz» tugmasi bilan yoqing.',
          });
        } catch {
          // ignore
        }
      }
    }, 680);
  }

  loadVideoById(videoId) {
    this.currentVideoId = videoId;
    this.fallback.classList.add('is-hidden');
    clearTimeout(this.watchdogTimer);

    if (!this.isReady || !this.player) {
      this.pendingAutoPlay = true;
      this.emitState({ statusText: 'YUKLANMOQDA' });
      return;
    }

    try {
      this.player.loadVideoById({ videoId, startSeconds: 0 });
      this.emitState({ statusText: 'YUKLANMOQDA', feedbackOk: 'Video 3D monitorga ulandi.' });

      this.watchdogTimer = setTimeout(() => {
        if (!this.player || !window.YT) return;
        const st = this.player.getPlayerState?.();
        if (st !== window.YT.PlayerState.PLAYING && st !== window.YT.PlayerState.BUFFERING) {
          this.player.mute();
          this.isMuted = true;
          this.autoplayMutedNotice = true;
          this.player.playVideo();
          this.emitState({
            statusText: 'OVOZ O‘CHIQ',
            feedbackOk: 'Video ovozsiz ishga tushdi — «Ovoz» tugmasini bosing.',
          });
        }
      }, 950);
    } catch {
      this.emitState({ statusText: 'XATO', error: 'Videoni almashtirib bo‘lmadi.' });
    }
  }

  togglePlayPause() {
    if (!this.isReady || !this.player) return;
    const YT = window.YT;
    const state = this.player.getPlayerState?.();
    if (YT && state === YT.PlayerState.PLAYING) {
      this.player.pauseVideo();
    } else {
      this.player.playVideo();
    }
  }

  toggleMute() {
    if (!this.isReady || !this.player) return;
    if (this.player.isMuted?.()) {
      this.player.unMute();
      this.player.setVolume?.(85);
      this.isMuted = false;
      this.autoplayMutedNotice = false;
      this.emitState({ statusText: this.isPlaying ? 'IJRODA' : 'TAYYOR', feedbackOk: 'Ovoz yoqildi.' });
    } else {
      this.player.mute();
      this.isMuted = true;
      this.autoplayMutedNotice = false;
      this.emitState({ statusText: this.isPlaying ? 'OVOZ O‘CHIQ' : 'TAYYOR' });
    }
  }

  emitState(extra = {}) {
    this.onStateChange({
      isReady: this.isReady,
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      autoplayMutedNotice: this.autoplayMutedNotice,
      videoId: this.currentVideoId,
      ...extra,
    });
  }

  setSize(width, height) {
    this.cssRenderer.setSize(width, height);
  }

  render() {
    const inFront = this.camera.position.z > MONITOR.screenZ + 0.06;
    this.cssObject.visible = inFront;
    if (!inFront) {
      this.cssRenderer.render(this.cssScene, this.cssCamera);
      return;
    }

    // Exact frame-locked copy of WebGL camera matrices (zero 1-frame drift or wobble!)
    this.cssCamera.fov = this.camera.fov;
    this.cssCamera.aspect = this.camera.aspect;
    this.cssCamera.near = this.camera.near * MONITOR.worldToCss;
    this.cssCamera.far = this.camera.far * MONITOR.worldToCss;
    this.cssCamera.position.copy(this.camera.position).multiplyScalar(MONITOR.worldToCss);
    this.cssCamera.quaternion.copy(this.camera.quaternion);
    this.cssCamera.updateMatrixWorld(true);
    this.cssCamera.updateProjectionMatrix();

    this.cssRenderer.render(this.cssScene, this.cssCamera);
  }
}
