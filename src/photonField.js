export const N = 128,
  loop = 40,
  samples = 3,
  side = N * samples
// Two components of spatial frequency, temporal harmonic, displacement
// and initial phase. Integer frequencies wrap in both space and time.
const waves = [
  [3, 1, 1, 0.42, 0.3],
  [-1, 4, -1, 0.39, 0.9],
  [3, 4, 2, 0.31, 1.7],
  [5, -2, 2, 0.42, 1.27],
  [5, 7, -2, 0.32, 1.19],
  [7, 1, -2, 0.26, 0.32],
  [-2, 7, 2, 0.31, 3.08],
  [4, -8, 3, 0.23, 3.9],
  [11, 4, 3, 0.16, 3.25],
  [-7, 10, 3, 0.16, 2.42],
  [1, 13, -3, 0.14, 1.57],
  [14, -3, -3, 0.12, 5.02],
  [16, 8, 4, 0.095, 0.86],
  [9, -16, -3, 0.096, 0.73],
]
export function* photonField() {
  const bytes = new Uint8Array(N * N * loop)
  const flux = new Float32Array(N * N)
  const shiftX = new Float32Array(side * side)
  const shiftY = new Float32Array(side * side)
  const pattern = new Float32Array(side)
  for (let frame = 0; frame < loop; frame++) {
    shiftX.fill(0)
    shiftY.fill(0)
    flux.fill(0)
    for (const [a, b, c, power, phase] of waves) {
      const scale = (N * power) / (Math.hypot(a, b) ** 2 * Math.PI * 2)
      for (let i = 0; i < side; i++)
        pattern[i] = scale * Math.cos(2 * Math.PI * (i / side + (c * frame) / loop) + phase)
      for (let j = 0, u = 0; j < side; j++) {
        let k = (side * 32 + b * j) % side
        for (let i = 0; i < side; i++, u++) {
          shiftX[u] += a * pattern[k]
          shiftY[u] += b * pattern[k]
          k += a
          if (k >= side) k -= side
          if (k < 0) k += side
        }
      }
    }
    for (let j = 0, i = 0; j < side; j++)
      for (let k = 0; k < side; k++, i++) {
        const x = k / samples + N + shiftX[i],
          y = j / samples + N + shiftY[i]
        const u = x | 0,
          v = y | 0,
          s = x - u,
          t = y - v
        const row = (v & (N - 1)) * N,
          next = ((v + 1) & (N - 1)) * N
        const x0 = u & (N - 1),
          x1 = (u + 1) & (N - 1)
        flux[row + x0] += (1 - s) * (1 - t)
        flux[row + x1] += s * (1 - t)
        flux[next + x0] += (1 - s) * t
        flux[next + x1] += s * t
      }
    for (let i = 0; i < N * N; i++) {
      const a = flux[i] / (samples * samples)
      bytes[frame * N * N + i] = Math.min(255, Math.max(0, 67 * (a - 0.64)))
    }
    yield frame
  }
  return bytes
}
