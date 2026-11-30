const glyphs = {
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]
};

function renderPixelText(element) {
  const text = element.dataset.text;
  const rows = Array.from({ length: 7 }, () => []);
  const characters = [...text];

  characters.forEach((character, characterIndex) => {
    const glyph = glyphs[character];

    if (!glyph) {
      throw new Error(`Missing pixel glyph for "${character}"`);
    }

    glyph.forEach((row, rowIndex) => {
      rows[rowIndex].push(...[...row].map(Number));

      if (characterIndex < characters.length - 1) {
        rows[rowIndex].push(0);
      }
    });
  });

  const fragment = document.createDocumentFragment();

  rows.flat().forEach((pixel) => {
    const block = document.createElement("span");
    block.className = pixel ? "pixel is-on" : "pixel";
    block.setAttribute("aria-hidden", "true");
    fragment.appendChild(block);
  });

  element.style.setProperty("--columns", rows[0].length);
  element.replaceChildren(fragment);
}

function drawPixelDot(canvas) {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const distance = Math.hypot(x - 15.5, y - 15.5);

      if (distance <= 14.5) {
        context.fillRect(x, y, 1, 1);
      }
    }
  }
}

const screens = [...document.querySelectorAll(".screen")];
const gameplayScreen = document.querySelector("#gameplay-screen");
const gameplayCanvas = document.querySelector("#gameplay-canvas");
const context = gameplayCanvas.getContext("2d");
const playButton = document.querySelector("#play-button");
const restartButton = document.querySelector("#restart-button");
const scoreLabel = document.querySelector(".score");
const finalScoreLabel = document.querySelector(".final-score");
const scoreAnnouncer = document.querySelector("#score-announcer");
const startBestLabel = document.querySelector("#start-screen .best-score");
const finalBestLabel = document.querySelector(".final-best");
const bestIndicator = document.querySelector(".best-indicator");
const startBestAnnouncer = document.querySelector("#start-best-announcer");
const finalBestAnnouncer = document.querySelector("#final-best-announcer");
const bestAnnouncer = document.querySelector("#best-announcer");
const audioToggle = document.querySelector("#audio-toggle");
const audioToggleLabel = document.querySelector("#audio-toggle-label");
const audioWaves = document.querySelector(".sound-waves");
const audioSlash = document.querySelector("#audio-slash");

const redDotSprite = document.createElement("canvas");
redDotSprite.width = 32;
redDotSprite.height = 32;
const redDotContext = redDotSprite.getContext("2d");
redDotContext.fillStyle = "#ff2438";

for (let y = 0; y < redDotSprite.height; y += 1) {
  for (let x = 0; x < redDotSprite.width; x += 1) {
    if (Math.hypot(x - 15.5, y - 15.5) <= 14.5) {
      redDotContext.fillRect(x, y, 1, 1);
    }
  }
}

const RED_SPEED = 230;
const SPAWN_COUNT_INTERVAL = 10;
const MUSIC_TENSION_DOT_COUNT = 12;
const FIRST_SPAWN_DELAY = 1.2;
const MAX_SPAWN_DELAY = 2.8;
const MIN_SPAWN_DELAY = 0.5;
const SPAWN_DELAY_RAMP_SCORE = 200;
const PARTICLE_COUNT = 8;
const BEST_SCORE_KEY = "dots-best-score";

let enemies = [];
let particles = [];
let score = 0;
let bestScore = 0;
let runStartingBest = 0;
let edgeBag = [];
let animationFrameId = 0;
let running = false;
let lastFrameTime = 0;
let spawnTimer = 0;
let viewWidth = 0;
let viewHeight = 0;
let audioContext = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let muted = false;
let musicTimer = 0;
let musicPlaying = false;
let nextNoteTime = 0;
let musicStep = 0;
let musicTension = 0;
let droneOscillators = [];
let droneFilter = null;
let droneGain = null;
let noiseBuffer = null;

function updateAudioToggle() {
  audioToggle.dataset.muted = String(muted);
  audioToggle.setAttribute("aria-pressed", String(muted));
  audioToggle.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
  audioToggle.title = muted ? "Unmute audio" : "Mute audio";
  audioToggleLabel.textContent = muted ? "Unmute audio" : "Mute audio";
  audioWaves.toggleAttribute("hidden", muted);
  audioSlash.toggleAttribute("hidden", !muted);
}

function unlockAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return;
  }

  if (!audioContext) {
    audioContext = new AudioContextClass();
    masterGain = audioContext.createGain();
    musicGain = audioContext.createGain();
    sfxGain = audioContext.createGain();
    masterGain.gain.value = muted ? 0 : 0.72;
    musicGain.gain.value = 0;
    sfxGain.gain.value = 0.8;
    musicGain.connect(masterGain);
    sfxGain.connect(masterGain);
    masterGain.connect(audioContext.destination);
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
}

function setMuted(value) {
  muted = value;
  updateAudioToggle();

  if (audioContext && masterGain) {
    const now = audioContext.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.03);
  }

  if (muted) {
    stopMusic();
  } else if (running) {
    startMusic();
  }
}

function playTone(frequency, endFrequency, duration, volume, type = "square", startTime = null, destination = sfxGain) {
  if (!audioContext || muted || !destination) {
    return;
  }

  const start = startTime ?? audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const attack = Math.min(0.01, duration * 0.2);
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);

  if (endFrequency && endFrequency !== frequency) {
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function getNoiseBuffer() {
  if (noiseBuffer) {
    return noiseBuffer;
  }

  const length = Math.floor(audioContext.sampleRate * 0.5);
  noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const channel = noiseBuffer.getChannelData(0);

  for (let index = 0; index < length; index += 1) {
    channel[index] = Math.random() * 2 - 1;
  }

  return noiseBuffer;
}

function playNoise(duration, volume, startTime = null, destination = sfxGain, filterFrequency = 1200, filterType = "lowpass") {
  if (!audioContext || muted || !destination) {
    return;
  }

  const start = startTime ?? audioContext.currentTime;
  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  source.buffer = getNoiseBuffer();
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFrequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function startDrone() {
  if (!audioContext || droneOscillators.length > 0) {
    return;
  }

  const now = audioContext.currentTime;
  droneFilter = audioContext.createBiquadFilter();
  droneFilter.type = "lowpass";
  droneFilter.frequency.value = 260 + musicTension * 1000;
  droneGain = audioContext.createGain();
  droneGain.gain.setValueAtTime(0.0001, now);
  droneGain.gain.linearRampToValueAtTime(0.018 + musicTension * 0.02, now + 0.4);
  droneFilter.connect(droneGain);
  droneGain.connect(musicGain);

  [55, 82.41].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    oscillator.type = index === 0 ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    oscillator.connect(droneFilter);
    oscillator.start(now);
    droneOscillators.push(oscillator);
  });
}

function stopDrone() {
  if (!audioContext || !droneGain) {
    return;
  }

  const now = audioContext.currentTime;
  droneGain.gain.cancelScheduledValues(now);
  droneGain.gain.setTargetAtTime(0.0001, now, 0.07);
  droneOscillators.forEach((oscillator) => oscillator.stop(now + 0.35));
  droneOscillators = [];
  droneFilter = null;
  droneGain = null;
}

function getMusicBpm() {
  return 72 + musicTension * 60;
}

function scheduleBass(time) {
  const pattern = [55, 55, 65.41, 49];
  const note = pattern[Math.floor(musicStep / 2) % pattern.length];
  playTone(note, note, 0.24, 0.1, "triangle", time, musicGain);
}

function schedulePulse(time) {
  const pattern = [220, 196, 261.63, 174.61];
  const note = pattern[musicStep % pattern.length];
  playTone(note, note, 0.065, 0.012 + musicTension * 0.025, "square", time, musicGain);
}

function scheduleMusic() {
  if (!audioContext || !musicPlaying || muted) {
    return;
  }

  while (nextNoteTime < audioContext.currentTime + 0.12) {
    const stepDuration = 60 / getMusicBpm() / 2;

    if (musicStep % 2 === 0) {
      scheduleBass(nextNoteTime);

      if (musicTension > 0.5) {
        playNoise(0.03, 0.012 + musicTension * 0.018, nextNoteTime, musicGain, 4500, "highpass");
      }
    } else if (musicTension > 0.25) {
      schedulePulse(nextNoteTime);
    }

    nextNoteTime += stepDuration;
    musicStep += 1;
  }
}

function startMusic() {
  if (!audioContext || muted || musicPlaying) {
    return;
  }

  const now = audioContext.currentTime;
  musicPlaying = true;
  musicStep = 0;
  nextNoteTime = now + 0.05;
  musicGain.gain.cancelScheduledValues(now);
  musicGain.gain.setValueAtTime(0.0001, now);
  musicGain.gain.linearRampToValueAtTime(0.5, now + 0.25);
  startDrone();
  musicTimer = setInterval(scheduleMusic, 40);
  scheduleMusic();
}

