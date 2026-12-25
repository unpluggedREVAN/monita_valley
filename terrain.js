// Las mismas coordenadas alimentan el render estático y la física del vehículo.
export const MAP = { width: 3400, height: 2200, minX: -950, maxX: 950, minZ: -1050, maxZ: 1050 };
export const ROAD_HALF_WIDTH = 52;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

export function roadX(z) {
  return 66 * Math.sin(z / 265) - 25 * Math.sin(z / 91);
}

export function baseHeight(x, z) {
  const firstHill=38*smooth((z+760)/300)-38*smooth((z+360)/190);
  const longClimb=130*smooth((z-240)/560);
  return 40+(z+1050)*.045+firstHill+longClimb+11*Math.sin(x/225)+5*Math.sin((x+z)/175);
}

export function cliffEdge(z){return roadX(z)-100-14*Math.sin(z/135)}

export function bridgeBoost(z) {
  const a = Math.abs(z);
  if (a >= 180) return 0;
  if (a <= 72) return 18;
  return 18*smooth((180-a)/108);
}

export function surfaceAt(x, z) {
  const distance = Math.abs(x - roadX(z));
  const onRoad = distance < ROAD_HALF_WIDTH;
  const onBridge = onRoad && Math.abs(z) < 72;
  const river = Math.abs(z - 8 * Math.sin(x / 135)) < 67;
  const valley=z>330 && x<cliffEdge(z);
  // El terraplén se funde con el potrero sin un escalón en el borde.
  const center=roadX(z);
  const deck=baseHeight(center,z)+bridgeBoost(z);
  let height=deck+(baseHeight(x,z)-deck)*smooth((distance-ROAD_HALF_WIDTH)/104);
  if (river && !onRoad) height -= 55;
  if (valley && !onRoad) height -= 250;

  return { height, type: onBridge ? 'bridge' : onRoad ? 'road' : valley ? 'void' : river ? 'river' : 'grass' };
}

// Cámara ortográfica oblicua: debe ser idéntica en el render y en el juego.
export function project(x, y, z) {
  return { x: 1700 + (x - z) * 0.82, y: 1100 + (x + z) * 0.55 - y * 0.86 };
}
