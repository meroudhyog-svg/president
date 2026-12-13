# Rise to Power: The President

## Run locally

On Windows, double-click `Play Game.bat`. It starts a local Python web server and opens the game.

On other platforms, run `python3 -m http.server 8765 --bind 127.0.0.1` from this folder, then open <http://127.0.0.1:8765/>.

## 3D assets

The supplied GLB models are kept beside `index.html` because the game loads them by filename. The GLB runtime and gallery are in `glb-game-runtime.js` and `glb-gallery.js`.

The game uses Three.js 0.180.0 for GLB character animation. Its license is included at `three-runtime/LICENSE`.