function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
  }

  musicTimer = 0;
  musicPlaying = false;

  if (audioContext && musicGain) {
    const now = audioContext.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setTargetAtTime(0.0001, now, 0.08);
  }

  stopDrone();
}

function updateMusicTension(delta) {
  const density = Math.min(enemies.length / MUSIC_TENSION_DOT_COUNT, 1);
  const target = density;
  const blend = 1 - Math.exp(-delta * 2.4);
  musicTension += (target - musicTension) * blend;

  if (audioContext && droneFilter && droneGain) {
    const now = audioContext.currentTime;
    droneFilter.frequency.setTargetAtTime(260 + musicTension * 1000, now, 0.15);
    droneGain.gain.setTargetAtTime(0.018 + musicTension * 0.02, now, 0.15);
  }
}

function playStartSound() {
  if (!audioContext || muted) {
    return;
  }

  const now = audioContext.currentTime;
  [220, 330, 440].forEach((frequency, index) => {
    playTone(frequency, frequency, 0.09, 0.09, "square", now + index * 0.065);
  });
}

function playRedDestroySound() {
  playTone(190, 70, 0.08, 0.13, "square");
  playNoise(0.045, 0.05, null, sfxGain, 1800);
}

function playGameOverSound() {
  if (!audioContext || muted) {
    return;
  }

  const now = audioContext.currentTime;
  playTone(90, 32, 0.65, 0.28, "sine", now);
  playTone(110, 45, 0.5, 0.12, "sawtooth", now + 0.02);
  playNoise(0.4, 0.2, now, sfxGain, 420);
}

function fitPixelText(element, baseSize, maxWidth) {
  const columns = Number(element.style.getPropertyValue("--columns")) || 1;
  const pixelSize = Math.min(baseSize, maxWidth / columns);
  element.style.setProperty("--pixel-size", `${pixelSize}cqw`);
}

function loadBestScore() {
  try {
    const saved = Number.parseInt(localStorage.getItem(BEST_SCORE_KEY), 10);
    return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0;
  }
}

function saveBestScore() {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  } catch {}
}

function updateBestScoreLabels() {
  const text = `BEST SCORE: ${bestScore}`;
  startBestLabel.dataset.text = text;
  finalBestLabel.dataset.text = text;
  renderPixelText(startBestLabel);
  renderPixelText(finalBestLabel);
  fitPixelText(startBestLabel, 0.95, 90);
  fitPixelText(finalBestLabel, 0.95, 90);
  startBestAnnouncer.textContent = `Best score ${bestScore}`;
  finalBestAnnouncer.textContent = `Best score ${bestScore}`;
}

function updateBestIndicator() {
  const isRecord = score > runStartingBest;
  const isNear = !isRecord && bestScore > 0 && score >= bestScore - 3;
  bestIndicator.dataset.text = isRecord ? "NEW BEST" : `BEST: ${bestScore}`;
  bestIndicator.dataset.state = isRecord ? "record" : isNear ? "near" : "normal";
  renderPixelText(bestIndicator);
  fitPixelText(bestIndicator, 0.85, 86);
  bestAnnouncer.textContent = isRecord ? `New best score ${score}` : `Best score ${bestScore}`;
}

function updateScore() {
  scoreLabel.dataset.text = `SCORE: ${score}`;
  renderPixelText(scoreLabel);
  fitPixelText(scoreLabel, 1.55, 86);
  scoreAnnouncer.textContent = `Score ${score}`;

  if (score > bestScore) {
    bestScore = score;
    saveBestScore();
    updateBestScoreLabels();
  }

  updateBestIndicator();
}

function updateFinalScore() {
  finalScoreLabel.dataset.text = `SCORE: ${score}`;
  renderPixelText(finalScoreLabel);
  fitPixelText(finalScoreLabel, 1.05, 82);
}

function showScreen(screenId) {
  const nextScreen = document.getElementById(screenId);

  screens.forEach((screen) => {
    screen.hidden = screen !== nextScreen;
  });

  nextScreen.focus({ preventScroll: true });
}

function resizeGameCanvas() {
  const bounds = gameplayCanvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  viewWidth = bounds.width;
  viewHeight = bounds.height;
  gameplayCanvas.width = Math.max(1, Math.round(viewWidth * pixelRatio));
  gameplayCanvas.height = Math.max(1, Math.round(viewHeight * pixelRatio));
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.imageSmoothingEnabled = false;
}

