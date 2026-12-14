// Lighting groups. Positions in inches are estimates.
// The lenses and the light sources use the same coordinates and switch state.
import * as T from 'three'
import { H, home, group, box, cyl, batch } from './kit.js'

export const banks = [
  { room: 'Living', x: [68, 160], z: [157, 225, 293] },
  { room: 'Kitchen', x: [25, 73, 120], z: [27, 86] },
  { room: 'Sewing', x: [302, 368], z: [35, 105] },
  { room: 'Bedroom', x: [235, 305], z: [203, 271] },
]
export const recessed = [],
  vanities = []
export function switchLevel(mode, evening) {
  if (mode === 'on') return 1
  if (mode === 'off') return 0
  return mode === 'video' ? 1 : evening
}
function diffuser(name) {
  return Object.assign(
    new T.MeshStandardMaterial({
      color: 0xdcdad2,
      roughness: 0.58,
      emissive: 0xfff4df,
      emissiveIntensity: 0,
    }),
    { name },
  )
}

export function ceilingRig() {
  const rig = group(home)
  rig.name = 'Ceiling fixtures'
  const banksByRoom = new Map(banks.map(({ room }) => [room, diffuser('Recessed lens')]))
  for (const { room, x: xs, z: zs } of banks)
    for (const x of xs)
      for (const z of zs) {
        const lens = banksByRoom.get(room)
        const o = group(rig, x, H, z)
        cyl(o, 0, -0.072, 0, 3.66, 0.15, '#f6f5f0', 56, 3.79)
        cyl(o, 0, -0.16, 0, 3.09, 0.055, '#b7b4ab', 56, 3.16)
        cyl(o, 0, -0.197, 0, 2.91, 0.05, lens, 56, 2.98)
        recessed.push({ room, x, z, lens })
      }
  // Separate, non-emitting detectors near the hall and the two bedroom doors.
  for (const [x, z] of [
    [165, 144],
    [287, 118],
    [223, 192],
  ]) {
    const o = group(rig, x, H, z)
    cyl(o, 0, -0.24, 0, 2.82, 0.49, '#ebe9e2', 40, 2.86)
    cyl(o, 0, -0.58, 0, 2.43, 0.19, '#736e66', 40)
    cyl(o, 0, -0.97, 0, 2.31, 0.64, '#fbf9f4', 40, 2.68)
    cyl(o, 0, -1.33, 0, 0.68, 0.14, '#e9e7df', 24)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      box(o, 2.49 * Math.sin(a), -0.566, 2.49 * Math.cos(a), 0.25, 0.24, 0.26, '#ebe9e2').rotation.y = a
    }
  }
  const vent = group(rig, 208, H, 46)
  box(vent, 0, -0.19, 0, 12, 0.4, 10, 'white', 0.15)
  box(vent, 0, -0.43, 0, 10.7, 0.12, 8.8, '#79786f')
  for (let i = -6; i <= 6; i++) box(vent, 0, -0.56, i * 0.65, 10.72, 0.18, 0.28, 'white')
  batch(rig)
  rig.traverse((m) => {
    m.castShadow = false
  })
  return rig
}

// Frosted wraparound glass on a satin metal frame, mounted on the mirror.
export function vanityBar(root, width) {
  const lens = diffuser('Vanity glass')
  lens.emissive.setHex(0xfffbf4)
  const trim = new T.MeshStandardMaterial({ color: 0x858482, metalness: 0.62, roughness: 0.37 })
  const y = 82,
    z = 3.78
  const o = group(root, 0, y, z)
  o.userData.keep = true
  o.userData.circuit = root.userData.room
  box(o, 0, 0, -2.55, width - 3, 4.8, 0.73, trim, 0.14)
  box(o, 0, 0, 0, width, 5.18, 5.16, lens, 0.8)
  for (const sign of [-1, 1]) {
    // The upper and lower glass are luminous, enclosed only by narrow rails.
    for (const edge of [-1, 1]) box(o, 0, sign * 2.56, edge * 2.5, width + 0.24, 0.38, 0.4, trim, 0.14)
    for (const side of [-1, 1])
      box(o, side * (width / 2 - 0.09), sign * 2.56, 0, 0.38, 0.38, 4.8, trim, 0.12)
    box(o, sign * (width / 2 - 1.42), 0, 0, 0.35, 5.28, 5.39, trim, 0.12)
    box(o, sign * width * 0.235, 0, 2.62, 0.17, 5.1, 0.14, trim, 0.06)
  }
  vanities.push({ root, lens, width, center: new T.Vector3(0, y, z + 3) })
}
