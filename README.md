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

## Experimental parallel depth texture

Choose **Parallel · depth texture (experimental)** under Viewing method.
This mode projects a continuous scene, then encodes its depth with coloured
stereo texture. Look through the image to fuse it. The coloured texture is
part of the experiment, so it looks different from **Parallel · solid**.
The solid and cross-eyed modes remain available for comparison.

The example files show the [continuous reference](examples/chess-continuous-reference.png)
and the [encoded chess stereogram](examples/chess-depth-texture.png) at maximum depth.
The reference is an ordinary perspective image, not a stereogram.

Run the depth encoding checks with `node tests/depth-stereo.cjs`.
