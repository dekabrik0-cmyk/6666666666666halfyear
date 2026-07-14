const PHOTO_COUNT = 71;
const photoSrc = (number) => `photo_${number}_2026-07-14_15-09-12.jpg`;

const body = document.body;
const gameGate = document.querySelector('#gameGate');
const memorySite = document.querySelector('#memorySite');
const curtain = document.querySelector('#unlockCurtain');
const questCard = document.querySelector('.quest-card');
const questTitle = document.querySelector('#questTitle');
const levelNumber = document.querySelector('#levelNumber');
const progressBars = [...document.querySelectorAll('.quest-progress span')];
const stages = [...document.querySelectorAll('.quest-stage')];
const stageTitles = ['Добеги до меня', 'Запомни пары', 'Найди ответы', 'Собери момент'];
let currentStage = 0;
let transitionLocked = false;

function showStage(index) {
  currentStage = index;
  stages.forEach((stage, stageIndex) => stage.classList.toggle('is-active', stageIndex === index));
  progressBars.forEach((bar, barIndex) => {
    bar.classList.toggle('is-done', barIndex < index);
    bar.classList.toggle('is-active', barIndex === index);
  });
  questTitle.textContent = stageTitles[index];
  levelNumber.textContent = String(index + 1);
}

function completeStage(message) {
  if (transitionLocked) return;
  transitionLocked = true;
  progressBars[currentStage].classList.add('is-done');

  const flash = document.createElement('div');
  flash.className = 'level-flash';
  flash.innerHTML = `<div><strong>${message}</strong><span>уровень пройден</span></div>`;
  questCard.append(flash);

  window.setTimeout(() => {
    flash.remove();
    if (currentStage === stages.length - 1) {
      unlockSite();
      return;
    }
    showStage(currentStage + 1);
    transitionLocked = false;
    if (currentStage === 1) setupMemory();
    if (currentStage === 2) renderRiddle();
    if (currentStage === 3) setupPuzzle();
  }, 1050);
}

function unlockSite(immediate = false) {
  const openAlbum = () => {
    memorySite.classList.add('is-open');
    memorySite.setAttribute('aria-hidden', 'false');
    gameGate.classList.add('is-gone');
    body.classList.remove('is-locked');
    window.scrollTo(0, 0);
    initReveals();
  };

  if (immediate) {
    openAlbum();
    return;
  }

  curtain.querySelector('span').textContent = '4 / 4';
  curtain.classList.add('is-visible');
  window.setTimeout(openAlbum, 750);
  window.setTimeout(() => curtain.classList.remove('is-visible'), 1750);
}

// Level 1: runner
const canvas = document.querySelector('#gameCanvas');
const ctx = canvas.getContext('2d');
const startButton = document.querySelector('#startButton');
const jumpButton = document.querySelector('#jumpButton');
const gameMessage = document.querySelector('#gameMessage');
const scoreElement = document.querySelector('#score');
const canvasWrap = document.querySelector('.canvas-wrap');

let gameRunning = false;
let animationId = null;
let lastTime = 0;
let runTime = 0;
let score = 0;
let nextSpawn = 760;
let elapsedSinceSpawn = 0;
let speed = 315;
let obstacles = [];
const groundY = 252;
const dino = { x: 67, y: groundY - 58, width: 68, height: 58, velocityY: 0, grounded: true };
const clouds = [{ x: 100, y: 55, size: 1 }, { x: 410, y: 83, size: .72 }, { x: 700, y: 46, size: .9 }];

