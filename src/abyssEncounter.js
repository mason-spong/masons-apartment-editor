import * as T from 'three'
import { soundings } from './sharkSoundings.js'
const { smoothstep: step, clamp } = T.MathUtils
const { sin, cos } = Math
const V = () => new T.Vector3()
const vec4 = () => new T.Vector4(0, 0, 0, 0)
const scale = 0.91
export function encounter(
  animal,
  visitor,
  iris,
  piers,
  overDeck,
  surf = vec4(),
  caudal = vec4(),
  dorsal = vec4(),
  current = () => {},
  { endless = false } = {},
) {
  const head = V(),
    tangent = V(),
    before = V(),
    after = V(),
    gaze = V(),
    previous = V()
  const rot = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ')
  // Memory survives route changes and is cleared only on leaving the room.
  const temperament = { curiosity: 0, caution: 0, familiarity: 0, agitation: 0 }
  let pacing = 0,
    floatAge = 0,
    outOfView = 0,
    startled = 0
  const result = {
    temperament,
    endless,
    gesture: 'patrol',
    kick: 0,
    phase: 'quiet',
    mode: 'transit',
    pass: 0,
    head,
    tangent,
    scale,
    nearest: Infinity,
    speed: 0,
  }
  const route = soundings(piers, overDeck, endless)
  let active, alert, chasing, travel, distance, speed, turn, style, wakeAge, wakeEnd
  function reset() {
    active = false
    Object.assign(temperament, { curiosity: 0.38, caution: 0.52, familiarity: 0, agitation: 0 })
    outOfView = floatAge = pacing = startled = result.kick = 0
    result.gesture = 'patrol'
    result.mode = 'transit'
    result.pass = turn = wakeAge = wakeEnd = 0
    visitor.set(0, 0, 0, 0)
    iris.set(0, 0, 0, 0)
    surf.set(0, 0, 0, 0)
    caudal.set(0, -1600, 0, 0)
    dorsal.set(0, -1600, 0, -1600)
    animal.hide()
    result.speed = 0
    result.phase = 'quiet'
    result.nearest = Infinity
  }
  reset()
  const forecast = V(),
    stroke = V(),
    tracked = V(),
    plannedStroke = V()
  let adjusted, wet, diveAge, dived, floating, skim
  function begin(p, submerged, splice = false) {
    // Retain the pass number when changing the approach in deep water.
    if (splice) turn--
    adjusted = splice
    wet = submerged
    skim = floating
    tracked.copy(p)
    plannedStroke.copy(stroke)
    diveAge = 0
    dived = false
    // Swimmers can change direction. Aim only a few strokes ahead.
    // At deck speed, anticipate the next bend of the service walkway.
    forecast.copy(p)
    if (!endless) {
      if (turn && submerged && Math.hypot(stroke.x, stroke.z) > 18) {
        const far = p.z < -3180
        forecast.addScaledVector(stroke, pacing > 0.52 ? (splice ? 7.5 : 10.2) : splice ? 4.5 : 6.5)
        forecast.y = clamp(p.y + stroke.y * 1.5, -882, -78)
        forecast.x = clamp(forecast.x, far ? -2700 : -1640, far ? 2700 : 1640)
        forecast.z = clamp(forecast.z, far ? -7370 : -2810, far ? -3530 : 80)
      } else if (turn && !submerged) forecast.addScaledVector(stroke, floating ? 5.5 : 10)
      if (turn && !submerged && !floating && p.z < -1150 && p.z > -2200 && stroke.length() > 35)
        forecast.z = Math.min(forecast.z, -1790)
      if (turn && !submerged && !floating && p.z < -2350 && p.z > -3180 && stroke.z < -28)
        forecast.z = -3900
      if (turn && !submerged && !floating && p.z < -3300 && p.z > -4140 && stroke.length() > 76)
        forecast.z = -4800
    }
    // The first submerged return investigates a swimmer directly.
    // Desynchronize subsequent fast passes from the alternating banks.
    const { curiosity, caution, agitation, familiarity } = temperament
    const interest = curiosity + 0.43 * familiarity - 0.4 * caution - 0.82 * agitation
    const shadow = pacing > 0.42 && Math.hypot(stroke.x, stroke.z) > 18
    const feint =
      agitation < 0.36 &&
      ((turn === 1 && (!shadow || splice)) ||
        (!shadow && turn > 2 && Math.sin(turn * 2.332 + interest * 1.28) > 0.65 && interest > 0.18))
    style = !submerged ? 'patrol' : feint ? 'feint' : 'inspect'
    distance = route.begin(p, submerged, turn, gaze, distance, forecast, feint, splice, {
      interest,
      outOfView,
      floating,
      shadow,
      stroke,
      caution,
      familiarity,
    })
    result.gesture = route.gesture
    if (endless)
      style = route.gesture === 'skim' ? 'patrol' : route.gesture === 'feint' ? 'feint' : 'inspect'
    if (style === 'feint' && result.gesture === 'inspect') style = 'inspect'

    result.pass = turn + 1
    active = true
    chasing = alert = travel = 0
    pathAt(0, head)
    tangent.subVectors(pathAt(-4, after), pathAt(4, before)).normalize()
    if (!turn) {
      speed = 165
      stroke.set(0, 0, 0)
    }
    previous.copy(p)
    turn++
  }
  function pathAt(behind, out) {
    return route.at(distance - behind, out)
  }
  const sweep = V(),
    velocity = V(),
    predicted = V(),
    normal = V()
  function sense(p, dt) {
    const m = temperament,
      range = sweep.subVectors(p, head).length()
    const approach = -velocity.dot(sweep.normalize())
    const swim = Math.hypot(stroke.x, stroke.z),
      speed = velocity.length()
    const close = 1 - step(range, 420, 1040)
    const diving = step(-velocity.y, 16, 72)
    const toward = step(approach, 22, 74)
    const calm = (1 - step(speed, 12, 88)) * (1 - toward)
    const watched = step(-sweep.dot(gaze), 0.18, 0.8)
    const startledBy = close * Math.max(toward, diving * 0.58)
    const adapt = (x, target, k) => x + (target - x) * (1 - Math.exp(-dt * k))
    pacing = adapt(pacing, step(swim, 11, 41), 0.78)
    m.familiarity = adapt(m.familiarity, 1, close * (0.026 + 0.032 * calm))
    m.agitation = adapt(m.agitation, startledBy, startledBy > m.agitation ? 2.5 : 0.053)
    m.caution = adapt(
      m.caution,
      clamp(0.47 - 0.35 * m.familiarity + 0.62 * m.agitation, 0, 1),
      0.23,
    )
    m.curiosity = adapt(
      m.curiosity,
      (0.25 + 0.25 * calm + 0.25 * watched + 0.25 * pacing) * (1 - m.agitation),
      0.044 + close * 0.19,
    )
  }
  function steer(p, dt) {
    if (!dt) return
    velocity
      .subVectors(p, previous)
      .multiplyScalar(1 / dt)
      .clampLength(0, 129)
    stroke.lerp(velocity, 1 - Math.exp(-dt * 2))
    travel += p.distanceTo(previous)
    sense(p, dt)
    startled = Math.max(0, startled - dt)
    // Estimate a crossing with the near flank several seconds upstream.
    // A dive alters only the forthcoming part of the sounding, keeping
    // all previously crossed points fixed, even during acceleration.
    if (alert) chasing += dt
    let risk = Infinity,
      aheadRisk = Infinity
    const moving = velocity.lengthSq() > 36
    let clearance = Infinity
    for (let s = -840; s <= 1060; s += 92) {
      const ahead = clamp((s + 295) / speed, 0, 3.6)
      predicted.copy(p).addScaledVector(velocity, ahead)
      risk = Math.min(risk, pathAt(-s, sweep).distanceTo(predicted))
      if (s >= 0) aheadRisk = Math.min(aheadRisk, sweep.distanceTo(predicted))
      if (s < 108) clearance = Math.min(clearance, sweep.distanceTo(p))
    }
    // A close brush alongside the tail renews the escape stroke even
    // if a predicted intercept at the snout triggered a dive seconds ago.
    if (clearance < 224 && moving && p.y < 8 && !startled) {
      startled = 3.2
      temperament.agitation = 1
      if (alert && chasing > 1.4) chasing = 0.9
    }
    if (
      !alert &&
      moving &&
      travel > 12 &&
      p.y < 8 &&
      risk < (endless ? 249 : 327) + 24 * temperament.agitation
    ) {
      alert = 1
      temperament.agitation = Math.max(temperament.agitation, 0.72)
      // A tail brush drives a kick, but shouldn't jerk an already
      // departing head into a second dive.
      if (!endless || aheadRisk < 328)
        route.avoid(
          distance + 24,
          470 + 104 * temperament.agitation,
          head.y < -865 && tangent.y > 0.4 ? 1490 : 990,
        )
    }
  }
  // A pressure front deflects last-second attempts to intercept a
  // passing tail. The room resolves the displacement against the floor,
  // the walls and the piers. Never tug at a stationary observer.
  function bow(p, dt) {
    if (!alert || travel < 22 || !dt || p.y > 8) return
    let strength = 0
    for (let d = -75; d <= 930; d += 48) {
      pathAt(d, sweep).sub(p)
      const span = step(d, 28, 169) * (1 - step(d, 329, 589))
      const tail = step(d, 602, 798)
      const reach = 187 + 92 * span + 19 * tail
      const dy = sweep.y
      const height = dy < 0 ? 287 : 170
      const r = Math.hypot(sweep.x, sweep.z)
      const push =
        (1 - step(r, reach - 20, reach + 62)) * (1 - step(Math.abs(dy), height - 57, height))
      if (push > strength) {
        normal.set(-sweep.x, 0, -sweep.z).normalize()
        strength = push
      }
    }
    const limit = Math.min(99, velocity.length() * 1.23) * strength
    if (limit > 0) current(p, normal.x * limit * dt, normal.z * limit * dt)
  }
  // Each height comes from the deformed skin. A fin vanishes into the
  // water before its wake does, so pin the last cut while the foam disperses.
  function wake(base, dt) {
    const a = animal.dorsal,
      b = animal.caudal
    const power = step((a.y + 12) / scale, -52, 150)
    if (power > 0 && power >= visitor.z - dt * 0.58) {
      wakeAge += dt
      wakeEnd = 0
      dorsal.set(a.x, a.y, a.z, base.y)
      visitor.set(base.x, base.z, power, scale)
      surf.set(sin(euler.y), cos(euler.y), wakeAge, 0)
    } else if (wakeAge) {
      wakeEnd += dt
      surf.w = wakeEnd
      visitor.z = Math.max(0, visitor.z - dt * 0.5)
      if (wakeEnd > 2) wakeAge = 0
    }
    const tailPower = step((b.y + 12) / scale, -52, 21)
    if (tailPower > 0 && tailPower >= caudal.w - dt) {
      caudal.set(b.x, b.y, b.z, tailPower)
    } else if (caudal.w > 0) {
      caudal.w = Math.max(0, caudal.w - dt)
    }
  }

  const incoming = V(),
    outgoing = V(),
    corner = V()
  // Brake upstream of tight bends. Reserve most of the maximum thrust
  // for the approach, and unload it as the broadside swings into view.
  function cornerSpeed() {
    let limit = 342
    for (let s = 0; s <= 270; s += 45) {
      pathAt(-s, corner)
      incoming.subVectors(corner, pathAt(72 - s, before)).normalize()
      outgoing.subVectors(pathAt(-72 - s, after), corner).normalize()
      const turn = incoming.distanceTo(outgoing)
      limit = Math.min(limit, 62 / Math.max(0.001, turn) + Math.max(0, s - 86) * 0.53)
    }
    return Math.max(96, limit)
  }
  function update(camera, dt, submerged, clock, swimming = false) {
    floating = swimming && !submerged
    floatAge = floating ? floatAge + dt : 0
    dt = clamp(dt, 0, 0.1)
    const p = camera.position
    camera.getWorldDirection(gaze)
    if (!active && (dt > 0 || p.z < -40)) begin(p, submerged)
    if (active && distance > route.length - 265) begin(p, submerged)
    if (active) {
      steer(p, dt)
      // A player can stop to watch, double back, or slip overboard.
      // Compare with the anticipated stroke, not the distance traveled.
      // Splice at most once under the veil. The exposed skeleton stays
      // on the stations it already visited.
      if (endless) tracked.addScaledVector(plannedStroke, dt)
      const changedCourse = endless
        ? tracked.distanceTo(p) > 515 ||
          (submerged !== wet && Math.abs(p.y + 12) > 85) ||
          (floatAge > 2 && !skim && Math.abs(p.x) > 60)
        : (submerged || floatAge > 2) && (tracked.distanceTo(p) > 533 || (submerged ? !wet : !skim))
      if (
        !adjusted &&
        changedCourse &&
        distance < route.approach - 480 &&
        head.y < (endless ? -1320 : -2130)
      )
        begin(p, submerged, true)
      if (!wet && submerged && !alert && !dived && p.y < -85) {
        diveAge += dt
        if (diveAge > 0.45) {
          dived = true
          if (distance > route.approach - 450 && head.y > -1100 && tangent.y > -0.3) {
            route.avoid(distance + 65, clamp(-p.y - 35, 96, 548))
            style = 'inspect'
          }
        }
      }
      const proximity = 1 - step(p.distanceTo(head), 250, 550)
      const transit = distance < route.approach
      const close = 1 - step(p.distanceTo(head), 300, 810)
      const linger =
        turn > 1 && (style === 'inspect' || (style === 'feint' && tangent.y < 0.11))
          ? (1 - step(p.distanceTo(head), 700, 1100)) *
            (1 - temperament.agitation) *
            (54 + 24 * temperament.curiosity + 18 * temperament.familiarity)
          : turn > 1 && style === 'patrol'
            ? 75 *
              (1 - step(Math.hypot(stroke.x, stroke.z), 3, 26)) *
              (1 - step(p.distanceTo(head), skim ? 1000 : 680, skim ? 1460 : 950))
            : 0
      const cruise = Math.max(
        85,
        170 -
          48 * proximity -
          28 * step(head.y, -225, -90) -
          Math.max(linger, turn > 1 && style === 'inspect' ? 27 * close : 0),
      )
      // Familiarity softens repeat feints with a calm swimmer.
      const familiar =
        style === 'feint' &&
        temperament.familiarity > 0.6 &&
        temperament.agitation < 0.16 &&
        wet &&
        temperament.curiosity > 0.5 &&
        result.pass >= 4
      const rise =
        style === 'feint' ? step(tangent.y, -0.42, 0.25) * (1 - step(-head.y, 1530, 1940)) : 0
      const burst = alert * (1 - step(chasing, 3.2, 6.5))
      const leave = step(-head.y, 516, 1240) * step(-tangent.y, 0.21, 0.49)
      const far = step(p.distanceTo(head), 1180, 1810)
      const underway = transit
        ? 1
        : Math.max(step(-head.y, 920, 1640), far * step(-head.y, 224, 650))
      let goal =
        cruise +
        (342 - cruise) *
          Math.max(0.91 * burst, 0.61 * leave, underway, (familiar ? 0.24 : 0.89) * rise)
      if (endless && !transit && !alert && style !== 'feint') {
        // Retain momentum across the inspection. The head always advances
        // past the shoulder, even at a sprint. No position servo on the
        // viewer. Look several vertebrae ahead for the exit turn.
        const range = p.distanceTo(head)
        const shadow = result.gesture === 'shadow'
        const glance = style === 'inspect'
        const chase = shadow
          ? Math.max(119, Math.hypot(stroke.x, stroke.z) + 52)
          : glance
            ? 92
            : 164
        const passing = step(range, 397, 1440)
        const coast = chase + (218 - chase) * passing
        const depth = step(-head.y, 302, 1090)
        const falling = step(-tangent.y, 0.14, 0.48)
        const rounding = step(-pathAt(-360, sweep).y + head.y, 65, 172)
        goal = coast + (282 - coast) * Math.max(depth, falling * 0.69, rounding * 0.56)
      }
      if (!transit && (style === 'feint' || goal > 206))
        goal = Math.min(goal, Math.max(alert && head.y > -866 ? 179 : 96, cornerSpeed()))
      speed += (goal - speed) * (1 - Math.exp(-dt * 1.7))
      distance += speed * dt
      pathAt(0, head)
      bow(p, dt)
      tangent.subVectors(pathAt(-4, after), pathAt(4, before)).normalize()
      euler.set(-Math.asin(tangent.y), Math.atan2(tangent.x, tangent.z), 0)
      rot.setFromEuler(euler)
      result.mode = transit ? 'transit' : alert ? 'evade' : style
      result.nearest = p.distanceTo(head)
      // Track plausible opportunities in the forward cone. A pass behind
      // the swimmer or far beyond extinction cannot satisfy curiosity.
      if (!submerged) outOfView = 0
      else {
        outOfView += dt
        if (
          result.nearest < 510 &&
          sweep.subVectors(head, p).normalize().dot(gaze) > 0.72 &&
          Math.abs(sweep.y - gaze.y) < 0.51
        )
          outOfView = 0
      }
      result.speed = speed
      // When the nose pitches away but the caudal blade is still in
      // the swell, load the peduncle for one hard lateral power stroke.
      const tip = pathAt(810, sweep)
      const nearAir =
        step(tip.y, -294, -145) * step(-tangent.y, endless ? 0.18 : 0.28, endless ? 0.36 : 0.56)
      const lash = Math.max(nearAir, step(startled, 0.72, 2.42))
      result.kick += (lash - result.kick) * (1 - Math.exp(-dt * (lash > result.kick ? 5.2 : 3.8)))
      const base = animal.pose(
        head,
        rot,
        scale,
        p,
        step(speed, endless ? 44 : 80, 286),
        1,
        0,
        dt,
        0,
        pathAt,
        result,
      )
      wake(base, dt)
      iris.set(head.x, head.z, 1 - step(result.nearest, 400, 710), scale)
      result.phase = alert
        ? 'evade'
        : iris.z > 0.3
          ? 'watch'
          : tangent.y < -0.38
            ? 'retire'
            : 'cross'
    }
    if (!active) {
      result.speed = 0
      result.phase = 'quiet'
      result.nearest = Infinity
      iris.z = visitor.z = caudal.w = 0
    }
    previous.copy(p)
    return Math.max(iris.z * 0.84, visitor.z)
  }
  return { update, reset, result }
}
