import { Canvas } from "@react-three/fiber";
import { useEffect, useState, useRef, Suspense } from "react";
import { Map, Camera, ArrowDown, Signal } from "lucide-react";
import { Diorama } from "./diorama";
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
  const [mounted, mount] = useState(false),
    [reduce, setReduce] = useState(false),
    [live, set] = useState(false),
    [map, toggle] = useState(false),
    [failed, fail] = useState(false);
  useEffect(() => {
    if (!trade && (k || marked)) toggle(true);
  }, [trade, k, marked]);
  useEffect(() => {
    if (
      !window.WebGL2RenderingContext ||
      !document.createElement("canvas").getContext("webgl2")
    )
      return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener("change", sync);
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) mount(true);
        set(e.isIntersecting);
      },
      { rootMargin: "100px" },
    );
    obs.observe(el.current!);
    return () => {
      obs.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);
  const terrain = !trade && map;
  return (
    <div
      className={"stage " + (trade ? "supply" : terrain ? "field" : "lens")}
      ref={el}
    >
      <div
        className="plate"
        role="img"
        aria-label={
          trade
            ? "Buğday tarlaları, nakliye kamyonu, kantar ve silolar"
            : "2A parseli üzerinde tarama yapan drone ve röle ağı"
        }
      >
        {mounted && !failed ? (
          <Canvas
            orthographic
            frameloop={!live ? "never" : reduce ? "demand" : "always"}
            shadows="percentage"
            dpr={[1, 1.75]}
            gl={{ alpha: true, antialias: true }}
            camera={{ position: [5, 7, 10], zoom: 50, near: 0.1, far: 60 }}
            onCreated={({ gl }) =>
              gl.domElement.addEventListener("webglcontextlost", () =>
                fail(true),
              )
            }
          >
            <Suspense fallback={null}>
              <Diorama
                key={
                  reduce
                    ? String(k) + String(map) + String(marked) + String(active)
                    : "motion"
                }
                trade={trade}
                k={k}
                active={active}
                marked={marked}
                map={map}
              />
            </Suspense>
          </Canvas>
        ) : (
          <img
            loading="lazy"
            src={
              "/Agromax/" +
              (trade ? "ticaret" : terrain ? "parsel" : "ucus") +
              ".webp"
            }
            alt=""
          />
        )}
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