function drawCloud(cloud) {
  ctx.save();
  ctx.translate(cloud.x, cloud.y);
  ctx.scale(cloud.size, cloud.size);
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  ctx.beginPath();
  ctx.arc(0, 12, 14, 0, Math.PI * 2);
  ctx.arc(18, 4, 20, 0, Math.PI * 2);
  ctx.arc(41, 13, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDino() {
  const x = Math.round(dino.x);
  const y = Math.round(dino.y);
  const pixel = '#574b61';
  const light = '#6d5f76';
  const legPhase = Math.floor(runTime / 110) % 2;

  ctx.save();
  ctx.fillStyle = pixel;
  // A single readable pixel silhouette: tail, back, neck, head and snout.
  ctx.beginPath();
  ctx.moveTo(x, y + 30);
  ctx.lineTo(x + 17, y + 34);
  ctx.lineTo(x + 23, y + 20);
  ctx.lineTo(x + 48, y + 18);
  ctx.lineTo(x + 48, y + 5);
  ctx.lineTo(x + 67, y + 5);
  ctx.lineTo(x + 67, y + 31);
  ctx.lineTo(x + 54, y + 31);
  ctx.lineTo(x + 52, y + 45);
  ctx.lineTo(x + 25, y + 45);
  ctx.lineTo(x + 14, y + 39);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + 60, y + 16, 14, 15);
  ctx.fillStyle = light;
  ctx.fillRect(x + 29, y + 23, 15, 5);

  ctx.fillStyle = '#fff7fb';
  ctx.fillRect(x + 57, y + 10, 5, 5);
  ctx.fillStyle = '#d98da8';
  ctx.fillRect(x + 67, y + 23, 4, 4);

  ctx.fillStyle = pixel;
  if (!dino.grounded) {
    ctx.fillRect(x + 26, y + 43, 9, 9);
    ctx.fillRect(x + 45, y + 43, 9, 9);
  } else if (legPhase === 0) {
    ctx.fillRect(x + 24, y + 43, 9, 15);
    ctx.fillRect(x + 46, y + 43, 9, 9);
    ctx.fillRect(x + 46, y + 50, 15, 8);
  } else {
    ctx.fillRect(x + 24, y + 43, 9, 9);
    ctx.fillRect(x + 18, y + 50, 15, 8);
    ctx.fillRect(x + 46, y + 43, 9, 15);
  }
  ctx.restore();
}

function drawObstacle(obstacle) {
  ctx.save();
  ctx.translate(Math.round(obstacle.x), groundY - obstacle.height);
  ctx.fillStyle = obstacle.color;
  ctx.fillRect(0, 6, obstacle.width, obstacle.height - 6);
  ctx.fillRect(5, 0, obstacle.width - 10, 10);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(7, 12, 5, Math.max(8, obstacle.height - 21));
  ctx.restore();
}

function drawScene() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#f9f4fb');
  gradient.addColorStop(1, '#faeef3');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  clouds.forEach(drawCloud);

  ctx.strokeStyle = 'rgba(78, 61, 84, .18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY + 1);
  ctx.lineTo(canvas.width, groundY + 1);
  ctx.stroke();
  ctx.fillStyle = 'rgba(217, 141, 168, .18)';
  for (let x = 12; x < canvas.width; x += 38) ctx.fillRect(x, groundY + 15, 18, 3);
  obstacles.forEach(drawObstacle);
  drawDino();
}

function resetRunner() {
  score = 0;
  speed = 315;
  obstacles = [];
  dino.y = groundY - dino.height;
  dino.velocityY = 0;
  dino.grounded = true;
  elapsedSinceSpawn = 0;
  nextSpawn = 760;
  scoreElement.textContent = '0';
}

function startGame() {
  if (gameRunning || currentStage !== 0) return;
  resetRunner();
  gameRunning = true;
  gameMessage.classList.add('is-hidden');
  lastTime = performance.now();
  animationId = requestAnimationFrame(updateGame);
}

function jump() {
  if (currentStage !== 0) return;
  if (!gameRunning) {
    startGame();
    return;
  }
  if (dino.grounded) {
    dino.velocityY = -705;
    dino.grounded = false;
  }
}

function spawnObstacle() {
  const height = 32 + Math.random() * 18;
  obstacles.push({
    x: canvas.width + 20,
    width: 21 + Math.random() * 10,
    height,
    counted: false,
    hit: false,
    color: Math.random() > .5 ? '#b9acd3' : '#e1a2b8',
  });
  nextSpawn = 1320 + Math.random() * 340;
}

