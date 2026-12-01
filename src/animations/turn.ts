export function remainingTurn(rotation: number): number {
  return (360 - (rotation % 360)) % 360
}
