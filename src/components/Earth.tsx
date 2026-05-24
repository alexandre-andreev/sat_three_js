import { useFrame, useLoader } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector3,
} from "three";
import earthDayUrl from "../assets/earth-day.jpg";
import earthNightUrl from "../assets/earth-night.png";
import {
  EARTH_RADIUS,
  EARTH_ROTATION_OFFSET,
  EARTH_ROTATION_SPEED,
} from "../utils/orbit";

type EarthProps = {
  sunPosition: readonly [number, number, number];
};

function createEarthMaterial(
  dayMap: Texture,
  nightMap: Texture,
  sunDirection: Vector3,
) {
  return new ShaderMaterial({
    uniforms: {
      dayMap: { value: dayMap },
      nightMap: { value: nightMap },
      sunDirection: { value: sunDirection },
      terminatorColor: { value: new Color("#6fb6ff") },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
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
    `,
  });
}

function createAtmosphereMaterial() {
  return new ShaderMaterial({
    side: BackSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    uniforms: {
      glowColor: { value: new Color("#57b9ff") },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -viewPosition.xyz;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      varying vec3 vViewPosition;

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.1);
        gl_FragColor = vec4(glowColor * fresnel, fresnel * 0.42);
      }
    `,
  });
}

export function Earth({ sunPosition }: EarthProps) {
  const [dayMap, nightMap] = useLoader(TextureLoader, [earthDayUrl, earthNightUrl]);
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

  useFrame((_, delta) => {
    if (earthRef.current) {
      earthRef.current.rotation.y += delta * EARTH_ROTATION_SPEED;
    }
  });

  return (
    <group rotation={[0, EARTH_ROTATION_OFFSET, 0]}>
      <mesh ref={earthRef}>
        <sphereGeometry args={[EARTH_RADIUS, 128, 128]} />
        <primitive object={earthMaterial} attach="material" />
      </mesh>
      <mesh>
        <sphereGeometry args={[EARTH_RADIUS * 1.045, 96, 96]} />
        <primitive object={atmosphereMaterial} attach="material" />
      </mesh>
    </group>
  );
}
