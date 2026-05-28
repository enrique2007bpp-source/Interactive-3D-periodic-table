# Periodic Table 3D

Interactive 3D periodic table with multiple views and full element details.

## Files

| File       | Description                                  |
|------------|----------------------------------------------|
| index.html | Main HTML entry point                        |
| style.css  | All styles (dark space theme)                |
| data.js    | 118 elements with physical properties        |
| app.js     | Three.js 3D engine, interactions, animation  |

## How to run

Just open `index.html` in a modern browser.
Requires internet connection to load Three.js from CDN.

## Views

| Button  | Description                                      |
|---------|--------------------------------------------------|
| Table   | Classic periodic table layout, floating in 3D    |
| Look    | All elements form a rotating sphere (drag to spin)|
| Periods | Elements arranged in spirals by period           |
| Mass    | Elements sorted by atomic mass as a wave         |

## Interactions

- **Hover** any element → see its details in the side panel
- **Click** an element → pin the details panel
- **Scroll** → zoom in / out
- **Drag** (in Look mode) → rotate the sphere
- **Search bar** → filter by name, symbol, or atomic number
- **Legend** → click a category to isolate it

## Tech stack

- Three.js r128 (via CDN)
- Vanilla JS / CSS
- Canvas API (background particles + element textures)
