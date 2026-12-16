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

## Parallel viewing

Choose **Parallel · continuous** under Viewing method. If you are running the
local server, [open the chess scene at 45% depth](http://localhost:8000/?scene=chess&view=parallel&encoding=depth&range=45).
Look through the picture and bring the two guide dots together. Reduce the
display size if the dots are too far apart.

Both parallel views use the same perspective for nearby and distant pieces.
**Solid** fills more of the frame. **Continuous** scales the scene to give
pieces on the front rank more room. At 45% depth, the front rook in the
example below is about 1.76 times as wide as the identical rear rook.

The renderer positions each copy using the mesh's pivot. Moving an object
past the edge of a repeat keeps all its triangles together. A smaller board
leaves space between copies. At full width, one dark square and one light
square fill a repeat. Parallel viewing puts the foreground repeats closer
together, so these connected rows grow taller and a little narrower.

The same rule applies to built-in and imported models. Each vertex's
depth sets the distance to the next copy. As a mesh grows beyond half a
repeat at mid-depth, its projected width approaches the space between
copies. A mesh 100 units wide fills that space. A depth buffer resolves
which surfaces are visible in each repeat.

- [Chess at maximum depth](examples/chess-depth-texture.png)
- [Identical rooks on the first and last ranks](examples/chess-rooks-45.png)
- [Board at 71% scale, X −35 and Z 79 in Solid](examples/chess-board-71-solid.png)
- [The same board in Continuous](examples/chess-board-71-continuous.png)
- [Ordinary perspective reference](examples/chess-continuous-reference.png)

Saved scenes from the earlier depth texture experiment load in continuous
mode using the same `encoding: "depth"` setting. **Parallel · solid** and
**Cross-eyed** remain available.

Run `node tests/parallel.cjs` and `node tests/depth-stereo.cjs` for the
projection and rendering checks. Use `node tests/chess-examples.cjs` with
`sharp` installed to regenerate the four parallel PNGs.
