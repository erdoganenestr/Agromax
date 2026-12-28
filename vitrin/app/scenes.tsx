import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useState, useMemo, useRef, Suspense } from "react";
import * as T from "three";
import { Map, Camera, ArrowDown, Signal } from "lucide-react";
type V = [number, number, number];
const mint = "#a8ffdf",
  gold = "#ffc95a";
function Trail({
  points,
  color = mint,
  width = 0.008,
  speed = 0.17,
}: {
  points: V[];
  color?: string;
  width?: number;
  speed?: number;
}) {
  const track = useMemo(
    () =>
      new T.CatmullRomCurve3(
        points.map((v) => new T.Vector3(...v)),
        false,
        "catmullrom",
        0.16,
      ),
    [points],
  );
  const dot = useRef<T.Mesh>(null!);
  useFrame(({ clock }) => {
    if (speed)
      track.getPointAt((clock.elapsedTime * speed) % 1, dot.current.position);
  });
  return (
    <group>
      <mesh>
        <tubeGeometry args={[track, 128, width, 5, false]} />
        <meshBasicMaterial color={color} transparent opacity={0.83} />
      </mesh>
      {speed > 0 && (
        <mesh ref={dot}>
          <sphereGeometry args={[width * 3.4, 12, 10]} />
          <meshBasicMaterial color="white" />
        </mesh>
      )}
    </group>
  );
}
function Beacon({ at, color = mint }: { at: V; color?: string }) {
  const ring = useRef<T.Mesh<T.RingGeometry, T.MeshBasicMaterial>>(null!);
  useFrame(({ clock, camera }) => {
    const t = (clock.elapsedTime * 0.62) % 1;
    ring.current.quaternion.copy(camera.quaternion);
    ring.current.scale.setScalar(0.65 + t * 2);
    ring.current.material.opacity = 1 - t;
  });
  return (
    <group position={at}>
      <mesh>
        <sphereGeometry args={[0.037]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.075, 0.087, 40]} />
        <meshBasicMaterial color={color} transparent />
      </mesh>
    </group>
  );
}
const serpentine: V[] = Array.from({ length: 12 }, (_, i) => [
  -1.52 + Math.floor(i / 2) * 0.61,
  0.17,
  [-0.94, 0.94, 0.94, -0.94][i % 4],
]);
function Field({
  k,
  active,
  marked,
}: {
  k: number;
  active: boolean;
  marked: boolean;
}) {
  const photo = useLoader(T.TextureLoader, "/Agromax/parsel.webp");
  photo.colorSpace = T.SRGBColorSpace;
  photo.anisotropy = 4;
  const surface = useMemo(() => {
    const g = new T.PlaneGeometry(8, 5, 110, 70);
    g.rotateX(-Math.PI / 2);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setY(
        i,
        0.032 * Math.sin(4 * a.getX(i)) + 0.05 * Math.cos(2 * a.getZ(i)),
      );
    g.computeVertexNormals();
    return g;
  }, []);
  const route: V[] = [
    [-1.37, 0.08, 0.68],
    k ? [0.4, 0.18, 0.99] : [-0.55, 0.18, -1.1],
    [1.47, 0.08, -0.54],
  ];
  useFrame(({ camera, gl, pointer, size }) => {
    const scroll = gl.domElement.getBoundingClientRect().top / innerHeight;
    camera.position.lerp(
      new T.Vector3(
        -0.6 + pointer.x * 0.29 + scroll * 0.46,
        3.5 +
          pointer.y * 0.25 +
          Math.max(0, 1.35 - size.width / size.height) * 1.7,
        2.48 + Math.max(0, 1.4 - size.width / size.height),
      ),
      0.085,
    );
    camera.lookAt(0, 0, 0);
  });
  return (
    <>
      <mesh geometry={surface}>
        <meshBasicMaterial map={photo} />
      </mesh>
      <Trail
        points={serpentine}
        color="white"
        width={0.006}
        speed={active ? 0.086 : 0}
      />
      <Trail points={route} color={gold} speed={0.22} />
      {route.map((a, i) => (
        <Beacon key={i} at={a} color={gold} />
      ))}
      <mesh position={[0.55, 0.11, 0.45]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.18, 0.196, 58]} />
        <meshBasicMaterial color={marked ? gold : mint} />
      </mesh>
      {marked && <Beacon at={[0.55, 0.12, 0.45]} color={gold} />}
    </>
  );
}
const stops: V[] = [
  [-1.49, -0.54, 0],
  [-0.82, -0.54, 0],
  [0.12, 0.07, 0],
  [1.4, 0.42, 0],
];
function Supply({ step }: { step: number }) {
  const cameraGroup = useRef<T.Group>(null!);
  useFrame(({ pointer, gl, size }) => {
    cameraGroup.current.scale.x = Math.min(
      1,
      (size.width / size.height) * 0.72,
    );
    const s = gl.domElement.getBoundingClientRect().top / innerHeight;
    cameraGroup.current.rotation.x = 0.07 * pointer.y + s * 0.09;
    cameraGroup.current.rotation.y = 0.07 * pointer.x;
  });
  return (
    <group ref={cameraGroup}>
      {stops.map((pos, i) => (
        <group key={i}>
          <Beacon at={pos} color={i === step ? gold : mint} />
          {i > 0 && (
            <Trail
              points={[
                stops[i - 1],
                [(pos[0] + stops[i - 1][0]) / 2, pos[1] + 0.34, 0.25],
                pos,
              ]}
              width={0.005}
              speed={0.21 + i * 0.025}
              color={step >= i ? gold : mint}
            />
          )}
        </group>
      ))}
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
  const el = useRef<HTMLDivElement>(null);
  const [live, set] = useState(false),
    [map, toggle] = useState(false),
    [failed, fail] = useState(false);
  useEffect(() => {
    if (!trade && (k || marked)) toggle(true);
  }, [trade, k, marked]);
  useEffect(() => {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !document.createElement("canvas").getContext("webgl2")
    )
      return;
    const obs = new IntersectionObserver(([e]) => set(e.isIntersecting), {
      rootMargin: "360px",
    });
    obs.observe(el.current!);
    return () => obs.disconnect();
  }, []);
  const terrain = !trade && map;
  return (
    <div
      className={"stage " + (trade ? "supply" : terrain ? "field" : "lens")}
      ref={el}
    >
      <div className="plate" key={terrain ? "land" : "photo"}>
        <img
          loading="lazy"
          src={
            "/Agromax/" +
            (trade ? "ticaret" : terrain ? "parsel" : "ucus") +
            ".webp"
          }
          alt={
            trade
              ? "Buğday tarlaları, kamyon ve tahıl siloları"
              : terrain
                ? "2A uçuş planı"
                : "Tarla üzerinde keşif drone’u"
          }
        />
        {(trade || terrain) &&
          (live && !failed ? (
            <Canvas
              dpr={[1, 1.5]}
              gl={{ alpha: true, antialias: true }}
              camera={{ position: [0, 0, 3], fov: 44 }}
              onCreated={({ gl }) =>
                gl.domElement.addEventListener("webglcontextlost", () =>
                  fail(true),
                )
              }
            >
              <Suspense fallback={null}>
                {trade ? (
                  <Supply step={k} />
                ) : (
                  <Field k={k} marked={marked} active={active} />
                )}
              </Suspense>
            </Canvas>
          ) : (
            <svg viewBox="0 0 400 240" preserveAspectRatio="none">
              <path
                d={
                  trade
                    ? "M62 170Q102 91 125 174Q170 38 209 112Q280 16 326 88"
                    : k
                      ? "M50 176L218 185L353 70"
                      : "M50 176L120 57L353 70"
                }
                stroke={gold}
                strokeWidth="2"
                fill="none"
              />
              {!trade && (
                <path
                  d="M88 66V170H132V66H176V170H220V66H264V170H308V66"
                  fill="none"
                  stroke="white"
                />
              )}
            </svg>
          ))}
      </div>
      <label>
        <i />
        {trade ? "B2B　/　Güven ağı" : "2A　/　Saha Mesh"}
      </label>
      {!trade && (
        <button className="view" onClick={() => toggle(!map)}>
          {map ? <Camera size={16} /> : <Map size={16} />}
          {map ? "Kamera" : "Uçuş haritası"}
        </button>
      )}
      <small>
        <Signal size={16} />
        {trade
          ? [
              "Parsel → Alıcı",
              "Emanet hesabı",
              "Kantar doğrulaması",
              "Menşe doğrulandı",
            ][k]
          : (k ? "Yedek röle" : "Ana röle") +
            "　·　LoRaWAN　/　" +
            (active
              ? "Uçuş onaylandı"
              : marked
                ? "Hedef işaretlendi"
                : "Sıcak nokta 2A")}
      </small>
    </div>
  );
}
export function Chapter({ harvest = false }: { harvest?: boolean }) {
  return (
    <div className={"chapter " + (harvest ? "amber" : "pine")}>
      <div className="cinema">
        <div className="frame">
          <img
            loading="lazy"
            alt=""
            src={"/Agromax/" + (harvest ? "hasat" : "ucus") + ".webp"}
          />
        </div>
        <div className="caption">
          <div>
            <b />
            {harvest ? "03　/　Doğrulanmış ticaret" : "02　/　Otonom keşif"}
          </div>
          <h2>{harvest ? "Bir başağın izinde." : "Tarlaya daha yakından."}</h2>
        </div>
        <a href={harvest ? "#pazar" : "#drone"} aria-label="Bölüme geç">
          <ArrowDown />
        </a>
        <div className="reel" />
      </div>
    </div>
  );
}