function collides(obstacle) {
  return dino.x + 18 < obstacle.x + obstacle.width &&
    dino.x + dino.width - 15 > obstacle.x &&
    dino.y + dino.height - 7 > groundY - obstacle.height + 12;
}

function bump(obstacle) {
  obstacle.hit = true;
  obstacle.x = -100;
  canvasWrap.classList.remove('is-hit');
  void canvasWrap.offsetWidth;
  canvasWrap.classList.add('is-hit');
}

function finishRunner() {
  gameRunning = false;
  cancelAnimationFrame(animationId);
  completeStage('10 / 10');
}

function updateGame(now) {
  const deltaMs = Math.min(now - lastTime, 34);
  const delta = deltaMs / 1000;
  lastTime = now;
  runTime += deltaMs;
  elapsedSinceSpawn += deltaMs;

  dino.velocityY += 1900 * delta;
  dino.y += dino.velocityY * delta;
  if (dino.y >= groundY - dino.height) {
    dino.y = groundY - dino.height;
    dino.velocityY = 0;
    dino.grounded = true;
  }

  clouds.forEach((cloud) => {
    cloud.x -= 15 * delta;
    if (cloud.x < -70) cloud.x = canvas.width + 70;
  });

  if (elapsedSinceSpawn >= nextSpawn) {
    spawnObstacle();
    elapsedSinceSpawn = 0;
  }

  obstacles.forEach((obstacle) => {
    obstacle.x -= speed * delta;
    if (!obstacle.hit && collides(obstacle)) bump(obstacle);
    if (!obstacle.hit && !obstacle.counted && obstacle.x + obstacle.width < dino.x) {
      obstacle.counted = true;
      score += 1;
      scoreElement.textContent = String(score);
      if (score >= 10) finishRunner();
    }
  });

  obstacles = obstacles.filter((obstacle) => obstacle.x > -60);
  drawScene();
  if (gameRunning) animationId = requestAnimationFrame(updateGame);
}

startButton.addEventListener('click', startGame);
jumpButton.addEventListener('click', jump);
canvas.addEventListener('pointerdown', jump);
window.addEventListener('keydown', (event) => {
  if ((event.code === 'Space' || event.code === 'ArrowUp') && currentStage === 0) {
    event.preventDefault();
    jump();
  }
});
drawScene();

// Level 2: memory
const memoryGrid = document.querySelector('#memoryGrid');
const memoryStatus = document.querySelector('#memoryStatus');
const memorySymbols = ['☕', '☾', '♫', '♡'];
let openMemoryCards = [];
let matchedPairs = 0;
let memoryBusy = false;

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function setupMemory() {
  matchedPairs = 0;
  openMemoryCards = [];
  memoryBusy = false;
  memoryStatus.textContent = 'Найдено пар: 0 / 4';
  memoryGrid.replaceChildren();

  shuffle([...memorySymbols, ...memorySymbols]).forEach((symbol, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'memory-card';
    card.dataset.symbol = symbol;
    card.setAttribute('aria-label', `Закрытая карточка ${index + 1}`);
    card.innerHTML = `<span class="memory-card-inner"><span class="memory-face memory-back">?</span><span class="memory-face memory-front">${symbol}</span></span>`;
    card.addEventListener('click', () => flipMemoryCard(card));
    memoryGrid.append(card);
  });
}

function flipMemoryCard(card) {
  if (memoryBusy || card.classList.contains('is-open') || card.classList.contains('is-matched')) return;
  card.classList.add('is-open');
  card.setAttribute('aria-label', `Карточка ${card.dataset.symbol}`);
  openMemoryCards.push(card);
  if (openMemoryCards.length < 2) return;

  const [first, second] = openMemoryCards;
  if (first.dataset.symbol === second.dataset.symbol) {
    first.classList.add('is-matched');
    second.classList.add('is-matched');
    openMemoryCards = [];
    matchedPairs += 1;
    memoryStatus.textContent = `Найдено пар: ${matchedPairs} / 4`;
    if (matchedPairs === 4) window.setTimeout(() => completeStage('Все пары'), 450);
    return;
  }

  memoryBusy = true;
  window.setTimeout(() => {
    first.classList.remove('is-open');
    second.classList.remove('is-open');
    first.setAttribute('aria-label', 'Закрытая карточка');
    second.setAttribute('aria-label', 'Закрытая карточка');
    openMemoryCards = [];
    memoryBusy = false;
  }, 720);
}

