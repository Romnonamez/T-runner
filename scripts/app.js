import { DifficultyController } from "./controllers/DifficultyController.js";
import { ObstacleController } from "./controllers/ObstacleController.js";
import { SaveController } from "./controllers/SaveController.js";
import { UpgradeTreeController } from "./controllers/UpgradeTreeController.js";
import { WeaponController } from "./controllers/WeaponController.js";
import { Obstacle } from "./types/Obstacle.js";
import { Particle } from "./types/Particle.js";
import { Player } from "./types/Player.js";

class Game {
  constructor(config, treeData, saveTemplate) {
    this.config = config;
    this.canvas = document.getElementById("game-canvas");
    this.context = this.canvas.getContext("2d");
    this.saveController = new SaveController(saveTemplate, treeData.skills);
    this.player = new Player(config);
    this.player.applySkills(this.saveController);
    this.obstacleController = new ObstacleController(config);
    this.difficultyController = new DifficultyController(config);
    this.weaponController = new WeaponController(this.player, this.saveController, config);
    this.skillTree = new UpgradeTreeController(treeData, this.saveController, () => this.updateHud());
    this.particles = [];
    this.state = "start";
    this.lastFrame = 0;
    this.runScore = 0;
    this.totalRunTime = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.jumpHeld = false;
    this.ducking = false;
    this.distance = 0;
    this.groundOffset = 0;
    this.runBreaks = 0;
    this.completedStandardEnding = false;
    this.completedSecretEnding = false;
    this.bindElements();
    this.bindEvents();
    this.resizeCanvas();
    this.updateHud();
    requestAnimationFrame((time) => this.loop(time));
  }

  bindElements() {
    this.screens = {
      start: document.getElementById("start-screen"),
      shop: document.getElementById("shop-screen"),
      pause: document.getElementById("pause-screen"),
      ending: document.getElementById("ending-screen")
    };
    this.scoreElement = document.getElementById("score-value");
    this.bankElement = document.getElementById("bank-value");
    this.breakElement = document.getElementById("break-value");
    this.difficultyElement = document.getElementById("difficulty-value");
    this.comboElement = document.getElementById("combo-value");
    this.shieldElement = document.getElementById("shield-value");
    this.missionTimeElement = document.getElementById("mission-time");
    this.missionFill = document.getElementById("mission-fill");
  }

