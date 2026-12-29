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
  const tableMap = load.load("/Agromax/travertine-EMIT.webp"),
    tableNormal = load.load("/Agromax/travertine-NORMAL.webp"),
    tableRough = load.load("/Agromax/travertine-ROUGHNESS.webp");
  tableMap.colorSpace = T.SRGBColorSpace;
  for (const tex of [tableMap, tableNormal, tableRough]) tex.anisotropy = 4;
  const table = add(
    scene,
    new T.PlaneGeometry(24, 14),
    new T.MeshStandardMaterial({
      color: "#fffdf9",
      map: tableMap,
      normalMap: tableNormal,
      normalScale: new T.Vector2(0.48, 0.48),
      roughnessMap: tableRough,
      roughness: 0.94,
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
      emissiveMap: plaster,
      emissive: "#fffcf6",
      emissiveIntensity: 0.23,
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
    groundQ = shadow(3.18, 2.95),
    backD = shadow(3.4, 1.7, true),
    backQ = shadow(3.23, 2.75, true);
  const base = shadow(8.7, 7.1);
  base.position.set(-0.32, 0.003, 0.02);
  const land = new T.Group(),
    drone = new T.Group(),
    seal = new T.Group();
  scene.add(land, drone, seal);
  const glass = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    transmission: 0.995,
    ior: 1.52,
    thickness: 1.04,
    roughness: 0.008,
    dispersion: 0.035,
    clearcoat: 1,
    clearcoatRoughness: 0.016,
    envMapIntensity: 1.4,
  });
  // Internal reflections of the opposite bevel and the studio softboxes.
  glass.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 crystal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n crystal=position;",
      );
    shader.fragmentShader =
      "varying vec3 crystal;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
   float h=crystal.y+0.28;
   float d=abs(abs(crystal.x)-abs(crystal.z));
   float flank=crystal.x+crystal.z;
   float oblique=flank+h*.75+vViewPosition.x*.28;
   float strip=.092*exp(-pow(abs(oblique-2.5)*1.35,2.))+.13*exp(-abs(oblique-3.11)*11.)+.09*exp(-abs(oblique+2.18)*3.);
   float band=exp(-abs(h-.045)*85.)+exp(-abs(h-.515)*125.)+.78*exp(-d*30.);
   float line=exp(-abs(h-.068)*85.)+exp(-abs(h-.465)*92.)+.62*exp(-abs(.072-d)*42.);
   outgoingLight*=vec3(.94,.99,1.)*(1.-.54*line-.22*smoothstep(.19,.53,h));
   outgoingLight+=vec3(.92,.98,1.)*(band*.79+strip*(1.-smoothstep(.54,.56,h)));
   #include <opaque_fragment>`,
      );
  };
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
  for (const x of [-1.01, 1.01])
    for (const z of [-0.724, 0.724]) {
      const disc = add(
        drone,
        new T.CircleGeometry(0.65, 44),
        blur,
        x,
        0.671,
        z,
      );
      disc.rotation.x = -PI / 2;
      disc.castShadow = false;
      disc.raycast = () => {};
    }
  const sky = orbit(scene);
  for (const [id, parent] of [
    ["parsel", land],
    ["muhur", seal],
    ["airframe", drone],
    ["satellite", sky.satellite],
  ] as const) {
    loader.load("/Agromax/" + id + ".glb", ({ scene: model }) => {
      if (disposed) return;
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        o.castShadow = o.receiveShadow = true;
        const m = o.material as T.MeshStandardMaterial;
        const name = m.name;
        if (name === "Crystal") {
          o.material = glass;
          o.castShadow = false;
          m.dispose();
        }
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
        if (name === "Earth") m.normalScale.setScalar(0.42);
        if (name === "Champagne" && id === "parsel") {
          o.position.y += 0.035;
          m.color.set("#dfba7a");
          m.roughness = 0.31;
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
        if (o.name.startsWith("Blade")) rotors.push(o);
        if (o.name.startsWith("Wing")) sky.wings.push(o);
        if (name === "Earth" || name.startsWith("Crop")) sky.surface(m);
        if (name.startsWith("Crop") || name === "Root") o.raycast = () => {};
        if (name.startsWith("Crop") && software) o.castShadow = false;
      });
      parent.add(model);
      model.updateMatrixWorld(true);
    });
  }
  return {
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
      tableNormal.dispose();
      tableRough.dispose();
      sun.shadow.dispose();
    },
  };
}
