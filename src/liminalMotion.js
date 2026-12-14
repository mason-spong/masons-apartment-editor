// The drawing and collision builders share the same inch-based coordinates.
// A height span index preserves bridges, low clearances and overhanging stairs.
// Walking probes the upright body; in deep water the swimmer pitches prone.
const R = 6.1,
  stand = 61,
  duck = 36,
  step = 8.3,
  head = 4.1
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (t) => t * t * (3 - 2 * t)
const bin = (x) => Math.floor(x / 96)
const slot = (x, z) => bin(x) + 1024 * bin(z)

export function motion({
  water = () => -1e6,
  inside = () => true,
  ground = () => 0,
  abyssDepth = 0,
} = {}) {
  const bins = new Map(),
    tracks = []
  // All axis-aligned spans are inflated by the body radius. Yaw-aligned
  // spans are kept oriented so handrails & slide sections don't snag.
  function slab(x, z, w, d, lo, hi, angle = 0, radius = R, round = false) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      a = w / 2 + radius,
      b = d / 2 + radius
    const rx = Math.abs(c) * a + Math.abs(s) * b,
      rz = Math.abs(c) * b + Math.abs(s) * a
    const span = { x, z, a, b, lo, hi, c, s, round }
    for (let i = bin(x - rx); i <= bin(x + rx); i++)
      for (let j = bin(z - rz); j <= bin(z + rz); j++) {
        let list = bins.get(i + 1024 * j)
        if (!list) bins.set(i + 1024 * j, (list = []))
        list.push(span)
      }
    return span
  }
  // Reused storage for the last floor/ceiling request.
  let floor, ceiling
  const none = []
  function probe(x, z, at) {
    floor = ground(x, z)
    ceiling = 1e6
    for (const b of bins.get(slot(x, z)) || none) {
      const dx = x - b.x,
        dz = z - b.z
      if (
        b.round
          ? dx * dx + dz * dz >= b.a * b.a
          : Math.abs(dx * b.c - dz * b.s) >= b.a || Math.abs(dx * b.s + dz * b.c) >= b.b
      )
        continue
      // A tapered walk is indexed at its widest extent.
      if (b.halfWidthAt && Math.abs(dx) >= b.halfWidthAt(z)) continue
      // A ramp is a sheared slab. Clamp to the end elevation inside
      // the body radius, so its abutting landing never has a phantom lip.
      const dy = b.grade ? b.grade * clamp(dz, -b.run / 2, b.run / 2) : 0
      if (b.hi + dy <= at + 0.001) floor = Math.max(floor, b.hi + dy)
      else ceiling = Math.min(ceiling, b.lo + dy)
    }
  }
  let feet = 0,
    eye = stand,
    speed = 0,
    grounded = false,
    swimming = false,
    lastJump = false
  let pulling = null,
    sliding = null,
    bob = 0,
    entered = false,
    hold = 0
  let lastX = 0,
    lastZ = 0,
    world,
    impulseX = 0,
    impulseZ = 0
  function reset(p) {
    entered = true
    lastX = p.x
    lastZ = p.z
    speed = 0
    const tide = water(p.x, p.z)
    eye = stand
    feet = p.y - stand
    probe(p.x, p.z, feet + step)
    swimming = p.y < tide + 13 && floor < tide - 48
    if (swimming) {
      eye = 17
      feet = p.y - eye
    } else {
      if (ceiling < feet + stand + head || floor > feet + step) {
        probe(p.x, p.z, p.y - duck + step)
        if (floor <= p.y - duck + step && ceiling > p.y + head) {
          eye = duck
          feet = p.y - eye
        }
      }
      if (Math.abs(feet - floor) < step) feet = floor
    }
    grounded = !swimming && Math.abs(feet - floor) < 0.01
    pulling = sliding = null
    world.sliding = world.climbing = world.submerged = false
    lastJump = false
    bob = hold = impulseX = impulseZ = 0
  }
  function take(x, z, p, controls) {
    if (!inside(x, z)) return false
    const hi = swimming ? p.y + head : feet + eye + head
    const rise = grounded ? step : 0
    probe(x, z, feet + rise)
    if (ceiling < hi + Math.max(0, floor - feet) || floor > feet + rise) {
      if (swimming && controls.jump && p.y > water(p.x, p.z) - 4) {
        // Probe forward past the edge, requiring both head clearance and
        // a free vertical pull-out path before committing to the climb.
        const dx = Math.sign(x - p.x),
          dz = Math.sign(z - p.z)
        const tx = p.x + dx * 15,
          tz = p.z + dz * 15
        const limit = water(p.x, p.z) + 25
        probe(tx, tz, limit)
        const top = floor
        if (inside(tx, tz) && top <= limit && top > p.y - 13 && ceiling > top + stand + head) {
          probe(p.x, p.z, feet)
          if (ceiling > top + stand + head) {
            pulling = { x: p.x, y: p.y, z: p.z, tx, tz, top, t: 0 }
          }
        }
      }
      return false
    }
    if (grounded && feet - floor <= step) feet = floor
    p.x = x
    p.z = z
    return true
  }
  function move(p, dx, dz) {
    if (sliding || pulling) return false
    const x = p.x,
      z = p.z
    if (!entered || Math.hypot(lastX - x, lastZ - z) > 18) reset(p)
    const controls = world.controls || {}
    const length = Math.hypot(dx, dz)
    const n = Math.max(1, Math.ceil(length / 1.9))
    const scale = controls.crouch && !swimming ? 0.59 : 1
    for (let i = 0; i < n && !pulling; i++) {
      if (dx) take(p.x + (dx * scale) / n, p.z, p, controls)
      if (dz && !pulling) take(p.x, p.z + (dz * scale) / n, p, controls)
    }
    lastX = p.x
    lastZ = p.z
    return p.x !== x || p.z !== z
  }
  function ride(camera, dt, controls) {
    const p = camera.position
    const a = sliding,
      old = a.t
    a.velocity = Math.min(310, a.velocity + 98 * dt)
    a.t = Math.min(a.track.end, old + (dt * a.velocity) / a.track.radius)
    const now = a.track.at(a.t)
    p.x = now.x + a.x * (1 - ease(clamp(a.t / 0.64)))
    p.z = now.z + a.z * (1 - ease(clamp(a.t / 0.64)))
    feet = now.y
    eye += (22 - eye) * (1 - Math.exp(-8 * dt))
    p.y = feet + eye
    // Follow the bend but retain the user's manual look offset.
    camera.rotation.y -= a.t - old
    const dismount = controls.jump && !lastJump && a.t > 0.14
    if (a.t >= a.track.end || dismount) {
      sliding = null
      hold = 0.65
      grounded = false
      speed = dismount ? 89 : -38
      impulseX = -Math.sin(a.t) * (dismount ? 32 : 62) + Math.cos(a.t) * (dismount ? 74 : 0)
      impulseZ = Math.cos(a.t) * (dismount ? 32 : 62) + Math.sin(a.t) * (dismount ? 74 : 0)
    }
  }
  function advance(camera, dt, controls) {
    const p = camera.position
    const tide = water(p.x, p.z)
    hold = Math.max(0, hold - dt)
    if (pulling) {
      const g = pulling
      g.t = Math.min(1, g.t + dt / 0.64)
      p.x = g.x + (g.tx - g.x) * ease(clamp((g.t - 0.32) / 0.68))
      p.z = g.z + (g.tz - g.z) * ease(clamp((g.t - 0.32) / 0.68))
      p.y = g.y + (g.top + stand - g.y) * ease(clamp(g.t * 1.2)) + Math.sin(Math.PI * g.t) * 2.2
      if (g.t === 1) {
        feet = g.top
        eye = stand
        swimming = false
        grounded = true
        speed = 0
        pulling = null
      }
      return
    }
    if (sliding) {
      ride(camera, dt, controls)
      return
    }
    if (hold === 0 && grounded) {
      for (const track of tracks) {
        const start = track.at(0)
        if (
          Math.abs(start.x - p.x) < 12 &&
          p.z >= start.z - 2 &&
          p.z < start.z + 8 &&
          Math.abs(feet - start.y) < 9
        ) {
          sliding = { track, t: 0, velocity: 43, x: p.x - start.x, z: p.z - start.z }
          grounded = false
          ride(camera, dt, controls)
          return
        }
      }
    }
    if (hold > 0 && (impulseX || impulseZ)) {
      take(p.x + impulseX * dt, p.z, p, controls)
      take(p.x, p.z + impulseZ * dt, p, controls)
      const fade = Math.exp(-2.3 * dt)
      impulseX *= fade
      impulseZ *= fade
    }
    probe(p.x, p.z, feet + (grounded ? step : 0))
    if (swimming) {
      eye = 17
      if (
        floor > tide - 48 &&
        floor < tide - 14 &&
        ceiling > floor + stand + head &&
        !controls.crouch
      ) {
        // Rising shelf. The eyes stay on the same trajectory as feet touch.
        swimming = false
        grounded = true
        feet = floor
        eye = clamp(p.y - feet, duck, stand)
        speed = 0
      } else {
        // Steering into the water works on both a stick and a keyboard.
        // A shallow look at the surface doesn't initiate a dive. Once
        // submerged a horizontal stroke holds depth, idle swimmers float.
        const stroke = controls.forward || 0
        const pitch = Math.sin(camera.rotation.x)
        const threshold = p.y > tide - 2 && pitch < 0 ? 0.28 : 0.09
        const aim = Math.sign(pitch) * clamp((Math.abs(pitch) - threshold) / (1 - threshold))
        let lift = 17
        if (controls.crouch) lift = controls.fast ? -61 : -45
        else if (controls.jump) lift = controls.fast ? 64 : 56
        else if (stroke > 0.05 && (aim || p.y < tide - 2)) {
          lift = aim * stroke * (controls.fast ? 65 : 42)
        }
        // The abyss only compresses descent. Return strokes keep their
        // usual pace, whether steering upward or holding the surface key.
        if (abyssDepth > 0 && lift < 0) {
          const t = clamp((2 * (tide - p.y)) / abyssDepth - 1)
          // Let drifting particles carry the unused part of the stroke.
          world.downCurrent = -lift * t * t
          lift += world.downCurrent
        }
        const gait = controls.reduced
          ? 0
          : 0.41 * Math.sin(1.93 * bob) + stroke * 0.66 * Math.sin(bob * 4.6)
        const surface = tide + 6.6 + gait
        const desired = lift < 0 ? lift : Math.min(lift, (surface - p.y) * 6)
        speed += (desired - speed) * (1 - Math.exp(-dt * 6.6))
        p.y = clamp(p.y + speed * dt, floor + eye, ceiling - head)
        if ((p.y <= floor + eye && speed < 0) || (p.y >= ceiling - head && speed > 0)) speed = 0
        feet = p.y - eye
        return
      }
    }
    const target = controls.crouch && feet > tide - 29 ? duck : stand
    const top = ceiling - head
    eye = Math.min(top - feet, eye + (target - eye) * (1 - Math.exp(-dt * 14)))
    if (grounded && controls.jump && !lastJump && target === stand && feet >= tide - 2) {
      speed = 128
      grounded = false
    }
    if (grounded && floor < feet - step) grounded = false
    if (grounded) {
      feet = floor
      speed = 0
    } else {
      speed = Math.max(-308, speed - 386 * dt)
      if (feet < tide) speed *= Math.exp(-dt * 2)
      feet += speed * dt
      if (feet + eye > top) {
        feet = top - eye
        speed = Math.min(0, speed)
      }
      if (feet <= floor) {
        feet = floor
        speed = 0
        grounded = true
      }
    }
    // Integrate free fall directly. Only damp changes in foot support and
    // the move from prone to upright, so stairs don't kick the camera.
    const y = feet + eye
    p.y = Math.min(top, y + (p.y - y) * Math.exp(-(grounded ? 16 : 45) * dt))
    if (feet < tide - 50 && floor < tide - 48) {
      swimming = true
      grounded = false
      eye = 17
      feet = p.y - eye
      speed = Math.min(0, Math.max(-116, speed * 0.59))
      world.ripple?.(p, 0)
    }
  }
  function update(camera, dt) {
    const p = camera.position
    if (!entered || dt === 0 || Math.hypot(lastX - p.x, lastZ - p.z) > 18) reset(p)
    const controls = world.controls || {}
    world.downCurrent = 0
    let t = Math.min(0.1, dt)
    while (t > 1e-7) {
      const h = Math.min(t, 1 / 90)
      advance(camera, h, controls)
      lastJump = !!controls.jump
      bob += h
      t -= h
    }
    lastX = p.x
    lastZ = p.z
    const tide = water(p.x, p.z)
    world.waterHeight = tide
    world.wading = swimming ? 1 : clamp((tide - feet) / 50)
    world.swimming = swimming
    world.eyeDepth = tide - p.y
    world.submerged = p.y < tide
    world.immersion = clamp((tide - p.y + 1.5) / 3)
    world.grounded = grounded
    world.climbing = !!pulling
    world.sliding = !!sliding
    world.crouched = eye < 50 && grounded
    world.velocityY = speed
    world.footHeight = feet
  }
  // Horizontal reachability at grade, with a dry route preferred. Used
  // by the maze validator, which then replays a route on the dynamic body.
  function atGrade(x, z) {
    if (!inside(x, z)) return false
    probe(x, z, 0)
    return ceiling >= stand + head && floor >= -step
  }
  return {
    slab,
    tracks,
    atGrade,
    update,
    bind(w) {
      world = w
      w.move = move
    },
  }
}
