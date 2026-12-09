import * as THREE from 'three';

/**
 * Custom GLSL Shaders inspired by open-source Three.js graphics techniques:
 * 1. Real-Time Procedural Volumetric FBM Fire Shader (mattatz/THREE.Fire style blackbody fire)
 * 2. Realistic Parametric GLSL Candle Flame Shader (blue oxygen base + incandescent amber core)
 * 3. GPU-Animated 6-Pointed Crystalline Snowflake Shader
 * 4. Volumetric Window Moonlight Shaft Shader
 */

export function createVolumetricFireMaterial(seedOffset = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seedOffset },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        // Subtle rising flame tongue sway toward top of mesh
        float sway = sin(uTime * 5.2 + uSeed + uv.y * 4.0) * 0.045 * uv.y;
        float swayZ = cos(uTime * 4.3 + uSeed * 1.7 + uv.y * 3.2) * 0.03 * uv.y;
        pos.x += sway;
        pos.z += swayZ;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSeed;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.08;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float cx = (uv.x - 0.5) * 2.0;

        // Taper silhouette smoothly into licking flame tips
        float taper = mix(1.0, 0.22, pow(uv.y, 0.85));
        float radial = abs(cx) / max(taper, 0.05);

        // Domain-warped upward turbulent FBM noise
        vec2 q = vec2(uv.x * 3.2 + uSeed, uv.y * 2.6 - uTime * 2.15);
        float warp = fbm(q + vec2(0.0, -uTime * 1.1));
        float turb = fbm(vec2(uv.x * 4.4 + warp * 1.35 + uSeed, uv.y * 3.8 - uTime * 3.1));

        // Base fire density shape
        float baseMask = smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.12, uv.y);
        float shape = (1.0 - radial * radial) * baseMask;
        float density = shape + (turb - 0.44) * 0.88 * baseMask;
        density = clamp(density, 0.0, 1.0);

        float alpha = smoothstep(0.16, 0.62, density);
        if (alpha < 0.01) discard;

        // Blackbody temperature gradient: deep crimson -> rich orange -> golden yellow -> hot white core
        vec3 colCrimson = vec3(0.75, 0.11, 0.02);
        vec3 colOrange  = vec3(1.00, 0.44, 0.06);
        vec3 colGold    = vec3(1.00, 0.82, 0.28);
        vec3 colCore    = vec3(1.00, 0.97, 0.86);

        float temp = clamp(density * 1.15 - uv.y * 0.24, 0.0, 1.0);
        vec3 color = mix(colCrimson, colOrange, smoothstep(0.08, 0.42, temp));
        color = mix(color, colGold, smoothstep(0.42, 0.72, temp));
        color = mix(color, colCore, smoothstep(0.72, 0.96, temp));

        gl_FragColor = vec4(color * 1.45, alpha * 0.9);
      }
    `,
  });
}

export function createCandleFlameMaterial(phase = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phase },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float bend = sin(uTime * 7.2 + uPhase) * 0.008 * pow(uv.y, 1.6);
        pos.x += bend;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - vec2(0.5, 0.28);
        p.x *= 2.15;
        // Teardrop taper as y rises
        float taper = mix(1.0, 2.8, smoothstep(0.0, 0.72, vUv.y));
        float d = length(vec2(p.x * taper, p.y * 1.25));

        float flicker = 0.94 + 0.06 * sin(uTime * 12.0 + uPhase);
        float mask = smoothstep(0.55 * flicker, 0.12, d) * smoothstep(0.0, 0.14, vUv.y);
        if (mask < 0.02) discard;

        // Blue oxygen flame base -> warm amber body -> incandescent white-gold inner core
        vec3 blueBase = vec3(0.28, 0.55, 1.0);
        vec3 amber    = vec3(1.0, 0.62, 0.14);
        vec3 hotCore  = vec3(1.0, 0.96, 0.82);

        vec3 col = mix(blueBase, amber, smoothstep(0.06, 0.34, vUv.y));
        float core = smoothstep(0.32, 0.04, length(vec2(p.x * 1.6, (vUv.y - 0.42) * 1.5)));
        col = mix(col, hotCore, core);

        gl_FragColor = vec4(col * 1.55, mask);
      }
    `,
  });
}

export function createSnowflakePointsMaterial(
  heightSpan: number,
  minY: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: heightSpan },
      uMinY: { value: minY },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uHeight;
      uniform float uMinY;
      attribute float aSpeed;
      attribute float aSize;
      attribute float aPhase;
      varying float vPhase;
      varying float vAlpha;

      void main() {
        vPhase = aPhase;
        vec3 pos = position;

        // Seamless GPU vertical fall loop
        float relY = mod((pos.y - uMinY) - uTime * aSpeed, uHeight);
        pos.y = uMinY + relY;

        // Organic 3D winter breeze curl
        pos.z += sin(uTime * 0.85 + aPhase + pos.y * 0.6) * 0.22;
        pos.x += cos(uTime * 0.65 + aPhase * 1.3) * 0.12;

        // Soft fade at very top and bottom of window span
        vAlpha = smoothstep(0.0, 0.45, relY) * smoothstep(uHeight, uHeight - 0.5, relY);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp(aSize * (210.0 / max(-mvPosition.z, 1.0)), 3.0, 26.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vPhase;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord * 2.0 - 1.0;
        float r = length(uv);
        if (r > 1.0) discard;

        // Subtle 6-pointed crystalline snowflake facet pattern
        float angle = atan(uv.y, uv.x) + vPhase;
        float hex = abs(cos(angle * 3.0));
        float crystal = smoothstep(0.55, 0.08, r - hex * 0.24);
        float softBokeh = smoothstep(1.0, 0.15, r) * 0.45;

        float intensity = clamp(crystal * 0.85 + softBokeh, 0.0, 1.0);
        vec3 col = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.99, 0.96), crystal);
        gl_FragColor = vec4(col, intensity * vAlpha * 0.88);
      }
    `,
  });
}

export function createVolumetricLightShaftMaterial(colorHex = '#b8d4ff'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        // Soft attenuation along beam length & grazing angle fade
        float along = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.05, vUv.y);
        float edge = pow(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 1.35);
        float shimmer = 0.88 + 0.12 * sin(vUv.x * 12.0 + uTime * 0.4);
        float alpha = along * edge * shimmer * 0.068;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}
