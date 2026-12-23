const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const speedEl = document.getElementById("speed");
const coinsEl = document.getElementById("coins");
const overlay = document.getElementById("overlay");
const startBtn = document.getElementById("startBtn");

let running = false;
let score = 0;
let coins = 0;
let best = Number(localStorage.getItem("lagosRushBest") || 0);
let speed = 1;
let roadOffset = 0;
let lastTime = 0;
let spawnTimer = 0;
let coinTimer = 0;
let obstacles = [];
let pickups = [];
let width = 0;
let height = 0;
let dpr = 1;

const player = { lane: 1, y: 0, width: 42, height: 72 };
const trafficColors = ["#d94b45", "#327bd0", "#e9edf2", "#35a477", "#9b6acb"];

bestEl.textContent = best;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  player.y = height - 100;
  draw();
}

window.addEventListener("resize", resizeCanvas);

function getRoad() {
  const roadWidth = width * 0.72;
  return {
    left: (width - roadWidth) / 2,
    width: roadWidth,
    laneWidth: roadWidth / 3
  };
}

function drawRoad() {
  const road = getRoad();
  ctx.fillStyle = "#405c3e";
  ctx.fillRect(0, 0, width, height);

  // Simple roadside blocks give the city a sense of movement.
  for (let y = -50 + (roadOffset % 95); y < height; y += 95) {
    ctx.fillStyle = "#64765a";
    ctx.fillRect(5, y, Math.max(12, road.left - 15), 35);
    ctx.fillStyle = "#53684f";
    ctx.fillRect(road.left + road.width + 12, y + 25,
      Math.max(10, width - road.left - road.width - 17), 35);
  }

  ctx.fillStyle = "#30353b";
  ctx.fillRect(road.left, 0, road.width, height);

  ctx.fillStyle = "#e2d6a5";
  ctx.fillRect(road.left + 5, 0, 3, height);
  ctx.fillRect(road.left + road.width - 8, 0, 3, height);

  ctx.strokeStyle = "#b8b8a6";
  ctx.lineWidth = 3;
  ctx.setLineDash([28, 25]);
  for (let lane = 1; lane <= 2; lane++) {
    const x = road.left + road.laneWidth * lane;
    ctx.beginPath();
    ctx.moveTo(x, -60 + roadOffset);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  roadOffset = (roadOffset + speed * 2.8) % 53;
  return road;
}

function drawCar(x, y, color, carWidth = 42, carHeight = 72, isPlayer = false) {
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.fillRect(x + 3, y + 6, carWidth, carHeight);

  ctx.fillStyle = "#111820";
  ctx.fillRect(x - 3, y + 12, 5, 15);
  ctx.fillRect(x + carWidth - 2, y + 12, 5, 15);
  ctx.fillRect(x - 3, y + carHeight - 26, 5, 15);
  ctx.fillRect(x + carWidth - 2, y + carHeight - 26, 5, 15);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, carWidth, carHeight, 8);
  ctx.fill();

  ctx.fillStyle = isPlayer ? "#bde7f4" : "#a8c6d7";
  ctx.fillRect(x + 7, y + 13, carWidth - 14, 15);
  ctx.fillStyle = "#202b38";
  ctx.fillRect(x + 7, y + 39, carWidth - 14, 12);

  ctx.fillStyle = isPlayer ? "#fff3a6" : "#ed6960";
  ctx.fillRect(x + 5, y + carHeight - 8, 8, 5);
  ctx.fillRect(x + carWidth - 13, y + carHeight - 8, 8, 5);
}

function drawCoin(x, y) {
  ctx.fillStyle = "#ffc83d";
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#9a650d";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#805000";
  ctx.font = "bold 13px Arial";
  ctx.textAlign = "center";
  ctx.fillText("₦", x, y + 5);
}

function draw() {
  if (!width || !height) return;
  ctx.clearRect(0, 0, width, height);
  const road = drawRoad();

  for (const obstacle of obstacles) {
    const x = road.left + road.laneWidth * obstacle.lane +
      (road.laneWidth - 42) / 2;
    drawCar(x, obstacle.y, obstacle.color, 42, obstacle.height);
    if (obstacle.type === "danfo") {
      ctx.fillStyle = "#252525";
      ctx.font = "bold 9px Arial";
      ctx.textAlign = "center";
      ctx.fillText("DANFO", x + 21, obstacle.y + 36);
    }
  }

  for (const coin of pickups) {
    drawCoin(road.left + road.laneWidth * coin.lane + road.laneWidth / 2, coin.y);
  }

  const playerX = road.left + road.laneWidth * player.lane +
    (road.laneWidth - player.width) / 2;
  drawCar(playerX, player.y, "#ffb52e", player.width, player.height, true);
}

