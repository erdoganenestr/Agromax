import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import * as T from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { HDRLoader as RGBELoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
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
  const manager = new T.LoadingManager();
  const load = new T.TextureLoader(manager);
  const decoder = new DRACOLoader()
    .setDecoderPath("/Agromax/draco/")
    .setWorkerLimit(2);
  const loader = new GLTFLoader(manager).setDRACOLoader(decoder);
  const ready = new Promise<void>((resolve, reject) => {
    manager.onLoad = () => resolve();
    manager.onError = (url) => reject(new Error(url));
  });
  let env: T.WebGLRenderTarget | undefined,
    disposed = false;
  new RGBELoader(manager).load("/Agromax/studio.hdr", (hdr) => {
    if (disposed) {
      hdr.dispose();
      return;
    }
    const pm = new T.PMREMGenerator(r);
    env = pm.fromEquirectangular(hdr);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.72;
    scene.environmentRotation.y = 0.68;
    hdr.dispose();
    pm.dispose();
    redraw();
  });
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
  const ivory = standard("#fcfaf1", 0.12, 0.32);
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
  // Keep the photographed plaster joint registered to the actual collision planes.
  const light = load.load("/Agromax/daylight.webp");
  light.colorSpace = T.SRGBColorSpace;
  const plate = new T.MeshBasicMaterial({ map: light, toneMapped: false });
  const shade = new T.ShadowMaterial({
    opacity: 0.36,
    color: "#362414",
    depthWrite: false,
  });
  function panel() {
    const geometry = new T.PlaneGeometry();
    const plane = add(scene, geometry, plate);
    plane.castShadow = false;
    const catcher = add(scene, geometry, shade);
    catcher.castShadow = false;
    catcher.renderOrder = -2;
    return (
      width: number,
      length: number,
      y: number,
      z: number,
      vertical: boolean,
      u: number,
      v0: number,
      v1: number,
    ) => {
      for (const m of [plane, catcher]) {
        m.rotation.x = vertical ? 0 : -PI / 2;
        m.position.set(0, y, z);
        m.scale.set(width, length, 1);
      }
      const uv = geometry.attributes.uv;
      for (let i = 0; i < 4; i++) uv.setXY(i, i % 2 ? 1 : u, i < 2 ? v1 : v0);
      uv.needsUpdate = true;
    };
  }
  const wall = panel(),
    table = panel();
  function studioSize(
    w: number,
    h: number,
    center: number,
    sin: number,
    cos: number,
  ) {
    const top = (h * center + wallZ * sin) / cos;
    const depth = (h * (1 - center)) / sin - wallZ;
    const crop = Math.max(0, 0.64 - (w / h) * 0.5);
    wall(w, top, top / 2, wallZ, true, crop, 0.443, 1);
    table(w, depth, 0, wallZ + depth / 2, false, crop, 0, 0.443);
  }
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
    groundQ = shadow(3.18, 2.95),
    backD = shadow(3.4, 1.7, true),
    backQ = shadow(3.23, 2.75, true);
  const base = shadow(8.7, 7.1);
  base.position.set(-0.32, 0.003, 0.02);
  const land = new T.Group(),
    drone = new T.Group(),
    seal = new T.Group();
  scene.add(land, drone, seal);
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
  const brass = standard("#dbaa60", 0.74, 0.3);
  // Preserve the original planting sequence after removing the procedural wall.
  let seed = 1753;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 7 * (4 + 20 * 3); i++) rnd();
  const glass = new T.MeshPhysicalMaterial({
    color: "#f0fcff",
    transmission: 0.94,
    thickness: 1.25,
    ior: 1.52,
    dispersion: 0.13,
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
  const N = software ? 162 : 256,
    positions = [],
    colors = [],
    index = [];
  function hill(x: number, z: number) {
    return (
      Math.exp(
        -(
          (x - 0.66 + 0.21 * Math.cos(2 * z)) ** 2 * 0.68 +
          (z + 0.72) ** 2 * 0.58
        ),
      ) *
        0.9 +
      0.16 * Math.exp(-((x + 1.52) ** 2 + (z - 0.74) ** 2)) +
      0.045 * Math.sin(2 * x + z) * Math.cos(1.4 * z) +
      0.08
    );
  }
  function alt(x: number, z: number) {
    const v =
      hill(x, z) * Math.min(1, (2.17 - Math.max(Math.abs(x), Math.abs(z))) * 6);
    const t = Math.max(0, v * 8);
    return (
      0.951 +
      0.104 * (Math.floor(t) + T.MathUtils.smoothstep(t % 1, 0.44, 0.976)) +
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
  // Crossed, tapered sprays of grain and olive leaves instead of spherical foliage.
  const blades = new T.BufferGeometry(),
    leaf: number[] = [];
  for (let j = 0; j < 6; j++) {
    const a = j * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a),
      t = 0.27 + 0.58 * rnd();
    leaf.push(
      -dz * 0.46,
      -0.44,
      dx * 0.46,
      dz * 0.46,
      -0.44,
      -dx * 0.46,
      dx * t,
      0.75 + rnd() * 0.75,
      dz * t,
    );
  }
  blades.setAttribute("position", new T.Float32BufferAttribute(leaf, 3));
  blades.computeVertexNormals();
  const plants = new T.InstancedMesh(blades, standard("#ffffff"), 15600);
  if (software)
    plants.material = new T.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 1,
      envMapIntensity: 0,
    });
  plants.material.side = T.DoubleSide;
  plants.material.roughness = 0.83;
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
  for (let a = 0; a < 31; a++) {
    const pts = [];
    for (let b = 0; b < 144; b++) {
      const x = -2.09 + b * 0.0292,
        z =
          -1.97 +
          a * 0.131 +
          0.128 * Math.sin(2.1 * x + a * 0.15) +
          0.073 * Math.sin(x * 3.4 - a * 0.12);
      const y = alt(x, z);
      if (a % 6 === 0) pts.push(new T.Vector3(x, y + 0.059, z));
      else if (a !== 13)
        for (let k = 0; k < 3; k++)
          foliage(
            x + rnd() * 0.024,
            y + 0.019,
            z + (rnd() - 0.5) * 0.052,
            0.032 + rnd() * 0.021,
            0.035 + rnd() * 0.044,
            a % 11 < 3 ? "#c8aa57" : a % 3 ? "#597232" : "#809345",
          );
    }
    if (pts.length)
      add(
        land,
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 140, 0.012, 6, false),
        brass,
      );
  }
  for (let a = 0; a < 14; a++) {
    const x = a % 2 ? -1.92 + rnd() * 0.34 : 1.61 + rnd() * 0.38,
      z = rnd() * 3.8 - 1.9,
      y = alt(x, z);
    cyl(land, standard("#59432c"), 0.014, 0.22, x, y + 0.105, z);
    for (let j = 0; j < 92; j++)
      foliage(
        x + (rnd() - 0.5) * 0.24,
        y + 0.19 + rnd() * 0.16,
        z + (rnd() - 0.5) * 0.23,
        0.019 + rnd() * 0.036,
        0.026 + rnd() * 0.037,
        j % 3 ? "#48552b" : "#95a16b",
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
  const profile = [
    [0, 0],
    [1.307, 0],
    [1.325, 0.006],
    [1.33, 0.016],
    [1.33, 0.052],
    [1.319, 0.063],
    [1.303, 0.068],
    [0, 0.068],
  ].map(([x, y]) => new T.Vector2(x, y));
  add(
    scene,
    new T.LatheGeometry(profile, 112),
    acrylic,
    pad.x,
    0.001,
    pad.z,
  ).castShadow = false;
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
  const rotors: T.Object3D[] = [],
    blur = new T.MeshBasicMaterial({
      color: "#3b3835",
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
  // Reconstruct the camera-facing hull in depth, with independent rotor
  // assemblies. Coordinates in the 600 x 300 calibration frame.
  const photo = load.load("/Agromax/optics.webp");
  photo.colorSpace = T.SRGBColorSpace;
  const hull = new T.PlaneGeometry(1, 1, 84, 42);
  const scale = 2.78 / 600;
  function hullPoint(x: number, y: number) {
    const z =
      (y - 155) * 0.005 -
      (x - 300) * 0.00084 +
      0.14 +
      0.27 * Math.exp(-(((x - 342) / 64) ** 2 + ((y - 186) / 49) ** 2));
    return new T.Vector3(
      (x - 300) * scale,
      ((294 - y) * scale - 0.372 + z * Math.sin(0.386)) / Math.cos(0.386),
      z,
    );
  }
  const vertices = hull.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const point = hullPoint(
      600 * hull.attributes.uv.getX(i),
      300 * (1 - hull.attributes.uv.getY(i)),
    );
    vertices.setXYZ(i, point.x, point.y, point.z);
  }
  hull.computeVertexNormals();
  const body = add(
    drone,
    hull,
    new T.MeshBasicMaterial({
      map: photo,
      alphaTest: 0.45,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  body.customDepthMaterial = new T.MeshDepthMaterial({
    map: photo,
    alphaTest: 0.45,
    depthPacking: T.RGBADepthPacking,
  });
  const bodyCast = body.raycast.bind(body);
  body.raycast = (ray, hits) => {
    const found: T.Intersection[] = [];
    bodyCast(ray, found);
    for (const hit of found) {
      if (!hit.uv) continue;
      const { x, y } = hit.uv;
      if (
        y > 0.5 ||
        (x > 0.28 && x < 0.7 && y > 0.2) ||
        Math.abs(x - 0.17) < 0.06 ||
        Math.abs(x - 0.92) < 0.06
      )
        hits.push(hit);
    }
  };
  const carbon = standard("#292a2b", 0.32, 0.42);
  const hubRim = standard("#777575", 0.69, 0.31);
  const bladeProfile = new T.Shape();
  bladeProfile.moveTo(0.02, -0.016);
  bladeProfile.bezierCurveTo(0.23, -0.094, 0.49, -0.05, 0.645, 0.014);
  bladeProfile.quadraticCurveTo(0.65, 0.036, 0.59, 0.041);
  bladeProfile.lineTo(0.065, 0.03);
  bladeProfile.closePath();
  const foil = new T.ExtrudeGeometry(bladeProfile, {
    depth: 0.009,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  });
  foil.rotateX(-PI / 2);
  for (const [x, y, angle] of [
    [35, 57, -0.6],
    [429, 9, 0.45],
    [101, 145, 0.64],
    [567, 96, -0.88],
  ]) {
    const hub = new T.Group();
    hub.position.copy(hullPoint(x, y));
    drone.add(hub);
    hub.rotation.y = angle;
    rotors.push(hub);
    add(hub, new T.CylinderGeometry(0.041, 0.064, 0.046, 24), carbon, 0, 0.008);
    add(hub, new T.CylinderGeometry(0.027, 0.03, 0.017, 18), hubRim, 0, 0.035);
    for (const dir of [0, PI])
      add(hub, foil, carbon, 0, 0.013).rotation.y = dir;
    const disc = add(hub, new T.CircleGeometry(0.646, 48), blur, 0, 0.009);
    disc.rotation.x = -PI / 2;
    disc.castShadow = false;
    disc.raycast = () => {};
  }
  const sky = orbit(scene);
  sky.surface(terrain.material);
  sky.surface(plants.material);
  plants.raycast = () => {};
  for (const [id, parent] of [
    ["muhur", seal],

    ["satellite", sky.satellite],
  ] as const) {
    loader.load("/Agromax/" + id + ".glb", ({ scene: model }) => {
      if (disposed) return;
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        const m = o.material as T.MeshStandardMaterial;
        const name = m.name;
        if (
          name === "Lens" ||
          name === "Verde" ||
          name === "Sapphire" ||
          name === "InGaP"
        ) {
          const p = new T.MeshPhysicalMaterial();
          T.MeshStandardMaterial.prototype.copy.call(p, m);
          p.clearcoat = 1;
          p.clearcoatRoughness = 0.07;
          p.envMapIntensity = name === "Lens" ? 2.7 : 1.3;
          o.material = p;
        }
        if (name === "Code") {
          if (m.map) m.map.anisotropy = 8;
          m.color.set("#c3aa79");
          m.bumpMap = m.map;
          m.bumpScale = 0.009;
          m.metalness = 0.49;
          m.roughness = 0.42;
        }
        if (name === "MLI") {
          m.normalScale.setScalar(0.86);
          m.envMapIntensity = 1.45;
        }
        if (name === "Champagne") {
          m.envMapIntensity = 1.64;
        }

        if (o.name.startsWith("Wing")) sky.wings.push(o);
      });
      parent.add(model);
      model.updateMatrixWorld(true);
    });
  }
  return {
    terrain,
    studioSize,
    ready,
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
      disposed = true;
      env?.dispose();
      decoder.dispose();
      body.customDepthMaterial?.dispose();
      stone.dispose();
      sun.shadow.dispose();
    },
  };
}
