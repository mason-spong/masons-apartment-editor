// The last dry circuit fails first at the horizon. Keep this in world
// coordinates so reflections, distant sprites and real tubes switch together.
export const relayTimes = [0, 0.96, 1.83, 2.62, 3.32, 3.93, 4.46, 4.88, 5.2]
// Each contactor opens a smaller ring of banks. Individual tubes
// sputter for a fraction of a second behind their relay.
const rings = [19, 14, 10, 7, 4.9, 3.5, 2.25, 1.35]
const timing =
  rings.map((r, i) => `radius>=${r.toFixed(2)}?${relayTimes[i].toFixed(2)}:`).join('') +
  relayTimes.at(-1).toFixed(2)
const safety = [
  [0, 32],
  [0, 34],
  [0, 35],
  [-1, 32],
  [-1, 34],
  [1, 33],
  [1, 35],
]
export function emergency(col, row) {
  return safety.some(([x, z]) => x === col && z === row)
}
const safetyTest = safety.map(([x, z]) => `(col==${x}. && row==${z}.)`).join(' || ')
export const bankShader = /* glsl */ `
  uniform float outageAge;
  float supply(vec2 center){
    if(outageAge<0.) return 1.;
    vec2 bank=floor((center+vec2(360.,0.))/720.);
    float col=bank.x,row=-bank.y-1.;
    if(${safetyTest}) return 1.;
    vec2 fromEnd=vec2(col,row-32.);
    float radius=length(fromEnd);
    float skew=fract(dot(bank,vec2(.61803,.32471)));
    float relay=${timing};
    float delay=relay+(.045+.28*smoothstep(1.,13.,radius))*skew;
    float dt=outageAge-delay;
    float dropout=1.-smoothstep(-.026,.057,dt);
    float arc=.36*smoothstep(.052,.086,dt)*(1.-smoothstep(.086,.159,dt))*skew;
    return dropout+arc+.061*smoothstep(.04,.13,dt)*(1.-smoothstep(.13,.41,dt));
  }
  float residual(vec2 p){
    float corridor=1.-smoothstep(360.,1560.,length(vec2(p.x,max(abs(p.y+24600.)-1190.,0.))));
    return mix(1.,.2+.61*corridor,smoothstep(2.1,5.59,outageAge));
  }
`
