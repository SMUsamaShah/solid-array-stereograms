# Solid Array Stereograms

Parallax is a browser studio for building and viewing stereograms from repeating arrays of 3D objects. It supports parallel and cross-eyed viewing, scene editing, depth maps, orbit inspection, and image export.

## Run locally

Serve this directory over HTTP from the repository root.

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` in a browser. The studio uses a Web Worker for rendering, so serving the files is recommended over opening the HTML file directly.

## Source files

- `index.html` and `studio.js` contain the solid scene editor and its interface.
- `mesh.js` contains the built-in 3D models and starter scenes.
- `worlds.js` provides the geometry and presets for Lantern Tide, The Coral Vault and Port Aurora. The page and worker both load it before `mesh.js`.
- `optics.js` contains the camera, projection, rasterization, and stereo rendering code.
- `render-worker.js` runs the renderer in a worker.
- `layers.html`, `app.js`, `engine.js`, and `art.js` contain the earlier layer editor and renderer.
- `previews/` contains the bundled scene and model previews.

The bundled fonts are covered by the license in `OFL.txt`.

## Original source history

The original Parallax Git commits are included in this branch. The original
project kept its browser files in `dist/`. The current root contains those
same files, and the restored tests under `tests/` reference the root files.
The original file layout remains available in the historical commits.

The preview and render scripts use the optional Node.js package `sharp`.

## Exploring the scenes

Select the current scene title to open the gallery. Search **Add object** by object or scene name to reuse a model. **Orbit 3D** lets you inspect a single model or the whole scene.

| Scene | Details to look for |
| --- | --- |
| [Lantern Tide](http://localhost:8000/?scene=tide&view=parallel) | A five-storey pagoda and flowering cherries behind a floating torii |
| [The Coral Vault](http://localhost:8000/?scene=abyss&view=parallel) | A glass observation pod, moon jellies and shoals between submerged arches |
| [Port Aurora](http://localhost:8000/?scene=aurora&view=parallel) | Airships, floating windmills, waterfalls and rope footbridges |
| [Iron Crossing](http://localhost:8000/?scene=bridge&view=parallel) | Steel portals and a railway deck above the river |
| [Paris Courtyards](http://localhost:8000/?scene=paris&view=parallel) | Glazed windows with recessed rooms and open sightlines |

Remove `&view=parallel` for the Cross-eyed version. The depth slider runs from 0% to 90%. Append `&range=90` to start at maximum depth. In Parallel, look through the scene until the middle dot comes into focus. Zoom out if the dots are too far apart.

**Depth range** changes horizontal stereo separation while the camera stays fixed. At 0% both methods repeat the same perspective view. As depth increases, nearby points repeat farther apart in Cross-eyed view and closer together in Parallel. Distant points do the reverse. At any given depth, the two spacings average to **Repeat width**, the spacing at ground level at Z = 0. The focus dots mark this distance.

Both viewing methods share the same angle, horizon, scale and repeat width. The editor fits the lens and depth span to the visible geometry when you move, resize, rotate, hide or delete a model. Starter scenes provide a reference for this fit. Older projects use the camera that was active when saved. The editor ignores the former manual span and alternate camera.

A repeat is 100 model units wide. In both modes, narrower objects keep ordinary perspective around their pivots. Continuous scenery follows the stereo spacing to meet its neighbours. The chess preset uses a walnut table. The original marble board is available separately.

The **Glass** finish applies to the whole mesh. Select **Original** to preserve mixed materials such as clear windows set into solid stone. Glass uses tinted transmission, angle-dependent reflections and up to eight depth-sorted interfaces per sample. It does not simulate refraction. Picking and the depth map include the nearest glass surface.

## Tests and preview generation

Run from the repository root with Node.js.

```sh
node tests/geometry.cjs
node tests/parallel.cjs
node tests/depth.cjs
node tests/quality.cjs
node tests/worlds.cjs
```

With `sharp` installed, run `node tests/previews.cjs` to generate all previews. Pass scene keys or `models` to update a subset, for example `node tests/previews.cjs bridge paris models`. The bridge has a separate palette thumbnail so generating model icons keeps its full-size scene preview intact.
