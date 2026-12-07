export class SaveController {
  constructor(template, skills) {
    this.template = template;
    this.levelSkills = skills.filter((skill) => skill.kind === "level");
    this.unlockSkills = skills.filter((skill) => skill.kind === "unlock");
    this.data = this.load();
  }

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem("incrementalTRunnerSave") || "{}");
      const savedUpgrades = saved.upgrades || {};
      const isCurrentSave = saved.version === this.template.version;
      const upgrades = { ...this.template.upgrades };
      for (const skill of this.levelSkills) {
        const oldId = this.getLegacyUpgradeId(skill.id);
        const rawLevel = isCurrentSave
          ? savedUpgrades[skill.id]
          : skill.id === "shieldCells" && savedUpgrades.shieldCells === undefined
            ? Math.max(0, Number(savedUpgrades.shield || 0) - 1)
            : savedUpgrades[skill.id] ?? savedUpgrades[oldId];
        const level = Number(rawLevel);
        upgrades[skill.id] = Number.isFinite(level)
          ? Math.max(0, Math.min(skill.maximum, Math.floor(level)))
          : 0;
      }

      const validUnlocks = new Set(this.unlockSkills.map((skill) => skill.id));
      const unlocked = isCurrentSave && Array.isArray(saved.unlocked)
        ? saved.unlocked.filter((id) => validUnlocks.has(id))
        : [];
      if (!isCurrentSave && Number(savedUpgrades.shield) > 0) unlocked.push("shieldModule");

      return {
        version: this.template.version,
        crystals: this.toCount(saved.crystals),
        totalBreaks: this.toCount(saved.totalBreaks),
        upgrades,
        unlocked: [...new Set(unlocked)]
      };
    } catch (error) {
      console.warn("Could not load saved progress.", error);
      return {
        ...this.createDefaultSave(),
        crystals: 0,
        totalBreaks: 0
      };
    }
  }

  getLegacyUpgradeId(id) {
    const aliases = { scoreCore: "score", goldRadar: "gold" };
    if (id === "shieldCells") return "shield";
    return aliases[id] || id;
  }

  createDefaultSave() {
    return {
      version: this.template.version,
      crystals: this.template.crystals,
      totalBreaks: this.template.totalBreaks,
      upgrades: { ...this.template.upgrades },
      unlocked: [...this.template.unlocked]
    };
  }

  toCount(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
  }

  getLevel(id) {
    return this.data.upgrades[id] || 0;
  }

  isUnlocked(id) {
    return id === "runnerRoot" || this.data.unlocked.includes(id);
  }

  spendCrystals(amount) {
    if (!Number.isFinite(amount) || amount < 0 || this.data.crystals < amount) return false;
    this.data.crystals -= amount;
    return true;
  }

  awardCrystals(amount) {
    this.data.crystals += this.toCount(amount);
    this.save();
  }

  addLevel(id) {
    this.data.upgrades[id] += 1;
    this.save();
  }

  unlock(id) {
    if (this.isUnlocked(id)) return;
    this.data.unlocked.push(id);
    this.save();
  }

  save() {
    try {
      localStorage.setItem("incrementalTRunnerSave", JSON.stringify(this.data));
    } catch (error) {
      console.warn("Could not save progress.", error);
    }
  }
}
