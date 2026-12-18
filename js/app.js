let state = loadState();
const curtain = document.getElementById('transition-curtain');
let sceneTransitionTimer = null;
let curtainReleaseTimer = null;

function goToScene(id, text = 'Un momento...') {
  if (sceneTransitionTimer !== null) window.clearTimeout(sceneTransitionTimer);
  if (curtainReleaseTimer !== null) window.clearTimeout(curtainReleaseTimer);
  curtain.textContent = text;
  curtain.classList.add('active');
  sceneTransitionTimer = window.setTimeout(() => {
    sceneTransitionTimer = null;
    document.querySelectorAll('.scene').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0, 0);
    if (id !== 'scene-scrapbook') {
      document.body.classList.remove('scrapbook-reading');
    }
    updateReadingProgress();

    if (id === 'scene-game') {
      startGameLoop(() => goToScene('scene-rocket', 'Despegando al espacio...'));
    }
    if (id === 'scene-rocket') {
      startRocketFlight(() => goToScene('scene-scrapbook', 'Nuestro Primer Mes'));
    }

    curtainReleaseTimer = window.setTimeout(() => {
      curtain.classList.remove('active');
      curtainReleaseTimer = null;
    }, 300);
  }, 450);
}

document.getElementById('start-game-btn').addEventListener('click', () => {
  goToScene('scene-game', 'Nivel 1 · Castillo de los recuerdos');
});

const envelopeStage = document.getElementById('envelope-stage');
const envelopeButton = document.getElementById('open-envelope-btn');
function openEnvelope() {
  if (envelopeStage.classList.contains('is-opening')) return;
  envelopeRotationX = 0;
  envelopeRotationY = 0;
  updateEnvelopeRotation();
  envelopeStage.classList.add('is-opening');
  envelopeButton.setAttribute('aria-expanded', 'true');
  setTimeout(() => {
    envelopeStage.style.display = 'none';
    document.getElementById('scrapbook-content').classList.add('open');
    document.body.classList.add('scrapbook-reading');
    initScrollReveal();
    updateReadingProgress();
  }, 1050);
}
let envelopePointerId = null;
let envelopePointerStartX = 0;
let envelopePointerStartY = 0;
let envelopePointerX = 0;
let envelopePointerY = 0;
let envelopeRotationX = 0;
let envelopeRotationY = 0;
let envelopeWasDragged = false;
let suppressEnvelopeClick = false;

function updateEnvelopeRotation() {
  envelopeButton.style.setProperty('--envelope-rotation-x', `${envelopeRotationX}deg`);
  envelopeButton.style.setProperty('--envelope-rotation-y', `${envelopeRotationY}deg`);
}

function endEnvelopeDrag(event) {
  if (event.pointerId !== envelopePointerId) return;
  envelopePointerId = null;
  envelopeButton.classList.remove('is-dragging');
  if (envelopeWasDragged) {
    suppressEnvelopeClick = true;
    window.setTimeout(() => {
      suppressEnvelopeClick = false;
    }, 0);
  }
  envelopeWasDragged = false;
}

envelopeButton.addEventListener('pointerdown', event => {
  if (envelopeStage.classList.contains('is-opening') || envelopePointerId !== null) return;
  if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
  envelopePointerId = event.pointerId;
  envelopePointerStartX = event.clientX;
  envelopePointerStartY = event.clientY;
  envelopePointerX = event.clientX;
  envelopePointerY = event.clientY;
  envelopeWasDragged = false;
  envelopeButton.classList.add('is-dragging');
  envelopeButton.setPointerCapture(event.pointerId);
});
envelopeButton.addEventListener('pointermove', event => {
  if (event.pointerId !== envelopePointerId) return;
  const deltaX = event.clientX - envelopePointerX;
  const deltaY = event.clientY - envelopePointerY;
  envelopePointerX = event.clientX;
  envelopePointerY = event.clientY;
  if (Math.hypot(event.clientX - envelopePointerStartX, event.clientY - envelopePointerStartY) < 4) return;
  envelopeWasDragged = true;
  envelopeRotationX -= deltaY * 1.1;
  envelopeRotationY += deltaX * 1.1;
  updateEnvelopeRotation();
});
envelopeButton.addEventListener('pointerup', endEnvelopeDrag);
envelopeButton.addEventListener('pointercancel', endEnvelopeDrag);
envelopeButton.addEventListener('lostpointercapture', endEnvelopeDrag);
envelopeButton.addEventListener('click', event => {
  if (suppressEnvelopeClick) {
    event.preventDefault();
    event.stopPropagation();
    suppressEnvelopeClick = false;
    return;
  }
  openEnvelope();
});
envelopeButton.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openEnvelope();
  }
});

