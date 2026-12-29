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
  const rim = standard("#777575", 0.69, 0.31);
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
    add(hub, new T.CylinderGeometry(0.027, 0.03, 0.017, 18), rim, 0, 0.035);
    for (const dir of [0, PI])
      add(hub, foil, carbon, 0, 0.013).rotation.y = dir;
    const disc = add(hub, new T.CircleGeometry(0.646, 48), blur, 0, 0.009);
    disc.rotation.x = -PI / 2;
    disc.castShadow = false;
    disc.raycast = () => {};
  }
  const sky = orbit(scene);
  // Image-space relief. Unproject each texel row along the camera ray
  // onto the front facets, then over the ridge to the far side.
  const terrain = load.load("/Agromax/steppe.webp");
  terrain.colorSpace = T.SRGBColorSpace;
  terrain.anisotropy = 4;
  const surface = new T.MeshBasicMaterial({
    map: terrain,
    alphaTest: 0.46,
    toneMapped: false,
    side: T.DoubleSide,
  });
  sky.surface(surface);
  const relief = new T.PlaneGeometry(1, 1, 150, 100);
  const { position, uv } = relief.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = (uv.getX(i) - 0.5) * 6.6;
    const t = 1 - uv.getY(i);
    const edge = 3.3 - Math.abs(x);
    const front = 0.45 + (0.55 * edge) / 3.3;
    const rise = 3.28 * (front - t);
    const z = edge - Math.max(0, rise - 0.52) * 2.28;
    const y =
      (3.28 * (1 - t) - 3.3 * Math.sin(0.386) + z * Math.sin(0.386)) /
      Math.cos(0.386);
    position.setXYZ(i, x, y, z);
  }
  relief.computeVertexNormals();
  const farm = add(land, relief, surface);
  farm.rotation.y = PI / 4;
  farm.customDepthMaterial = new T.MeshDepthMaterial({
    map: terrain,
    alphaTest: 0.46,
    depthPacking: T.RGBADepthPacking,
  });
  // The relief is a limited-angle diorama. Ignore transparent corners on touch.
  const cast = farm.raycast.bind(farm);
  farm.raycast = (ray, hits) => {
    const found: T.Intersection[] = [];
    cast(ray, found);
    for (const hit of found) {
      if (!hit.uv) continue;
      const x = Math.abs(hit.uv.x - 0.5) * 2;
      if (hit.uv.y > 0.55 * x && hit.uv.y < 1 - 0.33 * x) hits.push(hit);
    }
  };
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
      farm.customDepthMaterial?.dispose();
      sun.shadow.dispose();
    },
  };
}
