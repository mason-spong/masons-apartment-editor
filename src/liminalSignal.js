import * as T from 'three'
import { television } from './eclipseCraft.js'
let broadcast, loading

// The cart TV catches the common feed. A drifting vertical hold, phase and
// phosphor convergence on the glass survive even when the signal is lost.
export function signal({ group, updates }) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 270
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx.beginPath) return
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const time = { value: 0 }
  const live = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: { channel: { value: map }, time, live },
    vertexShader: `
    varying vec2 pos;
    varying float seed;
    void main(){
      seed=mod(instanceMatrix[3].y*.346,6.28);
      pos=uv;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
      uniform sampler2D channel;
      uniform float time, live;
      varying vec2 pos; varying float seed;
      void main(){
         vec2 p=pos-.5;
         p*=1.+.21*dot(p,p);
         float edge=1.-smoothstep(.442,.5,max(abs(p.x),abs(p.y)));
         float fault=smoothstep(.62,.94,sin(seed+time*.83));
         float y=p.y+.5;
         vec2 uv=vec2(p.x+.5,fract(y+fault*.49*fract(time*.21)));
         uv.x+=.047*fault*sin(133.*uv.y+time*97.);
         vec3 base=texture2D(channel,uv).rgb;
         base.r=texture2D(channel,uv+vec2(.004+fault*.017,0)).r;
         base=mix(base,vec3(.45,1.,.81)*dot(base,vec3(.30,.58,.12)),fault);
         float lines=1.-smoothstep(.004,.011,fwidth(y));
         float beam=.94+.13*lines*cos(392.*y);
         base*=beam*(1.+.18*sin(time+seed));
         float grain=fract(sin(dot(floor(uv*vec2(188.,133.))+floor(time*26.),vec2(12.9898,78.233)))*43758.5453);
         float staticBand=mix(1.,smoothstep(.39,.8,cos(time*.76)),live);
         // Retain a low phosphor glow around the whites when the
         // live station cuts to a dark picture between interruptions.
         float luma=dot(base,vec3(.26,.63,.11));
         base=base*1.18+vec3(.042,.096,.17)*exp(-5.*luma);
         base=mix(base,vec3(.171,.38,.71)*(.35+grain*1.28)*beam,staticBand);
         base+=vec3(.034,.056,.103)*smoothstep(.23,.46,length(p));
         base+=vec3(.094,.125,.151)*exp(-1100.*pow(abs(p.y-.31+.133*p.x+.21*p.x*p.x),2.));
         base+=vec3(.08,.07,.11)*smoothstep(.81,1.1,fract(y-time*.47+seed));
         gl_FragColor=vec4((base+.017)*edge+.004,1.);
         #include <colorspace_fragment>
      }
    `,
  })
  // Crown the tube face so its edge returns into the gasket and the
  // luminous glass stays proud of the bezel from a glancing angle.
  const face = new T.PlaneGeometry(1, 1, 28, 22)
  const position = face.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    position.setZ(i, 0.8 * (1 - 4 * x * x) * (1 - 4 * y * y))
  }
  const screen = new T.InstancedMesh(face, material, 1)
  screen.count = 0
  const anchor = new T.Object3D()
  const { x, z, scale, notch } = television
  anchor.position.set(x, scale * (46.55 - notch), z + scale * 12.41)
  anchor.scale.set(scale * 24.17, scale * 16.55, scale)
  anchor.updateMatrix()
  screen.setMatrixAt(screen.count++, anchor.matrix)
  group.add(screen)
  let frame = -1,
    retryAt = 0
  updates.push((t) => {
    if (!group.visible) return
    time.value = t
    if (!broadcast) {
      if (t < retryAt) return
      loading ??= import('./tvStudio.js')
        .then((studio) => {
          broadcast = studio.broadcast
        })
        .catch(() => {
          retryAt = t + 10
          loading = null
        })
      return
    }
    const k = Math.floor(t * 15)
    if (k === frame) return
    frame = k
    // A set left playing in the empty room, tuned to local television.
    broadcast(ctx, 0, t)
    map.needsUpdate = true
    live.value = 1
  })
}