  bindEvents() {
    document.getElementById("start-button").addEventListener("click", () => this.startRun());
    document.getElementById("continue-button").addEventListener("click", () => this.startRun());
    document.getElementById("resume-button").addEventListener("click", () => this.resume());
    document.getElementById("pause-button").addEventListener("click", () => this.togglePause());
    document.getElementById("ending-button").addEventListener("click", () => this.continueFromEnding());
    window.addEventListener("keydown", (event) => this.handleKeyDown(event));
    window.addEventListener("keyup", (event) => this.handleKeyUp(event));
    this.canvas.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      this.jump();
    });
    window.addEventListener("blur", () => {
      if (this.state === "running") this.pause();
    });
    window.addEventListener("resize", () => this.resizeCanvas());
  }

  resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.config.canvas.width * ratio;
    this.canvas.height = this.config.canvas.height * ratio;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.drawScene();
  }

  handleKeyDown(event) {
    if (event.code === "Escape") {
      event.preventDefault();
      this.togglePause();
      return;
    }
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      if (!this.jumpHeld) this.jump();
      this.jumpHeld = true;
      return;
    }
    if (event.code === "ArrowDown" || event.code === "KeyS") {
      event.preventDefault();
      this.ducking = true;
      return;
    }
    if (event.code === "KeyF" || event.code === "KeyX") {
      event.preventDefault();
      this.fire();
    }
  }

  handleKeyUp(event) {
    if (event.code === "Space" || event.code === "ArrowUp") this.jumpHeld = false;
    if (event.code === "ArrowDown" || event.code === "KeyS") this.ducking = false;
  }

  jump() {
    if (this.state !== "running" || !this.player.jump()) return;
    this.particles.push(new Particle(this.player.x + 10, this.player.y - 56, "↑"));
  }

  fire() {
    if (this.state !== "running") return;
    this.weaponController.fire(this.particles);
  }

  startRun() {
    this.hideAllScreens();
    this.state = "running";
    this.runScore = 0;
    this.runBreaks = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.distance = 0;
    this.groundOffset = 0;
    this.particles = [];
    this.difficultyController.reset();
    this.obstacleController.reset();
    this.player = new Player(this.config);
    this.player.applySkills(this.saveController);
    this.weaponController = new WeaponController(this.player, this.saveController, this.config);
    this.updateHud();
  }

  pause() {
    if (this.state !== "running") return;
    this.state = "paused";
    this.showScreen("pause");
  }

  resume() {
    if (this.state !== "paused") return;
    this.hideScreen("pause");
    this.state = "running";
    this.lastFrame = performance.now();
  }

  continueFromEnding() {
    if (this.state !== "ending") return;
    this.hideScreen("ending");
    this.state = "running";
    this.lastFrame = performance.now();
  }

  togglePause() {
    if (this.state === "running") this.pause();
    else if (this.state === "paused") this.resume();
  }

  endRun() {
    if (this.state !== "running") return;
    this.difficultyController.reset();
    this.combo = 0;
    this.comboTimer = 0;
    this.state = "shop";
    document.getElementById("shop-message").textContent = this.runScore > 0
      ? `Carrera terminada: ${this.formatNumber(this.runScore)} puntos. Elige un nodo conectado para seguir creciendo.`
      : "Esta vez no hubo cristales. Elige una habilidad disponible y vuelve a intentarlo.";
    this.skillTree.render();
    this.showScreen("shop");
    this.skillTree.centerRoot();
    this.updateHud();
  }

  update(deltaTime) {
    if (this.state !== "running") {
      this.updateParticles(deltaTime);
      return;
    }

    this.difficultyController.update(deltaTime);
    this.totalRunTime += deltaTime;
    this.comboTimer = Math.max(0, this.comboTimer - deltaTime);
    if (this.comboTimer === 0) this.combo = 0;

    const engineLevel = this.saveController.getLevel("engine");
    const comboLensUnlocked = this.saveController.isUnlocked("comboLens");
    const duckMultiplier = this.ducking && this.saveController.isUnlocked("shadowDash") ? 0.72 : 1;
    const speed = this.difficultyController.getSpeed(this.combo, engineLevel, comboLensUnlocked) * duckMultiplier;
    const spawnInterval = this.difficultyController.getSpawnInterval(this.combo, engineLevel, comboLensUnlocked);
    const droneChance = this.difficultyController.getDroneChance();
    const goldenCactusChance = this.saveController.getLevel("goldRadar") * 0.04;
    this.distance += speed * deltaTime;
    this.groundOffset = (this.groundOffset + speed * deltaTime) % 48;
    this.player.update(deltaTime, this.ducking);

    const obstacles = this.obstacleController.update(
      deltaTime,
      speed,
      spawnInterval,
      droneChance,
      goldenCactusChance
    );
    this.weaponController.update(deltaTime, obstacles, this.particles,
      (obstacle, x, y, splash) => this.handleDroneHit(obstacle, x, y, splash));

    for (const obstacle of obstacles) {
      if (obstacle.destroyed) continue;
      if (this.intersects(this.player.getBounds(), obstacle.getBounds())) this.handleCollision();
      if (this.state !== "running") break;
      if (!obstacle.scored && obstacle.x + obstacle.width < this.player.x) this.awardObstacle(obstacle);
      if (this.state !== "running") break;
    }
    if (this.state !== "running") return;

    this.updateParticles(deltaTime);
    if (!this.completedStandardEnding &&
      this.totalRunTime >= this.config.run.expeditionSeconds &&
      this.saveController.data.totalBreaks > 0) {
      this.showEnding(false);
    }
    this.updateHud();
  }

  handleCollision() {
    if (this.player.invulnerable > 0) return;
    if (this.player.shields > 0) {
      this.player.shields -= 1;
      this.player.invulnerable = this.config.player.shieldInvulnerability +
        this.saveController.getLevel("reflex") * this.config.player.reflexInvulnerabilityPerLevel;
      this.combo = 0;
      this.comboTimer = 0;
      this.particles.push(new Particle(this.player.x, this.player.y - 60, "ESCUDO"));
      this.updateHud();
      return;
    }
    this.endRun();
  }

  handleDroneHit(obstacle, x, y, splash) {
    if (obstacle.scored) return;
    obstacle.scored = true;
    this.particles.push(...Particle.burst(x, y, splash ? "#b18424" : "#535353", splash ? 8 : 14));
    this.awardObstacle(obstacle, 5, true, splash);
  }

  awardObstacle(obstacle, hitMultiplier = 1, isShot = false, splash = false) {
    obstacle.scored = true;
    this.combo += 1;
    this.comboTimer = this.saveController.isUnlocked("comboLens") ? 5.5 : 3.5;
    const upgrades = this.saveController.data.upgrades;
    const goldMultiplier = obstacle.golden ? 5 : 1;
    const bountyMultiplier = isShot ? 1 + upgrades.droneBounty * 0.15 : 1;
    const points = Math.max(1, Math.floor(
      this.config.run.basePointsPerObstacle *
      (1 + upgrades.scoreCore * 0.75) *
      this.difficultyController.getTimeMultiplier() *
      goldMultiplier *
      bountyMultiplier *
      hitMultiplier
    ));
    this.runScore += points;
    const crystalMultiplier = 1 + upgrades.crystalYield * 0.15 + upgrades.magnet * 0.1;
    const crystals = Math.max(1, Math.floor(points * crystalMultiplier));
    this.saveController.awardCrystals(crystals);
    const text = isShot
      ? `${splash ? "EXPLOSION" : "IMPACTO"} +${this.formatNumber(points)} ×5`
      : obstacle.golden ? `+${this.formatNumber(points)} ×5` : `+${this.formatNumber(points)}`;
    this.particles.push(new Particle(
      obstacle.x,
      obstacle.y - obstacle.height - 8,
      text,
      obstacle.golden ? "#b18424" : "#535353"
    ));

    while (this.runScore >= this.config.run.counterScore) {
      this.runScore -= this.config.run.counterScore;
      this.runBreaks += 1;
      this.saveController.data.totalBreaks += 1;
      this.saveController.data.crystals += 10_000;
      this.saveController.save();
      this.particles.push(new Particle(360, 170, "¡COUNTER BREAK! +10.000", "#b18424"));
      if (this.runBreaks >= 10 && !this.completedSecretEnding) {
        this.showEnding(true);
        break;
      }
    }
  }

  getStreakMultiplier() {
    return this.difficultyController.getStreakMultiplier(
      this.combo,
      this.saveController.isUnlocked("comboLens")
    );
  }

  getWorldMultiplier() {
    return Math.min(
      this.config.movement.maximumSpeed / this.config.movement.baseSpeed,
      this.difficultyController.getTimeMultiplier() *
      this.getStreakMultiplier() *
      (1 + this.saveController.getLevel("engine") * 0.04)
    );
  }

  showEnding(extraEnding) {
    if (this.state === "ending") return;
    this.state = "ending";
    if (extraEnding) this.completedSecretEnding = true;
    else this.completedStandardEnding = true;
    document.getElementById("ending-kicker").textContent = extraEnding
      ? "PROTOCOLO IMPOSIBLE · COMPLETADO"
      : "SEÑAL DE EXTRACCIÓN · ACTIVA";
    document.getElementById("ending-title").textContent = extraEnding
      ? "Diez veces. Sin parar."
      : "Lo conseguiste.";
    document.getElementById("ending-copy").textContent = extraEnding
      ? "Has roto el contador diez veces en una sola carrera. El dinosaurio ya es leyenda. Puedes seguir explorando o cerrar esta expedición."
      : "Has roto el contador y completado tres minutos de carrera. Tu progreso queda guardado: sigue mejorando para perseguir el final secreto.";
    this.showScreen("ending");
  }

  updateHud() {
    this.scoreElement.textContent = Math.floor(this.runScore).toString().padStart(6, "0").slice(-6);
    this.bankElement.textContent = this.formatNumber(this.saveController.data.crystals);
    this.breakElement.textContent = this.formatNumber(this.saveController.data.totalBreaks);
    const activeDifficulty = this.difficultyController.getTimeMultiplier() * this.getStreakMultiplier();
    this.difficultyElement.textContent = `DIFICULTAD ×${activeDifficulty.toFixed(1).replace(".", ",")}`;
    this.comboElement.textContent = `RACHA ${this.combo}`;
    this.shieldElement.textContent = `◆ ${this.player.shields}`;
    document.getElementById("lap-value").textContent =
      String(this.saveController.data.totalBreaks + 1).padStart(2, "0");
    const time = Math.min(this.totalRunTime, this.config.run.expeditionSeconds);
    const minutes = Math.floor(time / 60).toString().padStart(2, "0");
    const seconds = Math.floor(time % 60).toString().padStart(2, "0");
    this.missionTimeElement.textContent = `${minutes}:${seconds} / 03:00`;
    this.missionFill.style.width = `${(time / this.config.run.expeditionSeconds) * 100}%`;
  }

  drawScene() {
    const { width, height, groundY } = this.config.canvas;
    const context = this.context;
    context.clearRect(0, 0, width, height);
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#ffffff");
    sky.addColorStop(1, "#f7f7f7");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    this.drawClouds(context, width);
    this.drawGround(context, width, height, groundY);

    for (const obstacle of this.obstacleController.obstacles) {
      obstacle.draw(context);
      if (this.saveController.isUnlocked("radar") &&
        obstacle.x < width - 15 && obstacle.x > this.player.x + 100) {
        context.fillStyle = "#777";
        context.font = "bold 16px 'Courier New', monospace";
        context.fillText("!", obstacle.x + obstacle.width / 2, obstacle.y - obstacle.height - 13);
      }
    }
    for (const projectile of this.weaponController.projectiles) projectile.draw(context);
    this.player.draw(context);
    for (const particle of this.particles) particle.draw(context);
  }

  drawClouds(context, width) {
    context.fillStyle = "#e8e8e8";
    for (let index = 0; index < 4; index += 1) {
      const offset = (index * 277 + 120 - this.distance * 0.07) % (width + 100);
      const x = (offset + width + 100) % (width + 100);
      const y = 115 + (index % 2) * 65;
      context.fillRect(x, y, 55, 8);
      context.fillRect(x + 10, y - 7, 24, 8);
      context.fillRect(x + 37, y - 4, 12, 5);
    }
  }

  drawGround(context, width, height, groundY) {
    context.fillStyle = "#f7f7f7";
    context.fillRect(0, groundY, width, height - groundY);
    context.fillStyle = "#535353";
    context.fillRect(0, groundY, width, 2);
    context.fillStyle = "#c7c7c7";
    for (let x = -48 + this.groundOffset; x < width; x += 48) {
      context.fillRect(x, groundY + 28, 21, 2);
      context.fillRect(x + 13, groundY + 62, 8, 2);
    }
  }

  updateParticles(deltaTime) {
    for (const particle of this.particles) particle.update(deltaTime);
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  intersects(first, second) {
    return first.x < second.x + second.width &&
      first.x + first.width > second.x &&
      first.y < second.y + second.height &&
      first.y + first.height > second.y;
  }

  showScreen(name) {
    this.screens[name].classList.remove("hidden");
  }

  hideScreen(name) {
    this.screens[name].classList.add("hidden");
  }

  hideAllScreens() {
    for (const screen of Object.values(this.screens)) screen.classList.add("hidden");
  }

  formatNumber(value) {
    return Math.floor(value).toLocaleString("es-ES");
  }

  loop(timestamp) {
    const deltaTime = this.lastFrame === 0 ? 0 : Math.min((timestamp - this.lastFrame) / 1000, 0.035);
    this.lastFrame = timestamp;
    this.update(deltaTime);
    this.drawScene();
    requestAnimationFrame((time) => this.loop(time));
  }
}

async function loadJson(path) {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error(`Could not load ${path}: ${response.status}`);
  return response.json();
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const [config, treeData, saveTemplate] = await Promise.all([
      loadJson("../data/game-config.json"),
      loadJson("../data/upgrades.json"),
      loadJson("../data/save-template.json")
    ]);
    new Game(config, treeData, saveTemplate);
  } catch (error) {
    console.error("Game startup failed.", error);
    const message = document.getElementById("game-error");
    message.textContent = "No se pudo cargar el juego. Abre index.html desde un servidor local.";
    message.classList.remove("hidden");
  }
});


