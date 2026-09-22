// Engine-heat colour ramp, shared by the HUD heat bar and the canvas move-path
// preview so a course that reads "amber" while you draw it matches the bar it is
// about to fill.
export function heatColor(heat: number, overheated: boolean): string {
  if (overheated || heat >= 1) return '#ff3322'
  if (heat > 0.66) return '#ff8833'
  if (heat > 0.33) return '#e0a83c'
  return '#6ae8f5'
}