function move(direction) {
  if (!running) return;
  player.lane = Math.max(0, Math.min(2, player.lane + direction));
}

document.getElementById("leftBtn").addEventListener("pointerdown", event => {
  event.preventDefault();
  move(-1);
});
document.getElementById("rightBtn").addEventListener("pointerdown", event => {
  event.preventDefault();
  move(1);
});

document.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    event.preventDefault();
    move(-1);
  }
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    event.preventDefault();
    move(1);
  }
});

function spawnObstacle() {
  const lane = Math.floor(Math.random() * 3);
  const isDanfo = Math.random() > 0.68;
  obstacles.push({
    lane,
    y: -100,
    height: isDanfo ? 88 : 72,
    type: isDanfo ? "danfo" : "car",
    color: isDanfo ? "#e9bd24" :
      trafficColors[Math.floor(Math.random() * trafficColors.length)]
  });
}

function spawnCoin() {
  pickups.push({ lane: Math.floor(Math.random() * 3), y: -20, collected: false });
}

function hasCollision(obstacle) {
  if (obstacle.lane !== player.lane) return false;
  const playerTop = player.y + 9;
  const playerBottom = player.y + player.height - 9;
  const obstacleTop = obstacle.y + 8;
  const obstacleBottom = obstacle.y + obstacle.height - 8;
  return playerBottom > obstacleTop && playerTop < obstacleBottom;
}

function endGame() {
  running = false;
  if (score > best) {
    best = score;
    localStorage.setItem("lagosRushBest", String(best));
    bestEl.textContent = best;
  }
  document.getElementById("overlayTitle").textContent = "RACE OVER!";
  document.getElementById("overlayText").textContent =
    "You scored " + score + " points and collected " + coins + " coins.";
  startBtn.textContent = "RACE AGAIN";
  overlay.classList.remove("hidden");
}

function update(delta) {
  const step = delta / 16.67;
  score += Math.max(1, Math.floor(step));
  speed = 1 + Math.floor(score / 450) * 0.15;

  spawnTimer += delta;
  coinTimer += delta;

  if (spawnTimer >= Math.max(520, 1150 - speed * 100)) {
    spawnObstacle();
    spawnTimer = 0;
  }
  if (coinTimer >= 1700) {
    if (Math.random() > 0.25) spawnCoin();
    coinTimer = 0;
  }

  const movement = 4 * speed * step;
  for (const obstacle of obstacles) {
    obstacle.y += movement;
    if (hasCollision(obstacle)) {
      endGame();
      return;
    }
  }

  const road = getRoad();
  const playerCenterY = player.y + player.height / 2;
  for (const coin of pickups) {
    coin.y += movement;
    if (!coin.collected && coin.lane === player.lane &&
        Math.abs(coin.y - playerCenterY) < 29) {
      coin.collected = true;
      coins += 1;
    }
  }

  obstacles = obstacles.filter(item => item.y < height + 110);
  pickups = pickups.filter(item => item.y < height + 25 && !item.collected);

  scoreEl.textContent = score;
  coinsEl.textContent = coins;
  speedEl.textContent = speed.toFixed(1) + "x";
}

function frame(time) {
  const delta = lastTime ? Math.min(time - lastTime, 50) : 16.67;
  lastTime = time;
  if (running) update(delta);
  draw();
  requestAnimationFrame(frame);
}

startBtn.addEventListener("click", () => {
  score = 0;
  coins = 0;
  speed = 1;
  player.lane = 1;
  obstacles = [];
  pickups = [];
  spawnTimer = 0;
  coinTimer = 0;
  lastTime = 0;

  scoreEl.textContent = "0";
  coinsEl.textContent = "0";
  speedEl.textContent = "1.0x";
  document.getElementById("overlayTitle").textContent = "READY TO RUSH?";
  running = true;
  overlay.classList.add("hidden");
});

resizeCanvas();
requestAnimationFrame(frame);