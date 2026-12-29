import * as T from "three";
import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useThree } from "@react-three/fiber";

type V = [number, number, number];
const pi = Math.PI,
  mint = "#74ffcc",
  amber = "#ffbf49",
  ink = "#193530",
  steel = "#b3bfba",
  cream = "#faf1da";
const road = (x: number) => 1.02 + 0.38 * Math.sin(x * 1.42);
const stations = [-2.32, -0.86, 0.92, 2.35];
const relays: V[] = [
  [-2.69, 0, 1.51],
  [-2.68, 0, -1.64],
  [2.62, 0, 1.66],
  [2.63, 0, -1.59],
];
const V3 = (p: V) => new T.Vector3(...p);
function curve(points: V[]) {
  return new T.CatmullRomCurve3(points.map(V3));
}
function build(trade: boolean) {
  const root = new T.Group(),
    truck = new T.Group();
  let seed = 413;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Batch by finish rather than issuing one draw call per architectural detail.
  const batches = new Map<number, T.BufferGeometry[]>();
  function part(
    g: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    metal = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const v = g.index ? g.toNonIndexed() : g;
    if (v !== g) g.dispose();
    v.deleteAttribute("uv");
    v.rotateX(rx);
    v.rotateY(ry);
    v.rotateZ(rz);
    v.translate(x, y, z);
    const attr = new T.BufferAttribute(
        new Float32Array(v.attributes.position.count * 3),
        3,
      ),
      c = new T.Color(color);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, c.r, c.g, c.b);
    v.setAttribute("color", attr);
    if (!batches.has(metal)) batches.set(metal, []);
    batches.get(metal)!.push(v);
  }
  function flush(group: T.Group) {
    for (const [metal, items] of batches) {
      const mesh = new T.Mesh(
        mergeGeometries(items),
        new T.MeshStandardMaterial({
          vertexColors: true,
          metalness: metal,
          roughness: metal ? 0.32 : 0.82,
        }),
      );
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      items.forEach((g) => g.dispose());
    }
    batches.clear();
  }
  function box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    m = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    part(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
      m,
      rx,
      ry,
      rz,
    );
  }
  function drum(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m = 0.54,
    top = r,
    rx = 0,
  ) {
    part(new T.CylinderGeometry(top, r, h, 32), c, x, y, z, m, rx);
  }
  function line(c: string, p: V[], r: number, m = 0.35) {
    part(
      new T.TubeGeometry(curve(p), Math.max(2, p.length * 2), r, 6, false),
      c,
      0,
      0,
      0,
      m,
    );
  }
  box("#172624", 0, -0.41, 0, 6.66, 0.22, 4.62, 0.09, 0.6);
  box("#c59751", 0, -0.298, 0, 6.65, 0.044, 4.61, 0.02, 0.65);
  box("#4f3927", 0, -0.16, 0, 6.6, 0.26, 4.56, 0.055);
  box(trade ? "#91703a" : "#483620", 0, -0.045, 0, 6.6, 0.1, 4.56, 0.03);
  for (let i = 0; i < 3; i++)
    box(
      ["#745138", "#956842", "#624932"][i],
      0,
      -0.245 + i * 0.061,
      0,
      6.606,
      0.018 + rand() * 0.019,
      4.566,
      0.009,
    );
  function tree(x: number, z: number, h: number) {
    drum("#5b3922", x, h * 0.2, z, 0.026, h * 0.4, 0);
    for (let j = 0; j < 8; j++) {
      const g = new T.IcosahedronGeometry(h * (0.13 + rand() * 0.12), 0);
      g.scale(0.86, 1.33, 0.86);
      part(
        g,
        ["#274627", "#476521", "#809338", "#617b2d"][j % 4],
        x + (rand() - 0.5) * h * 0.43,
        h * (0.4 + rand() * 0.43),
        z + (rand() - 0.5) * h * 0.42,
      );
    }
  }
  for (let i = 0; i < 20; i++)
    tree(rand() * 6 - 3, -2.04, 0.31 + rand() * 0.62);
  for (let i = 0; i < 9; i++)
    tree(-3.06, rand() * 2.4 - 1.28, 0.42 + rand() * 0.54);
  // Instanced individual crop tufts in furrows with a clear road corridor.
  const crop = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.96, flatShading: true }),
    8000,
  );
  let n = 0;
  const o = new T.Object3D();
  for (let j = 0; j < 31; j++)
    for (let i = 0; i < 111; i++) {
      const x = -3.19 + i * 0.058,
        z = -2.12 + j * 0.14 + 0.1 * Math.sin(2 * x + j * 0.11);
      if (trade && (Math.abs(z - road(x)) < 0.49 || (x > -2.42 && z < 0.77)))
        continue;
      if (!trade && (Math.abs(x) > 2.97 || j % 10 === 0)) continue;
      const h =
        (trade ? 0.091 : 0.082) +
        0.055 * rand() +
        0.029 * Math.sin(x * 3 + j * 0.15);
      o.position.set(x, 0.024, z + rand() * 0.019);
      o.scale.set(0.073, h, 0.034 + rand() * 0.018);
      o.rotation.y = rand() * 0.45;
      o.updateMatrix();
      crop.setMatrixAt(n, o.matrix);
      crop.setColorAt(
        n++,
        new T.Color(
          trade
            ? "#e9b044"
            : j < 10
              ? "#608c22"
              : j < 20
                ? "#36712a"
                : "#87a735",
        ).multiplyScalar(0.28 + 0.72 * rand()),
      );
    }
  crop.count = n;
  crop.receiveShadow = true;
  root.add(crop);
  function contact(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
  ) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
          "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 v;void main(){gl_FragColor=vec4(.038,.02,.01,.66*(1.-smoothstep(.31,1.,length(v))));}",
      }),
    );
    plane.position.set(x, y, z);
    plane.rotation.x = -pi / 2;
    parent.add(plane);
  }
  if (trade) {
    contact(root, 2.16, 0.04, -0.61, 2.48, 2.88);
    contact(truck, 0, 0.004, 0, 2.02, 0.84);
    box("#92816a", 0.38, 0.01, -0.64, 5.65, 0.05, 2.64, 0.02);
    for (const x of [-1.64, -0.51, 0.62]) {
      const z = -0.87;
      contact(root, x + 0.055, 0.041, z, 1.76, 1.75);
      for (let j = 0; j < 12; j++) {
        const a = (2 * pi * j) / 12;
        box(
          "#66756c",
          x + Math.cos(a) * 0.527,
          0.83,
          z + Math.sin(a) * 0.527,
          0.017,
          1.33,
          0.017,
          0,
          0.65,
        );
      }
      drum(ink, x, 0.138, z, 0.569, 0.057);

      drum("#7a8076", x, 0.11, z, 0.552, 0.16);
      drum(steel, x, 0.81, z, 0.52, 1.38, 0.76);
      for (let i = 0; i < 22; i++)
        drum(
          i % 5 === 0 ? "#5f706b" : "#a0a9a4",
          x,
          0.18 + i * 0.061,
          z,
          0.529,
          0.017,
          0.8,
        );
      drum("#809498", x, 1.655, z, 0.56, 0.35, 0.77, 0.083);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6,
          u = Math.sin(a),
          v = Math.cos(a);
        line(
          steel,
          [
            [x + 0.55 * u, 1.49, z + 0.55 * v],
            [x + 0.08 * u, 1.83, z + 0.08 * v],
          ],
          0.009,
          0.8,
        );
      }
      drum(cream, x, 1.87, z, 0.087, 0.1);
      for (const s of [-1, 1])
        box("#565a51", x + s * 0.07, 0.839, z + 0.535, 0.016, 1.33, 0.018);
      for (let j = 0; j < 15; j++)
        box(cream, x, 0.23 + j * 0.084, z + 0.54, 0.16, 0.012, 0.016);
    }
    box("#526561", -0.52, 2, -0.88, 2.74, 0.13, 0.19, 0.015, 0.5);
    for (let i = 0; i < 16; i++)
      box("#d4ad60", -1.8 + i * 0.17, 2.14, -0.78, 0.013, 0.18, 0.013);
    box(amber, -0.52, 2.23, -0.78, 2.74, 0.017, 0.014);
    for (let j = 0; j < 2; j++) {
      const x = 1.14 + j * 0.26;
      box(ink, x, 1.17, -1.29, 0.046, 2.33, 0.06);
      for (let k = 0; k < 8; k++)
        box(
          steel,
          1.27,
          0.16 + k * 0.27,
          -1.29,
          0.38,
          0.023,
          0.024,
          0,
          0.5,
          0,
          0,
          (k % 2 ? 1 : -1) * 0.79,
        );
    }
    box(cream, 1.27, 2.34, -1.29, 0.46, 0.35, 0.46, 0.025);
    box(ink, 1.27, 2.54, -1.29, 0.51, 0.055, 0.5);
    box("#e9dfbc", 2.16, 0.54, -0.66, 1.3, 1.01, 1.67, 0.018);
    for (const s of [-1, 1])
      box(
        "#1e4b43",
        2.16 + s * 0.36,
        1.11,
        -0.66,
        0.81,
        0.074,
        1.84,
        0.015,
        0.45,
        0,
        0,
        -s * 0.31,
      );
    box(ink, 2.16, 0.41, 0.185, 0.8, 0.75, 0.04);
    for (let j = 0; j < 6; j++)
      box("#637c73", 2.16, 0.11 + j * 0.107, 0.212, 0.73, 0.021, 0.025);
    for (let j = 0; j < 4; j++)
      box("#153332", 2.818, 0.7, -1.29 + j * 0.39, 0.015, 0.28, 0.27);
    const pavement = (width: number, y: number, c: string) => {
      const verts: number[] = [];
      for (let j = 0; j <= 90; j++) {
        const x = -3.27 + (j * 6.54) / 90;
        for (const s of [-1, 1]) verts.push(x, y, road(x) + s * width);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
      const idx = [];
      for (let j = 0; j < 180; j += 2)
        idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
      g.setIndex(idx);
      g.computeVertexNormals();
      part(g, c, 0, 0, 0);
    };
    pavement(0.47, 0.044, "#c9b58a");
    pavement(0.395, 0.05, "#444b49");
    for (let j = 0; j < 28; j++) {
      const x = -3.17 + j * 0.235;
      box(
        cream,
        x,
        0.056,
        road(x),
        0.122,
        0.008,
        0.019,
        0,
        0,
        0,
        -Math.atan(0.54 * Math.cos(x * 1.42)),
      );
    }
    for (const x of stations)
      drum("#a47737", x, 0.071, road(x) + 0.428, 0.125, 0.042);
    for (const x of [0.67, 1.18])
      box(amber, x, 0.146, road(x) - 0.39, 0.043, 0.2, 0.047);
    for (let j = 0; j < 11; j++)
      box(
        "#476158",
        1.57 + j * 0.118,
        1.19 - 0.31 * Math.abs(0.59 - j * 0.118),
        0.263,
        0.114,
        0.12,
        0.02,
      );
    for (let j = 0; j < 8; j++)
      box("#e3bd68", 1.27, 0.22 + j * 0.26, -1.24, 0.216, 0.015, 0.04);
    line(
      steel,
      [
        [1.25, 2.23, -1.29],
        [1.04, 2.06, -0.88],
        [0.73, 2.01, -0.88],
      ],
      0.056,
    );
    for (let i = 0; i < 4; i++)
      box("#27403b", 1.132 + i * 0.089, 2.365, -1.052, 0.072, 0.14, 0.014);
    // Weighbridge with edge markings, posts and a small readout.
    const slope = -Math.atan(0.54 * Math.cos(0.92 * 1.42));
    box(
      "#838e84",
      0.92,
      0.055,
      road(0.92),
      1.23,
      0.012,
      0.68,
      0,
      0.46,
      0,
      slope,
    );
    for (const side of [-1, 1])
      box(
        amber,
        0.92,
        0.065,
        road(0.92) + side * 0.32,
        1.23,
        0.009,
        0.026,
        0,
        0,
        0,
        slope,
      );
    box(ink, 0.67, 0.38, road(0.67) - 0.4, 0.039, 0.59, 0.039);
    box(ink, 0.67, 0.68, road(0.67) - 0.4, 0.42, 0.22, 0.06, 0.021);
    box(mint, 0.67, 0.68, road(0.67) - 0.36, 0.31, 0.09, 0.012);
    flush(root);
    // Tractor and insulated grain trailer in local coordinates.
    box(ink, 0, 0.17, 0, 1.37, 0.097, 0.33, 0.03);
    box("#f6edd7", -0.226, 0.43, 0, 0.98, 0.43, 0.421, 0.032, 0.19);
    for (let j = 0; j < 15; j++)
      box("#d8d3bb", -0.68 + j * 0.064, 0.435, 0, 0.012, 0.37, 0.431);
    box("#125746", -0.22, 0.293, 0, 0.958, 0.068, 0.435);
    box("#f6c053", 0.492, 0.365, 0, 0.392, 0.474, 0.418, 0.052, 0.24);
    box("#132c33", 0.525, 0.448, 0, 0.348, 0.152, 0.428, 0.03, 0.35);
    box(ink, 0.7, 0.269, 0, 0.03, 0.11, 0.29);
    for (const s of [-1, 1]) {
      box("#fff8d0", 0.7, 0.211, s * 0.149, 0.03, 0.044, 0.062);
      for (const x of [-0.58, -0.392, 0.26, 0.561]) {
        drum("#212425", x, 0.112, s * 0.19, 0.104, 0.094, 0, 0.104, pi / 2);
        drum(steel, x, 0.112, s * 0.24, 0.053, 0.012, 0.66, 0.053, pi / 2);
      }
    }
    flush(truck);
    root.add(truck);
  } else {
    for (const [x, , z] of relays) {
      drum(ink, x, 0.14, z, 0.136, 0.25);
      drum(steel, x, 0.5, z, 0.032, 0.76);
      for (let j = 0; j < 3; j++)
        drum("#fab94c", x, 0.32 + j * 0.165, z, 0.041, 0.069);
      drum(ink, x, 0.898, z, 0.085, 0.128);
      drum(cream, x, 0.997, z, 0.068, 0.068);
      box("#263d55", x, 0.717, z + 0.072, 0.31, 0.04, 0.193, 0.014, 0.53, 0.48);
    }
    flush(root);
  }
  return { root, truck };
}
function FlightModel({
  active,
  marked,
  k,
}: {
  active: boolean;
  marked: boolean;
  k: number;
}) {
  const gltf = useLoader(GLTFLoader, "/Agromax/airframe.glb", (loader) =>
    loader.setDRACOLoader(
      new DRACOLoader().setDecoderPath("/Agromax/draco/").setWorkerLimit(1),
    ),
  );
  const model = useMemo(() => {
    const body = gltf.scene.clone(true),
      rotors: T.Object3D[] = [];
    body.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true;
        if (o.name.startsWith("Blade")) rotors.push(o);
      }
    });
    return { body, rotors };
  }, [gltf]);
  const craft = useRef<T.Group>(null!),
    target = useRef<T.Group>(null!);
  const flight = useRef(active ? 1 : 0);
  const origin = useMemo(() => new T.Vector3(), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    flight.current = T.MathUtils.damp(flight.current, active ? 1 : 0, 1.7, dt);
    const a = flight.current;
    craft.current.position.set(
      -0.56 + 0.31 * Math.sin(t * 0.8) + a * (0.95 + 0.8 * Math.sin(t * 0.9)),
      1.78 + 0.063 * Math.sin(t * 2),
      -0.21 + 0.29 * Math.cos(t * 0.76) + a * 0.42,
    );
    craft.current.rotation.set(
      0.045 * Math.sin(t),
      0.48 + 0.21 * Math.sin(0.51 * t),
      -0.07 * Math.cos(t * 0.8),
    );
    model.rotors.forEach(
      (o, i) => (o.rotation.y += (i % 2 ? -1 : 1) * dt * 42),
    );
    target.current.scale.setScalar(0.98 + 0.12 * Math.sin(t * 3));
    origin
      .set(0, 0.12, 0.35)
      .applyQuaternion(craft.current.quaternion)
      .add(craft.current.position);
  });
  const path = useMemo(
    () =>
      curve(
        [relays[0], relays[k ? 2 : 1], relays[3]].map(
          ([x, , z]) => [x, 1.05, z] as V,
        ),
      ),
    [k],
  );
  const packet = useRef<T.Mesh>(null!);
  useFrame(({ clock }) =>
    path.getPointAt((clock.elapsedTime * 0.18) % 1, packet.current.position),
  );
  return (
    <>
      <group ref={craft}>
        <primitive object={model.body} scale={0.81} />
      </group>
      <mesh>
        <tubeGeometry args={[path, 80, 0.012, 8, false]} />
        <meshBasicMaterial color={k ? amber : mint} toneMapped={false} />
      </mesh>
      <mesh ref={packet}>
        <sphereGeometry args={[0.068, 16, 12]} />
        <meshBasicMaterial color="white" toneMapped={false} />
      </mesh>
      {relays.map(([x, , z], i) => (
        <mesh key={i} position={[x, 1.045, z]}>
          <sphereGeometry args={[0.078]} />
          <meshBasicMaterial
            color={(k ? 1 : 2) === i ? ink : k ? amber : mint}
            toneMapped={false}
          />
        </mesh>
      ))}
      <group position={[0.74, 0.179, 0.61]} ref={target}>
        {[0.19, 0.33, 0.5].map((r, i) => (
          <mesh key={r} rotation-x={-pi / 2}>
            <ringGeometry args={[r, r + 0.033, 64]} />
            <meshBasicMaterial
              transparent
              opacity={1 - i * 0.2}
              color={marked ? amber : mint}
              toneMapped={false}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.69, 0]}>
          <cylinderGeometry args={[0.034, 0.53, 1.39, 48, 1, true]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            side={T.DoubleSide}
            uniforms={{
              origin: { value: origin },
              tint: { value: new T.Color(marked ? amber : mint) },
            }}
            vertexShader="uniform vec3 origin; varying vec2 v; void main(){v=uv;vec3 bottom=(modelMatrix*vec4(position.x,-.695,position.z,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(mix(bottom,origin,uv.y),1.);}"
            fragmentShader="uniform vec3 tint; varying vec2 v; void main(){float a=.06+.15*pow(1.-v.y,3.)+.11*pow(abs(cos(v.x*3.14159)),12.);gl_FragColor=vec4(tint,a);}"
          />
        </mesh>
      </group>
    </>
  );
}
function Delivery({ truck, k }: { truck: T.Group; k: number }) {
  const x = useRef(stations[k]),
    pin = useRef<T.Group>(null!);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    x.current = T.MathUtils.damp(x.current, stations[k], 2.35, dt);
    truck.position.set(x.current, 0.057, road(x.current));
    truck.rotation.y = -Math.atan(0.54 * Math.cos(x.current * 1.42));
    pin.current.position.y = 0.12 + 0.026 * Math.sin(t * 2.8);
  });
  return (
    <>
      {stations.map((x, i) => (
        <mesh key={i} position={[x, 0.1, road(x) + 0.428]} rotation-x={-pi / 2}>
          <ringGeometry args={[0.078, 0.127, 40]} />
          <meshBasicMaterial color={i <= k ? mint : amber} toneMapped={false} />
        </mesh>
      ))}
      <group ref={pin} position={[stations[k], 0.1, road(stations[k]) + 0.428]}>
        <mesh rotation-x={-pi / 2}>
          <ringGeometry args={[0.18, 0.214, 48]} />
          <meshBasicMaterial
            color={mint}
            toneMapped={false}
            side={T.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.18, 32, 1, true]} />
          <meshBasicMaterial
            transparent
            opacity={0.22}
            color={mint}
            side={T.DoubleSide}
          />
        </mesh>
      </group>
    </>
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
  const { scene, gl } = useThree();
  const { root, truck } = useMemo(() => build(trade), [trade]);
  useEffect(() => {
    const room = new RoomEnvironment(),
      pm = new T.PMREMGenerator(gl);
    const env = pm.fromScene(room, 0.04, 0.1, 100, { size: 64 });
    scene.environment = env.texture;
    scene.environmentIntensity = 0.38;
    room.dispose();
    pm.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
      root.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
    };
  }, [gl, scene, root]);
  const tilt = useRef(map ? 0.99 : trade ? 0.5 : 0.59);
  useFrame(({ camera, size, pointer, clock }, dt) => {
    const ratio = size.width / size.height;
    const angle =
      0.46 + 0.08 * pointer.x + 0.066 * Math.sin(clock.elapsedTime * 0.32);
    tilt.current = T.MathUtils.damp(
      tilt.current,
      map ? 0.99 : trade ? 0.5 : 0.59,
      3,
      dt,
    );
    const a = tilt.current + pointer.y * 0.046;
    const zoom = Math.min(size.width / 8.82, size.height / (map ? 7.68 : 6.95));
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    camera.position.set(
      12 * Math.sin(angle) * Math.cos(a),
      12 * Math.sin(a) + 0.49,
      12 * Math.cos(angle) * Math.cos(a),
    );
    camera.lookAt(0, ratio < 1 ? 0.57 : 0.48, 0);
  });
  return (
    <>
      <hemisphereLight args={["#fff6e9", "#ba9465", 0.71]} />
      <directionalLight
        position={[-5, 6, 2]}
        color="#fff1cf"
        intensity={2.27}
        castShadow
        shadow-mapSize={[768, 768]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-normalBias={0.012}
        shadow-bias={-0.0003}
      />
      <directionalLight
        position={[3, 3, -4]}
        color={trade ? "#ffca7a" : "#b2ffe5"}
        intensity={1.38}
      />
      <primitive object={root} />
      {trade ? (
        <Delivery truck={truck} k={k} />
      ) : (
        <FlightModel active={active} marked={marked} k={k} />
      )}
    </>
  );
}
