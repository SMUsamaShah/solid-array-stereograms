# Parallel projection

Parallel uses ordinary perspective cameras for the solid meshes. It reverses the displacement between consecutive views without applying a different horizontal magnification to the geometry.

For camera depth q, d = max(0.5, 1 + kt q). The projected coordinates in view n are

    U = center + H X/d + n (origin - 100 H/d)
    V = focusY + S (Z sin(angle) - Y cos(angle))/d

Equivalently, each view uses a translated pinhole camera with X replaced by X - 100n and its principal point shifted by n origin. Both optical axes use the same perspective denominator. The ratio H/S stays independent of scene depth. Scene framing applies a uniform zoom to H and S using the original preset bounds. Moving, hiding or resizing a model does not refit the camera.

Loose models remain complete. Joined landscape and architectural meshes extend with extra copies to fill the area between successive views. Boundaries between these surroundings follow depth rather than rectangular film strips. Shadows retain the corresponding local world coordinates. Raster samples carry the view and environment copy so shading, antialiasing and crops use the same surface.

This removes the former constraint that exactly two board squares fill every repeat. Complete squares get larger toward the viewer, and each rook keeps its proportion of its supporting square. Transitions between extended ground sections can still produce irregular partial cells at strong depth. The output is a stereoscopic array of camera views with a repeated environment. Its ground has joins between views. Do not claim that those ground joins are perfect.

The old horizontal rescaling and the separate Perspective slider are removed. Both modes expose Depth range. Saved scenes with the removed settings are accepted. Parallel pair stays removed at the user's request.

The proportion test compares complete rasterized rook silhouettes against independent ordinary perspective cameras at eighteen placements and viewpoints. It also checks equal-length transverse segments across depth, the binocular depth order and dragging in each repeated view. The footprint test measures the actual rook base and supporting marble at both sides of all ten rows. Cross-eyed and Orbit remain pixel-identical to the prior renderer. Coverage, window grilles, sample counts, sharp zoom and crop tests are retained.

The original external chess image is not a correctness benchmark.

