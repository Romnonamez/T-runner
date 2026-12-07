import { Particle } from "../types/Particle.js";
import { Projectile } from "../types/Projectile.js";

export class WeaponController {
  constructor(player, saveController, config) {
    this.player = player;
    this.saveController = saveController;
    this.config = config;
    this.projectiles = [];
    this.cooldown = 0;
    this.autoFireTimer = 0;
  }

  reset() {
    this.projectiles = [];
    this.cooldown = 0;
    this.autoFireTimer = 0;
  }

  fire(particles, automatic = false) {
    if (!this.saveController.isUnlocked("pistol") || this.cooldown > 0) return false;
    const { weapon } = this.config;
    const rapidFireLevel = this.saveController.getLevel("rapidFire");
    const longShotLevel = this.saveController.getLevel("longShot");
    const cooldown = Math.max(weapon.minimumCooldown, weapon.baseCooldown - rapidFireLevel * 0.1);
    const maximumHits = this.saveController.isUnlocked("piercingRounds")
      ? weapon.upgradedPiercingHits
      : weapon.basePiercingHits;
    const x = this.player.x + 48;
    const y = this.player.y - 44;
    this.projectiles.push(new Projectile(
      x,
      y,
      weapon.projectileSpeed + longShotLevel * 120,
      weapon.projectileLifetime,
      maximumHits
    ));
    this.cooldown = cooldown;
    particles.push(...Particle.burst(x, y, "#535353", 4));
    if (!automatic) particles.push(new Particle(x, y - 10, "¡FUEGO!"));
    return true;
  }

  update(deltaTime, obstacles, particles, onDroneHit) {
    this.cooldown = Math.max(0, this.cooldown - deltaTime);
    this.autoFireTimer = Math.max(0, this.autoFireTimer - deltaTime);
    if (this.saveController.isUnlocked("smartTarget") && this.autoFireTimer === 0) {
      const target = obstacles.find((obstacle) =>
        obstacle.type === "bird" && obstacle.x > this.player.x && obstacle.x < this.player.x + 680
      );
      if (target && this.fire(particles, true)) this.autoFireTimer = this.config.weapon.automaticCooldown;
    }

    for (const projectile of this.projectiles) {
      projectile.update(deltaTime);
      for (const obstacle of obstacles) {
        if (obstacle.type !== "bird" || obstacle.destroyed || projectile.hitTargets.has(obstacle)) continue;
        if (!this.intersects(projectile.getBounds(), obstacle.getBounds())) continue;
        projectile.hitTargets.add(obstacle);
        obstacle.destroyed = true;
        onDroneHit(obstacle, obstacle.x + obstacle.width / 2, obstacle.y - obstacle.height / 2, false);
        if (this.saveController.isUnlocked("blastRounds")) {
          this.blastNearby(obstacle, obstacles, onDroneHit);
        }
        if (projectile.hitTargets.size >= projectile.maximumHits) {
          projectile.destroyed = true;
          break;
        }
      }
    }

    this.projectiles = this.projectiles.filter((projectile) =>
      !projectile.destroyed && projectile.x < this.config.canvas.width + 40
    );
  }

  blastNearby(origin, obstacles, onDroneHit) {
    const centerX = origin.x + origin.width / 2;
    const centerY = origin.y - origin.height / 2;
    for (const obstacle of obstacles) {
      if (obstacle === origin || obstacle.type !== "bird" || obstacle.destroyed) continue;
      const distance = Math.hypot(
        obstacle.x + obstacle.width / 2 - centerX,
        obstacle.y - obstacle.height / 2 - centerY
      );
      if (distance > this.config.weapon.blastRadius) continue;
      obstacle.destroyed = true;
      onDroneHit(obstacle, obstacle.x + obstacle.width / 2, obstacle.y - obstacle.height / 2, true);
    }
  }

  intersects(first, second) {
    return first.x < second.x + second.width &&
      first.x + first.width > second.x &&
      first.y < second.y + second.height &&
      first.y + first.height > second.y;
  }
}