// Level 3: riddles
const riddles = [
  { question: 'Что становится больше, если им делиться?', options: ['Секрет', 'Счастье', 'Тишина'], answer: 'Счастье' },
  { question: 'У меня нет голоса, но я умею хранить моменты. Что я?', options: ['Фотография', 'Часы', 'Зеркало'], answer: 'Фотография' },
  { question: 'Что можно увидеть даже с закрытыми глазами?', options: ['Облака', 'Сон', 'Отражение'], answer: 'Сон' },
];
const riddleCard = document.querySelector('#riddleCard');
const riddleCount = document.querySelector('#riddleCount');
const riddleQuestion = document.querySelector('#riddleQuestion');
const riddleOptions = document.querySelector('#riddleOptions');
const riddleFeedback = document.querySelector('#riddleFeedback');
let riddleIndex = 0;

function renderRiddle() {
  const riddle = riddles[riddleIndex];
  riddleCount.textContent = `вопрос ${riddleIndex + 1} / ${riddles.length}`;
  riddleQuestion.textContent = riddle.question;
  riddleFeedback.textContent = '';
  riddleOptions.replaceChildren();
  riddle.options.forEach((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'riddle-option';
    button.textContent = option;
    button.addEventListener('click', () => answerRiddle(option));
    riddleOptions.append(button);
  });
}

function answerRiddle(answer) {
  if (answer !== riddles[riddleIndex].answer) {
    riddleFeedback.textContent = 'Не совсем. Попробуй ещё раз.';
    riddleCard.classList.remove('is-wrong');
    void riddleCard.offsetWidth;
    riddleCard.classList.add('is-wrong');
    return;
  }

  riddleFeedback.textContent = 'Да, именно так.';
  riddleIndex += 1;
  if (riddleIndex === riddles.length) {
    window.setTimeout(() => completeStage('3 / 3'), 450);
  } else {
    window.setTimeout(renderRiddle, 450);
  }
}

// Level 4: sliding photo puzzle
const puzzleElement = document.querySelector('#photoPuzzle');
const moveCountElement = document.querySelector('#moveCount');
const reshuffleButton = document.querySelector('#reshufflePuzzle');
const giveUpPuzzleButton = document.querySelector('#giveUpPuzzle');
let puzzle = [0, 1, 2, 3, 4, 5, 6, 7, null];
let puzzleMoves = 0;

function puzzleNeighbors(emptyIndex) {
  const row = Math.floor(emptyIndex / 3);
  const col = emptyIndex % 3;
  const result = [];
  if (row > 0) result.push(emptyIndex - 3);
  if (row < 2) result.push(emptyIndex + 3);
  if (col > 0) result.push(emptyIndex - 1);
  if (col < 2) result.push(emptyIndex + 1);
  return result;
}

function setupPuzzle() {
  puzzle = [0, 1, 2, 3, 4, 5, 6, 7, null];
  let empty = 8;
  let previous = -1;
  for (let step = 0; step < 18; step += 1) {
    const choices = puzzleNeighbors(empty).filter((index) => index !== previous);
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    [puzzle[empty], puzzle[chosen]] = [puzzle[chosen], puzzle[empty]];
    previous = empty;
    empty = chosen;
  }
  puzzleMoves = 0;
  renderPuzzle();
}

