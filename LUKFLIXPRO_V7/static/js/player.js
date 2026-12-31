/* ═══════════════════════════════════════════════════════════
   LUKFLIXPRO — кастомный видеоплеер
   ═══════════════════════════════════════════════════════════ */
(() => {
  const playerEl = document.getElementById('player');
  const video = document.getElementById('video');
  if (!playerEl || !video) return;

  const backUrl     = playerEl.dataset.back || '/';
  const storageKey  = playerEl.dataset.storageKey;
  const nextUrl     = playerEl.dataset.nextUrl || null;
  const nextTitle   = playerEl.dataset.nextTitle || '';

  // ── Элементы ──────────────────────────────────────────────
  const backdrop        = document.getElementById('playerBackdrop');
  const spinner         = document.getElementById('playerSpinner');
  const centerIcon       = document.getElementById('centerIcon');
  const seekFlashLeft   = document.getElementById('seekFlashLeft');
  const seekFlashRight  = document.getElementById('seekFlashRight');
  const tapLeft         = document.getElementById('tapLeft');
  const tapCenter       = document.getElementById('tapCenter');
  const tapRight        = document.getElementById('tapRight');
  const resumeToast     = document.getElementById('resumeToast');
  const errorScreen     = document.getElementById('playerError');
  const progressBar     = document.getElementById('progressBar');
  const progressBuffered = document.getElementById('progressBuffered');
  const progressPlayed  = document.getElementById('progressPlayed');
  const progressThumb   = document.getElementById('progressThumb');
  const progressTooltip = document.getElementById('progressTooltip');
  const progressGhostFill = document.getElementById('progressGhostFill');
  const playBtn   = document.getElementById('playBtn');
  const back10Btn = document.getElementById('backBtn10');
  const fwd10Btn  = document.getElementById('fwdBtn10');
  const muteBtn   = document.getElementById('muteBtn');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeGroup  = document.getElementById('volumeGroup');
  const curTimeEl = document.getElementById('curTime');
  const durTimeEl = document.getElementById('durTime');
  const nextEpisodeBtn    = document.getElementById('nextEpisodeBtn');
  const nextEpisodeTopBtn = document.getElementById('nextEpisodeTopBtn');
  const settingsBtn   = document.getElementById('settingsBtn');
  const settingsMenu  = document.getElementById('settingsMenu');
  const pipBtn  = document.getElementById('pipBtn');
  const fsBtn   = document.getElementById('fsBtn');
  const nextUpCard      = document.getElementById('nextUpCard');
  const nextUpCountdown = document.getElementById('nextUpCountdown');
  const nextUpBarFill   = document.getElementById('nextUpBarFill');
  const nextUpCancelBtn = document.getElementById('nextUpCancel');
  const nextUpPlayBtn   = document.getElementById('nextUpPlay');

  // ── Иконки (SVG строки) ──────────────────────────────────
  const ICONS = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>',
    back10: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>',
    fwd10: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5V1l5 5-5 5V7c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6h2c0 4.42-3.58 8-8 8s-8-3.58-8-8 3.58-8 8-8z"/></svg>',
    volHigh: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 10v4h4l5 5V5L7 10H3zm13.5 2A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    volLow: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.5 12A4.5 4.5 0 0 0 16 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM3 10v4h4l5 5V5L7 10H3z"/></svg>',
    volMute: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
    pip: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 7H9v6h10V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z"/></svg>',
    fsEnter: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
    fsExit: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
  };

  const setIcon = (el, name) => { if (el) el.innerHTML = ICONS[name]; };
  setIcon(muteBtn, 'volHigh');
  setIcon(back10Btn, 'replay');
  setIcon(fwd10Btn, 'fwd10');
  setIcon(settingsBtn, 'settings');
  setIcon(pipBtn, 'pip');
  setIcon(fsBtn, 'fsEnter');
  if (nextEpisodeBtn) setIcon(nextEpisodeBtn, 'next');

  // ── Утилиты ───────────────────────────────────────────────
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function bufferedEnd() {
    if (!video.buffered.length) return 0;
    for (let i = video.buffered.length - 1; i >= 0; i--) {
      if (video.buffered.start(i) <= video.currentTime) return video.buffered.end(i);
    }
    return video.buffered.end(video.buffered.length - 1);
  }

  // ── Отображение UI / автоскрытие ─────────────────────────
  let hideTimer = null;
  let menuOpen = false;

  function showUI(forceStay = false) {
    playerEl.classList.remove('controls-hidden');
    clearTimeout(hideTimer);
    if (forceStay || video.paused || menuOpen) return;
    hideTimer = setTimeout(() => {
      if (!video.paused && !menuOpen) playerEl.classList.add('controls-hidden');
    }, 3000);
  }

  ['mousemove', 'touchstart', 'click'].forEach(evt =>
    playerEl.addEventListener(evt, () => showUI(), { passive: true })
  );
  showUI();
  video.addEventListener('play', () => showUI());
  video.addEventListener('pause', () => showUI(true));

  // ── Play / Pause ──────────────────────────────────────────
  function flashCenterIcon(name) {
    setIcon(centerIcon, name);
    centerIcon.classList.remove('show');
    void centerIcon.offsetWidth;
    centerIcon.classList.add('show');
    clearTimeout(flashCenterIcon._t);
    flashCenterIcon._t = setTimeout(() => centerIcon.classList.remove('show'), 500);
  }

  function togglePlay() {
    if (video.paused) {
      video.play().catch(() => {});
      flashCenterIcon('play');
    } else {
      video.pause();
      flashCenterIcon('pause');
    }
  }

  playBtn.addEventListener('click', togglePlay);
  video.addEventListener('play', () => {
    setIcon(playBtn, 'pause');
    playerEl.classList.add('started');
  });
  video.addEventListener('pause', () => setIcon(playBtn, 'play'));
  setIcon(playBtn, 'play');

  // ── Перемотка ±10с ────────────────────────────────────────
  function seekBy(delta, flashEl) {
    const wasPaused = video.paused;
    video.currentTime = Math.min(Math.max(0, video.currentTime + delta), video.duration || Infinity);
    if (flashEl) {
      flashEl.classList.remove('show');
      void flashEl.offsetWidth;
      flashEl.classList.add('show');
      clearTimeout(flashEl._t);
      flashEl._t = setTimeout(() => flashEl.classList.remove('show'), 550);
    }
    if (wasPaused) showUI(true);
  }

  back10Btn.addEventListener('click', () => seekBy(-10, seekFlashLeft));
  fwd10Btn.addEventListener('click', () => seekBy(10, seekFlashRight));

  // ── Клики/тапы по видео: одиночный = play/pause, двойной = перемотка/фуллскрин ──
  function makeZoneHandler(zone) {
    let timer = null;
    return () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
        if (zone === 'left') seekBy(-10, seekFlashLeft);
        else if (zone === 'right') seekBy(10, seekFlashRight);
        else toggleFullscreen();
      } else {
        timer = setTimeout(() => {
          timer = null;
          togglePlay();
        }, 260);
      }
    };
  }

  if (tapLeft) tapLeft.addEventListener('click', makeZoneHandler('left'));
  if (tapCenter) tapCenter.addEventListener('click', makeZoneHandler('center'));
  if (tapRight) tapRight.addEventListener('click', makeZoneHandler('right'));

  // ── Громкость ─────────────────────────────────────────────
  function updateVolumeIcon() {
    if (video.muted || video.volume === 0) setIcon(muteBtn, 'volMute');
    else if (video.volume < .5) setIcon(muteBtn, 'volLow');
    else setIcon(muteBtn, 'volHigh');
  }

  const savedVolume = parseFloat(localStorage.getItem('lukflixpro_volume'));
  const savedMuted = localStorage.getItem('lukflixpro_muted') === '1';
  video.volume = isFinite(savedVolume) ? savedVolume : 1;
  video.muted = savedMuted;
  if (volumeSlider) volumeSlider.value = video.volume;
  updateVolumeIcon();

  if (volumeSlider) {
    volumeSlider.addEventListener('input', () => {
      video.volume = parseFloat(volumeSlider.value);
      video.muted = video.volume === 0;
      localStorage.setItem('lukflixpro_volume', video.volume);
      localStorage.setItem('lukflixpro_muted', video.muted ? '1' : '0');
      updateVolumeIcon();
    });
  }

  muteBtn.addEventListener('click', () => {
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) {
      video.volume = .5;
      if (volumeSlider) volumeSlider.value = .5;
    }
    localStorage.setItem('lukflixpro_muted', video.muted ? '1' : '0');
    updateVolumeIcon();
  });

  if (volumeGroup) {
    volumeGroup.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? .05 : -.05;
      video.volume = Math.min(1, Math.max(0, video.volume + delta));
      video.muted = false;
      if (volumeSlider) volumeSlider.value = video.volume;
      localStorage.setItem('lukflixpro_volume', video.volume);
      localStorage.setItem('lukflixpro_muted', '0');
      updateVolumeIcon();
    }, { passive: false });
  }

  // ── Прогресс-бар: перемотка, буфер, превью времени ───────
  let dragging = false;

  function ratioFromEvent(e) {
    const rect = progressBar.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }

  function updateProgressUI() {
    if (!video.duration) return;
    const playedPct = (video.currentTime / video.duration) * 100;
    const bufPct = (bufferedEnd() / video.duration) * 100;
    progressPlayed.style.width = playedPct + '%';
    progressThumb.style.left = playedPct + '%';
    progressBuffered.style.width = bufPct + '%';
    if (progressGhostFill) progressGhostFill.style.width = playedPct + '%';
    curTimeEl.textContent = fmtTime(video.currentTime);
  }

  function showTooltipAt(ratio) {
    if (!video.duration) return;
    const t = ratio * video.duration;
    progressTooltip.textContent = fmtTime(t);
    progressTooltip.style.left = (ratio * 100) + '%';
  }

  progressBar.addEventListener('mousemove', (e) => {
    if (dragging) return;
    showTooltipAt(ratioFromEvent(e));
  });

  function startDrag(e) {
    dragging = true;
    progressBar.classList.add('dragging');
    showUI(true);
    onDragMove(e);
  }

  function onDragMove(e) {
    if (!dragging || !video.duration) return;
    const ratio = ratioFromEvent(e);
    progressPlayed.style.width = (ratio * 100) + '%';
    progressThumb.style.left = (ratio * 100) + '%';
    showTooltipAt(ratio);
    video.currentTime = ratio * video.duration;
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    progressBar.classList.remove('dragging');
    showUI();
  }

  progressBar.addEventListener('mousedown', startDrag);
  document.addEventListener('mousemove', onDragMove);
  document.addEventListener('mouseup', endDrag);
  progressBar.addEventListener('touchstart', startDrag, { passive: true });
  document.addEventListener('touchmove', onDragMove, { passive: true });
  document.addEventListener('touchend', endDrag);

  // ── Метаданные / время / буферизация ─────────────────────
  video.addEventListener('loadedmetadata', () => {
    durTimeEl.textContent = fmtTime(video.duration);
    tryResumePosition();
  });
  video.addEventListener('timeupdate', () => {
    updateProgressUI();
    maybeSavePosition();
    maybeTriggerNextUp();
  });
  video.addEventListener('progress', updateProgressUI);
  video.addEventListener('durationchange', () => {
    durTimeEl.textContent = fmtTime(video.duration);
  });
  video.addEventListener('waiting', () => spinner.classList.add('visible'));
  video.addEventListener('playing', () => spinner.classList.remove('visible'));
  video.addEventListener('canplay', () => spinner.classList.remove('visible'));
  video.addEventListener('seeking', () => spinner.classList.add('visible'));
  video.addEventListener('seeked', () => spinner.classList.remove('visible'));
  video.addEventListener('error', () => {
    spinner.classList.remove('visible');
    if (errorScreen) errorScreen.classList.add('show');
  });

  // ── Сохранение / восстановление позиции ──────────────────
  let lastSaved = 0;

  function maybeSavePosition() {
    if (!storageKey || !video.duration) return;
    if (Math.abs(video.currentTime - lastSaved) < 5) return;
    lastSaved = video.currentTime;
    if (video.currentTime > 5 && video.currentTime < video.duration - 15) {
      localStorage.setItem(storageKey, String(video.currentTime));
    } else {
      localStorage.removeItem(storageKey);
    }
  }

  window.addEventListener('beforeunload', () => {
    if (storageKey && video.currentTime > 5 && video.duration && video.currentTime < video.duration - 15) {
      localStorage.setItem(storageKey, String(video.currentTime));
    }
  });

  function tryResumePosition() {
    if (!storageKey) return;
    const saved = parseFloat(localStorage.getItem(storageKey));
    if (isFinite(saved) && saved > 5 && saved < video.duration - 5) {
      video.currentTime = saved;
      resumeToast.innerHTML = `${ICONS.replay} Continuando de ${fmtTime(saved)}`;
      resumeToast.classList.add('show');
      setTimeout(() => resumeToast.classList.remove('show'), 3500);
    }
  }

  // ── Скорость воспроизведения ─────────────────────────────
  if (settingsBtn && settingsMenu) {
    settingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      settingsMenu.classList.toggle('open', menuOpen);
      if (menuOpen) showUI(true);
    });
    document.addEventListener('click', (e) => {
      if (menuOpen && !settingsMenu.contains(e.target) && e.target !== settingsBtn) {
        menuOpen = false;
        settingsMenu.classList.remove('open');
      }
    });
    settingsMenu.querySelectorAll('.speed-option').forEach(btn => {
      btn.addEventListener('click', () => {
        const speed = parseFloat(btn.dataset.speed);
        video.playbackRate = speed;
        settingsMenu.querySelectorAll('.speed-option').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        menuOpen = false;
        settingsMenu.classList.remove('open');
      });
    });
  }

  // ── Picture-in-Picture ────────────────────────────────────
  if (pipBtn) {
    if (!document.pictureInPictureEnabled || video.disablePictureInPicture) {
      pipBtn.hidden = true;
    } else {
      pipBtn.addEventListener('click', async () => {
        try {
          if (document.pictureInPictureElement) await document.exitPictureInPicture();
          else await video.requestPictureInPicture();
        } catch (err) { /* тихо игнорируем */ }
      });
    }
  }

  // ── Полноэкранный режим ───────────────────────────────────
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else playerEl.requestFullscreen().catch(() => {});
  }

  fsBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    setIcon(fsBtn, document.fullscreenElement ? 'fsExit' : 'fsEnter');
  });

  // ── Следующая серия ───────────────────────────────────────
  let nextUpDismissed = false;
  let nextUpShown = false;
  let nextUpInterval = null;

  function goToNext() {
    if (nextUrl) window.location.href = nextUrl;
  }

  function showNextUp() {
    if (!nextUrl || nextUpDismissed || nextUpShown || !nextUpCard) return;
    nextUpShown = true;
    nextUpCard.classList.add('show');
    showUI(true);
    let remaining = 8;
    if (nextUpCountdown) nextUpCountdown.textContent = remaining;
    if (nextUpBarFill) {
      nextUpBarFill.style.transition = 'none';
      nextUpBarFill.style.width = '100%';
      void nextUpBarFill.offsetWidth;
      nextUpBarFill.style.transition = `width ${remaining}s linear`;
      nextUpBarFill.style.width = '0%';
    }
    nextUpInterval = setInterval(() => {
      remaining -= 1;
      if (nextUpCountdown) nextUpCountdown.textContent = Math.max(remaining, 0);
      if (remaining <= 0) {
        clearInterval(nextUpInterval);
        goToNext();
      }
    }, 1000);
  }

  function hideNextUp(dismiss) {
    if (nextUpInterval) clearInterval(nextUpInterval);
    if (nextUpCard) nextUpCard.classList.remove('show');
    if (dismiss) nextUpDismissed = true;
  }

  function maybeTriggerNextUp() {
    if (!nextUrl || nextUpShown || nextUpDismissed || !video.duration) return;
    if (video.duration - video.currentTime <= 15) showNextUp();
  }

  if (nextUpCancelBtn) nextUpCancelBtn.addEventListener('click', () => hideNextUp(true));
  if (nextUpPlayBtn) nextUpPlayBtn.addEventListener('click', goToNext);
  if (nextEpisodeBtn) nextEpisodeBtn.addEventListener('click', goToNext);
  if (nextEpisodeTopBtn) nextEpisodeTopBtn.addEventListener('click', goToNext);

  video.addEventListener('ended', () => {
    if (storageKey) localStorage.removeItem(storageKey);
    if (nextUrl && !nextUpDismissed) {
      if (nextUpShown) goToNext();
      else showNextUp();
    } else {
      showUI(true);
    }
  });

  // ── Горячие клавиши ───────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    switch (e.key) {
      case ' ':
      case 'k':
      case 'K':
        e.preventDefault();
        togglePlay();
        break;
      case 'j': case 'J':
        seekBy(-10, seekFlashLeft);
        break;
      case 'l': case 'L':
        seekBy(10, seekFlashRight);
        break;
      case 'ArrowRight':
        e.preventDefault();
        seekBy(10, seekFlashRight);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        seekBy(-10, seekFlashLeft);
        break;
      case 'ArrowUp':
        e.preventDefault();
        video.volume = Math.min(1, video.volume + .05);
        video.muted = false;
        if (volumeSlider) volumeSlider.value = video.volume;
        updateVolumeIcon();
        showUI();
        break;
      case 'ArrowDown':
        e.preventDefault();
        video.volume = Math.max(0, video.volume - .05);
        if (volumeSlider) volumeSlider.value = video.volume;
        updateVolumeIcon();
        showUI();
        break;
      case 'm': case 'M':
        muteBtn.click();
        break;
      case 'f': case 'F':
        toggleFullscreen();
        break;
      case 'p': case 'P':
        if (pipBtn && !pipBtn.hidden) pipBtn.click();
        break;
      case 'n': case 'N':
        if (nextUrl) goToNext();
        break;
      case '>':
      case '.':
        video.playbackRate = Math.min(2, +(video.playbackRate + .25).toFixed(2));
        break;
      case '<':
      case ',':
        video.playbackRate = Math.max(.25, +(video.playbackRate - .25).toFixed(2));
        break;
      case 'Escape':
        if (nextUpCard && nextUpCard.classList.contains('show')) {
          hideNextUp(true);
          break;
        }
        if (!document.fullscreenElement) window.location.href = backUrl;
        break;
      default:
        if (e.key >= '0' && e.key <= '9' && video.duration) {
          video.currentTime = (parseInt(e.key, 10) / 10) * video.duration;
        }
    }
  });

  // ── Автовоспроизведение при готовности ────────────────────
  video.addEventListener('canplay', () => {
    if (video.paused) {
      video.play().catch(() => { /* автоплей может быть заблокирован браузером */ });
    }
  }, { once: true });

  video.play().catch(() => {});
})();
