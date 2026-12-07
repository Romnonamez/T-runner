const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

export class UpgradeTreeController {
  constructor(treeData, saveController, onPurchase) {
    this.treeData = treeData;
    this.saveController = saveController;
    this.onPurchase = onPurchase;
    this.world = document.getElementById("skill-tree-world");
    this.lines = document.getElementById("skill-tree-lines");
    this.nodes = document.getElementById("skill-tree-nodes");
    this.viewport = document.getElementById("skill-tree-viewport");
    this.skillsById = new Map(treeData.skills.map((skill) => [skill.id, skill]));
    this.world.style.width = `${treeData.world.width}px`;
    this.world.style.height = `${treeData.world.height}px`;
    this.lines.setAttribute("viewBox", `0 0 ${treeData.world.width} ${treeData.world.height}`);
    this.lines.setAttribute("width", treeData.world.width);
    this.lines.setAttribute("height", treeData.world.height);
    this.render();
  }

  render() {
    const scrollPosition = { left: this.viewport.scrollLeft, top: this.viewport.scrollTop };
    this.lines.replaceChildren();
    this.nodes.replaceChildren();
    this.drawConnections();
    for (const skill of this.treeData.skills) this.drawNode(skill);
    this.viewport.scrollLeft = scrollPosition.left;
    this.viewport.scrollTop = scrollPosition.top;
    document.getElementById("shop-bank").textContent = this.formatNumber(this.saveController.data.crystals);
  }

  centerRoot() {
    const root = this.skillsById.get("runnerRoot");
    this.viewport.scrollLeft = Math.max(0,
      root.x + this.treeData.world.nodeWidth / 2 - this.viewport.clientWidth / 2
    );
    this.viewport.scrollTop = 0;
  }

  drawConnections() {
    const marker = document.createElementNS(SVG_NAMESPACE, "marker");
    marker.setAttribute("id", "skill-arrow");
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", "8");
    marker.setAttribute("refY", "5");
    marker.setAttribute("markerWidth", "6");
    marker.setAttribute("markerHeight", "6");
    marker.setAttribute("orient", "auto-start-reverse");
    const arrow = document.createElementNS(SVG_NAMESPACE, "path");
    arrow.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
    arrow.setAttribute("class", "skill-arrow");
    marker.append(arrow);
    const definitions = document.createElementNS(SVG_NAMESPACE, "defs");
    definitions.append(marker);
    this.lines.append(definitions);

    for (const skill of this.treeData.skills) {
      for (const requirement of skill.requires) {
        const parent = this.skillsById.get(requirement.id);
        if (!parent) continue;
        const line = document.createElementNS(SVG_NAMESPACE, "line");
        line.setAttribute("x1", parent.x + this.treeData.world.nodeWidth / 2);
        line.setAttribute("y1", parent.y + this.treeData.world.nodeHeight);
        line.setAttribute("x2", skill.x + this.treeData.world.nodeWidth / 2);
        line.setAttribute("y2", skill.y);
        line.setAttribute("marker-end", "url(#skill-arrow)");
        line.setAttribute("class", this.isOwned(parent) && this.isOwned(skill)
          ? "skill-link is-active"
          : "skill-link");
        this.lines.append(line);
      }
    }
  }

  drawNode(skill) {
    const node = document.createElement("article");
    node.className = this.getNodeClasses(skill);
    node.style.left = `${skill.x}px`;
    node.style.top = `${skill.y}px`;

    const category = document.createElement("span");
    category.className = "skill-category";
    category.textContent = skill.category;
    const name = document.createElement("h3");
    name.textContent = skill.name;
    const description = document.createElement("p");
    description.textContent = skill.description;
    const status = document.createElement("span");
    status.className = "skill-status";
    status.textContent = this.getStatus(skill);
    const requirement = document.createElement("span");
    requirement.className = "skill-requirement";
    requirement.textContent = this.isAvailable(skill) ? "" : this.getRequirementLabel(skill);
    const action = document.createElement("button");
    action.type = "button";
    action.className = "skill-action";
    action.textContent = this.getActionLabel(skill);
    action.disabled = !this.canPurchase(skill);
    action.setAttribute("aria-label", `${skill.name}: ${action.textContent}`);
    action.addEventListener("click", () => this.purchase(skill));
    node.append(category, name, description, status, requirement, action);
    this.nodes.append(node);
  }

  getNodeClasses(skill) {
    const classes = ["skill-node"];
    if (skill.kind === "root") {
      classes.push("is-root", "is-owned");
    } else if (this.isOwned(skill)) {
      classes.push("is-owned");
    } else if (this.isAvailable(skill)) {
      classes.push("is-available");
    } else {
      classes.push("is-locked");
    }
    if (this.isMaxed(skill)) classes.push("is-maxed");
    return classes.join(" ");
  }

  isOwned(skill) {
    if (skill.kind === "root") return true;
    if (skill.kind === "unlock") return this.saveController.isUnlocked(skill.id);
    return this.saveController.getLevel(skill.id) > 0;
  }

  isAvailable(skill) {
    return skill.requires.every((requirement) => {
      if (requirement.unlocked) return this.saveController.isUnlocked(requirement.id);
      return this.saveController.getLevel(requirement.id) >= requirement.level;
    });
  }

  isMaxed(skill) {
    return skill.kind === "level" && this.saveController.getLevel(skill.id) >= skill.maximum;
  }

  canPurchase(skill) {
    if (skill.kind === "root" || !this.isAvailable(skill) || this.isMaxed(skill)) return false;
    if (skill.kind === "unlock" && this.saveController.isUnlocked(skill.id)) return false;
    return this.saveController.data.crystals >= this.getCost(skill);
  }

  getCost(skill) {
    if (skill.kind === "root") return 0;
    const level = skill.kind === "level" ? this.saveController.getLevel(skill.id) : 0;
    return Math.floor(skill.baseCost * Math.pow(skill.growth || 1, level));
  }

  getStatus(skill) {
    if (skill.kind === "root") return "NODO INICIAL";
    if (skill.kind === "unlock") {
      return this.saveController.isUnlocked(skill.id) ? "DESBLOQUEO PERMANENTE" : "HABILIDAD UNICA";
    }
    return `NIVEL ${this.saveController.getLevel(skill.id)} / ${skill.maximum}`;
  }

  getActionLabel(skill) {
    if (skill.kind === "root") return "ACTIVO";
    if (skill.kind === "unlock" && this.saveController.isUnlocked(skill.id)) return "DESBLOQUEADA";
    if (this.isMaxed(skill)) return "MAXIMO";
    if (!this.isAvailable(skill)) return "BLOQUEADA";
    return `◆ ${this.formatNumber(this.getCost(skill))}`;
  }

  getRequirementLabel(skill) {
    const names = skill.requires.map((requirement) => {
      const requiredSkill = this.skillsById.get(requirement.id);
      return requirement.unlocked
        ? requiredSkill.name
        : `${requiredSkill.name} Nv. ${requirement.level}`;
    });
    return `BLOQUEADA · ${names.join(" + ")}`;
  }

  purchase(skill) {
    if (!this.canPurchase(skill)) return;
    const cost = this.getCost(skill);
    if (!this.saveController.spendCrystals(cost)) return;
    if (skill.kind === "unlock") this.saveController.unlock(skill.id);
    else this.saveController.addLevel(skill.id);
    this.render();
    this.onPurchase();
  }

  formatNumber(value) {
    return Math.floor(value).toLocaleString("es-ES");
  }
}
