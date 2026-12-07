# Incremental T-Runner

A 2D endless runner made with HTML5 Canvas, CSS, and vanilla JavaScript modules. It uses no game engine, runtime libraries, or external art assets.

## Run locally

The game loads ES modules and JSON data, so serve the project over HTTP instead of opening the HTML file directly. In VS Code, use a local static-server extension such as Live Server, or run `py -m http.server 8000` from the project directory and open `http://localhost:8000`.

Progress is stored in browser `localStorage`. Existing version 1 and 2 saves are migrated automatically.

## Controls

- **Space**, **Up**, or click/tap the game area: jump.
- **Down** or **S**: duck.
- **F** or **X**: shoot after unlocking the pulse pistol.
- **Esc**: pause or resume.

## Gameplay and skills

Obstacle speed and spawn pressure climb as a run lasts. Keeping a streak also increases that pressure; the time-based difficulty multiplier increases score instead. Both reset on death.

Spend crystals in the connected skill tree. It starts at the runner instinct node and branches into scoring, movement, survival, resources, and weapons. Some nodes are one-time permanent unlocks; others can be upgraded repeatedly after meeting their linked prerequisites. The pulse pistol shoots drones for five times their normal points, with a burst effect on impact. Later weapon skills add rapid fire, piercing shots, automatic targeting, and splash damage.

Reach 999,999 points in one run to break the counter. The standard ending requires at least one counter break and three minutes of active running; ten breaks in a single run unlock the secret ending.

## Project structure

- `index.html`: game page.
- `data/`: JSON game configuration, skill tree, and new-save template.
- `resources/`: image, sound, and music asset folders.
- `scripts/app.js`: main `Game` class and application entry point.
- `scripts/types/`: player, obstacle, projectile, and particle classes.
- `scripts/controllers/`: save, difficulty, obstacle, weapon, and skill-tree controllers.
- `styles/`: game styles.

The current visuals are drawn on Canvas, so the resource folders are ready for future assets and contain no third-party files.