function renderPuzzle() {
  puzzleElement.replaceChildren();
  puzzle.forEach((tile, position) => {
    if (tile === null) {
      const empty = document.createElement('span');
      empty.className = 'puzzle-empty';
      puzzleElement.append(empty);
      return;
    }
    const button = document.createElement('button');
    const tileRow = Math.floor(tile / 3);
    const tileCol = tile % 3;
    button.type = 'button';
    button.className = 'puzzle-tile';
    button.style.backgroundPosition = `${tileCol * 50}% ${tileRow * 50}%`;
    button.setAttribute('aria-label', `Фрагмент фотографии ${tile + 1}`);
    button.addEventListener('click', () => movePuzzleTile(position));
    puzzleElement.append(button);
  });
  moveCountElement.textContent = String(puzzleMoves);
}

function movePuzzleTile(position) {
  const empty = puzzle.indexOf(null);
  if (!puzzleNeighbors(empty).includes(position)) return;
  [puzzle[empty], puzzle[position]] = [puzzle[position], puzzle[empty]];
  puzzleMoves += 1;
  renderPuzzle();
  if (puzzle.every((tile, index) => tile === (index === 8 ? null : index))) {
    window.setTimeout(() => completeStage('Готово'), 350);
  }
}

reshuffleButton.addEventListener('click', setupPuzzle);
giveUpPuzzleButton.addEventListener('click', () => {
  giveUpPuzzleButton.disabled = true;
  completeStage('ЧМОНЯ');
});

// Album and gallery
const gallery = document.querySelector('#photoGallery');
const filmTrack = document.querySelector('#filmTrack');
const featuredPhotos = [43, 66, 31, 45, 55, 68, 71, 20, 37, 7];

function createFilmPhoto(number) {
  const figure = document.createElement('figure');
  figure.className = 'film-photo';
  const image = document.createElement('img');
  image.src = photoSrc(number);
  image.alt = '';
  image.loading = 'lazy';
  figure.append(image);
  return figure;
}

[...featuredPhotos, ...featuredPhotos].forEach((number) => filmTrack.append(createFilmPhoto(number)));

for (let number = 1; number <= PHOTO_COUNT; number += 1) {
  const figure = document.createElement('figure');
  figure.className = 'gallery-photo';
  figure.dataset.photo = number;
  const image = document.createElement('img');
  image.src = photoSrc(number);
  image.alt = `Наш момент №${number}`;
  image.loading = number <= 8 ? 'eager' : 'lazy';
  image.decoding = 'async';
  figure.append(image);
  gallery.append(figure);
}

const lightbox = document.querySelector('#lightbox');
const lightboxImage = document.querySelector('#lightboxImage');
const lightboxCounter = document.querySelector('#lightboxCounter');
let activePhoto = 1;

function showPhoto(number) {
  activePhoto = ((number - 1 + PHOTO_COUNT) % PHOTO_COUNT) + 1;
  lightboxImage.src = photoSrc(activePhoto);
  lightboxCounter.textContent = `${String(activePhoto).padStart(2, '0')} / ${PHOTO_COUNT}`;
  if (!lightbox.open) lightbox.showModal();
}

gallery.addEventListener('click', (event) => {
  const figure = event.target.closest('.gallery-photo');
  if (figure) showPhoto(Number(figure.dataset.photo));
});

document.querySelector('#randomMoment').addEventListener('click', () => {
  let random = activePhoto;
  while (random === activePhoto) random = Math.floor(Math.random() * PHOTO_COUNT) + 1;
  showPhoto(random);
});

document.querySelector('#closeLightbox').addEventListener('click', () => lightbox.close());
document.querySelector('#prevPhoto').addEventListener('click', () => showPhoto(activePhoto - 1));
document.querySelector('#nextPhoto').addEventListener('click', () => showPhoto(activePhoto + 1));
lightbox.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });

window.addEventListener('keydown', (event) => {
  if (!lightbox.open) return;
  if (event.key === 'ArrowLeft') showPhoto(activePhoto - 1);
  if (event.key === 'ArrowRight') showPhoto(activePhoto + 1);
});

function initReveals() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .14 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
}

if (new URLSearchParams(window.location.search).has('preview')) unlockSite(true);
