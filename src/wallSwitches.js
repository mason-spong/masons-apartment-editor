import * as T from 'three'
import { box, group, item, rod } from './kit.js'
import { cuts } from './architecture.js'

const east = Math.PI / 2,
  west = -east

// Finished wall faces in inches. The two living room stations share a circuit.
// Keep the switch at the entrance clear of the lamp on the shoe cabinet.
const locations = [
  ['Living', 30, 143, east, [-1, 0]], // under the coat hooks
  ['Living', 199.7, 169, Math.PI], // exposed end of the wall alongside the hall cabinet
  ['Kitchen', 124, 117, west], // end of the refrigerator backing, facing the aisle
  ['Bath', 235, 101, 0], // hall side of latch jamb, clear of the linen rack
  ['Sewing', 258, 99, 0], // short closet return inside the doorway
  ['Bedroom', 243, 173, 0], // between the casing and the sliding wardrobe
  ['En suite', 342, 240, east], // latch side inside the bathroom
]

export function wallSwitches() {
  return locations.map(([room, x, z, yaw, side = 0]) => {
    const root = item('Switch', 'shell', room, x, 45, z, yaw)
    root.userData.circuit = room
    const plate = group(root)
    plate.userData.keep = true
    cuts.push([plate, side])
    const enamel = '#faf7ef',
      inset = '#635f55'
    box(plate, 0, 0, 0.12, 2.94, 4.68, 0.25, enamel, 0.12)
    box(plate, 0, 0, 0.255, 1.65, 2.82, 0.12, inset, 0.055)
    for (const y of [-1.91, 1.91]) {
      rod(plate, [0, y, 0.237], [0, y, 0.28], 0.111, enamel)
      box(plate, 0, y, 0.285, 0.162, 0.032, 0.018, inset).rotation.z = 0.11 * y
    }

    // Keep the pivot and locator intact when the static hardware is batched.
    const rocker = group(plate, 0, 0, 0.37)
    rocker.userData.keep = true
    box(rocker, 0, 0, 0, 1.51, 2.66, 0.35, '#f7f4ed', 0.079)
    const locator = box(
      rocker,
      0,
      -0.96,
      0.18,
      0.5,
      0.11,
      0.035,
      new T.MeshStandardMaterial({
        name: 'Switch locator',
        color: 0xa49782,
        roughness: 0.48,
        emissive: 0xffae54,
      }),
      0.016,
    )
    locator.userData.keep = true
    const target = root.localToWorld(new T.Vector3(0, 0, 0.55))
    function setLevel(level) {
      // Press in at the top for on. A soft amber slit finds the rocker in the dark.
      const on = level > 0.001
      rocker.rotation.x = on ? -0.126 : 0.126
      locator.material.emissiveIntensity = on ? 0 : 0.82
    }
    setLevel(0)
    return { room, root, target, setLevel }
  })
}