function getEnemyRadius() {
  return Math.max(15, Math.min(30, viewWidth * 0.05));
}

function getNextEdge() {
  if (edgeBag.length === 0) {
    edgeBag = [0, 1, 2, 3];

    for (let index = edgeBag.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [edgeBag[index], edgeBag[swapIndex]] = [edgeBag[swapIndex], edgeBag[index]];
    }
  }

  return edgeBag.pop();
}

function getSpawnCount() {
  return 1 + Math.floor(score / SPAWN_COUNT_INTERVAL);
}

function getSpawnDelay() {
  const progress = Math.min(score / SPAWN_DELAY_RAMP_SCORE, 1);
  return MAX_SPAWN_DELAY - (MAX_SPAWN_DELAY - MIN_SPAWN_DELAY) * progress;
}

function spawnEnemy(edge = getNextEdge(), lanePosition = Math.random()) {
  const speed = RED_SPEED;
  const radius = getEnemyRadius();
  const outside = radius * 2;
  const centerX = viewWidth / 2;
  const centerY = viewHeight / 2;
  const entryPosition = 0.12 + lanePosition * 0.76;
  let x;
  let y;

  if (edge === 0) {
    x = viewWidth * entryPosition;
    y = -outside;
  } else if (edge === 1) {
    x = viewWidth + outside;
    y = viewHeight * entryPosition;
  } else if (edge === 2) {
    x = viewWidth * entryPosition;
    y = viewHeight + outside;
  } else {
    x = -outside;
    y = viewHeight * entryPosition;
  }

  const deltaX = centerX - x;
  const deltaY = centerY - y;
  const distance = Math.hypot(deltaX, deltaY);

  enemies.push({
    color: "#ff2438",
    x,
    y,
    radius,
    vx: (deltaX / distance) * speed,
    vy: (deltaY / distance) * speed,
    speed
  });
}

function spawnRedDots() {
  const count = getSpawnCount();
  const edges = Array.from({ length: count }, () => getNextEdge());

  for (let edge = 0; edge < 4; edge += 1) {
    const edgeCount = edges.filter((entry) => entry === edge).length;
    let laneIndex = 0;

    edges.forEach((entry) => {
      if (entry !== edge) {
        return;
      }

      const lanePosition = edgeCount === 1
        ? Math.random()
        : Math.max(0.04, Math.min(0.96,
            (laneIndex + 1) / (edgeCount + 1)
            + (Math.random() - 0.5) * 0.6 / (edgeCount + 1)));
      spawnEnemy(edge, lanePosition);
      laneIndex += 1;
    });
  }
}

function createBurst(x, y, color) {
  const pixelSize = Math.max(2, Math.round(viewWidth / 180));

  for (let index = 0; index < PARTICLE_COUNT; index += 1) {
    const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
    const speed = 65 + Math.random() * 55;
    const life = 0.28 + Math.random() * 0.08;

    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      size: pixelSize * (index % 2 === 0 ? 2 : 1),
      color: index % 3 === 0 ? "#ffffff" : color
    });
  }
}

function stopGame() {
  running = false;
  stopMusic();
  musicTension = 0;
  cancelAnimationFrame(animationFrameId);
  animationFrameId = 0;
  enemies = [];
  particles = [];
  context.clearRect(0, 0, viewWidth, viewHeight);
}

function startGame() {
  stopGame();
  runStartingBest = bestScore;
  edgeBag = [];
  score = 0;
  updateScore();
  showScreen("gameplay-screen");
  resizeGameCanvas();
  spawnTimer = FIRST_SPAWN_DELAY;
  lastFrameTime = performance.now();
  running = true;
  startMusic();
  playStartSound();
  animationFrameId = requestAnimationFrame(gameLoop);
}

function endGame() {
  if (!running) {
    return;
  }

  stopGame();
  updateFinalScore();
  showScreen("game-over-screen");
  playGameOverSound();
}