const musicAudio = document.getElementById('music-audio');
const musicPlayButton = document.getElementById('music-play-btn');
const musicPlayIcon = document.getElementById('music-play-icon');
const musicSeek = document.getElementById('music-seek');
const musicVolume = document.getElementById('music-volume');
const musicCurrentTime = document.getElementById('music-current-time');
const musicDuration = document.getElementById('music-duration');
const musicPlayerMessage = document.getElementById('music-player-message');
const vinylDisc = document.getElementById('vinyl-disc');
const vinylPlayer = document.getElementById('vinyl-player');
const MUSIC_START_SECONDS = 19;
let musicReady = false;
let musicLoadError = false;
let musicObjectUrl = null;

function formatMusicTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

function updateMusicTimeline() {
  const duration = Number.isFinite(musicAudio.duration) ? musicAudio.duration : 0;
  musicSeek.max = String(duration);
  musicSeek.value = String(Math.min(musicAudio.currentTime, duration));
  musicSeek.style.setProperty('--music-progress', `${duration > 0 ? musicAudio.currentTime / duration * 100 : 0}%`);
  musicCurrentTime.textContent = formatMusicTime(musicAudio.currentTime);
  musicDuration.textContent = formatMusicTime(duration);
}

function getMusicStartPosition() {
  const duration = Number.isFinite(musicAudio.duration) ? musicAudio.duration : 0;
  return duration > MUSIC_START_SECONDS ? MUSIC_START_SECONDS : 0;
}

function setMusicPlaying(isPlaying) {
  vinylDisc.classList.toggle('spinning', isPlaying);
  vinylPlayer.classList.toggle('playing', isPlaying);
  musicPlayIcon.textContent = isPlaying ? 'Ⅱ' : '▶';
  musicPlayButton.setAttribute('aria-label', `${isPlaying ? 'Pausar' : 'Reproducir'} With You`);
}

function updateMusicVolume() {
  musicAudio.volume = Number(musicVolume.value);
  musicVolume.style.setProperty('--music-progress', `${musicAudio.volume * 100}%`);
}

function seekMusicTo(seconds) {
  const target = Math.min(seconds, musicAudio.duration);
  if (!musicAudio.seeking && Math.abs(musicAudio.currentTime - target) < 0.05) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      musicAudio.removeEventListener('seeked', onSeeked);
      reject(new Error('La canción no pudo avanzar hasta el segundo indicado.'));
    }, 5000);
    const onSeeked = () => {
      clearTimeout(timeout);
      resolve();
    };
    musicAudio.addEventListener('seeked', onSeeked, { once: true });
    musicAudio.currentTime = target;
  });
}

async function loadMusicAudio() {
  try {
    const response = await fetch(musicAudio.src);
    if (!response.ok) {
      throw new Error(`El servidor respondió ${response.status}.`);
    }
    const audioBlob = await response.blob();
    musicObjectUrl = URL.createObjectURL(audioBlob);
    musicAudio.src = musicObjectUrl;
    musicAudio.load();
  } catch (error) {
    musicLoadError = true;
    musicPlayerMessage.textContent = 'No se pudo cargar la canción. Comprueba el archivo de audio en assets/audio y recarga la página.';
    console.error('No se pudo cargar la canción local.', error);
  }
}

