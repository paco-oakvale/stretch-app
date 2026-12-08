export function isGymClothing(material) {
  return material.name === "gym_shirt" || material.name === "gym_shorts";
}

export function styleGymClothing(mesh) {
  mesh.material.envMapIntensity = 0.6;
  // The shadow pass uses linear skinning. Receiving those shadows can put
  // dark streaks on the clothes where the visible shader bends them.
  mesh.receiveShadow = false;
}
