export class Projectile {
  constructor(x, y, speed, lifetime, maximumHits) {
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.lifetime = lifetime;
    this.maximumHits = maximumHits;
    this.hitTargets = new Set();
    this.destroyed = false;
    this.width = 17;
    this.height = 4;
  }

  update(deltaTime) {
    this.x += this.speed * deltaTime;
    this.lifetime -= deltaTime;
    if (this.lifetime <= 0) this.destroyed = true;
  }

  getBounds() {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  draw(context) {
    context.fillStyle = "#535353";
    context.fillRect(this.x, this.y, this.width, this.height);
    context.fillStyle = "#c8a448";
    context.fillRect(this.x + this.width - 3, this.y, 3, this.height);
  }
}
