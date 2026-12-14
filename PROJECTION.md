# Parallel projection remains unresolved

The user wants solid 3D models with normal proportions and a continuous joined scene. Parallel must preserve the depth order and the ratio between a piece's base and its supporting square. Cross-eyed currently looks right to the user. External chess stereograms must not serve as ground truth.

Parallel pair was removed at the user's request. Old scene files containing its setting open in the continuous Parallel view. Do not add it again without a request.

The current Parallel renderer still distorts solids. It computes a perspective denominator d(q), then uses G(q)/d(q) horizontally and S/d(q) vertically. G(q) varies with depth while S is constant. Matching the rook's projected width to the board square only established that both undergo the same horizontal distortion.

The exact two-square periodic checkerboard imposes a constraint. A square's width is half the distance between corresponding repeats. Parallel viewing requires that distance to fall for nearer points. Ordinary perspective requires a fixed physical square to get wider nearer the camera. Those requirements conflict for this particular repeating representation. This is not a proof that all object-array methods must use the same distortion.

An experiment using ordinary pinhole views with the horizontal stereo offset reversed preserved proportions inside the views but broke the joined surfaces at view boundaries. It was rejected and is not part of the application.

A future correction must address both model proportions and continuity. Do not report a fix based only on cell area or the rook-to-square width ratio. The retained footprint test checks placement and does not prove that the model looks normal. Validate the projected shape, binocular depth order, board relationships, occlusion and joined surfaces together.

