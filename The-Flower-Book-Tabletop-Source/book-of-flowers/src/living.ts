import * as T from 'three'

// Shared by every stem. Updating a single uniform keeps the CPU free during
// a drag, even when a bouquet has many copies of a species.
const weather = { value: new T.Vector2() }
export function breeze(seconds: number, strength: number) {
  weather.value.set(seconds % 4096, Math.max(0, Math.min(2, strength)))
}

// Two tiny botanical studies in one texture. The left half has branching
// vascular bundles; the right has parallel fibres, as in a lily or iris.
// A seeded walk forks the larger veins into progressively finer branches.
function veinAtlas() {
  const width = 384, height = 512, pitch = width * 2
  const field = new Float32Array(pitch * height)
  const pixels = new Uint8Array(pitch * height * 4)
  let seed = 1331
  function uniform() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function vein(x: number, y: number, dx: number, dy: number, widthPx: number, depth: number) {
    const stop = Math.ceil(Math.hypot(dx, dy))
    let offset = 0, fork = Math.floor(stop * (0.19 + uniform() * 0.2))
    for (let t = 0; t < stop; t++) {
      offset += (uniform() - 0.5) * 0.7 - 0.05 * offset
      const progress = t / stop
      const u = x + dx * progress * (1.5 - 0.5 * progress) + offset
      const v = y + dy * progress
      if (u < 2 || u > width - 3 || v >= height) break
      const r = widthPx * (1 - progress * 0.64)
      for (let i = -2; i <= 2; i++) {
        const j = Math.floor(u) + i
        const d = Math.abs(j - u)
        const at = Math.floor(v) * pitch + j
        field[at] = Math.max(field[at], (0.56 + widthPx * 0.24) * Math.max(0, 1 - d / (r + 0.52)))
      }
      if (depth && t === fork) {
        const sign = uniform() < 0.5 ? -1 : 1
        vein(u, v, (dx * 0.4 + sign * dy * 0.2) * (1 - progress),
          (0.42 + uniform() * 0.39) * dy * (1 - progress), widthPx * 0.57, depth - 1)
        fork += 18 + Math.floor(uniform() * 55)
      }
    }
  }
  for (let i = -6; i <= 6; i++) {
    vein(width / 2 + 16 * i, 0, i * 10 + (uniform() - 0.5) * 8, 480 + uniform() * 96, i ? 1.15 : 2, 3)
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < pitch; x++) {
      const u = (x % width) / width - 0.5, v = y / height
      const flow = u * (0.79 + 0.21 * v) + 0.01 * Math.sin(11 * u + 5 * v)
      const rib = Math.pow(0.5 + 0.5 * Math.cos(88 * flow), 11)
      const stripe = Math.sin(394 * flow + Math.sin(30 * u - 2 * v)) + 0.7 * Math.cos(654 * flow)
      const j = y * pitch + x
      const relief = x < width ? field[j] : rib * 0.8 + 0.22 * Math.cos(160 * flow)
      // Fine, slightly wandering longitudinal cells break up the broader ribs.
      const cell = Math.sin(284*flow+1.41*Math.sin(31*u+12*v)+.42*Math.sin(37*v-12*u))
      const value = 238 - 46 * relief + stripe * 3.3 + cell*3.2 + (uniform() - 0.5) * 14
      const k = 4 * j
      pixels[k] = pixels[k + 1] = pixels[k + 2] = Math.min(255, Math.round(value))
      pixels[k + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, pitch, height)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const vertexMotion = `
  // Blade data holds a per-petal phase, flexibility at this vertex, UV
  // distance from the base, and a marker for the cap of a dew drop.
  float windPhase = blade.x + dot(modelMatrix[3].xyz, vec3(3.2, 0.3, -2.5));
  float unfolded = 1.0;
  #if defined(USE_MORPHTARGETS) && !defined(USE_INSTANCING_MORPH)
    unfolded = 1.0 - morphTargetInfluences[0];
    // The fold shape is already in transformed. Vary its timing smoothly,
    // sharing exact endpoints across CPU geometry, the shader and exports.
    transformed += (transformed - position) * unfolded * (0.52 * sin(windPhase * 2.7));
  #endif
  float timeAxis = bloomWeather.x;
  float gust = sin(1.37*timeAxis + windPhase * 0.28)
             + 0.45*sin(2.65*timeAxis + windPhase)
             + 0.17*sin(4.8*timeAxis + windPhase * 1.92);
  float amount = blade.y * unfolded * bloomWeather.y;
  transformed += amount * vec3(
    0.012 * (gust + sin(timeAxis * 1.1 + blade.z)),
    0.009 * cos(1.74*timeAxis + windPhase),
    0.025 * gust
  );
  vTissue = vec2(blade.z, blade.w);
`

const scattering = `
  vec3 sight = isOrthographic ? vec3(0.0,0.0,1.0) : normalize(vViewPosition);
  float grazing = 1.0 - clamp(dot(sight,normal), 0.0, 1.0);
  // Thin petal tissue diffuses light arriving from the back of the bloom.
  // Use the scene lights. Warm dusk and moonlight both show through.
  vec3 backlight = vec3(0.0);
  #if NUM_DIR_LIGHTS > 0
    for (int k = 0; k < NUM_DIR_LIGHTS; k++) {
      vec3 L = directionalLights[k].direction;
      float lightWrap = max(0.0, (0.26 - dot(normal,L)) / 1.26);
      backlight += directionalLights[k].color * lightWrap * lightWrap;
    }
  #endif
  // Densely pigmented bases scatter less than the thin margin.
  float thin = 0.027 + 0.185 * smoothstep(0.0,1.0,vTissue.x);
  vec3 tint = sqrt(max(vec3(0.0), diffuseColor.rgb));
  outgoingLight += (tint * 0.32 + diffuseColor.rgb * 0.68) * vec3(1.0,0.87,0.77) * thin * backlight;
  outgoingLight += (0.023 + 0.095 * vTissue.x) * grazing*grazing*grazing * tint;
  if (vTissue.y > 0.5) {
    // A clear lens takes its hue from the petal directly beneath it. Strong
    // reflections on its outer rim and a tiny bright caustic give it depth.
    vec3 N = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    float facing = clamp(abs(dot(sight,N)),0.0,1.0);
    vec3 R = reflect(-sight,N);
    float rim = 0.025 + 0.82 * pow(1.0 - facing, 3.5);
    vec3 shine = vec3(0.0);
    #if NUM_DIR_LIGHTS > 0
      for (int k = 0; k < NUM_DIR_LIGHTS; k++) {
        float p = clamp(dot(R,directionalLights[k].direction),0.0,1.0);
        shine += directionalLights[k].color * (0.22 * pow(p, 10.0) + 1.85 * pow(p,56.0));
      }
    #endif
    float caustic = 0.38 * pow(max(dot(N, normalize(vec3(0.45,-0.68,0.57))),0.0), 8.0);
    vec3 lens = diffuseColor.rgb * (0.41 + 0.6*facing) + tint * caustic;
    vec3 environment = mix(vec3(0.07,0.033,0.025),vec3(0.73,0.83,0.95),smoothstep(-0.38,0.54,R.y));
    outgoingLight = mix(lens,environment,rim) + shine;
  }
`

export function petalSurface() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.71 })
  if (typeof document === 'undefined') return mat
  mat.name = 'Petal silk'
  mat.map = mat.bumpMap = veinAtlas()
  mat.bumpScale = 0.024
  mat.onBeforeCompile = shader => {
    shader.uniforms.bloomWeather = weather
    shader.vertexShader = 'attribute vec4 blade; uniform vec2 bloomWeather; varying vec2 vTissue;\n' +
      shader.vertexShader.replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\n' + vertexMotion)
    shader.fragmentShader = 'varying vec2 vTissue;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', scattering + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => 'petal-fibre-v3'
  return mat
}

// A thin green leaf glows faintly when viewed against the key light.
// The vertex-colour variation in each species also tints the transmitted light.
export function leafSurface() {
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.63})
  if(typeof document==='undefined')return mat
  mat.name='Leaf and stalk'
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
        vec3 transmission=vec3(0.);
        for(int i=0;i<NUM_DIR_LIGHTS;i++) {
          float behind=max(0., -dot(normal,directionalLights[i].direction));
          transmission+=directionalLights[i].color*behind*behind;
        }
        outgoingLight += diffuseColor.rgb * vec3(.156,.184,.078)*transmission;
      #endif
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=> 'leaf-transmission-v1'
  return mat
}
