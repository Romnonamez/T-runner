import { Obstacle } from "../types/Obstacle.js";

export class ObstacleController {
  constructor(config) {
    this.config = config;
    this.obstacles = [];
    this.spawnTimer = config.obstacles.initialSpawnDelay;
  }

  reset() {
    this.obstacles = [];
    this.spawnTimer = this.config.obstacles.initialSpawnDelay;
  }

  update(deltaTime, speed, spawnInterval, droneChance, goldenCactusChance) {
    this.spawnTimer -= deltaTime;
    if (this.spawnTimer <= 0) {
      this.spawn(droneChance, goldenCactusChance);
      this.spawnTimer = spawnInterval + Math.random() * this.config.obstacles.spawnJitter;
    }
    for (const obstacle of this.obstacles) obstacle.update(deltaTime, speed);
    this.obstacles = this.obstacles.filter((obstacle) =>
      !obstacle.destroyed && obstacle.x + obstacle.width > -10
    );
    return this.obstacles;
  }

  spawn(droneChance, goldenCactusChance) {
    const isDrone = Math.random() < droneChance;
    const golden = !isDrone && Math.random() < goldenCactusChance;
    this.obstacles.push(new Obstacle(
      this.config.canvas.width + 20,
      isDrone ? "bird" : "cactus",
      this.config.canvas.groundY,
      golden
    ));
  }
}
