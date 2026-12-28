import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { orbit } from "./orbit";
const PI = Math.PI;
export const wallZ = -3.85;
export const pad = new T.Vector3(-5.23, 0.072, 0.06),
  sealStart = new T.Vector3(5.2, 0.19, 1.18);
export function models(
  scene: T.Scene,
  r: T.WebGLRenderer,
  redraw: () => void,
  software: boolean,
) {
  const load = new T.TextureLoader();
  const stone = load.load("/Agromax/stone.webp", redraw);
  stone.colorSpace = T.SRGBColorSpace;
  stone.anisotropy = 4;
  function texture(u: number, v: number, w: number, h: number) {
    const t = stone.clone();
    t.offset.set(u, v);
    t.repeat.set(w, h);
    t.needsUpdate = true;
    return t;
  }
  const pm = new T.PMREMGenerator(r),
    room = new RoomEnvironment(),
    env = pm.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.43;
  room.dispose();
  pm.dispose();
  const standard = (c: string, metalness = 0, roughness = 0.57) =>
    new T.MeshStandardMaterial({ color: c, metalness, roughness });
  function add(
    g: T.Object3D,
    geo: T.BufferGeometry,
    mat: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  }
  function box(
    g: T.Object3D,
    mat: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    edge = 0.018,
  ) {
    return add(g, new RoundedBoxGeometry(w, h, d, 2, edge), mat, x, y, z);
  }
  function cyl(
    g: T.Object3D,
    m: T.Material,
    rad: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) {
    return add(g, new T.CylinderGeometry(rad, rad, h, 36), m, x, y, z);
  }
  const brass = standard("#dbaa60", 0.74, 0.3),
    dark = standard("#212525", 0.46, 0.37),
    silver = standard("#c7c6bd", 0.72, 0.28),
    ivory = standard("#f9f8ee", 0.12, 0.34);
  const sun = new T.DirectionalLight("#fff2db", 2.32);
  sun.position.set(7, 9, 1.8);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 8,
    bottom: -8,
    near: 0.1,
    far: 27,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(software ? 768 : 1536, software ? 768 : 1536);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.012;
  scene.add(sun, new T.HemisphereLight("#fffaf4", "#dfcbb0", 1.07));
  const tableMap = texture(0.15, 0.57, 0.68, 0.39);
  const table = add(
    scene,
    new T.PlaneGeometry(24, 14),
    new T.MeshStandardMaterial({
      color: "#d5dbe0",
      map: tableMap,
      bumpMap: tableMap,
      bumpScale: 0.009,
      roughness: 0.73,
    }),
    0,
    0,
    wallZ + 7,
  );
  table.rotation.x = -PI / 2;
  table.castShadow = false;
  // Continue the tabletop beyond the front edge on tall portrait screens.
  const extension = table.clone();
  extension.rotation.x = -PI / 2;
  extension.scale.y = -1;
  extension.position.z += 14;
  scene.add(extension);
  const front = table.clone();
  front.position.z += 28;
  scene.add(front);
  // Soft oblique light on plaster, with a procedural olive branch gobo.
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 896;
  const ctx = c.getContext("2d")!,
    grad = ctx.createLinearGradient(450, 250, 1000, 850);
  grad.addColorStop(0, "#aaaaa2");
  grad.addColorStop(0.58, "#f7f4ed");
  grad.addColorStop(1, "#eae6de");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  let seed = 1753;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.filter = "blur(10px)";
  ctx.fillStyle = ctx.strokeStyle = "rgba(55,60,41,.136)";
  for (let j = 0; j < 7; j++) {
    const x = 1450 + rnd() * 180,
      y = 280 + rnd() * 480,
      dx = -360 - rnd() * 410,
      dy = 145 + rnd() * 280;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.lineWidth = 6;
    ctx.stroke();
    for (let i = 0; i < 20; i++) {
      const t = rnd();
      ctx.beginPath();
      ctx.ellipse(
        x + dx * t,
        y + dy * t + (i % 2 ? 1 : -1) * 32,
        29 + rnd() * 45,
        8 + rnd() * 9,
        -0.54 + (i % 2 ? 0.4 : -0.48),
        0,
        PI * 2,
      );
      ctx.fill();
    }
  }
  ctx.filter = "none";
  const plaster = new T.CanvasTexture(c);
  plaster.colorSpace = T.SRGBColorSpace;
  const wall = add(
    scene,
    new T.PlaneGeometry(24, 14),
    new T.MeshLambertMaterial({
      map: plaster,
      color: "#fffefc",
      toneMapped: false,
    }),
    0,
    7,
    wallZ,
  );
  wall.castShadow = false;
  const seam = document.createElement("canvas");
  seam.width = 2;
  seam.height = 128;
  const sc = seam.getContext("2d")!,
    g = sc.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#49372800");
  g.addColorStop(0.8, "#49372813");
  g.addColorStop(1, "#49372846");
  sc.fillStyle = g;
  sc.fillRect(0, 0, 2, 128);
  const ao = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(seam),
    transparent: true,
    depthWrite: false,
  });
  for (const vertical of [true, false]) {
    const edge = add(
      scene,
      new T.PlaneGeometry(24, 0.52),
      ao,
      0,
      vertical ? 0.26 : 0.002,
      wallZ + (vertical ? 0.004 : 0.26),
    );
    edge.castShadow = false;
    if (!vertical) edge.rotation.x = Math.PI / 2;
  }
  ao.side = T.DoubleSide;
  const contact = document.createElement("canvas");
  contact.width = contact.height = 128;
  const cx = contact.getContext("2d")!,
    fade = cx.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "#271903ba");
  fade.addColorStop(0.52, "#281b0b63");
  fade.addColorStop(1, "#38281900");
  cx.fillStyle = fade;
  cx.fillRect(0, 0, 128, 128);
  const shadowMap = new T.CanvasTexture(contact);
  function shadow(w: number, h: number, onWall = false) {
    const mat = new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    scene.add(mesh);
    mesh.rotation.x = onWall ? 0 : -PI / 2;
    return mesh;
  }
  const groundD = shadow(3, 1.8),
    groundQ = shadow(2.65, 2.55),
    backD = shadow(3.4, 1.7, true),
    backQ = shadow(2.85, 2.45, true);
  const base = shadow(8.7, 7.1);
  base.position.set(-0.32, 0.003, 0.02);
  const land = new T.Group(),
    drone = new T.Group(),
    seal = new T.Group();
  scene.add(land, drone, seal);
  const glass = new T.MeshPhysicalMaterial({
    color: "#f0fcff",
    transmission: 0.94,
    thickness: 1.25,
    ior: 1.62,
    dispersion: 0.42,
    roughness: 0.027,
    clearcoat: 1,
    envMapIntensity: 1.12,
  });
  const pedestal = box(land, glass, 4.78, 0.56, 4.78, 0, 0.29, 0, 0.074);
  pedestal.castShadow = false;
  const rim = standard("#d6e6e7", 0.64, 0.11);
  for (const side of [-1, 1]) {
    const caustic = new T.Mesh(
      new T.PlaneGeometry(5.6, 0.62),
      new T.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        color: new T.Color(0.88, 1.04, 1.3),
        opacity: 0.21,
      }),
    );
    caustic.rotation.x = -PI / 2;
    caustic.rotation.z = (side * PI) / 4;
    caustic.position.set(side * 1.79, 0.009, 1.79);
    scene.add(caustic);
  }
  for (const h of [0.04, 0.535])
    for (const side of [-1, 1]) {
      box(land, rim, 4.74, 0.012, 0.018, 0, h, side * 2.37, 0.005).castShadow =
        false;
      box(land, rim, 0.018, 0.012, 4.74, side * 2.37, h, 0, 0.005).castShadow =
        false;
    }
  for (const [i, col] of [
    "#715137",
    "#936740",
    "#69462e",
    "#8e6441",
  ].entries()) {
    const soil = standard(col);
    soil.map = texture(0.01, 0.53 + i * 0.06, 0.95, 0.085);
    box(land, soil, 4.35, 0.095, 4.35, 0, 0.62 + i * 0.092, 0, 0.01);
  }
  // Sample a terraced ridge and plant rows along its contours.
  const N = software ? 144 : 224,
    positions = [],
    colors = [],
    index = [];
  function hill(x: number, z: number) {
    return (
      Math.exp(-((x - 0.58) ** 2 + (z + 0.64) ** 2) * 0.73) * 0.96 +
      0.11 * Math.sin(2 * x + z) * Math.cos(1.4 * z) +
      0.08
    );
  }
  function alt(x: number, z: number) {
    const v =
      hill(x, z) * Math.min(1, (2.17 - Math.max(Math.abs(x), Math.abs(z))) * 6);
    const t = Math.max(0, v * 8);
    return (
      0.951 +
      0.104 * (Math.floor(t) + T.MathUtils.smoothstep(t % 1, 0.52, 0.99)) +
      0.08 * v
    );
  }
  for (let a = 0; a <= N; a++)
    for (let b = 0; b <= N; b++) {
      const x = 4.34 * (b / N - 0.5),
        z = 4.34 * (a / N - 0.5),
        y = alt(x, z);
      positions.push(x, y, z);
      const tone = new T.Color(
        (hill(x, z) * 8) % 1 > 0.83 ? "#86593a" : "#8a813e",
      ).multiplyScalar(0.64 + rnd() * 0.42);
      colors.push(...tone.toArray());
      const i = a * (N + 1) + b;
      if (a < N && b < N)
        index.push(i, i + N + 1, i + 1, i + 1, i + N + 1, i + N + 2);
    }
  const surface = new T.BufferGeometry();
  surface.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  surface.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  surface.setIndex(index);
  surface.computeVertexNormals();
  const uv = [],
    size = N + 1,
    normals = new Uint8Array(size * size * 4),
    orm = new Uint8Array(normals.length);
  for (let j = 0; j <= N; j++)
    for (let i = 0; i <= N; i++) {
      const k = j * size + i;
      uv.push(i / N, j / N);
      const n = surface.attributes.normal.getY(k);
      normals.set([114 + 28 * rnd(), 114 + 28 * rnd(), 253, 255], 4 * k);
      orm.set([150 + 104 * n, 170 + 80 * rnd(), 0, 255], 4 * k);
    }
  surface.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const detail = new T.DataTexture(normals, size, size),
    relief = new T.DataTexture(orm, size, size);
  for (const m of [detail, relief]) {
    m.needsUpdate = true;
    m.magFilter = T.LinearFilter;
  }
  const terrain = add(
    land,
    surface,
    new T.MeshStandardMaterial({
      vertexColors: true,
      normalMap: detail,
      roughnessMap: relief,
      aoMap: relief,
    }),
  );
  const plants = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, software ? 0 : 1),
    standard("#ffffff"),
    6400,
  );
  if (software)
    plants.material = new T.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 1,
      envMapIntensity: 0,
    });
  const item = new T.Object3D();
  let n = 0;
  function foliage(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    col: string,
  ) {
    item.position.set(x, y, z);
    item.scale.set(w, h, w);
    item.rotation.y = rnd() * PI;
    item.updateMatrix();
    plants.setMatrixAt(n, item.matrix);
    plants.setColorAt(n++, new T.Color(col).multiplyScalar(0.56 + rnd() * 0.7));
  }
  for (let a = 0; a < 27; a++) {
    const pts = [];
    for (let b = 0; b < 128; b++) {
      const x = -2.09 + b * 0.033,
        z = -1.96 + a * 0.149 + 0.135 * Math.sin(2 * x + a * 0.11);
      const y = alt(x, z);
      if (a % 6 === 0) pts.push(new T.Vector3(x, y + 0.059, z));
      else if (a !== 13)
        foliage(
          x,
          y + 0.019,
          z,
          0.043 + rnd() * 0.016,
          0.032 + rnd() * 0.028,
          a % 8 < 2 ? "#c4a24e" : a % 3 ? "#577129" : "#768b34",
        );
    }
    if (pts.length)
      add(
        land,
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 140, 0.012, 6, false),
        brass,
      );
  }
  for (let a = 0; a < 24; a++) {
    const x = a % 2 ? -1.92 + rnd() * 0.34 : 1.61 + rnd() * 0.38,
      z = rnd() * 3.8 - 1.9,
      y = alt(x, z);
    foliage(x, y + 0.11, z, 0.029, 0.16, "#5b4325");
    for (let j = 0; j < 40; j++)
      foliage(
        x + (rnd() - 0.5) * 0.24,
        y + 0.19 + rnd() * 0.16,
        z + (rnd() - 0.5) * 0.23,
        0.036 + rnd() * 0.034,
        0.046 + rnd() * 0.044,
        j % 3 ? "#48552b" : "#78804c",
      );
  }
  plants.count = n;
  plants.castShadow = plants.receiveShadow = true;
  land.add(plants);
  const acrylic = new T.MeshPhysicalMaterial({
    color: "#fbf8ef",
    transparent: true,
    opacity: 0.46,
    clearcoat: 0.82,
    roughness: 0.29,
    depthWrite: false,
  });
  cyl(scene, acrylic, 1.33, 0.067, pad.x, 0.035, pad.z).castShadow = false;
  for (const radius of [0.26, 0.63, 0.94, 1.22]) {
    const ring = add(
      scene,
      new T.TorusGeometry(radius, 0.009, 5, 68),
      ivory,
      pad.x,
      0.071,
      pad.z,
    );
    ring.rotation.x = PI / 2;
    ring.castShadow = false;
  }
  box(drone, ivory, 0.83, 0.31, 1.27, 0, 0.46, 0, 0.14);
  box(drone, silver, 0.71, 0.18, 1.02, 0, 0.317, 0, 0.08);
  box(drone, dark, 0.46, 0.285, 0.33, 0, 0.254, 0.546, 0.066);
  for (const [i, m] of [
    silver,
    dark,
    new T.MeshPhysicalMaterial({
      color: "#163c55",
      metalness: 0.58,
      roughness: 0.05,
      clearcoat: 1,
      envMapIntensity: 3,
    }),
  ].entries())
    cyl(
      drone,
      m,
      0.13 - i * 0.025,
      0.053,
      0,
      0.254,
      0.728 + i * 0.039,
    ).rotation.x = PI / 2;
  for (let j = 0; j < 6; j++)
    box(
      drone,
      dark,
      0.034,
      0.008,
      0.145,
      (j - 2.5) * 0.067,
      0.618,
      -0.23,
      0.003,
    );
  const rotors: T.Group[] = [],
    blur = new T.MeshBasicMaterial({
      color: "#3b3835",
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = i * 1.01,
        z = j * 0.724;
      box(
        drone,
        ivory,
        1.16,
        0.146,
        0.175,
        x * 0.56,
        0.375,
        z * 0.68,
        0.056,
      ).rotation.y = -i * j * 0.448;
      cyl(drone, dark, 0.126, 0.19, x, 0.457, z);
      cyl(drone, silver, 0.112, 0.115, x, 0.594, z);
      cyl(drone, dark, 0.056, 0.073, x, 0.682, z);
      cyl(drone, dark, 0.099, 0.15, x * 0.36, 0.385, z * 0.54);
      const rotor = new T.Group();
      rotor.position.set(x, 0.669, z);
      drone.add(rotor);
      rotors.push(rotor);
      rotor.rotation.y = i * j * 0.7;
      for (const s of [-1, 1]) {
        const blade = add(
          rotor,
          new T.SphereGeometry(1, 12, 6),
          dark,
          0.323 * s,
          0,
          0.023 * s,
        );
        blade.scale.set(0.342, 0.015, 0.062);
        blade.rotation.x = 0.13 * s;
      }
      cyl(drone, blur, 0.65, 0.009, x, 0.67, z).castShadow = false;
      box(drone, ivory, 0.087, 0.389, 0.113, x, 0.204, z, 0.032).rotation.z =
        i * 0.12;
      box(drone, dark, 0.117, 0.038, 0.17, x * 1.021, 0.019, z, 0.015);
    }
  const satin = standard("#bcac89", 0.48, 0.51);
  satin.roughnessMap = texture(0.02, 0.55, 0.92, 0.016);
  const marble = new T.MeshPhysicalMaterial({
    map: texture(0.045, 0.018, 0.89, 0.45),
    color: "#95bda9",
    roughness: 0.17,
    clearcoat: 0.58,
  });
  box(seal, satin, 2, 0.078, 2, 0, -0.15, 0, 0.037);
  box(seal, marble, 2.02, 0.32, 2.02, 0, 0.022, 0, 0.077);
  box(seal, satin, 1.59, 0.043, 1.59, 0, 0.181, 0, 0.02);
  const qr = load.load("/Agromax/muhur.png", redraw);
  qr.colorSpace = T.SRGBColorSpace;
  qr.anisotropy = 4;
  const stamp = add(
    seal,
    new T.PlaneGeometry(1.48, 1.48),
    new T.MeshStandardMaterial({
      map: qr,
      color: "#bcaa86",
      bumpMap: qr,
      bumpScale: 0.005,
      roughnessMap: satin.roughnessMap,
      metalness: 0.32,
      roughness: 0.61,
    }),
    0,
    0.204,
    0,
  );
  stamp.rotation.x = -PI / 2;
  const sky = orbit(scene, terrain, plants);
  return {
    land,
    drone,
    seal,
    sky,
    alt,
    rotors,
    blur,
    groundD,
    groundQ,
    backD,
    backQ,
    dispose() {
      env.dispose();
      sky.dispose();
      detail.dispose();
      relief.dispose();
      satin.roughnessMap?.dispose();
      sun.shadow.dispose();
      stone.dispose();
    },
  };
}
