// Above the water is a working stage grid. The two circular sources are
// softboxes suspended from it, built of individual translucent strips.
export function* rig({ box, tube, put, line, halo, pool, units, T }) {
  const web = 0x455755,
    iron = 0x182929,
    trim = 0x806547,
    sodium = 0xffd297
  units.bell = new T.CylinderGeometry(0.134, 0.5, 1, 24)
  units.reflector = new T.CylinderGeometry(0.5, 0.5, 1, 36)
  units.aperture = new T.CylinderGeometry(0.5, 0.5, 1, 128)
  function lamp(x, y, z, h, r, lit) {
    tube(x, (h + y) * 0.5, z, 2.7, h - y, iron, 1)
    tube(x, h - 5, z, 15, 8, trim, 10)
    tube(x, y + r * 0.73, z, r * 0.63, r * 0.64, iron, 1)
    tube(x, y + r * 0.59, z, r * 0.64, r * 0.085, trim, 2)
    put('bell', x, y + 0.235 * r, z, r * 2, r * 0.47, r * 2, web, 10)
    put('reflector', x, y, z, r * 2, r * 0.06, r * 2, iron, 1)
    put(
      'reflector',
      x,
      y - r * 0.065,
      z,
      r * 1.84,
      r * 0.1,
      r * 1.84,
      lit ? sodium : 0x54504b,
      lit ? 17 : 10,
    )
    tube(x, y - r * 0.1, z, r * 0.46, r * 0.08, lit ? 0xfff3da : iron, lit ? 4 : 1)
    if (lit) {
      halo(x, y - r * 0.15, z, r * 15, sodium, 1.96)
      pool(x, z, 385, sodium, 0.19)
    }
  }
  for (const [height, w, z0, z1, count, lampX] of [
    [1055, 1948, 320, -3100, 8, [-1360, -530, 264, 925, 1600]],
    [1995, 2980, -3310, -7630, 8, [-2230, -1560, 85, 996, 2130]],
  ]) {
    const deep = height > 1400,
      h = height - 48,
      step = (z0 - z1) / count
    const r = deep ? 38 : 23
    for (let k = 0; k < count; k++) {
      const z = z0 - (k + 0.5) * step
      // Exposed conduits atop the lit face of a suspended tile ceiling.
      for (let j = 0; j < 13; j++) {
        const width = (2 * w) / 13,
          x = -w + width * (j + 0.5)
        box(
          x,
          height - 8,
          z,
          width - 8,
          13,
          step - 8,
          (k * 23 + j * 5) % 11 < 3 ? 0x788982 : 0x6c797b,
          16,
        )
        if (j % 5 === 2) {
          box(x, height - 15, z, 149, 8, 87, iron, 10)
          for (let l = -3; l <= 3; l++) box(x + l * 18, height - 20, z, 11, 6, 79, web, 10)
        }
      }
      box(0, h, z, w * 2, 10, 12, web, 10)
      box(0, h - 43, z, w * 2, 9, 13, iron, 10)
      const bins = deep ? 34 : 24
      for (let i = 0; i < bins; i++) {
        const x = -w + (2 * w * i) / bins
        line([x, h - 42, z], [x + w / bins, h, z], 2.2, web, 10, true)
        line([x + w / bins, h, z], [x + (2 * w) / bins, h - 42, z], 2.2, web, 10, true)
      }
      for (let i = 0; i < lampX.length; i++) {
        const x = lampX[i]
        box(x, h - 51, z, 15, 12, step + 0.1, web, 10)
        const y = (deep ? 623 : 413) + (i % 2 ? 78 : 0)
        const dark = (k * 13 + i * 7 + 2) % 16 === 4
        if (deep && Math.abs(z + 4860) < 180 && x > -1900 && x < 1150) continue
        if (!deep && Math.abs(z + 1360) < 185 && x > 201 && x < 1240) continue
        lamp(x, y, z, h - 52, r, !dark)
      }
      if (k % 2) yield
    }
  }
  for (const [x, y, z, r] of [
    [525, 1030, -1490, 378],
    [-710, 1950, -5060, 806],
  ]) {
    const low = y - 86,
      quarter = Math.PI / 2
    // Two concentric metal service rings with outriggers, hangers,
    // inner raceway and a handful of amber telltales at the terminals.
    put('aperture', x, low, z, 2 * r + 22, 38, 2 * r + 22, iron, 10)
    put('aperture', x, low - 20, z, 2 * r, 3, 2 * r, 0x667573, 10)
    put('hd', x, low - 28, z, 2 * r, 2 * r, 2 * r, trim, 1, quarter)
    put('hd', x, low - 28, z, 2.14 * r, 2.14 * r, 2.14 * r, iron, 10, quarter)
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        X = Math.sin(a),
        Z = Math.cos(a)
      const ax = x + X * r * 1.044,
        az = z + Z * r * 1.044
      box(ax, low - 22, az, 4, 8, 0.115 * r, web, 10, 0, a)
      tube(ax, y - 31, az, 4, 164, web, 10)
      if (i % 4 === 0) {
        box(ax, low - 32, az, 36, 12, 21, iron, 10, 0, a)
        box(ax, low - 40, az, 24, 5, 10, sodium, 4, 0, a)
        halo(ax, low - 44, az, 120, sodium, 1.15)
      }
    }
    // Prismatic glazing sits in a louvred frame. Slight variation in the
    // brightness of the tubes breaks up the giant blank disc overhead.
    const n = r < 400 ? 10 : 16,
      spacing = r / (n + 0.3)
    for (let k = -n; k <= n; k++) {
      const s = k * spacing
      // Clip the glazing into the raceway instead of leaving triangular
      // dark gaps at each end of a strip.
      const len = 2 * Math.sqrt(r * r - Math.max(0, Math.abs(s) - spacing * 0.46) ** 2)
      const col = (k + n) % 7 === 4 ? 0x8eacae : (k + n) % 3 === 2 ? 0xc6dfd6 : 0xd8ebe2
      box(x + s, low - 23, z, spacing * 0.952, 4, len, col, 11)
      box(x, low - 31, z + s, 2 * Math.sqrt(r * r - s * s), 9, 4, iron, 10)
    }
    halo(x, low - 34, z, 4.3 * r, 0xd9ffed, 0.8)
    yield
  }
}

