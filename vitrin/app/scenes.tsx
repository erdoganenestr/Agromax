import { Canvas, useFrame } from "@react-three/fiber";
import { useState, useEffect, useRef, useMemo } from "react";
import * as T from "three";
type V = [number, number, number];
const v = (a: V) => new T.Vector3(...a);
const emerald = "#62ffbb",
  amber = "#ffb849";
function Line({
  pts,
  color = emerald,
  r = 0.012,
}: {
  pts: V[];
  color?: string;
  r?: number;
}) {
  const curve = useMemo(
    () => new T.CatmullRomCurve3(pts.map(v), false, "catmullrom", 0.01),
    [pts],
  );
  return (
    <mesh>
      <tubeGeometry args={[curve, pts.length * 8, r, 5, false]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}
const height = (x: number, z: number) =>
  -0.56 +
  0.16 * Math.sin(2 * x + z) * Math.cos(z * 2) +
  0.06 * Math.cos(4 * z + x);
const route: V[] = Array.from({ length: 10 }, (_, i) => [
  -1.4 + Math.floor(i / 2) * 0.7,
  0.25,
  [-1, 1, 1, -1][i % 4],
]);
const nodes: V[] = Array.from({ length: 12 }, (_, i) => [
  1.65 * Math.cos((i * Math.PI) / 6),
  0.55 * Math.sin(i * 2.5),
  1.65 * Math.sin((i * Math.PI) / 6),
]);
function World({
  trade,
  k,
  active,
  marked,
}: {
  trade: boolean;
  k: number;
  active: boolean;
  marked: boolean;
}) {
  const group = useRef<T.Group>(null!),
    moving = useRef<T.Group>(null!);
  const land = useMemo(() => {
    const g = new T.PlaneGeometry(4, 3, 58, 48);
    g.rotateX(-Math.PI / 2);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, height(a.getX(i), a.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  const path = useMemo(
    () =>
      new T.CatmullRomCurve3(
        (trade
          ? [[0, 0, 0] as V, nodes[k], nodes[(k + 4) % 12], [0, 0, 0] as V]
          : route
        ).map(v),
        false,
        "catmullrom",
        0.04,
      ),
    [trade, k],
  );
  useFrame(({ clock, gl, pointer, size }) => {
    const t = clock.elapsedTime,
      scroll = gl.domElement.getBoundingClientRect().top / innerHeight;
    group.current.scale.setScalar(
      Math.min(1.12, (size.width / size.height) * 0.91),
    );
    group.current.rotation.y =
      (trade ? t * 0.13 : -0.35) + scroll * 0.32 + pointer.x * 0.12;
    group.current.rotation.x = 0.52 + pointer.y * 0.12;
    moving.current.position.copy(
      path.getPoint((1 - Math.cos(t * (trade ? 0.85 : active ? 0.52 : 0))) / 2),
    );
    moving.current.position.y += trade ? 0 : 0.22 + Math.sin(t * 3) * 0.045;
  });
  const relay: V[] = [
    [-1.7, -0.05, 1],
    [0, 0.02, k ? 1.35 : -1.35],
    [1.7, -0.05, -0.65],
  ];
  return (
    <group ref={group}>
      <ambientLight intensity={1.7} />
      <directionalLight position={[3, 6, 2]} intensity={3} />
      {trade ? (
        <>
          <mesh>
            <icosahedronGeometry args={[0.59, 2]} />
            <meshStandardMaterial color="#0ea771" flatShading />
          </mesh>
          {nodes.map((n, i) => (
            <group key={i}>
              <Line
                pts={[n, nodes[(i + 1) % 12], nodes[(i + 5) % 12]]}
                color="#25806a"
                r={0.006}
              />
              <Line
                pts={[[0, 0, 0], n]}
                color={i === k ? amber : "#40a589"}
                r={0.007}
              />
              <mesh position={n}>
                <sphereGeometry args={[i === k ? 0.14 : 0.072]} />
                <meshStandardMaterial color={i === k ? amber : emerald} />
              </mesh>
            </group>
          ))}
        </>
      ) : (
        <>
          <mesh geometry={land}>
            <meshStandardMaterial
              color="#097450"
              flatShading
              side={T.DoubleSide}
            />
          </mesh>
          <mesh geometry={land} position-y={0.006}>
            <meshBasicMaterial
              color="#5debab"
              wireframe
              transparent
              opacity={0.16}
            />
          </mesh>
          <Line pts={route} color="#d6ffeb" />
          <Line pts={relay} color={amber} r={0.019} />
          {relay.map((a, i) => (
            <mesh key={i} position={a}>
              <cylinderGeometry args={[0.035, 0.06, 0.96]} />
              <meshStandardMaterial color={amber} />
            </mesh>
          ))}
          <mesh position={[0.7, -0.24, 0.56]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.15, marked ? 0.29 : 0.19, 40]} />
            <meshBasicMaterial color={amber} side={T.DoubleSide} />
          </mesh>
        </>
      )}
      <group ref={moving}>
        {trade ? (
          <mesh>
            <sphereGeometry args={[0.105]} />
            <meshBasicMaterial color="white" />
          </mesh>
        ) : (
          <>
            <mesh>
              <boxGeometry args={[0.29, 0.16, 0.38]} />
              <meshStandardMaterial color="white" />
            </mesh>
            {[0, 1, 2, 3].map((i) => (
              <group key={i} rotation-y={(Math.PI * (i + 0.5)) / 2}>
                <mesh position-x={0.21}>
                  <boxGeometry args={[0.45, 0.06, 0.065]} />
                  <meshStandardMaterial color="#243733" />
                </mesh>
                <mesh position={[0.4, 0.06, 0]}>
                  <cylinderGeometry args={[0.195, 0.195, 0.014, 28]} />
                  <meshBasicMaterial color="white" transparent opacity={0.58} />
                </mesh>
                <mesh position-x={0.4}>
                  <sphereGeometry args={[0.06]} />
                  <meshBasicMaterial color={emerald} />
                </mesh>
              </group>
            ))}
          </>
        )}
      </group>
    </group>
  );
}
export function Scene({
  trade = false,
  k,
  active = false,
  marked = false,
}: {
  trade?: boolean;
  k: number;
  active?: boolean;
  marked?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null),
    [live, set] = useState(false);
  useEffect(() => {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !document.createElement("canvas").getContext("webgl2")
    )
      return;
    const o = new IntersectionObserver(([e]) => set(e.isIntersecting), {
      rootMargin: "160px",
    });
    o.observe(el.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div className="stage" ref={el}>
      <label>{trade ? "B2B　/　Güven ağı" : "2A　/　Saha Mesh"}</label>
      {live ? (
        <Canvas
          dpr={[1, 1.45]}
          camera={{ position: [0, 0, 6], fov: 48 }}
          onCreated={({ gl }) =>
            gl.domElement.addEventListener("webglcontextlost", () => set(false))
          }
        >
          <World trade={trade} k={k} active={active} marked={marked} />
        </Canvas>
      ) : (
        <svg viewBox="0 0 400 300">
          {(trade ? nodes : route).map(([x, y, z], i) => (
            <g key={i} transform="translate(200 150)">
              <path
                stroke={k === i ? amber : emerald}
                fill="none"
                d={
                  trade
                    ? "M0 0L" + x * 92 + " " + (z * 60 + y * 22)
                    : "M" + x * 90 + " -95v190h63"
                }
              />
              <circle
                cx={x * 90}
                cy={z * 60 + y * 22}
                r={7}
                fill={i === k ? amber : emerald}
              />
            </g>
          ))}
        </svg>
      )}
      <small>
        {trade
          ? "Parsel → Emanet → Alıcı"
          : (k ? "Yedek röle" : "Ana röle") +
            "　·　LoRaWAN　 /　Sıcak nokta 2A"}
      </small>
    </div>
  );
}
