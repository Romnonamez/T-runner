export class DifficultyController {
  constructor(config) {
    this.config = config;
    this.elapsed = 0;
  }

  update(deltaTime) {
    this.elapsed += deltaTime;
  }

  reset() {
    this.elapsed = 0;
  }

  getTimeMultiplier() {
    const { timeRampSeconds, maximumTimeMultiplier } = this.config.difficulty;
    return 1 + Math.min(maximumTimeMultiplier - 1, this.elapsed / timeRampSeconds);
  }

  getStreakMultiplier(combo, comboLensUnlocked) {
    const difficulty = this.config.difficulty;
    const perObstacle = comboLensUnlocked
      ? difficulty.stabilizedStreakMultiplierPerObstacle
      : difficulty.streakMultiplierPerObstacle;
    const maximum = comboLensUnlocked
      ? difficulty.stabilizedMaximumStreakMultiplier
      : difficulty.maximumStreakMultiplier;
    return 1 + Math.min(maximum - 1, Math.max(0, combo - 1) * perObstacle);
  }

  getWorldMultiplier(combo, engineLevel, comboLensUnlocked) {
    const streakMultiplier = this.getStreakMultiplier(combo, comboLensUnlocked);
    const engineMultiplier = 1 + engineLevel * 0.04;
    return this.getTimeMultiplier() * streakMultiplier * engineMultiplier;
  }

  getSpeed(combo, engineLevel, comboLensUnlocked) {
    const { baseSpeed, maximumSpeed } = this.config.movement;
    return Math.min(maximumSpeed, baseSpeed * this.getWorldMultiplier(combo, engineLevel, comboLensUnlocked));
  }

  getSpawnInterval(combo, engineLevel, comboLensUnlocked) {
    const { baseSpawnInterval, minimumSpawnInterval } = this.config.obstacles;
    const worldMultiplier = this.getWorldMultiplier(combo, engineLevel, comboLensUnlocked);
    return Math.max(minimumSpawnInterval, baseSpawnInterval / worldMultiplier);
  }

  getDroneChance() {
    const { baseDroneChance, maximumDroneChance } = this.config.obstacles;
    const timeProgress = this.getTimeMultiplier() - 1;
    return Math.min(maximumDroneChance, baseDroneChance + timeProgress * 0.3);
  }
}
