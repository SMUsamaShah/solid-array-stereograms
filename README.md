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

## Continuous parallel viewing

Choose **Parallel · continuous** under Viewing method. If you are running the
local server, [open the chess scene at 45% depth](http://localhost:8000/?scene=chess&view=parallel&encoding=depth&range=45).
Look through the picture and bring the two guide dots together. Reduce the
display size if the dots are too far apart.

The renderer projects each mesh in every repeat. Each vertex’s depth sets
the distance to its counterpart in the next repeat. A depth buffer resolves
which surfaces are visible in each view. The materials, shadows and 4× or 8×
edge sampling work the same way as in the other views.

On a continuous checkerboard, one dark square and one light square fill
each repeat. Parallel viewing puts the foreground repeats closer together,
so the front squares are a little narrower. The rows grow taller toward
the front, and freestanding pieces grow in both dimensions.

- [Chess at maximum depth](examples/chess-depth-texture.png)
- [Identical rooks on the first and last ranks](examples/chess-rooks-45.png)
- [Ordinary perspective reference](examples/chess-continuous-reference.png)

Saved scenes from the earlier depth texture experiment load in continuous
mode using the same `encoding: "depth"` setting. **Parallel · solid** and
**Cross-eyed** remain available.

Run `node tests/depth-stereo.cjs` for the stereo and rendering checks. Use
`node tests/chess-examples.cjs` with `sharp` installed to regenerate the two
parallel PNGs.