function updateGame(delta) {
  spawnTimer -= delta;

  if (spawnTimer <= 0) {
    spawnRedDots();
    spawnTimer = getSpawnDelay();
  }

  updateMusicTension(delta);

  const centerX = viewWidth / 2;
  const centerY = viewHeight / 2;
  const whiteRadius = viewWidth * 0.08;

  for (let index = enemies.length - 1; index >= 0; index -= 1) {
    const enemy = enemies[index];
    const previousX = enemy.x;
    const previousY = enemy.y;
    enemy.x += enemy.vx * delta;
    enemy.y += enemy.vy * delta;

    const moveX = enemy.x - previousX;
    const moveY = enemy.y - previousY;
    const moveLengthSquared = moveX * moveX + moveY * moveY;
    const projection = moveLengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((centerX - previousX) * moveX + (centerY - previousY) * moveY) / moveLengthSquared));
    const closestX = previousX + moveX * projection;
    const closestY = previousY + moveY * projection;

    if (Math.hypot(closestX - centerX, closestY - centerY) <= enemy.radius + whiteRadius) {
      endGame();
      return;
    }
  }

  for (let index = particles.length - 1; index >= 0; index -= 1) {
    const particle = particles[index];
    particle.life -= delta;
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;

    if (particle.life <= 0) {
      particles.splice(index, 1);
    }
  }
}

function drawGame() {
  context.clearRect(0, 0, viewWidth, viewHeight);

  enemies.forEach((enemy) => {
    const glowRadius = enemy.radius * 2.4;
    const glow = context.createRadialGradient(
      enemy.x,
      enemy.y,
      enemy.radius * 0.25,
      enemy.x,
      enemy.y,
      glowRadius
    );
    glow.addColorStop(0, "rgba(255, 20, 45, 0.24)");
    glow.addColorStop(1, "rgba(255, 20, 45, 0)");

    context.save();
    context.fillStyle = glow;
    context.fillRect(enemy.x - glowRadius, enemy.y - glowRadius, glowRadius * 2, glowRadius * 2);
    context.shadowColor = enemy.color;
    context.shadowBlur = enemy.radius * 0.75;
    context.drawImage(
      redDotSprite,
      Math.round(enemy.x - enemy.radius),
      Math.round(enemy.y - enemy.radius),
      enemy.radius * 2,
      enemy.radius * 2
    );
    context.restore();
  });

  particles.forEach((particle) => {
    context.save();
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.shadowColor = particle.color;
    context.shadowBlur = 7;
    context.fillRect(Math.round(particle.x), Math.round(particle.y), particle.size, particle.size);
    context.restore();
  });
}

function gameLoop(timestamp) {
  if (!running) {
    return;
  }

  const delta = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
  lastFrameTime = timestamp;
  updateGame(delta);

  if (!running) {
    return;
  }

  drawGame();
  animationFrameId = requestAnimationFrame(gameLoop);
}

function handlePointerDown(event) {
  if (!running) {
    return;
  }

  event.preventDefault();
  const bounds = gameplayCanvas.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;

  for (let index = enemies.length - 1; index >= 0; index -= 1) {
    const enemy = enemies[index];
    const hitRadius = enemy.radius * 1.8 + 12;

    if (Math.hypot(x - enemy.x, y - enemy.y) <= hitRadius) {
      enemies.splice(index, 1);
      createBurst(enemy.x, enemy.y, enemy.color);
      score += 1;
      updateScore();
      playRedDestroySound();
      drawGame();
      return;
    }
  }
}

document.querySelectorAll(".pixel-text, .pixel-label").forEach(renderPixelText);
document.querySelectorAll(".dot canvas").forEach(drawPixelDot);
bestScore = loadBestScore();
updateBestScoreLabels();
updateScore();
updateFinalScore();

playButton.addEventListener("click", () => {
  unlockAudio();
  startGame();
});
restartButton.addEventListener("click", () => {
  unlockAudio();
  startGame();
});
audioToggle.addEventListener("click", () => {
  unlockAudio();

  if (audioContext) {
    setMuted(!muted);
  }
});
gameplayCanvas.addEventListener("pointerdown", handlePointerDown, { passive: false });
document.addEventListener("pointerdown", unlockAudio, { once: true, passive: true });
document.addEventListener("keydown", unlockAudio, { once: true });
document.addEventListener("visibilitychange", () => {
  if (!audioContext) {
    return;
  }

  if (document.hidden) {
    audioContext.suspend().catch(() => {});
  } else if (!muted) {
    audioContext.resume().catch(() => {});
  }
});
updateAudioToggle();

const resizeObserver = new ResizeObserver(() => {
  if (!gameplayScreen.hidden) {
    resizeGameCanvas();
  }
});
resizeObserver.observe(document.querySelector("#game"));

showScreen("start-screen");