updateMusicVolume();
musicAudio.addEventListener('loadedmetadata', () => {
  musicAudio.currentTime = getMusicStartPosition();
  musicSeek.disabled = false;
  updateMusicTimeline();
});
musicAudio.addEventListener('canplay', async () => {
  if (musicReady || musicLoadError) return;
  try {
    await seekMusicTo(getMusicStartPosition());
  } catch (error) {
    musicLoadError = true;
    musicPlayerMessage.textContent = 'No se pudo preparar la canción desde el segundo 19. Inténtalo de nuevo.';
    console.error('No se pudo posicionar la canción en el segundo 19.', error);
    return;
  }
  musicReady = true;
  musicPlayButton.disabled = false;
  musicPlayerMessage.textContent = `Tu canción está lista desde ${formatMusicTime(getMusicStartPosition())}. Pulsa reproducir.`;
});
musicAudio.addEventListener('timeupdate', updateMusicTimeline);
musicAudio.addEventListener('play', () => {
  setMusicPlaying(true);
  musicPlayerMessage.textContent = 'Disfruta vuestra canción.';
});
musicAudio.addEventListener('pause', () => {
  setMusicPlaying(false);
  if (!musicAudio.error) {
    musicPlayerMessage.textContent = musicAudio.currentTime > 0
      ? 'En pausa. Puedes continuar cuando quieras.'
      : `Tu canción está lista desde ${formatMusicTime(getMusicStartPosition())}. Pulsa reproducir.`;
  }
});
musicAudio.addEventListener('ended', () => {
  setMusicPlaying(false);
  musicPlayerMessage.textContent = 'La canción terminó. Pulsa reproducir para volver a escucharla.';
});
musicAudio.addEventListener('error', () => {
  musicLoadError = true;
  musicSeek.disabled = true;
  musicPlayerMessage.textContent = 'No se pudo cargar la canción. Comprueba el archivo de audio en assets/audio y recarga la página.';
});
musicPlayButton.addEventListener('click', async () => {
  if (musicLoadError || musicAudio.error) {
    musicPlayerMessage.textContent = 'No se pudo leer la canción. Comprueba el archivo de audio y vuelve a cargar la página.';
    return;
  }
  if (!musicReady) {
    musicPlayerMessage.textContent = 'Tu canción todavía se está preparando. Espera un momento.';
    return;
  }
  if (!musicAudio.paused) {
    musicAudio.pause();
    return;
  }
  const startPosition = getMusicStartPosition();
  if (musicAudio.ended || musicAudio.currentTime < startPosition) {
    try {
      await seekMusicTo(startPosition);
    } catch (error) {
      musicPlayerMessage.textContent = 'No se pudo iniciar la canción desde el segundo 19. Inténtalo de nuevo.';
      console.error('No se pudo buscar el inicio de la canción.', error);
      return;
    }
    updateMusicTimeline();
  }
  try {
    await musicAudio.play();
  } catch (error) {
    musicPlayerMessage.textContent = 'No se pudo iniciar el audio. Comprueba el archivo MP3 y vuelve a intentarlo.';
    console.error('No se pudo reproducir la canción local.', error);
  }
});
musicSeek.addEventListener('input', () => {
  musicAudio.currentTime = Number(musicSeek.value);
});
musicVolume.addEventListener('input', () => {
  updateMusicVolume();
});

loadMusicAudio();

const editModal = document.getElementById('edit-modal');
const openEditButton = document.getElementById('open-edit-btn');
if (openEditButton) {
  openEditButton.addEventListener('click', () => {
    document.getElementById('input-greeting').value = state.greeting;
    document.getElementById('input-letter').value = state.letter;
    editModal.classList.add('open');
  });
}
document.getElementById('close-edit-btn').addEventListener('click', () => editModal.classList.remove('open'));
document.getElementById('save-edit-btn').addEventListener('click', () => {
  state.greeting = document.getElementById('input-greeting').value.trim() || 'Meu Amorr';
  state.letter = document.getElementById('input-letter').value;
  saveState(state);
  renderScrapbook(state, saveState);
  editModal.classList.remove('open');
});

const videoModal = document.getElementById('video-modal');
const finalVideo = document.getElementById('final-video');
const videoPlayerMessage = document.getElementById('video-player-message');
const videoPlayerContainer = document.getElementById('video-player-container');
const videoModalCard = videoModal.querySelector('.video-modal-card');
const videoSoundButton = document.getElementById('play-video-sound-btn');
const finalVideoAudio = document.getElementById('final-video-audio');
const videoAudioVolume = document.getElementById('video-audio-volume');
const videoAudioVolumeWrap = document.getElementById('video-audio-volume-wrap');

function fitVideoToModal() {
  if (!finalVideo.videoWidth || !finalVideo.videoHeight) return;
  const modalStyles = getComputedStyle(videoModalCard);
  const horizontalPadding = parseFloat(modalStyles.paddingLeft) + parseFloat(modalStyles.paddingRight);
  const maxWidth = Math.max(0, videoModalCard.clientWidth - horizontalPadding);
  const maxHeight = Math.min(window.innerHeight * 0.68, 720);
  const aspectRatio = finalVideo.videoWidth / finalVideo.videoHeight;
  const width = Math.min(maxWidth, maxHeight * aspectRatio);

  videoPlayerContainer.classList.add('is-ready');
  videoPlayerContainer.style.width = `${width}px`;
  videoPlayerContainer.style.height = `${width / aspectRatio}px`;
}

function syncVideoAudioTime() {
  if (finalVideoAudio.readyState < 1 || !Number.isFinite(finalVideoAudio.duration)) return;
  const targetTime = Math.min(finalVideo.currentTime, finalVideoAudio.duration);
  if (Math.abs(finalVideoAudio.currentTime - targetTime) > 0.35) {
    finalVideoAudio.currentTime = targetTime;
  }
}

function handleVideoPlaybackError(error) {
  finalVideoAudio.pause();
  videoSoundButton.hidden = false;
  if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
    videoPlayerMessage.textContent = 'Pulsa “Reproducir con sonido” para iniciar el video.';
    return;
  }
  videoPlayerMessage.textContent = 'No se pudo iniciar el video. Inténtalo de nuevo.';
  console.error('No se pudo reproducir el video local.', error);
}

