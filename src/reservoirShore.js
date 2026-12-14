// The open sea can turn over several times within one inch of fall on
// this 1:115 grating. Stretch crests along the flood direction and lose
// energy to the perforations. Bound dY/dZ well below the grade, including
// the short transverse wave. Positions and heights are in inches.
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function tide(x, z, t) {
  return (
    1.12 * Math.sin(0.012 * x + 0.023 * z - t * 0.83) +
    0.71 * Math.sin(-0.028 * x + 0.001 * z - t * 1.17) +
    1.65 * Math.sin(0.0071 * x - 0.012 * z + t * 0.68)
  )
}
export function levelAt(x, z, t) {
  const at = z + 13200
  const w =
    (1 - smooth(32, 105, Math.abs(x))) * (1 - smooth(380, 700, at)) * smooth(-1450, -815, at)
  const sea = tide(x, z, t)
  if (!w) return -12 + sea
  const run =
    0.52 * tide(x, at * 0.061 - 13200, t) + 0.086 * Math.sin(0.119 * x - 0.008 * at + 1.57 * t)
  return -12 + sea + w * (run - sea)
}
export const shoreShader = /* glsl */ `
  float swashZone(vec2 p){
    float at=p.y+13200.;
    return (1.-smoothstep(32.,105.,abs(p.x)))*(1.-smoothstep(380.,700.,at))*smoothstep(-1450.,-815.,at);
  }
  vec3 swash(vec2 p,float t){
    float at=p.y+13200.;
    vec2 v=vec2(p.x,at*.061-13200.);
    float a=dot(v,vec2(.012,.023))-t*.83;
    float b=dot(v,vec2(-.028,.001))-t*1.17;
    float c=dot(v,vec2(.0071,-.012))+t*.68;
    float flick=.119*p.x-.008*at+1.57*t;
    vec2 slope=.52*vec2(1.,.061)*(1.12*cos(a)*vec2(.012,.023)+.71*cos(b)*vec2(-.028,.001)+1.65*cos(c)*vec2(.0071,-.012));
    return vec3(slope+.086*cos(flick)*vec2(.119,-.008),.52*(1.12*sin(a)+.71*sin(b)+1.65*sin(c))+.086*sin(flick));
  }
  float treadY(float z){
    float at=z+13200.;
    return -12.+max(at,0.)/32.+min(at,0.)*18./2064.;
  }
`
