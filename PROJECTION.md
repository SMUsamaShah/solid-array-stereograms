# Parallel projection

The checkerboard-panel repair was prepared for user review because it changes the visual layout. No deployment is included in that preparation.

Parallel uses ordinary perspective cameras for the solid meshes. It reverses the displacement between consecutive views without applying a different horizontal magnification to the geometry.

For camera depth q, d = max(0.5, 1 + kt q). The projected coordinates in view n are

    U = center + H X/d + n (origin - 100 H/d)
    V = focusY + S (Z sin(angle) - Y cos(angle))/d

Equivalently, each view uses a translated pinhole camera with X replaced by X - 100n and its principal point shifted by n origin. Both optical axes use the same perspective denominator. The ratio H/S stays independent of scene depth. Scene framing applies a uniform zoom to H and S using the original preset bounds. Moving, hiding or resizing a model does not refit the camera.

Loose models remain complete. Joined landscape and architectural meshes extend with extra copies to fill the area between successive views. Boundaries between these surroundings follow depth rather than rectangular film strips. Shadows retain the corresponding local world coordinates. Raster samples carry the view and environment copy so shading, antialiasing and crops use the same surface.

Checkerboard inlays carry a separate geometry-role flag in the mesh material field. Every inlay stays in its original complete board view, including when applying a gold, marble or polished finish. The environment extension and depth-dependent clipping apply only to the wooden backing. This produces complete checkerboard panels connected by wood. It changes the layout from one checker pattern spanning the full image to distinct panels with wooden separators. A join cannot cut a marble square.

The geometry flag is preserved when changing a finish and removed before material shading. Cross-eyed and Orbit display the same geometry and materials as before. The original externally supplied chess image is not a correctness benchmark.

The board regression test independently intersects camera rays with the board plane and verifies every visible square's coverage, colour and view identity. It also checks that all twenty cells remain present, that wood fills the gaps, and that painting a board preserves its geometry roles. The previous renderer fails this test.

The old horizontal rescaling and the separate Perspective slider are removed. Both modes expose Depth range. Saved scenes with the removed settings are accepted. Parallel pair stays removed at the user's request.

The proportion test compares complete rasterized rook silhouettes against independent ordinary perspective cameras at eighteen placements and viewpoints. It also checks equal-length transverse segments across depth, the binocular depth order and dragging in each repeated view. The footprint test measures the actual rook base and supporting marble at both sides of all ten rows. Cross-eyed and Orbit remain pixel-identical to the prior renderer. Coverage, window grilles, sample counts, sharp zoom and crop tests are retained.

The original external chess image is not a correctness benchmark.

