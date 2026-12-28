import { useRef, useEffect, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import * as T from "three";
import { models, pad, sealStart, wallZ } from "./models";

type Mode = "rest" | "drag" | "scan" | "wall" | "home";
const clamp = T.MathUtils.clamp;
function mount(
  canvas: HTMLCanvasElement,
  notify: (scan: boolean) => void,
  touched: () => void,
  lose: () => void,
) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const gl = r.getContext(),
    ext = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    !!ext &&
    /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  r.transmissionResolutionScale = software ? 0.32 : 0.56;
  r.setPixelRatio(Math.min(devicePixelRatio, software ? 0.78 : 1.6));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 110);
  scene.background = new T.Color("#eeeae1");
  let frame = 0,
    live = false,
    start = 0,
    dead = false,
    W = 16,
    H = 10,
    center = 0.754,
    elapsed = 0,
    idle = 0;
  const redraw = () => {
    idle = 0;
    if (!dead && live && !frame) frame = requestAnimationFrame(draw);
  };
  const {
    land,
    drone,
    seal,
    rotors,
    blur,
    scan,
    groundD,
    groundQ,
    backD,
    backQ,
    dispose,
  } = models(scene, r, redraw, software);
  drone.position.copy(pad);
  seal.position.copy(sealStart);
  seal.rotation.y = -0.48;
  land.rotation.y = -Math.PI / 4;
  const tilt = 0.386,
    cos = Math.cos(tilt),
    sin = Math.sin(tilt);
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    W = Math.max(16, (9.1 * w) / h);
    H = (W * h) / w;
    center = w < 700 ? 0.739 : 0.757;
    camera.left = -W / 2;
    camera.right = W / 2;
    camera.top = H * center;
    camera.bottom = H * (center - 1);
    camera.position.set(0, 45 * sin, 45 * cos);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const wall = scene.children.find(
      (o) => o.position.z === wallZ && o.position.y >= 7,
    );
    if (wall) {
      wall.scale.y = Math.max(1, H / 13);
      wall.position.y = wall.scale.y * 7;
    }
    r.setSize(w, h, false);
    redraw();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  const view = new IntersectionObserver(([e]) => {
    live = e.isIntersecting;
    if (live) {
      start = 0;
      redraw();
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  view.observe(canvas);
  let dm: Mode = "rest",
    qm: Mode = "rest",
    grab = "",
    pending = "",
    hint = false,
    bank = 0,
    yaw = 0,
    lean = 0,
    spin = 0,
    leanV = 0,
    hover = 0,
    angle = 0,
    over = false,
    progress = 0;
  let curve: T.CubicBezierCurve3 | null = null;
  const aimD = pad.clone(),
    aimQ = sealStart.clone(),
    vd = new T.Vector3(),
    vq = new T.Vector3(),
    pointer = new T.Vector2(),
    ray = new T.Raycaster(),
    last = new T.Vector2(),
    down = new T.Vector2();
  function spring(
    pos: T.Vector3,
    goal: T.Vector3,
    vel: T.Vector3,
    f: number,
    dt: number,
  ) {
    const delta = goal.clone().sub(pos);
    vel
      .addScaledVector(delta, f * f * dt)
      .multiplyScalar(Math.exp(-1.69 * f * dt));
    pos.addScaledVector(vel, dt);
  }
  function change(next: Mode) {
    dm = next;
    notify(next === "scan");
    canvas.dataset.drone = next;
    redraw();
  }
  function home() {
    const here = drone.position.clone(),
      high = Math.max(here.y, here.x > -3.6 ? 3.15 : 1.35);
    curve = new T.CubicBezierCurve3(
      here,
      new T.Vector3(here.x, high + 0.48, here.z * 0.6),
      new T.Vector3(pad.x + 0.48, high, 1.22),
      new T.Vector3(pad.x, 0.42, pad.z),
    );
    progress = 0;
    change("home");
  }
  function action(s: string) {
    touched();
    if (s === "reset") {
      if (dm !== "rest") home();
      qm = "home";
      angle = 0;
      aimQ.copy(sealStart);
      yaw = 0;
      vq.set(0, 0, 0);
      grab = "";
    }
    if (s === "scan") {
      if (dm === "scan") home();
      else {
        change("scan");
        aimD.set(0, 3.08, 0);
      }
    }
    if (s === "qr") {
      document.getElementById("mense")?.scrollIntoView({ behavior: "smooth" });
    }
    if (s === "land")
      document.getElementById("yontem")?.scrollIntoView({ behavior: "smooth" });
    redraw();
  }
  function hit(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((x - rect.left) / rect.width) * 2 - 1,
      1 - ((y - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    if (y - rect.top < 0.1 * rect.height) return "";
    const h = ray.intersectObjects([drone, seal, land], true)[0];
    if (!h) return "";
    let o = h.object;
    while (o.parent && o.parent !== scene) o = o.parent;
    return o === drone ? "drone" : o === seal ? "qr" : "land";
  }
  function press(e: PointerEvent) {
    if (grab || !e.isPrimary || e.button !== 0) return;
    grab = hit(e.clientX, e.clientY);
    if (!grab) return;
    canvas.style.touchAction = "none";
    touched();
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
    down.set(e.clientX, e.clientY);
    last.copy(down);
    pending = "";
    hint = false;
    redraw();
  }
  function move(e: PointerEvent) {
    const x = e.clientX,
      y = e.clientY;
    if (!grab) {
      const name = hit(x, y);
      canvas.style.cursor = name ? "grab" : "default";
      if ((name === "land") !== over) {
        over = name === "land";
        redraw();
      }
      if (over) {
        hover = pointer.x * 0.16;
        redraw();
      } else hover = 0;
      return;
    }
    if (!hint && Math.hypot(x - down.x, y - down.y) < 5) return;
    hint = true;
    const rect = canvas.getBoundingClientRect(),
      X = ((x - rect.left) / rect.width - 0.5) * W,
      Y = (y - rect.top) / rect.height;
    const rise = (center - Y) * H;
    const dx = ((x - last.x) / rect.width) * W;
    last.set(x, y);
    if (grab === "land") {
      angle = clamp(angle + dx * 0.13, -0.45, 0.45);
      redraw();
      return;
    }
    if (grab === "drone") {
      const atField = Math.abs(X) < 2.85 && rise < 3.24 && Y < 0.86;
      const atWall =
        !atField && Math.abs(X) > 2.85 && rise > 1.37 && rise < 2.98;
      pending = atField ? "scan" : atWall ? "wall" : "";
      if (atField) {
        aimD.set(0, 3.08, 0);
        change("scan");
      } else {
        change(atWall ? "wall" : "drag");
        const z = atWall ? wallZ + 1.63 : clamp(-rise * 0.42, -1.86, 1.35);
        aimD.set(
          clamp(X, -W / 2 + 1.79, W / 2 - 1.79),
          atWall
            ? 0.53
            : clamp((rise + z * sin) / cos, 0.44, H * center - 0.98),
          z,
        );
      }
    } else {
      pending = rise > 1.32 && rise < 3.48 ? "wall" : "";
      qm = "drag";
      const z = pending
        ? wallZ + 1.43
        : rise >= 3.48
          ? 1.1
          : clamp(1.1 - rise * 1.33, -2, 2.32);
      aimQ.set(
        clamp(X, -W / 2 + 1.55, W / 2 - 1.55),
        clamp((rise + z * sin) / cos, 0.2, H * center - 1.25),
        z,
      );
      spin = clamp(spin + dx * 0.95, -1.4, 1.4);
    }
    redraw();
  }
  function release(e: PointerEvent) {
    if (!grab) return;
    const target = grab;
    grab = "";
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "auto";
    if (!hint) {
      action(target === "drone" ? "scan" : target);
      return;
    }
    if (target === "drone" && pending !== "scan" && pending !== "wall") home();
    if (target === "qr") {
      qm = pending === "wall" ? "wall" : "rest";
      vq.y = Math.min(vq.y, 0);
      vq.clampLength(0, 5);
      redraw();
    }
    redraw();
  }
  // Prevent native panning only for a ray intersection. Empty canvas remains scrollable.
  function touch(e: TouchEvent) {
    if (
      e.touches.length === 1 &&
      hit(e.touches[0].clientX, e.touches[0].clientY)
    )
      e.preventDefault();
  }
  canvas.addEventListener("touchstart", touch, { passive: false });
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("webglcontextlost", lose);
  function update(dt: number) {
    elapsed += dt;
    const d = drone.position,
      q = seal.position;
    const leaning = qm === "wall",
      target = leaning ? (75 * Math.PI) / 180 : 0;
    leanV += ((target - lean) * 104 - leanV * 16) * dt;
    lean = clamp(lean + leanV * dt, 0, 1.33);
    spin *= Math.exp(-6 * dt);
    seal.rotation.y += spin * dt;
    seal.rotation.y +=
      ((leaning ? 0 : qm === "home" ? -0.48 : seal.rotation.y) -
        seal.rotation.y) *
      (1 - Math.exp(-11 * dt));
    seal.rotation.x = lean;
    const bottom = 1.01 * Math.sin(lean) + 0.19 * Math.cos(lean);
    const rear =
      (1.01 * Math.cos(lean) + 0.19 * Math.sin(lean)) *
        Math.abs(Math.cos(seal.rotation.y)) +
      1.01 * Math.abs(Math.sin(seal.rotation.y));
    if (leaning) {
      aimQ.z = wallZ + rear;
      aimQ.y = bottom;
    }
    if (qm !== "rest") {
      spring(q, aimQ, vq, qm === "drag" ? 11 : 8, dt);
      if (qm === "home" && q.distanceTo(sealStart) < 0.012) qm = "rest";
    } else {
      vq.y -= 9.81 * dt;
      const friction = Math.exp(-(q.y <= bottom + 0.01 ? 12 : 3) * dt);
      vq.x *= friction;
      vq.z *= friction;
      q.addScaledVector(vq, dt);
    }
    const floor =
      Math.abs(q.x) + Math.abs(q.z) < 4.94
        ? Math.abs(q.x) < 2.85
          ? 2.01
          : 1.12
        : 0;
    if (q.y < bottom + floor) {
      q.y = bottom + floor;
      vq.y = vq.y < -0.45 ? -vq.y * 0.12 : Math.max(0, vq.y);
    }
    q.z = clamp(q.z, wallZ + rear, 2.52);
    q.x = clamp(q.x, -W / 2 + 1.49, W / 2 - 1.49);
    if (leaning && Math.abs(q.x) < 2.86) {
      aimQ.x = 3.85 * Math.sign(q.x || 1);
    }
    if (
      qm === "wall" &&
      Math.abs(lean - target) < 0.002 &&
      Math.abs(q.z - wallZ - rear) < 0.012
    ) {
      q.y = bottom;
      q.z = wallZ + rear;
    }
    const old = d.clone();
    if (dm === "home" && curve) {
      progress += dt;
      if (progress < 1.65)
        curve.getPoint(0.5 - 0.5 * Math.cos((Math.PI * progress) / 1.65), d);
      else if (progress < 1.9)
        d.set(pad.x, 0.42 + 0.02 * Math.sin((progress - 1.65) * 12), pad.z);
      else {
        const t = progress - 1.9;
        d.copy(pad);
        d.y +=
          0.348 * Math.exp(-5 * t) * (1 + 5 * t) +
          0.015 * Math.exp(-3 * t) * Math.sin(t * 15);
        if (t > 1.45) {
          change("rest");
          d.copy(pad);
          vd.set(0, 0, 0);
        }
      }
    } else if (dm !== "rest") {
      if (dm === "scan")
        aimD.set(
          0.32 * Math.sin(elapsed * 0.91),
          3.08 + 0.048 * Math.sin(2 * elapsed),
          0.1,
        );
      spring(d, aimD, vd, dm === "drag" ? 20 : 10, dt);
    }
    // Keep the landing zone clear of a sliding seal.
    if (q.x < pad.x + 2.49 && Math.abs(q.z - pad.z) < 2.28 && q.y < 1.15) {
      q.z = pad.z + 2.29;
      vq.z = 0;
    }
    const near = Math.hypot(q.x - d.x, q.z - d.z);
    if (near < 2.65 && q.y < d.y + 1.1 && dm !== "rest")
      d.y = Math.max(d.y, q.y + bottom + 0.23);
    if (Math.abs(d.x) + Math.abs(d.z) < 4.77 && Math.abs(d.x) < 4.3)
      d.y = Math.max(d.y, Math.min(2.18, (4.3 - Math.abs(d.x)) * 1.32));
    const topMargin = H * (canvas.clientWidth < 700 ? 0.117 : 0.158);
    d.y = clamp(d.y, pad.y, (H * center - topMargin + d.z * sin) / cos - 1.37);
    d.x = clamp(d.x, -W / 2 + 1.85, W / 2 - 1.85);
    q.y = Math.min(q.y, (H * center - topMargin + q.z * sin) / cos - 1.22);
    d.z = Math.max(wallZ + 1.62, d.z);
    const flying = dm !== "rest";
    bank +=
      (clamp((-(d.x - old.x) / dt) * 0.036, -0.28, 0.28) - bank) *
      (1 - Math.exp(-7 * dt));
    yaw +=
      ((dm === "wall"
        ? -0.24
        : clamp(((d.z - old.z) / dt) * 0.045, -0.21, 0.21)) -
        yaw) *
      (1 - Math.exp(-9 * dt));
    drone.rotation.set(yaw, 0.34 + bank * 0.49, bank);
    rotors.forEach((rot, i) => {
      if (flying)
        rot.rotation.y += (i % 2 ? 1 : -1) * dt * (dm === "home" ? 69 : 48);
    });
    blur.opacity = flying ? 0.21 : 0;
    scan.visible = dm === "scan" && Math.abs(d.x) < 1.58;
    scan.position.set(d.x, d.y - 0.86, d.z + 0.42 * Math.sin(2 * elapsed));
    land.rotation.y +=
      (-Math.PI / 4 + angle + hover - land.rotation.y) *
      (1 - Math.exp(-7 * dt));
    groundD.position.set(d.x, 0.076, d.z);
    groundD.scale.setScalar(1 + d.y * 0.22);
    groundD.material.opacity = 0.78 / (1 + d.y * 2.8);
    groundQ.position.set(q.x, 0.007, q.z + 0.28 * Math.sin(lean));
    groundQ.scale.y = 1 - 0.69 * Math.sin(lean);
    groundQ.material.opacity = 0.92 / (1 + Math.max(0, q.y - bottom) * 3);
    backQ.position.set(q.x, q.y, wallZ + 0.01);
    backQ.material.opacity =
      0.69 * Math.exp(-Math.max(0, q.z - wallZ - rear) * 4);
    backD.position.set(d.x, d.y + 0.44, wallZ + 0.01);
    backD.material.opacity = 0.65 * Math.exp(-(d.z - wallZ - 1.62) * 3);
    canvas.dataset.seal = qm;
    canvas.dataset.wallGap = (q.z - wallZ - rear).toFixed(3);
    canvas.dataset.groundGap = (q.y - bottom).toFixed(3);
    canvas.dataset.lean = String(Math.round((lean * 180) / Math.PI));
    canvas.dataset.height = d.y.toFixed(2);
    canvas.dataset.z = d.z.toFixed(2);
  }
  function qMoving() {
    return (
      seal.position.y > 0.196 ||
      Math.abs(lean) > 0.005 ||
      drone.position.y > 0.08 ||
      Math.abs(bank) > 0.002 ||
      Math.abs(yaw) > 0.002
    );
  }
  function draw(now: number) {
    frame = 0;
    if (!live || dead) return;
    const delta = Math.min(0.35, (now - start) / 1000);
    start = now;
    for (let i = 0; i < Math.ceil(delta * 120); i++)
      update(delta / Math.ceil(delta * 120));
    r.render(scene, camera);
    idle += delta;
    if (
      grab ||
      dm !== "rest" ||
      idle <
        (Math.abs(angle + hover - Math.PI / 4 - land.rotation.y) > 0.001 ||
        qm !== "rest" ||
        Math.abs(vq.y) > 0.1 ||
        qMoving()
          ? 2.4
          : 0.02)
    )
      frame = requestAnimationFrame(draw);
  }
  return {
    action,
    stop() {
      dead = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      view.disconnect();
      canvas.removeEventListener("touchstart", touch);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("webglcontextlost", lose);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
      dispose();
      r.dispose();
    },
  };
}
export default function Studio() {
  const ref = useRef<HTMLCanvasElement>(null),
    api = useRef<ReturnType<typeof mount> | null>(null);
  const [enabled, set] = useState(false),
    [analysis, show] = useState(false),
    [used, markUsed] = useState(false);
  useEffect(() => {
    const c = ref.current!,
      media = matchMedia("(prefers-reduced-motion: reduce)");
    function stop() {
      api.current?.stop();
      api.current = null;
      set(false);
      show(false);
    }
    function init() {
      stop();
      if (media.matches) return;
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe) return;
      const ext = probe.getExtension("WEBGL_debug_renderer_info");
      const soft =
        !!ext &&
        /swiftshader|llvmpipe/i.test(
          probe.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        );
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      if (!c.getContext("webgl2", { antialias: !soft })) return;
      try {
        api.current = mount(c, show, () => markUsed(true), stop);
        set(true);
      } catch {
        stop();
      }
    }
    init();
    media.addEventListener("change", init);
    return () => {
      media.removeEventListener("change", init);
      stop();
    };
  }, []);
  return (
    <section className={"studio " + (enabled ? "on" : "still")} id="bas">
      <canvas ref={ref} aria-label="Etkileşimli tarım stüdyosu" />
      <div className="lead">
        <div>
          <b /> AGROMAX OS · TARIMSAL İŞLETİM SİSTEMİ
        </div>
        <h1>Yüzeyin ötesini gör.</h1>
        <p>
          Uydu, 4D fizik ikizi, otonom drone ve doğrulanmış B2B pazar tek
          işletim sisteminde.
        </p>
        <div>
          <a className="cta" href="#problem">
            Keşfet <ArrowRight size={17} />
          </a>
          <a className="outlineBtn" href="#paketler">
            Paketleri Gör
          </a>
        </div>
      </div>
      {enabled && (
        <>
          <div className="objectNames">
            {[
              "02 · Otonom Drone",
              "01 · 4D Parsel İkizi",
              "03 · B2B & QR Menşe",
            ].map((v, i) => (
              <button
                key={v}
                onClick={() => api.current?.action(["scan", "land", "qr"][i])}
              >
                {v}
              </button>
            ))}
          </div>
          {!used && (
            <small className="gesture">Sürükle · Bırak · Duvara Yasla</small>
          )}
          <button
            className="reset"
            onClick={() => api.current?.action("reset")}
          >
            <RotateCcw size={15} />
            Sıfırla
          </button>
          <aside
            className={"telemetry " + (analysis ? "show" : "")}
            aria-live="polite"
            aria-hidden={!analysis}
          >
            <small>
              <b /> Örnek simülasyon
            </small>
            <strong>Parsel 01 · Analiz</strong>
            <div>
              NDVI <span>0,78</span>
            </div>
            <div>
              Kök nemi <span>%34</span>
            </div>
            <div>
              Sıra analizi <span>Aktif</span>
            </div>
            <small>DINOv2 + RF-DETR</small>
          </aside>
        </>
      )}
    </section>
  );
}
