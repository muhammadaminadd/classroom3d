import { parseYouTubeVideoId } from '../scene/youtubeMonitor.js';

export function createHud({ chairs, controller, monitor, roomActions, variant = 'dev' }) {
  const isCyber = variant === 'cyber';
  const el = {
    crosshair: document.getElementById('crosshair'),
    keyLegend: document.getElementById('key-legend'),
    actionToast: document.getElementById('action-toast'),
    drawerKicker: document.getElementById('drawer-kicker'),
    seatsLegend: document.getElementById('seats-legend'),
    linkRoomDev: document.getElementById('link-room-dev'),
    linkRoomCyber: document.getElementById('link-room-cyber'),

    drawer: document.getElementById('video-drawer'),
    btnDrawerToggle: document.getElementById('btn-drawer-toggle'),
    btnCloseDrawer: document.getElementById('btn-close-drawer'),
    fabStatusDot: document.getElementById('fab-status-dot'),

    ytStatusFlap: document.getElementById('yt-status-flap'),
    urlForm: document.getElementById('yt-url-form'),
    urlInput: document.getElementById('yt-url-input'),
    feedback: document.getElementById('yt-feedback'),

    btnPlayPause: document.getElementById('btn-play-pause'),
    iconPlayPause: document.getElementById('icon-play-pause'),
    labelPlayPause: document.getElementById('label-play-pause'),

    btnMute: document.getElementById('btn-mute'),
    iconMute: document.getElementById('icon-mute'),
    labelMute: document.getElementById('label-mute'),

    btnFocus: document.getElementById('btn-focus'),
    labelFocus: document.getElementById('label-focus'),

    btnToggleLights: document.getElementById('btn-toggle-lights'),
    labelLights: document.getElementById('label-lights'),
    btnToggleBlinds: document.getElementById('btn-toggle-blinds'),
    labelBlinds: document.getElementById('label-blinds'),
    btnToggleView: document.getElementById('btn-toggle-view'),
    labelView: document.getElementById('label-view'),

    seatHalfLeft: document.querySelector('.seat-half-left'),
    seatHalfRight: document.querySelector('.seat-half-right'),

    seatPrompt: document.getElementById('seat-prompt'),
    seatPromptNum: document.getElementById('seat-prompt-num'),
    seatPromptText: document.getElementById('seat-prompt-text'),

    seatedDock: document.getElementById('seated-dock'),
    dockSeatNum: document.getElementById('dock-seat-num'),
    dockSeatRow: document.getElementById('dock-seat-row'),
    dockTip: document.getElementById('dock-tip'),
    btnPrevSeat: document.getElementById('btn-prev-seat'),
    btnNextSeat: document.getElementById('btn-next-seat'),
    btnDockPlay: document.getElementById('btn-dock-play'),
    dockPlayIcon: document.getElementById('dock-play-icon'),
    btnDockMute: document.getElementById('btn-dock-mute'),
    dockMuteIcon: document.getElementById('dock-mute-icon'),
    btnDockFocus: document.getElementById('btn-dock-focus'),
    btnStandUp: document.getElementById('btn-stand-up'),
  };

  let feedbackTimer = null;
  let toastTimer = null;
  const seatChips = new Map();

  function setFeedback(text, kind = '') {
    clearTimeout(feedbackTimer);
    el.feedback.textContent = text || '';
    el.feedback.className = `url-feedback${kind ? ` ${kind}` : ''}`;
    if (text && kind === 'ok') {
      feedbackTimer = setTimeout(() => {
        el.feedback.textContent = '';
        el.feedback.className = 'url-feedback';
      }, 4500);
    }
  }

  function showToast(msg) {
    if (!msg) return;
    clearTimeout(toastTimer);
    el.actionToast.textContent = msg;
    el.actionToast.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      el.actionToast.classList.add('hidden');
    }, 2200);
  }

  function setDrawerOpen(open) {
    el.drawer.classList.toggle('hidden', !open);
    el.btnDrawerToggle.setAttribute('aria-expanded', String(open));
  }

  function syncRoomStateButtons() {
    const lightsOn = roomActions?.isLightsOn?.() ?? true;
    const blindsDown = roomActions?.isBlindsDown?.() ?? false;
    el.btnToggleLights.classList.toggle('active', lightsOn);
    el.labelLights.textContent = lightsOn ? 'Chiroq: Yoniq' : 'Chiroq: O‘chiq';

    el.btnToggleBlinds.classList.toggle('active', blindsDown);
    el.labelBlinds.textContent = blindsDown ? 'Jaluzi: Yopiq' : 'Jaluzi: Ochiq';
  }

  el.btnDrawerToggle.addEventListener('click', () => {
    setDrawerOpen(el.drawer.classList.contains('hidden'));
  });
  el.btnCloseDrawer.addEventListener('click', () => setDrawerOpen(false));

  // Build 12 split-flap seat buttons
  chairs.forEach((ch) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'seat-chip';
    btn.textContent = ch.padded;
    btn.title = `Joy ${ch.padded} · ${ch.rowName}`;
    btn.dataset.seatId = String(ch.id);
    btn.addEventListener('click', () => controller.sitInChair(ch.id));
    if (ch.side === 'left') el.seatHalfLeft.appendChild(btn);
    else el.seatHalfRight.appendChild(btn);
    seatChips.set(ch.id, btn);
  });

  // YouTube URL swap form
  el.urlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const parsed = parseYouTubeVideoId(el.urlInput.value);
    if (!parsed.ok) {
      setFeedback(parsed.error, 'error');
      return;
    }
    setFeedback('Video yuklanmoqda…', 'ok');
    monitor.loadVideoById(parsed.videoId);
    el.urlInput.blur();
  });

  // Playback, mute & focus controls
  el.btnPlayPause.addEventListener('click', () => monitor.togglePlayPause());
  el.btnDockPlay.addEventListener('click', () => monitor.togglePlayPause());
  el.btnMute.addEventListener('click', () => monitor.toggleMute());
  el.btnDockMute.addEventListener('click', () => monitor.toggleMute());
  el.btnFocus.addEventListener('click', () => controller.toggleFocus());
  el.btnDockFocus.addEventListener('click', () => controller.toggleFocus());

  // Room action buttons inside drawer
  el.btnToggleLights.addEventListener('click', () => {
    const on = roomActions?.toggleCeilingLights?.();
    syncRoomStateButtons();
    showToast(on ? 'Shift chiroqlari yoqildi' : 'Shift chiroqlari o‘chirildi (Kino rejimi)');
  });

  el.btnToggleBlinds.addEventListener('click', () => {
    const down = roomActions?.toggleBlinds?.();
    syncRoomStateButtons();
    showToast(down ? 'Deraza jaluzilari tushirildi' : 'Deraza jaluzilari ko‘tarildi');
  });

  el.btnToggleView.addEventListener('click', () => {
    controller.toggleCameraView();
  });

  el.btnStandUp.addEventListener('click', () => {
    if (controller.mode === 'focus') controller.exitFocus();
    else controller.standUp();
  });

  el.btnPrevSeat.addEventListener('click', () => {
    const cur = controller.currentChair?.id || 1;
    controller.sitInChair(cur === 1 ? 12 : cur - 1);
  });

  el.btnNextSeat.addEventListener('click', () => {
    const cur = controller.currentChair?.id || 1;
    controller.sitInChair(cur === 12 ? 1 : cur + 1);
  });

  el.seatPrompt.addEventListener('click', () => {
    controller.triggerPrimaryInteract();
  });

  syncRoomStateButtons();

  // Apply room-variant labels & active link styling
  if (isCyber) {
    document.body.classList.add('theme-cyber');
    document.title = 'SOC Lab 07 — Kiberxavfsizlik 3D Markazi';
    if (el.drawerKicker) el.drawerKicker.textContent = 'SOC LAB BOSHQARUVI';
    if (el.seatsLegend) {
      el.seatsLegend.innerHTML =
        '<i class="swatch swatch-left"></i>Blue Team <i class="swatch swatch-right"></i>Red Team';
    }
    el.linkRoomCyber?.classList.add('is-current-room');
  } else {
    document.body.classList.remove('theme-cyber');
    document.title = 'IT Lab 04 — Full-Stack 3D O‘quv Markazi';
    el.linkRoomDev?.classList.add('is-current-room');
  }

  return {
    showToast,
    syncRoomStateButtons,

    updatePointerLock(locked) {
      el.crosshair.classList.toggle('hidden', !locked);
    },

    updateCameraView(view) {
      const isThird = view === 'third';
      el.btnToggleView.classList.toggle('active', isThird);
      el.labelView.textContent = isThird ? 'Ko‘rinish: 3-shaxs (V)' : 'Ko‘rinish: 1-shaxs (V)';
    },

    updateTargetPrompt(prompt) {
      el.crosshair.classList.toggle('targeting', Boolean(prompt));
      if (!prompt || controller.mode !== 'walking') {
        el.seatPrompt.classList.add('hidden');
        return;
      }
      el.seatPromptNum.textContent = prompt.badge;
      el.seatPromptText.innerHTML = prompt.text
        .replace(/\[E\]/g, '<kbd>E</kbd>')
        .replace(/\[L\]/g, '<kbd>L</kbd>')
        .replace(/\[B\]/g, '<kbd>B</kbd>');
      el.seatPrompt.classList.remove('hidden');
    },

    updateMode(mode, chair) {
      seatChips.forEach((btn, id) => {
        btn.classList.toggle('is-current', Boolean(chair && chair.id === id));
      });

      const inFocus = mode === 'focus';
      el.btnFocus.classList.toggle('active', inFocus);
      el.labelFocus.textContent = inFocus ? 'Fokusdan chiqish' : 'Ekranga yaqinlashish';
      el.keyLegend.classList.toggle('hidden', mode !== 'walking');

      if (mode === 'walking') {
        el.seatedDock.classList.add('hidden');
      } else if (mode === 'seated' && chair) {
        el.dockSeatNum.textContent = chair.padded;
        el.dockSeatRow.textContent = `Stul ${chair.padded} · ${chair.rowName}`;
        el.dockTip.textContent = 'Sudrab yoki strelkalar bilan qarang';
        el.btnPrevSeat.classList.remove('hidden');
        el.btnNextSeat.classList.remove('hidden');
        el.btnDockFocus.innerHTML = 'Fokus <kbd>F</kbd>';
        el.btnStandUp.innerHTML = 'Turish <kbd>E</kbd>';
        el.seatedDock.classList.remove('hidden');
        el.seatPrompt.classList.add('hidden');
      } else if (mode === 'focus') {
        el.dockSeatNum.textContent = chair ? chair.padded : 'TV';
        el.dockSeatRow.textContent = 'Ekranga yaqinlashilgan';
        el.dockTip.textContent = 'YouTube boshqaruviga bevosita bosing';
        el.btnPrevSeat.classList.add('hidden');
        el.btnNextSeat.classList.add('hidden');
        el.btnDockFocus.innerHTML = 'Chiqish <kbd>F</kbd>';
        el.btnStandUp.innerHTML = chair ? 'Joyga qaytish <kbd>E</kbd>' : 'Xonaga qaytish <kbd>E</kbd>';
        el.seatedDock.classList.remove('hidden');
        el.seatPrompt.classList.add('hidden');
      }
    },

    updateMonitorState(st) {
      if (st.statusText) {
        el.ytStatusFlap.textContent = st.statusText;
      }
      el.ytStatusFlap.classList.toggle('is-playing', Boolean(st.isPlaying));
      el.ytStatusFlap.classList.toggle('is-muted', Boolean(st.isPlaying && st.isMuted));
      el.fabStatusDot.textContent = st.isPlaying ? 'IJRODA' : 'VIDEO';

      const playGlyph = st.isPlaying ? '❚❚' : '▶';
      el.iconPlayPause.textContent = playGlyph;
      el.dockPlayIcon.textContent = playGlyph;
      el.labelPlayPause.textContent = st.isPlaying ? 'Pauza' : 'Ijro';
      el.btnPlayPause.classList.toggle('active', Boolean(st.isPlaying));
      el.btnDockPlay.classList.toggle('active', Boolean(st.isPlaying));

      const muteGlyph = st.isMuted ? '✕' : '♪';
      el.iconMute.textContent = muteGlyph;
      el.dockMuteIcon.textContent = muteGlyph;
      el.labelMute.textContent = st.isMuted ? 'Ovozni yoqish' : 'Ovoz';
      const needsUnmute = Boolean(st.autoplayMutedNotice && st.isMuted);
      el.btnMute.classList.toggle('attention', needsUnmute);
      el.btnDockMute.classList.toggle('attention', needsUnmute);

      if (st.error) setFeedback(st.error, 'error');
      else if (st.feedbackOk) setFeedback(st.feedbackOk, 'ok');
    },
  };
}
