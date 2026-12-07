export class Particle {
  constructor(x, y, text = "", color = "#535353", options = {}) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.kind = options.kind || "text";
    this.velocityX = options.velocityX || 0;
    this.velocityY = options.velocityY || -38;
    this.radius = options.radius || 3;
    this.gravity = options.gravity || 0;
    this.life = options.life || 0.9;
    this.maxLife = this.life;
  }

  static burst(x, y, color, count = 12) {
    return Array.from({ length: count }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 190;
      return new Particle(x, y, "", color, {
        kind: "circle",
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 3,
        gravity: 300,
        life: 0.35 + Math.random() * 0.4
      });
    });
  }

  update(deltaTime) {
    this.life -= deltaTime;
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;
    this.velocityY += this.gravity * deltaTime;
  }

  draw(context) {
    context.save();
    context.globalAlpha = Math.max(0, this.life / this.maxLife);
    context.fillStyle = this.color;
    if (this.kind === "circle") {
      context.beginPath();
      context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      context.fill();
    } else {
      context.font = "bold 17px 'Courier New', monospace";
      context.fillText(this.text, this.x, this.y);
    }
    context.restore();
  }
}
