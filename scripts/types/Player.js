export class Player {
  constructor(config) {
    this.config = config;
    this.x = 130;
    this.y = config.canvas.groundY;
    this.velocityY = 0;
    this.width = 42;
    this.height = 54;
    this.isDucking = false;
    this.canDoubleJump = false;
    this.canAirDuck = false;
    this.hasPistol = false;
    this.hasFootwork = false;
    this.jumpPowerLevel = 0;
    this.ghostStepLevel = 0;
    this.shields = 0;
    this.invulnerable = 0;
    this.jumpsUsed = 0;
    this.animationTime = 0;
  }

  applySkills(saveController) {
    this.canDoubleJump = saveController.isUnlocked("doubleJump");
    this.canAirDuck = saveController.isUnlocked("airControl");
    this.hasPistol = saveController.isUnlocked("pistol");
    this.hasFootwork = saveController.isUnlocked("footwork");
    this.jumpPowerLevel = saveController.getLevel("jumpPower");
    this.ghostStepLevel = saveController.getLevel("ghostStep");
    this.shields = (saveController.isUnlocked("shieldModule") ? 1 : 0) +
      saveController.getLevel("shieldCells");
  }

  jump() {
    if (this.y >= this.config.canvas.groundY - 1 && !this.isDucking) {
      this.jumpsUsed = 1;
      this.velocityY = -this.config.movement.jumpVelocity * (1 + this.jumpPowerLevel * 0.05);
      return true;
    }
    if (this.canDoubleJump && this.jumpsUsed < 2) {
      this.jumpsUsed = 2;
      this.velocityY = -this.config.movement.doubleJumpVelocity * (1 + this.jumpPowerLevel * 0.05);
      return true;
    }
    return false;
  }

  update(deltaTime, ducking) {
    this.animationTime += deltaTime;
    const onGround = this.y >= this.config.canvas.groundY - 1;
    this.isDucking = ducking && (onGround || this.canAirDuck);
    this.velocityY += this.config.movement.gravity * deltaTime;
    this.y = Math.min(this.config.canvas.groundY, this.y + this.velocityY * deltaTime);
    if (this.y === this.config.canvas.groundY) {
      this.velocityY = 0;
      this.jumpsUsed = 0;
    }
    this.invulnerable = Math.max(0, this.invulnerable - deltaTime);
  }

  getBounds() {
    const reduction = (this.hasFootwork ? 3 : 0) + this.ghostStepLevel * 1.5;
    if (this.isDucking) {
      return { x: this.x + reduction, y: this.y - 29, width: 56 - reduction * 2, height: 29 };
    }
    return {
      x: this.x + 5 + reduction,
      y: this.y - this.height + 5,
      width: this.width - 10 - reduction * 2,
      height: this.height - 8
    };
  }

  draw(context) {
    if (this.invulnerable > 0 && Math.floor(this.invulnerable * 12) % 2 === 0) return;
    const { x, y } = this;
    const runFrame = Math.floor(this.animationTime * 12) % 2;
    context.save();
    context.fillStyle = "#535353";
    if (this.isDucking) {
      context.fillRect(x, y - 28, 54, 18);
      context.fillRect(x + 33, y - 39, 19, 20);
      context.fillStyle = "#f7f7f7";
      context.fillRect(x + 45, y - 33, 3, 3);
      context.fillStyle = "#535353";
      context.fillRect(x + 8, y - 10, 11, 10);
      context.fillRect(x + 35, y - 10, 11, 10);
    } else {
      context.fillRect(x + 5, y - 31, 26, 27);
      context.fillRect(x + 16, y - 48, 23, 23);
      context.fillRect(x + 28, y - 53, 17, 18);
      context.fillRect(x + 12, y - 49, 8, 10);
      context.fillStyle = "#f7f7f7";
      context.fillRect(x + 37, y - 47, 3, 3);
      context.fillStyle = "#535353";
      context.fillRect(x + 23, y - 13, 9, runFrame ? 13 : 7);
      context.fillRect(x + 9, y - 12, 9, runFrame ? 7 : 13);
      context.fillRect(x - 1, y - 26, 9, 5);
    }
    if (this.hasPistol) {
      context.fillStyle = "#383838";
      context.fillRect(x + 36, y - (this.isDucking ? 25 : 31), 16, 5);
      context.fillRect(x + 43, y - (this.isDucking ? 23 : 29), 5, 6);
    }
    if (this.shields > 0) {
      context.strokeStyle = "rgba(83, 83, 83, .55)";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x + 24, y - (this.isDucking ? 20 : 28), this.isDucking ? 39 : 33, this.isDucking ? 22 : 38, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.restore();
  }
}