function handleVideoAudioError(error) {
  videoSoundButton.hidden = false;
  videoPlayerMessage.textContent = 'No se pudo iniciar el audio del video. Pulsa el botón para reintentarlo.';
  if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') {
    console.error('No se pudo reproducir el audio extraído del video.', error);
  }
}

function startVideoAudio() {
  finalVideoAudio.muted = false;
  finalVideoAudio.volume = Number(videoAudioVolume.value);
  syncVideoAudioTime();
  finalVideoAudio.play().catch(handleVideoAudioError);
}

function playVideoWithSound() {
  finalVideo.muted = true;
  finalVideo.volume = 0;
  startVideoAudio();
  finalVideo.play().catch(handleVideoPlaybackError);
}

finalVideo.addEventListener('loadedmetadata', () => {
  fitVideoToModal();
  finalVideo.muted = true;
  finalVideo.volume = 0;
  finalVideo.hidden = false;
  videoSoundButton.hidden = !finalVideo.paused;
  videoPlayerMessage.textContent = finalVideo.paused
    ? 'Video listo. Presiona “Reproducir con sonido”.'
    : 'Reproduciendo video con su audio.';
});
finalVideo.addEventListener('play', () => {
  videoSoundButton.hidden = true;
  videoPlayerMessage.textContent = 'Reproduciendo video con su audio.';
  if (finalVideoAudio.paused) startVideoAudio();
});
finalVideo.addEventListener('pause', () => {
  finalVideoAudio.pause();
  if (!videoModal.classList.contains('open') || finalVideo.ended || finalVideo.readyState < 2) return;
  videoSoundButton.hidden = false;
  videoPlayerMessage.textContent = 'Video en pausa. Presiona “Reproducir con sonido” para continuar.';
});
finalVideo.addEventListener('seeking', syncVideoAudioTime);
finalVideo.addEventListener('timeupdate', () => {
  if (!finalVideoAudio.paused) syncVideoAudioTime();
});
finalVideo.addEventListener('ended', () => {
  if (!videoModal.classList.contains('open')) return;
  finalVideoAudio.pause();
  if (finalVideoAudio.readyState >= 1) finalVideoAudio.currentTime = 0;
  videoSoundButton.hidden = false;
  videoPlayerMessage.textContent = 'El video terminó. Puedes volver a reproducirlo.';
});
finalVideoAudio.addEventListener('loadedmetadata', () => {
  videoAudioVolumeWrap.hidden = false;
  finalVideoAudio.volume = Number(videoAudioVolume.value);
  syncVideoAudioTime();
});
finalVideoAudio.addEventListener('error', () => {
  if (!videoModal.classList.contains('open')) return;
  videoSoundButton.hidden = false;
  videoPlayerMessage.textContent = 'No se pudo cargar el audio del video. Comprueba assets/video/video-audio.mp3.';
  console.error('No se pudo cargar la pista de audio extraída del video.', finalVideoAudio.error);
});
finalVideo.addEventListener('error', () => {
  finalVideo.hidden = true;
  finalVideoAudio.pause();
  videoSoundButton.hidden = true;
  videoPlayerMessage.textContent = 'No se pudo cargar el video. Comprueba el archivo MP4 en assets/video.';
});
videoAudioVolume.addEventListener('input', () => {
  finalVideoAudio.volume = Number(videoAudioVolume.value);
  finalVideoAudio.muted = finalVideoAudio.volume === 0;
});
document.getElementById('open-video-btn').addEventListener('click', () => {
  finalVideo.hidden = true;
  videoSoundButton.hidden = true;
  videoAudioVolumeWrap.hidden = true;
  videoPlayerContainer.classList.remove('is-ready');
  videoPlayerContainer.style.removeProperty('width');
  videoPlayerContainer.style.removeProperty('height');
  finalVideo.muted = true;
  finalVideo.volume = 0;
  finalVideoAudio.pause();
  videoPlayerMessage.textContent = 'Cargando nuestro video y su audio...';
  videoModal.classList.add('open');
  finalVideo.src = 'assets/video/WhatsApp%20Video%202026-12-18%20at%2013.10.37.mp4';
  finalVideo.load();
  finalVideoAudio.src = 'assets/video/video-audio.mp3';
  finalVideoAudio.load();
});
videoSoundButton.addEventListener('click', playVideoWithSound);
window.addEventListener('resize', fitVideoToModal);
const videoModalResizeObserver = 'ResizeObserver' in window
  ? new ResizeObserver(fitVideoToModal)
  : null;
if (videoModalResizeObserver) videoModalResizeObserver.observe(videoModalCard);
document.getElementById('close-video-btn').addEventListener('click', () => {
  finalVideo.pause();
  finalVideoAudio.pause();
  videoModal.classList.remove('open');
});

renderScrapbook(state, saveState);
initCounter();