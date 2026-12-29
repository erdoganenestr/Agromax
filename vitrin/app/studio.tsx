import { useRef, useEffect, useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import * as T from "three";
import { models, pad, sealStart, wallZ } from "./models";

type Mode = "rest" | "drag" | "scan" | "returning" | "wall_lean";
const clamp = T.MathUtils.clamp;
function mount(
  canvas: HTMLCanvasElement,
  notify: (scan: boolean) => void,
  touched: () => void,
  lose: () => void,
  loaded: () => void,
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
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.93;
  r.shadowMap.enabled = true;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.type = T.PCFShadowMap;
  r.transmissionResolutionScale = software ? 0.45 : 0.72;
  r.setPixelRatio(Math.min(devicePixelRatio, software ? 1 : 2));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 110);
  scene.background = new T.Color("#eeeae1");
  let frame = 0,
    live = false,
    assets = false,
    initial = true,
    resetting = false,
    orbitY = 0,
    idleY = 0,
    start = 0,
    dead = false,
    W = 16,
    H = 10,
    center = 0.754,
    idle = 0;
  const redraw = () => {
    idle = 0;
    if (!dead && live && !frame) frame = requestAnimationFrame(draw);
  };
  const {
    terrain,
    studioSize,
    ready,
    land,
    drone,
    seal,
    rotors,
    blur,
    sky,
    alt,
    groundD,
    groundQ,
    backD,
    backQ,
    dispose,
  } = models(scene, r, redraw, software);
  ready?.then(
    () => {
      if (dead) return;
      assets = true;
      redraw();
    },
    () => {
      if (!dead) lose();
    },
  );
  drone.position.copy(pad);
  seal.position.copy(sealStart);
  seal.rotation.order = "YXZ";
  seal.rotation.y = -0.48;
  canvas.dataset.drone = "rest";
  land.rotation.y = -Math.PI / 4;
  const tilt = 0.386,
    cos = Math.cos(tilt),
    sin = Math.sin(tilt);
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    W = w <= 700 ? 14.65 : Math.min(23, Math.max(16, (9.8 * w) / h));
    H = (W * h) / w;
    center = w <= 700 ? 0.773 : 0.772;
    const small = w <= 700,
      sy = small
        ? h < 765
          ? 0.54
          : 0.505
        : w < 970
          ? 0.395
          : h <= 760
            ? 0.414
            : 0.396;
    orbitY = idleY = sy;
    const sat = sky.satellite;
    const scale = Math.min(
      w * (small ? 0.104 : 0.069),
      h * (small ? 0.076 : 0.079),
    );
    sat.scale.setScalar((scale * W) / w);
    sat.position.set(0, ((center - sy) * H - 0.18 * sin) / cos, -0.18);
    canvas.parentElement!.style.setProperty("--sat", scale + "px");
    canvas.parentElement!.style.setProperty("--sy", sy * 100 + "%");
    canvas.dataset.orbitY = String(Math.round(sy * h));
    camera.left = -W / 2;
    camera.right = W / 2;
    camera.top = H * center;
    camera.bottom = H * (center - 1);
    camera.position.set(0, 45 * sin, 45 * cos);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    studioSize(W, H, center, sin, cos);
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
  let active = false,
    pointerId = -1;
  let rpm = 0,
    flightDuration = 1.65,
    scanTime = 0,
    turn = 0,
    turnSpeed = 0,
    lastTap = -Infinity;
  let dm: Mode = "rest",
    qm: "rest" | "home" | "drag" | "wall" | "fall" = "rest",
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
    if (dm !== next && (dm === "returning" || next === "returning"))
      vd.set(0, 0, 0);
    dm = next;

    canvas.dataset.drone = next;
    redraw();
  }
  function home() {
    const here = drone.position.clone(),
      high = Math.max(here.y, here.x > -3.6 ? 3.85 : 1.35);
    flightDuration = clamp(1.05 + here.distanceTo(pad) * 0.103, 1.18, 2.35);
    curve = new T.CubicBezierCurve3(
      here,
      new T.Vector3(here.x, high + 0.48, here.z * 0.6),
      new T.Vector3(pad.x + (here.x - pad.x) * 0.12, high, 0.74),
      new T.Vector3(pad.x, 0.42, pad.z),
    );
    progress = 0;
    change("returning");
  }
  function action(s: string) {
    touched();
    resetting = s === "reset";
    if (s === "reset") {
      turn = turnSpeed = spin = 0;
      lastTap = -Infinity;
      canvas.style.touchAction = "auto";
      canvas.style.cursor = "default";
      if (dm !== "rest") home();
      qm = "home";
      angle = 0;
      aimQ.copy(sealStart);
      yaw = 0;
      vq.set(0, 0, 0);
      grab = "";
    }
    if (s === "satellite" || s === "reset" || s === "drone") {
      if (s === "satellite" && dm === "scan") home();
      active = s === "satellite" && !active;
      notify(active);
      sky.shake(0);
    }
    if (s === "drone") {
      if (dm === "rest") {
        drone.position.y = 0.18;
      }
      home();
    }
    if (s === "qr") {
      document.getElementById("pazar")?.scrollIntoView({ behavior: "smooth" });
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
    const h = ray.intersectObjects([sky.satellite, drone, seal, land], true)[0];
    if (!h) return "";
    let o = h.object;
    while (o.parent && o.parent !== scene) o = o.parent;
    return o === sky.satellite
      ? "satellite"
      : o === drone
        ? "drone"
        : o === seal
          ? "qr"
          : "land";
  }
  function press(e: PointerEvent) {
    if (grab || !e.isPrimary || e.button !== 0) return;
    grab = hit(e.clientX, e.clientY);
    if (!grab) return;
    resetting = false;
    if (grab === "qr" && e.shiftKey && qm === "rest") {
      grab = "turn";
      spin = turn = turnSpeed = 0;
    }
    canvas.style.touchAction = "none";
    touched();
    pointerId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    if (grab === "drone") {
      active = false;
      notify(false);
    }

    canvas.style.cursor = "grabbing";
    down.set(e.clientX, e.clientY);
    last.copy(down);
    pending = "";
    hint = false;
    redraw();
  }
  function move(e: PointerEvent) {
    if (grab && pointerId !== e.pointerId) return;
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
        hover = pointer.x * 0.065;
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
    if (grab === "turn") {
      seal.rotation.y += dx * 1.68;
      spin = clamp(dx * 13, -6, 6);
      redraw();
      return;
    }
    if (grab === "land") {
      angle = clamp(angle + dx * 0.085, -0.15, 0.15);
      redraw();
      return;
    }
    if (grab === "drone") {
      // The narrow plaster seam is the only docking zone. Never target the field.
      const contact = Math.abs(X) > 3.6 && Math.abs(rise - -wallZ * sin) < 0.19;
      // Pick only the planted mesh, excluding the glass, soil faces and tabletop.
      pointer.set((2 * X) / W, 1 - 2 * Y);
      ray.setFromCamera(pointer, camera);
      const field = contact
        ? null
        : ray.intersectObject(terrain, false)[0]?.point;
      pending = contact ? "wall" : field ? "scan" : "";
      change("drag");
      if (field) {
        aimD.set(field.x, Math.max(2.68, field.y + 0.83), field.z);
      } else {
        const z = contact ? wallZ + 1.63 : clamp(-rise * 0.42, -1.86, 1.35);
        aimD.set(
          clamp(X, -W / 2 + 1.93, W / 2 - 1.93),
          clamp((rise + z * sin) / cos, 0.44, H * center - 0.98),
          z,
        );
      }
    } else if (grab === "satellite") {
      sky.shake(((x - down.x) * 0.85 + (down.y - y) * 0.65) / 100);
    } else {
      pending = Math.abs(X) > 3.45 && rise > 1.26 && rise < 3.24 ? "wall" : "";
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
  function inspect() {
    if (qm !== "rest" || turn > 0) return;
    resetting = false;
    turn = Math.PI * 2;
    turnSpeed = spin = 0;
    lastTap = -Infinity;
    redraw();
  }
  function twice(e: MouseEvent) {
    if (hit(e.clientX, e.clientY) === "qr") {
      e.preventDefault();
      inspect();
    }
  }
  function release(e?: PointerEvent) {
    if (!grab || (e && pointerId !== e.pointerId)) return;
    if (e?.type === "pointerup" && grab === "drone" && hint) move(e);
    const target = grab;
    const cancelled = !e || e.type !== "pointerup";
    grab = "";
    pointerId = -1;
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "auto";
    sky.shake(0);
    if (target === "turn") {
      redraw();
      return;
    }
    if (!hint && !cancelled) {
      if (target === "qr") {
        const now = e?.timeStamp ?? performance.now();
        if (now - lastTap < 430 && qm === "rest") {
          inspect();
        } else {
          lastTap = now;
        }
        redraw();
        return;
      }
      action(target);
      return;
    }
    if (target === "drone") {
      if (pending === "wall" && !cancelled) {
        aimD.y = 0.54;
        aimD.z = wallZ + 1.63;
        change("wall_lean");
      } else if (pending === "scan" && !cancelled) {
        scanTime = 0;
        change("scan");
      } else home();
    }
    if (target === "qr") {
      turn = turnSpeed = 0;
      lastTap = -Infinity;
      qm = pending === "wall" && !cancelled ? "wall" : "fall";
      vq.y = Math.min(vq.y, 0);
      vq.clampLength(0, 5);
    }
    redraw();
  }
  const detach = () => release();
  // Prevent native panning only for a ray intersection. Empty canvas remains scrollable.
  function touch(e: TouchEvent) {
    if (
      e.touches.length === 1 &&
      hit(e.touches[0].clientX, e.touches[0].clientY)
    )
      e.preventDefault();
  }
  canvas.addEventListener("touchstart", touch, { passive: false });
  canvas.addEventListener("dblclick", twice);
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);
  window.addEventListener("blur", detach);
  canvas.addEventListener("webglcontextlost", lose);
  function update(dt: number, publish: boolean) {
    const focus =
      !resetting &&
      (dm !== "rest" ||
        qm !== "rest" ||
        turn > 0 ||
        active ||
        grab === "turn" ||
        Math.abs(spin) > 0.035 ||
        Math.abs(sky.tilt()) > 0.008 ||
        !!(hint && grab && grab !== "land"));
    const top =
      focus && grab !== "satellite" && (active || dm !== "rest") ? 0.22 : idleY;
    if (grab !== "satellite")
      orbitY += (top - orbitY) * (1 - Math.exp(-7 * dt));
    sky.satellite.position.y = ((center - orbitY) * H - 0.18 * sin) / cos;

    const d = drone.position,
      q = seal.position;
    const leaning = qm === "wall",
      target = leaning ? (75 * Math.PI) / 180 : 0;
    leanV += ((target - lean) * 104 - leanV * 13) * dt;
    lean = clamp(lean + leanV * dt, 0, 1.39);
    if (turn > 0) {
      turnSpeed += (turn * 29 - 10.8 * turnSpeed) * dt;
      const step = Math.min(turn, turnSpeed * dt);
      turn -= step;
      seal.rotation.y += step;
      if (turn < 0.002) {
        turnSpeed = turn = 0;
      }
    }
    spin *= Math.exp(-(qm === "rest" ? 3.7 : 5.1) * dt);
    seal.rotation.y += spin * dt;
    seal.rotation.y +=
      ((leaning ? -0.31 : qm === "home" ? -0.48 : seal.rotation.y) -
        seal.rotation.y) *
      (1 - Math.exp(-11 * dt));
    const inspection = turn > 0 ? Math.sin(turn * 0.5) : 0;
    seal.rotation.x = lean + inspection * 0.56;
    seal.rotation.z = inspection * 0.18;
    const bottom =
      1.01 * Math.sin(lean) + 0.19 * Math.cos(lean) + inspection * 0.82;
    const rear =
      (1.01 * Math.cos(lean) + 0.19 * Math.sin(lean)) *
        Math.abs(Math.cos(seal.rotation.y)) +
      1.01 * Math.abs(Math.sin(seal.rotation.y));
    if (leaning) {
      aimQ.z = wallZ + rear;
      aimQ.y = bottom;
    }
    if (qm !== "rest" && qm !== "fall") {
      spring(q, aimQ, vq, qm === "drag" ? 11 : 8, dt);
      if (qm === "home" && q.distanceTo(sealStart) < 0.012) {
        qm = "rest";
        q.copy(sealStart);
        vq.setScalar(0);
      }
    } else {
      vq.y -= 9.81 * dt;
      const friction = Math.exp(-(q.y <= bottom + 0.01 ? 12 : 3) * dt);
      vq.x *= friction;
      vq.z *= friction;
      q.addScaledVector(vq, dt);
    }
    // Transform into the parcel frame and sample the actual terraced height.
    const c = Math.cos(land.rotation.y),
      s = Math.sin(land.rotation.y);
    const u = q.x * c - q.z * s,
      v = q.x * s + q.z * c;
    const edge = Math.max(Math.abs(u), Math.abs(v));
    const support = alt(clamp(u, -2.17, 2.17), clamp(v, -2.17, 2.17));
    const floor =
      leaning || qm === "home"
        ? 0
        : edge <= 2.17
          ? support
          : edge < 3.48
            ? 1 - T.MathUtils.smoothstep(edge, 2.17, 3.48)
            : 0;
    if (q.y <= bottom + floor + 0.001) {
      q.y = bottom + floor;
      if (qm === "fall" && floor > 0) {
        // Resolve downhill, favoring the right edge on a flat terrace. Keep a
        // minimum outward acceleration so a plateau cannot trap a resting seal.
        const dx =
          alt(u + 0.06 * c, v + 0.06 * s) - alt(u - 0.06 * c, v - 0.06 * s);
        const dir = Math.abs(q.x) > 0.15 ? Math.sign(q.x) : dx > 0 ? -1 : 1;
        vq.x =
          dir *
          Math.max(0.9, dir * vq.x + (6 + Math.min(3, Math.abs(dx) * 65)) * dt);
        vq.z += Math.sign(q.z || 1) * 1.3 * dt;
        spin = dir * 0.6;
      }
      vq.y = vq.y < -0.45 ? -vq.y * 0.12 : Math.max(0, vq.y);
      if (qm === "fall" && !floor && vq.length() < 0.04 && lean < 0.002) {
        qm = "rest";
        vq.setScalar(0);
      }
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
    if (dm === "returning" && curve) {
      progress += dt;
      if (progress < flightDuration) {
        const u = progress / flightDuration;
        curve.getPoint(u * u * u * (10 + u * (-15 + 6 * u)), d);
      } else if (progress < flightDuration + 0.25)
        d.set(
          pad.x,
          0.42 + 0.02 * Math.sin((progress - flightDuration) * 12),
          pad.z,
        );
      else {
        const t = progress - flightDuration - 0.25;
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
      if (dm === "scan") {
        scanTime += dt;
        aimD.set(
          0.36 * Math.sin(scanTime * 0.94),
          2.82 + 0.066 * Math.sin(scanTime * 1.7),
          0.76 + 0.18 * Math.cos(scanTime * 0.94),
        );
      }
      // Limit thrust and speed so quick pointer jumps still have a braking phase.
      const f = dm === "drag" ? 18 : 9;
      const acceleration = aimD
        .clone()
        .sub(d)
        .multiplyScalar(f * f)
        .addScaledVector(vd, -1.95 * f)
        .clampLength(0, 82);
      vd.addScaledVector(acceleration, dt).clampLength(0, 12);
      d.addScaledVector(vd, dt);
    }
    // Keep the landing zone clear of a sliding seal.
    if (q.x < pad.x + 2.49 && Math.abs(q.z - pad.z) < 2.28 && q.y < 1.15) {
      q.z = pad.z + 2.29;
      vq.z = 0;
    }
    const near = Math.hypot(q.x - d.x, q.z - d.z);
    if (
      near < 2.65 &&
      q.y < d.y + 1.1 &&
      dm !== "rest" &&
      (dm !== "returning" || progress < flightDuration - 0.15)
    )
      d.y = Math.max(d.y, q.y + bottom + 0.23);
    if (Math.abs(d.x) + Math.abs(d.z) < 4.77 && Math.abs(d.x) < 4.3)
      d.y = Math.max(d.y, Math.min(2.18, (4.3 - Math.abs(d.x)) * 1.32));
    const topMargin = H * (canvas.clientWidth < 700 ? 0.117 : 0.158);
    d.y = clamp(d.y, pad.y, (H * center - topMargin + d.z * sin) / cos - 1.37);
    d.x = clamp(d.x, -W / 2 + 1.93, W / 2 - 1.93);
    q.y = Math.min(q.y, (H * center - topMargin + q.z * sin) / cos - 1.22);
    d.z = Math.max(wallZ + 1.62, d.z);
    const cD = Math.cos(land.rotation.y),
      sD = Math.sin(land.rotation.y);
    const overField =
      Math.max(Math.abs(cD * d.x - sD * d.z), Math.abs(sD * d.x + cD * d.z)) <=
      2.17;
    const scanning =
      overField &&
      d.y > 2.25 &&
      (dm === "scan" || (dm === "drag" && pending === "scan"));
    sky.tick(dt, active, scanning, d);
    if (publish) canvas.dataset.analyzing = String(scanning);
    const flying = dm !== "rest";
    const throttle = !flying
      ? 0
      : dm === "wall_lean"
        ? 0.32
        : clamp(0.78 + ((d.y - old.y) / dt) * 0.04, 0.58, 1);
    rpm += (throttle - rpm) * (1 - Math.exp(-(flying ? 9 : 4) * dt));
    if (rpm < 0.002 && !flying) rpm = 0;
    bank +=
      (clamp((-(d.x - old.x) / dt) * 0.036, -0.28, 0.28) - bank) *
      (1 - Math.exp(-7 * dt));
    yaw +=
      ((dm === "wall_lean"
        ? -0.24
        : clamp(((d.z - old.z) / dt) * 0.045, -0.21, 0.21)) -
        yaw) *
      (1 - Math.exp(-9 * dt));
    drone.rotation.set(yaw, bank * 0.24, bank);
    rotors.forEach((rot, i) => {
      rot.rotation.y += (i === 0 || i === 3 ? 1 : -1) * dt * 90 * rpm;
    });
    blur.opacity = 0.25 * rpm;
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
      0.9 * Math.exp(-Math.max(0, q.z - wallZ - rear) * 4);
    backD.position.set(d.x, d.y + 0.44, wallZ + 0.01);
    backD.material.opacity = 0.84 * Math.exp(-(d.z - wallZ - 1.62) * 3);
    if (!publish) return;
    canvas.dataset.focus = String(focus);
    canvas.dataset.orbitY = String(Math.round(orbitY * canvas.clientHeight));
    canvas.parentElement!.style.setProperty("--sy", orbitY * 100 + "%");
    canvas.dataset.yaw = seal.rotation.y.toFixed(3);
    canvas.dataset.turning = String(turn > 0 || grab === "turn");
    canvas.dataset.satellite = active ? "on" : "off";
    canvas.dataset.tilt = (
      Math.abs(sky.tilt()) < 0.0005 ? 0 : sky.tilt()
    ).toFixed(3);
    canvas.dataset.high = String(dm === "returning" && d.y > 2.7);
    canvas.dataset.moved = String(
      qm !== "rest" || q.distanceTo(sealStart) > 0.12,
    );
    canvas.dataset.qx = q.x.toFixed(2);
    canvas.dataset.x = d.x.toFixed(2);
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
    if (!live || dead || !assets) return;
    const delta = start ? Math.min(0.35, (now - start) / 1000) : 1 / 60;
    start = now;
    const steps = Math.ceil(delta * 120);
    for (let i = 0; i < steps; i++) update(delta / steps, i === steps - 1);
    // Reuse the shadow pass for spectral sweeps and when only the UI changes.
    r.shadowMap.needsUpdate =
      initial ||
      dm !== "rest" ||
      qm !== "rest" ||
      turn > 0 ||
      Math.abs(spin) > 0.005 ||
      grab !== "" ||
      idle < 0.4 ||
      Math.abs(angle + hover - Math.PI / 4 - land.rotation.y) > 0.001;
    r.render(scene, camera);
    if (initial) {
      initial = false;
      canvas.dataset.readyMs = String(Math.round(performance.now()));
      loaded();
    }
    idle += delta;
    if (
      grab ||
      sky.moving() ||
      (rpm > 0 && dm === "rest") ||
      (((!active && dm === "rest") || resetting) &&
        Math.abs(orbitY - idleY) > 0.0002) ||
      active ||
      dm === "scan" ||
      turn > 0 ||
      Math.abs(spin) > 0.005 ||
      dm === "returning" ||
      qm === "fall" ||
      qm === "home" ||
      idle <
        (Math.abs(angle + hover - Math.PI / 4 - land.rotation.y) > 0.001 ||
        qm !== "rest" ||
        Math.abs(vq.y) > 0.1 ||
        qMoving()
          ? 2.4
          : 0.02)
    )
      frame = requestAnimationFrame(draw);
    else start = 0;
  }
  return {
    action,
    stop() {
      dead = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      view.disconnect();
      canvas.removeEventListener("touchstart", touch);
      canvas.removeEventListener("dblclick", twice);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("lostpointercapture", release);
      window.removeEventListener("blur", detach);
      canvas.removeEventListener("webglcontextlost", lose);
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const t of Object.values(o.material))
            if (t instanceof T.Texture) t.dispose();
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
        api.current = mount(
          c,
          show,
          () => markUsed(true),
          stop,
          () => set(true),
        );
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
          <button
            type="button"
            className="orbitLabel"
            aria-pressed={analysis}
            onClick={() => api.current?.action("satellite")}
          >
            <b />
            {analysis ? "Taramayı kapat" : "Uydu taraması"}
          </button>
          <div className="objectNames">
            {[
              "02 · Otonom Drone",
              "01 · 4D Parsel İkizi",
              "03 · B2B & QR Menşe",
            ].map((v, i) => (
              <button
                key={v}
                onClick={() => api.current?.action(["drone", "land", "qr"][i])}
              >
                {v}
              </button>
            ))}
          </div>
          {!used && (
            <small className="gesture">
              Sürükle · Bırak · Mührü çift tıkla
            </small>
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
