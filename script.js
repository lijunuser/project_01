const canvas = document.querySelector("#board");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const levelEl = document.querySelector("#level");
const overlay = document.querySelector("#overlay");
const startButton = document.querySelector("#start");
const pauseButton = document.querySelector("#pause");
const restartButton = document.querySelector("#restart");
const touchPad = document.querySelector(".touch-pad");

const gridSize = 24;
const tile = canvas.width / gridSize;
const dirs = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

let snake;
let food;
let direction;
let nextDirection;
let score;
let best = Number(localStorage.getItem("snake-best") || 0);
let level;
let tickMs;
let timer = null;
let status = "ready";

bestEl.textContent = best;
resetGame();
draw();

function resetGame() {
  snake = [
    { x: 11, y: 12 },
    { x: 10, y: 12 },
    { x: 9, y: 12 },
  ];
  direction = dirs.right;
  nextDirection = dirs.right;
  score = 0;
  level = 1;
  tickMs = 150;
  food = placeFood();
  status = "ready";
  updateHud();
  setOverlay("按空格开始", "方向键或 WASD 移动", false);
  stopLoop();
}

function startGame() {
  if (status === "gameover") {
    resetGame();
  }
  status = "playing";
  setOverlay("", "", true);
  stopLoop();
  timer = window.setInterval(step, tickMs);
}

function pauseGame() {
  if (status === "playing") {
    status = "paused";
    stopLoop();
    setOverlay("已暂停", "按空格继续", false);
    return;
  }
  if (status === "paused" || status === "ready") {
    startGame();
  }
}

function stopLoop() {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
}

function step() {
  direction = nextDirection;
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  if (hitWall(head) || hitSnake(head)) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (head.x === food.x && head.y === food.y) {
    score += 10;
    level = Math.floor(score / 50) + 1;
    tickMs = Math.max(70, 150 - (level - 1) * 12);
    food = placeFood();
    restartLoopAtNewSpeed();
  } else {
    snake.pop();
  }

  updateHud();
  draw();
}

function restartLoopAtNewSpeed() {
  if (status !== "playing") return;
  stopLoop();
  timer = window.setInterval(step, tickMs);
}

function endGame() {
  status = "gameover";
  stopLoop();
  best = Math.max(best, score);
  localStorage.setItem("snake-best", String(best));
  updateHud();
  draw(true);
  setOverlay("游戏结束", "按空格再来一局", false);
}

function placeFood() {
  let point;
  do {
    point = {
      x: Math.floor(Math.random() * gridSize),
      y: Math.floor(Math.random() * gridSize),
    };
  } while (snake.some((segment) => segment.x === point.x && segment.y === point.y));
  return point;
}

function hitWall(point) {
  return point.x < 0 || point.x >= gridSize || point.y < 0 || point.y >= gridSize;
}

function hitSnake(point) {
  return snake.some((segment) => segment.x === point.x && segment.y === point.y);
}

function updateHud() {
  scoreEl.textContent = score;
  bestEl.textContent = best;
  levelEl.textContent = level;
}

function setOverlay(title, subtitle, hidden) {
  overlay.classList.toggle("hidden", hidden);
  if (!hidden) {
    overlay.innerHTML = `<strong>${title}</strong><span>${subtitle}</span>`;
  }
}

function draw(isCrash = false) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawFood();
  snake.forEach((segment, index) => drawSnakeSegment(segment, index, isCrash));
}

function drawGrid() {
  ctx.fillStyle = "#0b0f16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
  ctx.lineWidth = 1;
  for (let i = 1; i < gridSize; i += 1) {
    const pos = i * tile;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, canvas.height);
    ctx.moveTo(0, pos);
    ctx.lineTo(canvas.width, pos);
    ctx.stroke();
  }
}

function drawFood() {
  const centerX = food.x * tile + tile / 2;
  const centerY = food.y * tile + tile / 2;
  const radius = tile * 0.35;

  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.arc(centerX - 3, centerY - 4, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function drawSnakeSegment(segment, index, isCrash) {
  const inset = index === 0 ? 2 : 3;
  const x = segment.x * tile + inset;
  const y = segment.y * tile + inset;
  const size = tile - inset * 2;

  ctx.fillStyle = isCrash && index === 0 ? "#ff5c77" : index === 0 ? "#4ee88b" : "#1fa85c";
  roundRect(ctx, x, y, size, size, 5);
  ctx.fill();

  if (index === 0) {
    drawEyes(segment);
  }
}

function drawEyes(head) {
  const eyeSize = 3;
  const centerX = head.x * tile + tile / 2;
  const centerY = head.y * tile + tile / 2;
  const horizontal = direction.x !== 0;
  const offsetA = horizontal ? { x: direction.x * 4, y: -5 } : { x: -5, y: direction.y * 4 };
  const offsetB = horizontal ? { x: direction.x * 4, y: 5 } : { x: 5, y: direction.y * 4 };

  ctx.fillStyle = "#07100b";
  ctx.fillRect(centerX + offsetA.x - eyeSize / 2, centerY + offsetA.y - eyeSize / 2, eyeSize, eyeSize);
  ctx.fillRect(centerX + offsetB.x - eyeSize / 2, centerY + offsetB.y - eyeSize / 2, eyeSize, eyeSize);
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function queueDirection(newDirection) {
  const reverse = newDirection.x + direction.x === 0 && newDirection.y + direction.y === 0;
  if (!reverse) {
    nextDirection = newDirection;
  }
}

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: "up",
    w: "up",
    W: "up",
    ArrowDown: "down",
    s: "down",
    S: "down",
    ArrowLeft: "left",
    a: "left",
    A: "left",
    ArrowRight: "right",
    d: "right",
    D: "right",
  };

  if (event.code === "Space") {
    event.preventDefault();
    pauseGame();
    return;
  }

  const dirName = keyMap[event.key];
  if (dirName) {
    event.preventDefault();
    queueDirection(dirs[dirName]);
    if (status === "ready") startGame();
  }
});

startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", pauseGame);
restartButton.addEventListener("click", () => {
  resetGame();
  startGame();
});

touchPad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.classList.contains("empty")) return;
  if (button.classList.contains("center")) {
    pauseGame();
    return;
  }
  const dirName = button.dataset.dir;
  queueDirection(dirs[dirName]);
  if (status === "ready") startGame();
});
