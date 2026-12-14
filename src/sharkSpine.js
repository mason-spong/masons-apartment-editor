// Body waves in a moving frame. Stations are at fixed distances along the
// spine, not fixed time offsets (a burst must not make the animal longer).
import * as T from 'three'
import { tail, vertebrae } from './abyssAnatomy.js'
const { smoothstep: smooth, clamp } = T.MathUtils
const { sin, cos, exp } = Math
const vector = () => new T.Vector3()
const spacing = tail / (vertebrae - 1)
const up = new T.Vector3(0, 1, 0)
const samples = [
  [0, 57],
  [160, 87],
  [330, 89],
  [243, 92],
  [395, 266],
  [423, 92],
  [780, 19],
  [990, 220],
]
const cutJoints = samples.map(([d]) => (d === 990 ? 803 : d))
export function spine(mesh, uniforms) {
  const joints = uniforms.backbone.value
  const cuts = samples.map(vector)
  const prev = vector(),
    point = vector(),
    ahead = vector(),
    behind = vector()
  const right = vector(),
    top = vector(),
    tangent = vector(),
    reference = vector()
  const last = vector(),
    center = vector(),
    offset = vector(),
    shift = vector()
  const watched = vector(),
    bearing = vector(),
    look = vector(),
    skull = new T.Quaternion()
  const bend = new T.Euler(),
    inverse = new T.Quaternion()
  let phase = 0,
    ventilation = 0,
    speed = 0,
    thrust = 0,
    surge = 0,
    coast = 0,
    bank = 0,
    trim = 0,
    helm = 0,
    sighting = 0
  const mix = (a, b, k) => a + (b - a) * k
  return {
    cuts,
    dorsal: cuts[4],
    caudal: cuts[7],
    get visible() {
      return mesh.visible
    },
    get speed() {
      return speed
    },
    hide() {
      mesh.visible = false
    },
    pose(position, rotation, scale, target, stroke, gape, _arch, dt, _tracking, pathAt, route) {
      const newPass = !mesh.visible
      const rate = (k) => (newPass ? 1 : 1 - exp(-k * dt))
      const kick = route?.kick ?? 0
      const ocean = route?.endless
      const rawSpeed = route?.speed ?? (newPass ? 130 : dt ? prev.distanceTo(position) / dt : speed)
      speed = mix(speed, clamp(rawSpeed, 45, 365), rate(5.5))
      prev.copy(position)
      mesh.visible = true
      mesh.position.copy(position)
      mesh.scale.setScalar(scale)
      mesh.quaternion.copy(rotation)
      mesh.updateMatrixWorld()
      inverse.copy(rotation).invert()
      // Sample ahead and behind the gill region. Ignore small derivative
      // discontinuities in the path by measuring curvature over the skull.
      const curve = (s, p) => {
        if (!pathAt) return p.set(0, 0, -s)
        pathAt(s * scale, p)
        return p
          .sub(position)
          .applyQuaternion(inverse)
          .multiplyScalar(1 / scale)
      }
      curve(-120, ahead)
      curve(120, behind)
      const yaw = clamp((ahead.x + behind.x) / 120, -0.49, 0.49)
      const pitch = clamp((ahead.y + behind.y) / 120, -0.46, 0.46)

      // A pectoral banks into the turn slightly before the trunk follows.
      // Estimate the next bend from the world-space curve, so a departure
      // stroke still has a visible weight shift even on a long glide.
      if (ocean) {
        curve(-264, ahead)
        const rudder = clamp((2 * ahead.x) / 264, -0.52, 0.52)
        helm = mix(helm, rudder, rate(3.2))
      }
      // Eyes acquire the swimmer first. The skull follows more slowly.
      // Smooth in world space: a quick bank mustn't throw the gaze off.
      watched.lerp(target, rate(16))
      bearing.subVectors(watched, position).normalize().applyQuaternion(inverse)
      const range = position.distanceTo(target)
      const attention = 1 - smooth(range, 220, 630)
      const near = 1 - smooth(range, 420, 1230)
      const inspect = route?.mode === 'inspect'
      const evasive = route?.mode === 'evade'
      const rise = route?.mode === 'feint' ? smooth(route.tangent.y, -0.34, 0.39) : 0
      // Follow laterally until the swimmer passes the shoulder. A little
      // roll exposes the eye to the diver even when the animal glides by.
      // A shallow inspection has a short window in which the shark can
      // look up the side of the bridge. Commit the front third to the
      // turn, then unload it as the observer falls behind the gills.
      // Use bearing and elevation, so this also works when the player stops.
      const abeam = smooth(bearing.z, -0.62, 0.13) * (1 - smooth(bearing.z, 0.56, 0.96))
      const glance =
        ocean && inspect
          ? abeam * smooth(position.y, -220, -105) * smooth(bearing.y, 0.09, 0.34) * near
          : 0
      sighting = mix(sighting, glance, rate(glance > sighting ? 3.3 : 2.5))
      const track = (0.3 + 0.7 * near) * (0.13 + 0.87 * smooth(bearing.z, -0.82, -0.07))
      look.lerp(bearing.multiplyScalar(track), rate(4.1))
      const tilt = look.x * (0.24 * look.y + (inspect ? 0.085 : 0.032 + 0.22 * rise))
      // The initial push loads the tail before the body reaches full speed.
      // Accelerating away and rising out of deep water use the same stroke.
      const launch = Math.max(smooth(rawSpeed - speed, 3, 34), rise * 0.6, evasive ? 0.4 : 0)
      surge = mix(surge, launch, rate(launch > surge ? 7.5 : 2.3))
      const load = ocean ? smooth(Math.abs(helm), 0.06, 0.42) : 0
      const drive = clamp(stroke + 0.28 * Math.abs(yaw) + 0.15 * surge + 0.19 * load, 0, 1)
      thrust = mix(thrust, drive, rate(2.7))
      // Roll the near socket toward a calm diver during a broadside.
      // Keep the natural bank during entry, pursuit and escape.
      const regard = inspect
        ? (1 - smooth(range, 355, 580)) *
          smooth(Math.abs(look.x), 0.25, 0.83) *
          (1 - smooth(speed, 130, 213))
        : 0
      const eyeBank = look.x * (0.2 + 0.48 * look.y)
      const counterweight = ocean ? 0.32 * yaw + 0.68 * helm : yaw
      const lean = -counterweight * (1.1 + 0.21 * surge) + tilt
      const steering = mix(lean, eyeBank, regard * (ocean ? 0.67 : 0.86))
      bank = mix(bank, clamp(steering + 0.18 * sighting * look.x, -0.61, 0.61), rate(3.7))
      trim = mix(trim, pitch, rate(3.2))
      // Stroke amplitude and cadence both change with thrust. A longer
      // recovery on the unloaded side keeps consecutive beats unequal.
      const ease = (inspect ? 0.98 : 0.57) * near * (1 - smooth(speed, 105, 174))
      coast = mix(coast, ease, rate(2.75))
      const glide =
        (1 - smooth(thrust, 0.24, 0.59)) *
        Math.max(coast, smooth(sin(0.74 * phase + 0.83), 0.25, 0.995)) *
        (1 - surge) *
        (ocean ? 0.45 - 0.29 * load : 1)
      phase +=
        dt *
        ((ocean ? 0.79 : 0.47) + 0.0073 * speed + 0.24 * thrust + 0.81 * surge + 1.82 * kick) *
        (1 - 0.37 * glide)
      ventilation += dt * (1.48 + 0.55 * thrust + 0.15 * sin(0.51 * phase))
      const draw = 0.5 - 0.5 * cos(ventilation)
      const flex =
        0.006 + 0.035 * draw * draw + 0.018 * thrust + 0.058 * attention * smooth(draw, 0.25, 1)
      uniforms.opening.value = mix(
        uniforms.opening.value,
        clamp(flex + 0.018 * gape + 0.033 * sighting, 0, 0.156),
        rate(5),
      )
      uniforms.breath.value = ventilation
      uniforms.effort.value = thrust
      uniforms.cycle.value = phase
      uniforms.steering.value.set(bank, trim, glide)
      uniforms.scull.value = sighting * look.x
      center.set(0, 0, 0)
      const power =
        ((ocean ? 0.276 : 0.21) + 0.125 * thrust + 0.044 * surge + 0.048 * load) *
        (1 - 0.42 * glide)
      reference.copy(up).applyQuaternion(inverse)
      // On submerged passes the skull, gills and shoulders pitch as a unit.
      // Couple elevation to the leading frame in gravity space so that
      // banking and the lateral tail beat remain independent. Use distance
      // along the body, never a time delay that changes with swim speed.
      // Keep the surveyed shallow transects on their exact stations
      // for deck clearance and water contact. Ease off below the piers.
      const orbit = route?.gesture === 'double-back' || route?.gesture === 'circle'
      const brace = (orbit ? 0.68 : ocean ? 0.49 : 0) * (1 - smooth(-position.y, 850, 1500))
      let neckYaw, neckPitch, nosePitch
      for (let i = 0; i < vertebrae; i++) {
        const distance = i * spacing,
          u = distance / tail
        // Centered chord through the path. A slightly longer chord at
        // the nose keeps the rigid skull on its heading through a turn.
        const w = 98 - 48 * smooth(u, 0.14, 0.85)
        curve(distance - w, ahead)
        curve(distance + w, behind)
        tangent.subVectors(ahead, behind).normalize()
        // Keep the rostrum and eye sockets together. The small change in
        // heading blends into the muscular trunk behind the gills. Take
        // some of the chord's deviation out before adding the eye lead.
        const neck = 1 - smooth(u, 0.042 + 0.05 * sighting, 0.226 + 0.162 * sighting)
        if (!i) {
          neckYaw = (0.077 + 0.148 * sighting) * look.x - 0.38 * tangent.x
          neckPitch = (0.065 + 0.057 * sighting) * look.y - 0.38 * tangent.y
        }
        if (neck > 0) {
          tangent.x += neckYaw * neck
          tangent.y += neckPitch * neck
          tangent.normalize()
        }
        if (brace && u < 0.6) {
          const elevation = Math.asin(clamp(tangent.dot(reference), -1, 1))
          if (!i) nosePitch = elevation
          else {
            const gain =
              brace * (1 - smooth(u, 0.12, 0.6)) * (1 - smooth(Math.abs(elevation), 1.1, 1.53))
            right.crossVectors(reference, tangent).normalize()
            tangent.applyAxisAngle(right, (elevation - nosePitch) * gain)
          }
        }
        // A quiet recoil about the gills, transitioning to a strong
        // lateral wave. The blade feathers as the peduncle reverses.
        const wave = phase - 5.65 * u
        const caudal = smooth(u, 0.66, 0.84)
        const driveWave = smooth(u, 0.45, 0.81) * kick
        // The pectoral girdle rocks against the loaded side before
        // the wave reaches the keel. This is visible on a close pass
        // even when the entire caudal fin is out of view.
        const shoulder = ocean ? smooth(u, 0, 0.18) * (1 - smooth(u, 0.36, 0.62)) : 0
        const lateral =
          0.049 * shoulder * sin(wave + 0.92) +
          driveWave * (0.158 * sin(wave - 0.43) + 0.093 * cos(wave)) +
          power * smooth(u, 0.105, 0.82) * sin(wave + 0.12 * sin(wave)) +
          (ocean ? 0.024 : 0.016) *
            sin(phase + 0.47) *
            (1 - smooth(u, 0, 0.17)) *
            (1 - 0.58 * glide) +
          caudal * (0.14 + 0.084 * thrust) * cos(wave) * (1 - 0.39 * glide)
        const roll =
          0.059 * shoulder * cos(wave + 0.42) +
          bank * (1 - 0.71 * smooth(u, 0.25, 0.93)) +
          0.027 * sin(wave) * smooth(u, 0.26, 0.95)
        const heave =
          0.009 * sin(0.89 * wave) * smooth(u, 0.32, 0.96) +
          driveWave * (0.094 + 0.089 * cos(wave - 0.48))
        right.crossVectors(reference, tangent).normalize()
        top.crossVectors(tangent, right)
        const m = joints[i]
        m.makeBasis(right, top, tangent)
        m.multiply(turn.makeRotationFromEuler(bend.set(heave, lateral, roll, 'ZYX')))
        tangent.setFromMatrixColumn(m, 2)
        // Trapezoidal integration retains length even on tight banks.
        if (i) center.addScaledVector(last, -0.5 * spacing).addScaledVector(tangent, -0.5 * spacing)
        last.copy(tangent)
        offset.copy(center).addScaledVector(tangent, distance)
        m.setPosition(offset)
      }
      skull.setFromRotationMatrix(joints[0]).invert()
      uniforms.attending.value
        .subVectors(watched, position)
        .applyQuaternion(inverse)
        .applyQuaternion(skull)
        .divideScalar(scale)
      // Interpolate the two same joints as the skin shader at the
      // waterline, including the stiff caudal blade's separate root.
      for (let i = 0; i < cuts.length; i++) {
        const [d, h] = samples[i],
          j = cutJoints[i] / spacing,
          k = Math.floor(j)
        const a = cuts[i].set(0, h, -d)
        shift.copy(a).applyMatrix4(joints[k + 1])
        a.applyMatrix4(joints[k])
          .lerp(shift, j - k)
          .applyMatrix4(mesh.matrixWorld)
      }
      return point.set(0, 0, -330).applyMatrix4(joints[10]).applyMatrix4(mesh.matrixWorld)
    },
  }
}
const turn = new T.Matrix4()
