export class Obstacle {
  constructor(x, type, groundY, golden = false) {
    this.x = x;
    this.type = type;
    this.groundY = groundY;
    this.golden = golden;
    this.scored = false;
    this.destroyed = false;
    this.width = type === "bird" ? 43 : golden ? 30 : 27;
    this.height = type === "bird" ? 24 : golden ? 48 : 43;
    this.y = type === "bird" ? groundY - 34 : groundY;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(deltaTime, speed) {
    this.x -= speed * deltaTime;
    this.phase += deltaTime * 7;
  }

  getBounds() {
    if (this.type === "bird") {
      return { x: this.x + 5, y: this.y - this.height + 4, width: this.width - 10, height: this.height - 8 };
    }
    return { x: this.x + 4, y: this.y - this.height + 3, width: this.width - 8, height: this.height - 3 };
  }

  draw(context) {
    context.save();
    if (this.type === "bird") {
      const wing = Math.sin(this.phase) * 7;
      context.fillStyle = "#535353";
      context.fillRect(this.x + 8, this.y - 16, 29, 12);
      context.fillRect(this.x + 29, this.y - 22, 12, 10);
      context.fillRect(this.x + 39, this.y - 19, 9, 4);
      context.fillRect(this.x + 14, this.y - 19 + wing, 20, 5);
      context.fillStyle = "#f7f7f7";
      context.fillRect(this.x + 35, this.y - 19, 3, 3);
    } else {
      context.fillStyle = this.golden ? "#c8a448" : "#535353";
      context.fillRect(this.x + 10, this.y - this.height + 12, 10, this.height - 12);
      context.fillRect(this.x, this.y - 23, 10, 23);
      context.fillRect(this.x + 20, this.y - 34, 9, 34);
      if (this.golden) {
        context.fillStyle = "rgba(200, 164, 72, .14)";
        context.fillRect(this.x - 7, this.y - this.height - 8, 44, this.height + 14);
      }
    }
    context.restore();
  }
}
