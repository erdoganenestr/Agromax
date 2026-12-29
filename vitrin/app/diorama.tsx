import * as T from "three";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
const pi = Math.PI;
type V = [number, number, number];
function usePhoto(url: string) {
  const texture = useLoader(T.TextureLoader, "/Agromax/" + url + ".webp");
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
// Orthographic capture coordinates. Reconstruct depth while preserving the
// registration of the road, loading bay and field rows at the neutral view.
function relief(w: number, h: number, depth: (u: number, v: number) => number) {
  const g = new T.PlaneGeometry(w, h, 112, 84),
    { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++)
    position.setZ(i, depth(uv.getX(i), 1 - uv.getY(i)));
  g.computeVertexNormals();
  return g;
}
function Landscape({
  trade,
  map,
  h,
}: {
  trade: boolean;
  map: boolean;
  h: number;
}) {
  const tex = usePhoto(trade ? "depot" : map ? "parsel" : "maize");
  const geometry = useMemo(
    () =>
      relief(10.5, h, (u, v) => {
        if (!trade)
          return map
            ? 0.16 * Math.sin(12 * u) * Math.sin(10 * v)
            : Math.max(0, v - 0.14) * 3.1;
        const yard = T.MathUtils.smoothstep(v, 0.13, 0.61) * 1.55;
        const bin = Math.min(...[0.17, 0.38, 0.58].map((x) => Math.abs(x - u)));
        const cylinder = bin < 0.098 ? Math.sqrt(0.098 ** 2 - bin ** 2) * 7 : 0;
        return (
          yard +
          Math.max(0, v - 0.57) * 3.7 +
          (cylinder + 1.52 - yard) *
            T.MathUtils.smoothstep(v, 0.25, 0.36) *
            (1 - T.MathUtils.smoothstep(v, 0.53, 0.58))
        );
      }),
    [trade, map, h],
  );
  return (
    <mesh geometry={geometry} position-z={-4.8}>
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}
function Pool({
  pos,
  w,
  h,
  color = "#140c05",
  strength = 0.82,
}: {
  pos: V;
  w: number;
  h: number;
  color?: string;
  strength?: number;
}) {
  return (
    <mesh position={pos}>
      <planeGeometry args={[w, h]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        uniforms={{
          tone: { value: new T.Color(color) },
          strength: { value: strength },
        }}
        vertexShader="varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
        fragmentShader={`uniform vec3 tone;uniform float strength;varying vec2 v;void main(){gl_FragColor=vec4(tone,strength*(1.-smoothstep(.13,1.,length(v))));
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
const stages = [-2.44, -1.15, 0.27, 2.42];
function Freight({ k, h }: { k: number; h: number }) {
  const tex = usePhoto("freight"),
    rig = useRef<T.Group>(null!),
    hubs = useRef<T.Group>(null!);
  const speed = useRef(0),
    x = useRef(stages[k]);
  const width = 4.28,
    height = width / 3;
  const chassis = useMemo(
    () =>
      relief(
        width,
        height,
        (u, v) =>
          0.26 * T.MathUtils.smoothstep(v, 0, 0.27) -
          0.23 * T.MathUtils.smoothstep(u, 0.956, 1) -
          0.1 * Math.exp(-(((u - 0.8) / 0.025) ** 2)),
      ),
    [],
  );
  useFrame((_, dt) => {
    const old = x.current;
    const delta = stages[k] - old;
    const f = 3.4,
      decay = Math.exp(-f * dt),
      c = speed.current - f * delta;
    x.current = stages[k] + (-delta + c * dt) * decay;
    speed.current = (speed.current - f * c * dt) * decay;
    rig.current.position.x = x.current;
    hubs.current.children.forEach(
      (o) => (o.rotation.z -= (x.current - old) / 0.15),
    );
  });
  return (
    <group position-y={-0.244 * h} ref={rig}>
      <Pool pos={[-0.38, 0.015, -0.22]} w={5.4} h={0.45} strength={0.78} />
      <Pool pos={[0, 0.044, -0.18]} w={4.55} h={0.24} strength={0.97} />
      <mesh position-y={height * 0.478} geometry={chassis}>
        <meshBasicMaterial
          map={tex}
          toneMapped={false}
          transparent
          alphaTest={0.07}
        />
      </mesh>
      <group ref={hubs}>
        {[
          [46, 108],
          [81, 109],
          [117, 109],
          [248, 115],
          [350, 119],
        ].map(([u, v]) => (
          <group
            key={u}
            position={[
              (u / 420 - 0.5) * width,
              (0.978 - v / 140) * height,
              0.27,
            ]}
          >
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <mesh
                key={i}
                position={[
                  0.043 * Math.cos((i * pi) / 4),
                  0.043 * Math.sin((i * pi) / 4),
                  0,
                ]}
              >
                <circleGeometry args={[0.009, 6]} />
                <meshBasicMaterial color="#bcb7a4" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <Pool
        pos={[2.067, 0.311, 0.37]}
        w={0.31}
        h={0.14}
        strength={0.82}
        color="#ffda88"
      />
      <Pool
        pos={[2.067, 0.311, 0.38]}
        w={0.117}
        h={0.043}
        strength={1}
        color="#fffbe3"
      />
    </group>
  );
}
const motors = [
  [35, 57],
  [429, 9],
  [101, 145],
  [567, 96],
];
function Aircraft({
  map,
  active,
  marked,
  k,
  h,
}: {
  map: boolean;
  active: boolean;
  marked: boolean;
  k: number;
  h: number;
}) {
  const tex = usePhoto("optics");
  const craft = useRef<T.Group>(null!),
    rotors = useRef<T.Group>(null!),
    target = useRef<T.Group>(null!),
    world = useRef<T.Group>(null!);
  const sensor = useMemo(() => new T.Vector3(), []);
  const scale = 4.55 / 600;
  const depth = (u: number, v: number) =>
    (v - 0.5) * 2.2 -
    (u - 0.5) * 0.68 +
    0.44 * Math.exp(-(((u - 0.59) / 0.1) ** 2 + ((v - 0.63) / 0.17) ** 2));
  const geom = useMemo(() => relief(4.55, 2.275, depth), []);
  const path = useMemo(
    () =>
      new T.CatmullRomCurve3(
        (k
          ? [
              [-3.65, -1.52],
              [2.72, -2.04],
              [3.66, 1.38],
            ]
          : [
              [-3.65, -1.52],
              [-2.86, 2.02],
              [3.66, 1.38],
            ]
        ).map(([x, y]) => new T.Vector3(x, y, -0.64)),
        false,
        "catmullrom",
        0.2,
      ),
    [k],
  );
  const packet = useRef<T.Mesh>(null!);
  const lens = useMemo(() => new T.Vector3(0.47, -0.39, 1.02), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime,
      air = craft.current;
    air.position.set(
      active ? 1.67 * Math.sin(t * 0.73) : -0.47 + 0.29 * Math.sin(0.83 * t),
      h * 0.13 + 0.089 * Math.sin(t * 1.93),
      1,
    );
    air.rotation.set(
      0.04 * Math.sin(t),
      0.084 * Math.sin(t * 0.67),
      0.036 * Math.sin(1.22 * t),
    );
    rotors.current.children.forEach((hub, i) => {
      hub.children[0].rotation.z += (i === 1 || i === 2 ? -1 : 1) * dt * 54;
    });
    air.updateMatrix();
    sensor.copy(lens).applyMatrix4(air.matrix);
    target.current.scale.setScalar(0.99 + 0.055 * Math.sin(t * 3.5));
    path.getPointAt((t * 0.19) % 1, packet.current.position);
  });
  return (
    <group ref={world}>
      <group ref={craft} scale={map ? 0.58 : 1}>
        <mesh geometry={geom}>
          <meshBasicMaterial
            map={tex}
            transparent
            alphaTest={0.16}
            toneMapped={false}
            side={T.DoubleSide}
          />
        </mesh>
        <group ref={rotors}>
          {motors.map(([x, y]) => (
            <group
              key={x}
              position={[
                (x - 300) * scale,
                (150 - y) * scale,
                depth(x / 600, y / 300) + 0.056,
              ]}
              rotation-x={-1.265}
            >
              <group>
                {[0, 1, 2, 3, 4].map((i) => (
                  <mesh key={i} rotation-z={-0.165 * i} scale={[1, 0.056, 1]}>
                    <circleGeometry args={[0.99, 40]} />
                    <meshBasicMaterial
                      transparent
                      opacity={i ? 0.17 / i : 0.78}
                      depthWrite={false}
                      color="#242421"
                      side={T.DoubleSide}
                    />
                  </mesh>
                ))}
              </group>
              <mesh>
                <circleGeometry args={[1, 56]} />
                <meshBasicMaterial
                  color="#302d25"
                  transparent
                  opacity={0.19}
                  depthWrite={false}
                  side={T.DoubleSide}
                />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.081, 0.095, 0.088, 24]} />
                <meshStandardMaterial color="#49494a" metalness={0.36} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      <group ref={target} position={[0.78, -h * 0.206, 0.03]}>
        <Pool
          pos={[0, 0, -0.03]}
          w={2.75}
          h={0.94}
          color={marked ? "#ffae31" : "#20ffc3"}
          strength={0.4}
        />
        {[0.42, 0.94, 1.04].map((r, i) => (
          <mesh key={i} scale-y={0.34} position-z={0.01}>
            <ringGeometry args={[r, r + (i === 1 ? 0.037 : 0.015), 96]} />
            <meshBasicMaterial
              color={marked ? "#ffca64" : "#98ffdd"}
              toneMapped={false}
            />
          </mesh>
        ))}
        <mesh frustumCulled={false}>
          <cylinderGeometry args={[0.01, 0.96, 1, 96, 1, true]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={T.DoubleSide}
            uniforms={{
              sensor: { value: sensor },
              tone: { value: new T.Color(marked ? "#ffc865" : "#6affd3") },
            }}
            vertexShader="varying vec2 v; uniform vec3 sensor;void main(){v=uv;vec3 end=(modelMatrix*vec4(position.x,position.z*.34,0.,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(mix(end,sensor,uv.y),1.);}"
            fragmentShader={`varying vec2 v;uniform vec3 tone;void main(){float edge=pow(abs(sin(v.x*6.283185)),18.);gl_FragColor=vec4(tone,(.047+.24*edge+.11*pow(1.-v.y,5.))*(1.-smoothstep(.93,1.,v.y)));
 #include <colorspace_fragment>
 }`}
          />
        </mesh>
      </group>
      <group visible={map}>
        <mesh>
          <tubeGeometry args={[path, 80, 0.019, 8, false]} />
          <meshBasicMaterial
            color={k ? "#ffcb6a" : "#80ffd3"}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={packet}>
          <sphereGeometry args={[0.092]} />
          <meshBasicMaterial color="white" />
        </mesh>
        {path.points.map((p, i) => (
          <group position={p} key={i}>
            <mesh>
              <cylinderGeometry args={[0.055, 0.063, 0.65, 16]} />
              <meshStandardMaterial color="#ddd3b1" />
            </mesh>
            <mesh position-y={0.34}>
              <sphereGeometry args={[0.115]} />
              <meshBasicMaterial color={k ? "#ffcb6a" : "#80ffd3"} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
export function Diorama({
  trade,
  k,
  active,
  marked,
  map,
}: {
  trade: boolean;
  k: number;
  active: boolean;
  marked: boolean;
  map: boolean;
}) {
  const { size } = useThree();
  const height = (10 * size.height) / size.width;
  const h = Math.max(height * 1.06, Math.min(10.5, height * 1.19));
  useFrame(({ camera, pointer, clock }, dt) => {
    const zoom = size.width / 10;
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    const y = pointer.y * 0.19;
    const x = pointer.x * 0.24 + 0.095 * Math.sin(clock.elapsedTime * 0.42);
    camera.position.lerp(new T.Vector3(x, y, 12), 1 - Math.exp(-4 * dt));
    camera.lookAt(0, 0, 0);
  });
  return (
    <>
      <ambientLight intensity={1.3} />
      <directionalLight position={[4, 6, 3]} intensity={2.6} color="#ffe3b3" />
      <Landscape trade={trade} map={map} h={h} />
      {trade ? (
        <Freight k={k} h={h} />
      ) : (
        <Aircraft active={active} map={map} k={k} marked={marked} h={height} />
      )}
    </>
  );
}
