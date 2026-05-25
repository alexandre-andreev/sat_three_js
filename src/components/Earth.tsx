import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  Color,
  GLSL1,
  LinearMipmapLinearFilter,
  Mesh,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from "three";
import earthDayUrl from "../assets/earth-day.jpg";
import earthNightUrl from "../assets/earth-night.jpg";
import {
  EARTH_RADIUS,
  EARTH_ROTATION_OFFSET,
  EARTH_ROTATION_SPEED,
} from "../utils/orbit";

type EarthProps = {
  sunPosition: readonly [number, number, number];
};

// GLSL ES 1.00 shaders — glslVersion: GLSL1 ensures they compile as-is
// in both WebGL1 and WebGL2 contexts (no gl_FragColor → pc_fragColor mapping)

const EARTH_VERT = `
varying vec2 vUv;
varying vec3 vWorldNormal;

void main() {
  vUv = uv;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const EARTH_FRAG = `
uniform sampler2D dayMap;
uniform sampler2D nightMap;
uniform vec3 sunDirection;
uniform vec3 terminatorColor;

varying vec2 vUv;
varying vec3 vWorldNormal;

void main() {
  vec3 dayColor = texture2D(dayMap, vUv).rgb;
  vec3 nightColor = texture2D(nightMap, vUv).rgb * 1.65;
  float light = dot(normalize(vWorldNormal), normalize(sunDirection));
  float dayAmount = smoothstep(-0.18, 0.24, light);
  float twilight = 1.0 - smoothstep(0.0, 0.32, abs(light));
  vec3 color = mix(nightColor, dayColor, dayAmount);
  color += terminatorColor * twilight * 0.08;
  gl_FragColor = vec4(color, 1.0);
}
`;

const ATMO_VERT = `
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPosition = -viewPosition.xyz;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * viewPosition;
}
`;

const ATMO_FRAG = `
uniform vec3 glowColor;

varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.1);
  gl_FragColor = vec4(glowColor * fresnel, fresnel * 0.42);
}
`;

function createEarthMaterial(
  dayMap: Texture,
  nightMap: Texture,
  sunDirection: Vector3,
): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL1,
    uniforms: {
      dayMap: { value: dayMap },
      nightMap: { value: nightMap },
      sunDirection: { value: sunDirection },
      terminatorColor: { value: new Color("#6fb6ff") },
    },
    vertexShader: EARTH_VERT,
    fragmentShader: EARTH_FRAG,
  });
}

function createAtmosphereMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    glslVersion: GLSL1,
    side: BackSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    uniforms: {
      glowColor: { value: new Color("#57b9ff") },
    },
    vertexShader: ATMO_VERT,
    fragmentShader: ATMO_FRAG,
  });
}

function configureEarthTexture(texture: Texture, maxAnisotropy: number) {
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.needsUpdate = true;
}

export function Earth({ sunPosition }: EarthProps) {
  const [dayMap, nightMap] = useLoader(TextureLoader, [earthDayUrl, earthNightUrl]);
  const { gl } = useThree();
  const sunDirection = useMemo(
    () => new Vector3(...sunPosition).normalize(),
    [sunPosition],
  );
  const earthMaterial = useMemo(
    () => createEarthMaterial(dayMap, nightMap, sunDirection),
    [dayMap, nightMap, sunDirection],
  );
  const atmosphereMaterial = useMemo(() => createAtmosphereMaterial(), []);
  const earthRef = useRef<Mesh>(null);

  useEffect(() => {
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();
    configureEarthTexture(dayMap, maxAnisotropy);
    configureEarthTexture(nightMap, maxAnisotropy);
  }, [dayMap, gl, nightMap]);

  useFrame((_, delta) => {
    if (earthRef.current) {
      earthRef.current.rotation.y += delta * EARTH_ROTATION_SPEED;
    }
  });

  return (
    <group rotation={[0, EARTH_ROTATION_OFFSET, 0]}>
      <mesh ref={earthRef}>
        <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
        <primitive object={earthMaterial} attach="material" />
      </mesh>
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS * 1.045, 48, 48]} />
        <primitive object={atmosphereMaterial} attach="material" />
      </mesh>
    </group>
  );
}