// A sparse field of actual world-space condensate. It is picked up by
// the two narrow beams and fades at the waterline and behind solid piers.
export function condensate(T, scene, rng, uniforms) {
  const geom = new T.BufferGeometry()
  const motes = []
  for (const [x, h, z, r] of [
    [525, 918, -1490, 333],
    [-710, 1840, -5060, 648],
  ]) {
    for (let i = 0; i < 3150; i++) {
      const a = rng() * Math.PI * 2
      const radial = rng() ** 0.65 * r
      const y = rng() * h
      motes.push(
        x + Math.cos(a) * radial - (h - y) * 0.21,
        y,
        z + Math.sin(a) * radial - (h - y) * 0.14,
      )
    }
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(motes, 3))
  const veil = new T.Points(
    geom,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: /*glsl*/ `
      uniform float time,immersion;
      varying float alpha;
      void main(){
        float k=fract(position.x*.15+position.y*.416);
        float h=position.z< -3000.?1840.:918.;
        vec3 p=position;
        p.y=mod(p.y-time*(.69+k*1.1),h);
        float d=position.y-p.y;
        p.xz+=-vec2(.21,.14)*d+vec2(3.6*sin(time*.23+34.*k),3.*cos(time*.31+67.*k));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        float depth=max(1.,gl_Position.w);
        gl_PointSize=clamp((470.+k*837.)/depth,1.,6.);
        float halo=(.6+.4*sin(time*.82+k*243.))*smoothstep(.0,42.,p.y)*(1.-smoothstep(h-90.,h,p.y));
        alpha=.31*halo*(1.-smoothstep(732.,2060.,depth))*step(immersion,.01);
      }`,
      fragmentShader: /*glsl*/ `
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.72,.92,.93,alpha*exp(-r*r*18.));
      }`,
    }),
  )
  veil.frustumCulled = false
  scene.add(veil)
}
