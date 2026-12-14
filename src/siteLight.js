import * as T from 'three'

// The detailed apartment shadow map covers just the unit. Use a wider
// second map for the grounds, cached until the sun direction changes.
// Keep every texture and shader for this pass off the interior materials.
export function siteLight(renderer, scene, grounds) {
  const size = 1536
  const target = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  const camera = new T.OrthographicCamera(-1900, 1900, 1900, -1900, 10, 8400)
  camera.layers.set(3)
  const center = new T.Vector3(166, 52, 244)
  const project = new T.Matrix4(),
    turn = new T.Vector3()
  const uniforms = {
    siteDepth: { value: target.depthTexture },
    siteBias: { value: project },
    siteNight: { value: 0 },
  }
  const batches = [],
    depths = new Map()
  grounds.traverse((m) => {
    if (!m.isMesh || (!m.material.isMeshStandardMaterial && !m.material.isMeshLambertMaterial)) return
    const mat = m.material
    if (!depths.has(mat)) {
      const depth = new T.MeshDepthMaterial({
        side: T.DoubleSide,
        colorWrite: false,
        map: mat.alphaTest ? mat.map : null,
        alphaTest: mat.alphaTest,
      })
      depths.set(mat, depth)
      const compile = mat.onBeforeCompile
      const key = mat.customProgramCacheKey()
      mat.customProgramCacheKey = () => key + '/garden'
      mat.onBeforeCompile = (program, r) => {
        compile.call(mat, program, r)
        Object.assign(program.uniforms, uniforms)
        program.vertexShader =
          'varying vec3 gardenPos;\n' +
          program.vertexShader.replace(
            '#include <worldpos_vertex>',
            `
          #include <worldpos_vertex>
          gardenPos=(modelMatrix * instanceMatrix * vec4(transformed,1.)).xyz;
        `,
          )
        // A soft falloff around the two opposite porch fixtures and three
        // street pools gives a little bounced light to the grass and walls.
        program.fragmentShader =
          `
          varying vec3 gardenPos;
          uniform sampler2D siteDepth;
          uniform mat4 siteBias;
          uniform float siteNight;
          float farShade(vec3 p){
            vec3 q=(siteBias*vec4(p,1.)).xyz*.5+.5;
            if(any(greaterThan(abs(q.xy-.5),vec2(.495))))return 1.;
            float lit=0.;
            float spread=mix(2.24,1.03,smoothstep(-18.,6.,p.y));
            float weight=0.;
            for(int i=-2;i<=2;++i) for(int j=-2;j<=2;++j){
              vec2 v=vec2(float(i),float(j));
              float z=texture2D(siteDepth,q.xy+v*(spread/1536.)).x;
              float w=exp(-.27*dot(v,v));
              lit+=w*smoothstep(-.00115,-.00014,z-q.z);
              weight+=w;
            }
            return mix(.105,1.,lit/weight);
          }
          float porch(vec3 p,vec3 o){
            vec3 d=(p-o)*vec3(.009,.010,.009);
            return 1./pow(1.+dot(d,d),2.);
          }
        ` +
          program.fragmentShader
            .replace(
              '#include <lights_fragment_begin>',
              T.ShaderChunk.lights_fragment_begin.replace(
                /directLight.color \*= .*getShadow\( directionalShadowMap.*/,
                `
            vec2 nearCoord=vDirectionalShadowCoord[i].xy;
            float range=max(abs(nearCoord.x-.5),abs(nearCoord.y-.5));
            float attenuation=1.;
            if(range<.499){
              attenuation=getShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[i]);
            }
            if(range>.39)attenuation=mix(attenuation,farShade(gardenPos),smoothstep(.39,.499,range));
            directLight.color*=attenuation;
          `,
              ),
            )
            .replace(
              '#include <opaque_fragment>',
              `
            if(siteNight>.001){
              vec3 p=gardenPos;
              float warm=porch(p,vec3(37.,74.,-511.))+porch(p,vec3(-459.,74.,-337.))
                +porch(p,vec3(-35.,66.,-10.))+.64*porch(p,vec3(-29.,79.,372.));
              vec3 street=(p-vec3(174.,145.,778.))*vec3(.0026,.005,.0044);
              street.x=mod(street.x+1.2,2.4)-1.2;
              float pool=1./pow(1.+dot(street,street),2.);
              outgoingLight+=diffuseColor.rgb*siteNight*(vec3(.018,.026,.045)
                +vec3(1.,.74,.46)*warm*1.9+vec3(.32,.27,.22)*pool);
            }
            #include <opaque_fragment>
          `,
            )
      }
    }
    if (m.castShadow) {
      batches.push([m, mat, depths.get(mat)])
      m.layers.enable(3)
    }
  })
  // Approximate the lower story for long-distance shadows only. The
  // detailed rooms supply the near shadows, including all moving doors.
  const envelope = new T.Mesh(
    new T.BoxGeometry(390, 104, 306),
    new T.MeshDepthMaterial({ colorWrite: false }),
  )
  envelope.position.set(194, 47, 153)
  envelope.layers.set(3)
  scene.add(envelope)
  return (walk, sun, dusk) => {
    uniforms.siteNight.value = dusk
    if (!walk || sun.y <= 0) return
    const dir = new T.Vector3(sun.x, sun.y, sun.z)
    if (dir.distanceToSquared(turn) < 1e-8) return
    turn.copy(dir)
    camera.position.copy(dir).multiplyScalar(4200).add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const rt = renderer.getRenderTarget(),
      needs = renderer.shadowMap.needsUpdate
    try {
      for (const [m, , depth] of batches) m.material = depth
      renderer.shadowMap.needsUpdate = false
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    } finally {
      renderer.setRenderTarget(rt)
      renderer.shadowMap.needsUpdate = needs
      for (const [m, mat] of batches) m.material = mat
    }
  }
}
