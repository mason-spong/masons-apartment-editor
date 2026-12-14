import { lampShadows } from './lampShadow.js'
import * as T from 'three'
import { items, H, surfaceMaps, grainNoise } from './kit.js'
import { level, lightFrame } from './circuits.js'
import { banks, recessed, vanities } from './fixtures.js'

import raw from './indoor.glsl?raw'
import { transport } from './transport.js'

export function lighting(scene, sun, sky, bounce, ground, redraw, probe, renderer, hdr, switches) {
  const windows = [],
    spots = recessed.map(({ x, z }) => new T.Vector4(x, H - 0.24, z, 0)),
    strips = vanities.map(({ root, center }) => {
      const p = root.localToWorld(center.clone())
      return new T.Vector4(p.x, p.y, p.z, 0)
    }),
    panes = []
  const task = items.find((o) => o.headTarget?.userData.circuit === 'Desk').headTarget
  const taskAxis = new T.Vector3(Math.sin(0.44), -Math.cos(0.44), 0)
  const taskSource = task.focus.clone().addScaledVector(taskAxis, 1.17)
  let taskLens
  task.traverse((m) => {
    if (m.material?.name === 'Task diffuser') taskLens = m.material
  })
  const sofa = items.find((o) => o.name === 'Lovesac Sactionals')
  const toSofa = new T.Matrix4()
  const dusk = { value: 0 }
  const lamps = [
    ['Entry cabinet', 9, 54.65, 0, 2710],
    ['Globe floor lamp', 0, 51, 0, 2030],
    ['Bedside Drawer', -0.72, 38.75, -2.35, 1440],
  ].map(([name, x, y, z, r], index) => ({
    id: ['Entry', 'Globe', 'Bedside'][index],
    bulbs: [],
    item: items.find((o) => o.name === name),
    offset: new T.Vector3(x, y, z),
    light: new T.Vector4(),
    r,
  }))
  let privacyGlass
  for (const o of items) {
    if (o.name === 'Double-hung window') {
      const span = Math.max(o.size.x, o.size.z) - 4
      windows.push(
        Object.assign(new T.Vector4(o.position.x, 56, o.position.z, Math.sqrt(span / 60)), {
          span,
        }),
      )
      o.traverse((m) => {
        // The closed sash has two glass surfaces. Keep the cumulative tint subtle.
        if (m.material?.name === 'Privacy glass') privacyGlass = m.material
        if (m.material?.name === 'glass') m.material.opacity = 0.04
        if (m.material?.isMeshBasicMaterial && m.material.map) {
          panes.push(m.material)
        }
      })
    }
  }
  for (const { item, id, bulbs } of lamps) {
    item.traverse((m) => {
      if (!m.material) return
      const finish = m.material.name
      const shade = id === 'Entry' && finish === 'ivory'
      const lining = id === 'Entry' && finish === 'Shade lining'
      const bulb =
        id === 'Bedside' ? m.material.emissive?.getHex() === 0xffdeb5 : finish === 'ceramic'
      if (!shade && !lining && !bulb) return
      const mat = (m.material = m.material.clone())
      if (!lining) mat.emissive.set(0xffa342)
      mat.defines = { ...mat.defines, [shade || lining ? 'SILK' : 'OPAL']: 1 }
      bulbs.push([mat, lining ? 2.1 : shade ? 4.35 : 3.65])
    })
  }
  const local = lampShadows(renderer, scene, redraw, lamps)
  // This field also supplies the fabric nap. Limit wall contrast in the
  // shading step so the weave stays independent of the paint finish.
  const lime = surfaceMaps(512, (u, v, out) => {
    const base = grainNoise(u, v, 8, 8) + grainNoise(u, v, 32, 32) * 0.5
    const flecks = grainNoise(u, v, 128, 128) * 0.54 + grainNoise(u, v, 256, 256)
    out[0] = out[1] = out[2] = Math.min(255, 209 + base * 23 + flecks * 43)
    out[3] = 0
  }).map
  const groups = banks.map(({ room }) => recessed.filter((l) => l.room === room))
  const cache = transport(redraw, windows, lamps, groups)
  const uniforms = {
    fixtureCount: { value: new Int32Array([windows.length, spots.length, lamps.length, strips.length]) },
    globeCenters: { value: lamps[1].item.globes.map((c) => c.clone()) },
    plaster: { value: lime },
    ...local.uniforms,
    ...probe.uniforms,
    ...cache.uniforms,
    cacheOn: { value: 0 },
    taskLight: { value: new T.Vector4() },
    taskDirection: { value: new T.Vector3() },
    sofaLocal: { value: toSofa },
    sofaWeight: { value: 0 },
    evening: dusk,
    vanityLights: { value: strips },
    skyLights: { value: windows },
    downLights: { value: spots },
    nearLights: { value: lamps.map((l) => l.light) },
  }
  const code = raw
    .replace('BANK_CHANNELS', groups.flatMap((group, i) => group.map(() => i)).join(','))
    .replaceAll('WINDOWS_N', windows.length)
    .replaceAll('CEILING_N', spots.length)
    .replaceAll('BARS_N', strips.length)
    .replaceAll('LAMPS_N', lamps.length)
  const shader = (program) => {
    Object.assign(program.uniforms, uniforms)
    program.fragmentShader =
      '#ifdef CAVITY\nuniform vec4 cavityLamp;\n#endif\n' + code +
      program.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 toEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 worldP=cameraPosition-toEye*length(vViewPosition);
      vec3 faceN=inverseTransformDirection(normal,viewMatrix);
      roomLighting(outgoingLight,diffuseColor.rgb,metalnessFactor,roughnessFactor,worldP,faceN,toEye);
      #ifdef CAVITY
        vec3 delta = cavityLamp.xyz - worldP;
        float diffuse = max(0., dot(faceN, normalize(delta)));
        float spot = pow(max(0.,dot(faceN,normalize(normalize(delta)+toEye))),24.);
        float beam = (0.29 + 1.18*diffuse + spot*.88)/(1.+dot(delta,delta)*.006);
        outgoingLight = max(vec3(0.),outgoingLight-totalEmissiveRadiance)*.48
                      + totalEmissiveRadiance*cavityLamp.w*beam;
      #endif
      #ifdef MATTE_WALL
        // Only fixed wall planes use this projection. It runs continuously
        // across the cutaway split, with less than 1% typical variation.
        vec2 coord=abs(faceN.x)>.5 ? worldP.zy : worldP.xy;
        if(abs(faceN.y)>.5)coord=worldP.xz;
        float paint=texture2D(plaster,coord/26.).r;
        outgoingLight*=1.+.045*(paint-.64);
      #endif
      #ifdef GROUND_CONTACT
        outgoingLight*=sofaContact(worldP);
      #endif
      #ifdef ROOM_GLOSS
        outgoingLight+=localReflection(worldP,faceN,toEye,roughnessFactor,metalnessFactor);
      #endif
      #ifdef DOOR_GLASS
        float fresnel = pow(1.-clamp(dot(faceN,toEye),0.,1.), 4.);
        diffuseColor.a = mix(diffuseColor.a, .83, fresnel);
        // The glass catches the ceiling lights even when the cooker is off.
        vec3 bounce = reflect(-toEye,faceN);
        vec3 ceilingHit = worldP + bounce * (downLights[0].y-worldP.y)/max(.03,bounce.y);
        for (int i=0; i<fixtureCount.y; i++) {
          vec4 can = downLights[i];
          if (bankIndex[i]!=${banks.findIndex(b => b.room === "Kitchen")} || can.w<=0. || bounce.y<.03) continue;
          float d = length(ceilingHit.xz-can.xz);
          outgoingLight += vec3(1.,.84,.62)*can.w*(.82*(1.-smoothstep(1.8,4.,d))+.2*exp(-.073*d));
        }
        #ifdef SAFETY_MESH
          vec2 cell = vUv*vec2(127.,71.);
          vec2 width = fwidth(cell);
          float blur = max(width.x,width.y);
          float hole = 1.-smoothstep(.4-.38*blur,.4+.38*blur,length(fract(cell)-.5));
          hole = mix(hole,.503,smoothstep(.14,.43,blur));
          diffuseColor.a = mix(.94, .075, hole);
        #endif
      #endif
      #ifdef USE_SHEEN
        // Preserve thread-scale tonal variation when the weave mips away.
        float nap=texture2D(plaster,vMapUv*vec2(.32,.43)).r;
        outgoingLight*=.72+.46*nap;
      #endif
      #ifdef SILK
        float height=abs(worldP.y-nearLights[0].y);
        float cloth=clamp(1.+1.2*(diffuseColor.r-.8),.78,1.19);
        outgoingLight+=totalEmissiveRadiance*(cloth*(.3+.69*exp(-.085*height*height))-1.);
      #endif
      #ifdef OPAL
        outgoingLight+=totalEmissiveRadiance*(.88*dot(faceN,toEye)-.76+.09*faceN.y);
      #endif
      #include <opaque_fragment>`,
      )
  }
  scene.traverse((m) => {
    if (!m.material?.isMeshStandardMaterial) return
    const lamp = m.material.cavityLamp
    m.material.onBeforeCompile = lamp ? program => {
      shader(program)
      program.uniforms.cavityLamp = { value: lamp }
    } : shader
    // Smooth satin enamel has no world-space grain to slide, shear or
    // collapse at 45 degrees when a leaf rotates about its hinge.
    const finish = m.material.name
    if (finish === 'quartz') m.material.defines = { ...m.material.defines, STONE: 1 }
    if (finish === '#f7f4ed') m.material.roughness = 0.36
    if (finish === '#faf7ef') m.material.roughness = 0.44
    if (finish === '#e7e2d7') {
      m.material.roughness = 0.91
      m.material.defines = { ...m.material.defines, MATTE_WALL: 1 }
    }
    if (['#e7e2d7', '#fbf7ee', '#faf7ef', '#f7f4ed', 'white'].includes(finish))
      m.material.defines = { ...m.material.defines, PAINTED: 1 }
    if (['Satin oak strips', 'Pearl tile', 'Sand tile', 'Ivory low pile'].includes(m.material.name))
      m.material.defines = { ...m.material.defines, GROUND_CONTACT: 1 }
    if (
      [
        'screen',
        'Satin oak strips',
        'brass',
        'chrome',
        'walnut',
        'oak',
        'steel',
        '#f7f4ed',
        '#faf7ef',
        'quartz',
      ].includes(m.material.name)
    )
      m.material.defines = { ...m.material.defines, ROOM_GLOSS: 1 }
  })
  const white = new T.Color(0xffffff),
    blue = new T.Color(0x446598)
  const paper = new T.Color(0xeeefeb),
    ink = new T.Color(0x2e393d)
  const point = new T.Vector3()
  const noon = new T.Color(0xfff1d9),
    sunset = new T.Color(0xffa15f)
  const whiteSky = new T.Color(0xfffdf8),
    blueSky = new T.Color(0xa8caff)
  return (evening, walk, pos, gold, outside, mode, shell, state, changed) => {
    const revision = lightFrame(mode, evening)
    for (const plate of switches) plate.setLevel(level(plate.room))
    for (const [i, { lens, room }] of recessed.entries()) {
      const power = shell ? level(room) : 0
      spots[i].w = power
      lens.emissiveIntensity = 3.6 * power
    }
    for (const [i, { root, lens }] of vanities.entries()) {
      const power = root.visible ? level(root.userData.room) : 0
      strips[i].w = power
      lens.emissiveIntensity = power * 3.1
    }
    let strength = level('Desk')
    for (let parent = task; parent && strength; parent = parent.parent)
      if (!parent.visible) strength = 0
    taskLens.emissiveIntensity = strength * 4.5
    task.localToWorld(point.copy(taskSource))
    uniforms.taskLight.value.set(point.x, point.y, point.z, strength)
    uniforms.taskDirection.value.copy(taskAxis).transformDirection(task.matrixWorld)
    uniforms.sofaWeight.value = sofa?.visible ? 1 : 0
    if (sofa?.visible) {
      sofa.updateWorldMatrix(true, false)
      toSofa.copy(sofa.matrixWorld).invert()
    }
    dusk.value = evening
    scene.background.lerpColors(paper, ink, evening)
    scene.environmentIntensity = (walk ? 0.115 : 0.17) * (1 - 0.86 * evening)
    sun.position
      .set(pos.x, Math.max(0.01, pos.y), pos.z)
      .normalize()
      .multiplyScalar(4250)
      .add(sun.target.position)
    sun.color.lerpColors(noon, sunset, gold)
    sky.color.lerpColors(whiteSky, blueSky, evening * 0.73)
    sun.intensity =
      (walk ? 5.1 : 1.82) * T.MathUtils.smoothstep(pos.elevation, 0, 9) * (0.91 + 0.09 * pos.y)
    sky.intensity = (walk ? 0.36 : 0.47) * (1 - 0.935 * evening)
    bounce.intensity = 0.14 - 0.13 * evening
    ground.material.opacity = 0.14 * T.MathUtils.smoothstep(pos.elevation, 4, 39)
    if (privacyGlass) privacyGlass.emissiveIntensity = 0.018 + 0.87 * (1 - evening)
    for (const m of panes) {
      m.visible = !outside
      m.color.lerpColors(white, blue, evening)
    }
    for (const { item, offset, light, r, id, bulbs } of lamps) {
      const power = level(id)
      for (const [material, scale] of bulbs) material.emissiveIntensity = power * scale
      if (item?.visible && !item.children.some((c) => c.userData.equipment && !c.visible)) {
        item.localToWorld(point.copy(offset))
        item.globes?.forEach((c, i) =>
          uniforms.globeCenters.value[i].copy(c).applyMatrix4(item.matrixWorld),
        )
        light.set(point.x, point.y, point.z, r * power)
      } else light.set(0, -500, 0, 0)
    }
    uniforms.cacheOn.value = shell ? 1 : 0
    cache.check(state, changed)
    local.update(hdr && walk && shell && lamps.some((l) => l.light.w > 0), cache.geometry)
    return [cache.version, revision, mode, state.day.date, state.minute].join('/')
  }
}
