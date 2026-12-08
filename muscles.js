// Target muscle group masks for all 46 exercises + procedural studio fabric/mat textures.
// Channels:
//   m0 = [hamstrings, calves, quads_hipflex, glutes_outerhip]
//   m1 = [adductors,  back_spine, side_lats, shoulders_chest]

export const MUSCLE_NAMES = [
  "Hamstrings", "Calves & Ankles", "Quads & Hip Flexors", "Glutes & Outer Hips",
  "Inner Thighs", "Back & Spine", "Side Body & Lats", "Shoulders & Chest",
];

const M = {
  down_dog:           [[1.0, 0.9, 0.0, 0.2], [0.0, 0.4, 0.5, 0.7]],
  wide_down_dog:      [[1.0, 0.8, 0.0, 0.2], [0.6, 0.4, 0.4, 0.7]],
  standing_fold:      [[1.0, 0.6, 0.0, 0.3], [0.0, 0.7, 0.0, 0.0]],
  bear:               [[1.0, 0.4, 0.0, 0.3], [0.0, 0.7, 0.5, 0.5]],
  standing_half_moon: [[0.2, 0.0, 0.0, 0.3], [0.3, 0.3, 1.0, 0.5]],
  single_leg_fold:    [[1.0, 0.6, 0.0, 0.2], [0.2, 0.6, 0.0, 0.0]],
  half_front_split:   [[1.0, 0.7, 0.3, 0.2], [0.0, 0.3, 0.0, 0.0]],
  pigeon:             [[0.2, 0.0, 0.7, 1.0], [0.3, 0.3, 0.0, 0.0]],
  figure4:            [[0.2, 0.0, 0.0, 1.0], [0.2, 0.3, 0.0, 0.0]],
  seated_cross_shin:  [[0.0, 0.0, 0.0, 0.9], [0.4, 0.6, 0.0, 0.0]],
  saddle:             [[0.0, 0.4, 1.0, 0.0], [0.0, 0.5, 0.0, 0.4]],
  half_saddle:        [[0.0, 0.4, 1.0, 0.0], [0.0, 0.4, 0.0, 0.3]],
  tall_saddle:        [[0.0, 0.5, 0.9, 0.0], [0.0, 0.2, 0.0, 0.0]],
  toe_saddle:         [[0.0, 1.0, 0.6, 0.0], [0.0, 0.0, 0.0, 0.0]],
  saddle_archer:      [[0.0, 0.3, 0.6, 0.0], [0.0, 0.2, 0.4, 1.0]],
  archer:             [[0.0, 0.0, 0.0, 0.0], [0.0, 0.2, 0.4, 1.0]],
  eagle:              [[0.0, 0.0, 0.0, 0.2], [0.0, 0.5, 0.3, 1.0]],
  rack:               [[0.0, 0.0, 0.0, 0.0], [0.0, 0.2, 0.3, 1.0]],
  frog:               [[0.0, 0.0, 0.2, 0.5], [1.0, 0.2, 0.0, 0.0]],
  bound_angle:        [[0.0, 0.0, 0.0, 0.5], [1.0, 0.4, 0.0, 0.0]],
  seated_straddle:    [[0.7, 0.0, 0.0, 0.2], [1.0, 0.5, 0.0, 0.0]],
  half_seated_frog:   [[0.6, 0.0, 0.4, 0.3], [1.0, 0.4, 0.0, 0.0]],
  happy_baby:         [[0.5, 0.0, 0.0, 0.7], [1.0, 0.5, 0.0, 0.0]],
  lizard:             [[0.3, 0.0, 1.0, 0.6], [0.6, 0.2, 0.0, 0.0]],
  leaning_lizard:     [[0.3, 0.0, 0.9, 0.8], [0.7, 0.2, 0.0, 0.0]],
  twisted_lizard:     [[0.0, 0.0, 1.0, 0.6], [0.4, 0.4, 0.3, 0.4]],
  dragon:             [[0.0, 0.2, 1.0, 0.4], [0.3, 0.2, 0.0, 0.0]],
  low_dragon:         [[0.2, 0.2, 1.0, 0.5], [0.5, 0.2, 0.0, 0.0]],
  fragon:             [[0.2, 0.0, 0.8, 0.6], [0.9, 0.2, 0.0, 0.0]],
  banana:             [[0.0, 0.0, 0.3, 0.4], [0.0, 0.3, 1.0, 0.5]],
  cat_pose:           [[0.0, 0.0, 0.0, 0.2], [0.0, 1.0, 0.3, 0.4]],
  cow_pose:           [[0.0, 0.0, 0.2, 0.0], [0.0, 0.9, 0.2, 0.5]],
  childs_pose:        [[0.0, 0.2, 0.3, 0.6], [0.2, 1.0, 0.6, 0.5]],
  childs_shoulders:   [[0.0, 0.2, 0.2, 0.5], [0.0, 0.7, 0.8, 1.0]],
  puppy_dog:          [[0.0, 0.0, 0.0, 0.0], [0.0, 0.8, 0.8, 1.0]],
  sphinx:             [[0.0, 0.0, 0.4, 0.0], [0.0, 1.0, 0.2, 0.5]],
  supine_twist:       [[0.6, 0.0, 0.0, 0.9], [0.0, 1.0, 0.6, 0.3]],
  double_knee_twist:  [[0.0, 0.0, 0.0, 0.7], [0.0, 1.0, 0.6, 0.4]],
  cross_body_twist:   [[0.0, 0.0, 0.0, 0.9], [0.0, 1.0, 0.4, 0.3]],
  thread_needle:      [[0.0, 0.0, 0.0, 0.0], [0.0, 0.8, 0.5, 1.0]],
  thread_flat_needle: [[0.0, 0.0, 0.0, 0.0], [0.0, 0.6, 0.4, 1.0]],
  double_flat_needle: [[0.0, 0.0, 0.0, 0.0], [0.0, 0.5, 0.4, 1.0]],
  twisted_cross:      [[0.0, 0.0, 0.3, 0.3], [0.0, 0.5, 0.3, 1.0]],
  wrist_leans:        [[0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.5]],
  flipped_palm:       [[0.0, 0.0, 0.0, 0.0], [0.0, 0.0, 0.0, 0.5]],
  breathing:          [[0.0, 0.0, 0.0, 0.0], [0.0, 0.5, 0.4, 0.4]],
};

export function getMuscleMask(id) {
  return M[id] || [[0, 0, 0, 0], [0, 0, 0, 0]];
}

export function getMuscleLabels(id) {
  const [m0, m1] = getMuscleMask(id);
  const all = [...m0, ...m1];
  return MUSCLE_NAMES.filter((_, i) => all[i] >= 0.65);
}

export function makeMatTexture(THREE, baseColor = "#1c6b60") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle rubber yoga-mat stipple grain
  const img = ctx.getImageData(0, 0, 256, 256);
  let seed = 1337;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 14;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
  // Subtle alignment center line
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, 256); ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
