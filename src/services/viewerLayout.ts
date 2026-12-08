export function calculatePageWidth(
  sourceWidth: number,
  sourceHeight: number,
  targetHeight: number
): number {
  if (sourceWidth <= 0 || sourceHeight <= 0 || targetHeight <= 0) return targetHeight * 0.707
  return targetHeight * (sourceWidth / sourceHeight)
}

export function calculateFitDistance(
  containerWidth: number,
  containerHeight: number,
  pageWidth: number,
  pageHeight: number,
  fovDegrees = 45
): number {
  const safeWidth = Math.max(1, containerWidth)
  const safeHeight = Math.max(1, containerHeight)
  const aspect = safeWidth / safeHeight
  const fovY = (fovDegrees * Math.PI) / 180
  const fovX = 2 * Math.atan(Math.tan(fovY / 2) * aspect)
  const distanceForWidth = (pageWidth + 48) / Math.tan(fovX / 2)
  const distanceForHeight = (pageHeight / 2 + 48) / Math.tan(fovY / 2)
  return Math.max(distanceForWidth, distanceForHeight)
}
