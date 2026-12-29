import * as T from "three";

export function orbit(
  scene: T.Scene,
  terrain: T.Mesh,
  plants: T.InstancedMesh,
) {
  const satellite = new T.Group(),
    wings: T.Group[] = [];
  scene.add(satellite);
  const metal = (color: string, metalness = 0.78, roughness = 0.29) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      envMapIntensity: 2,
    });
  const silver = metal("#cacdd1"),
    titanium = metal("#474948"),
    gold = metal("#edb24c", 0.75, 0.36);
  const noise = new Uint8Array(64 * 64);
  for (let i = 0; i < noise.length; i++)
    noise[i] = 128 + 100 * Math.sin(i * 1.39 + Math.cos(i * 0.68) * 3);
  gold.bumpMap = new T.DataTexture(noise, 64, 64, T.RedFormat);
  gold.bumpMap.needsUpdate = true;
  gold.bumpMap.magFilter = T.LinearFilter;
  gold.bumpScale = 0.027;
  const creases = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < noise.length; i++)
    creases.set(
      [
        128 + (noise[i] - noise[(i + 1) % 4096]) * 0.37,
        128 + (noise[i] - noise[(i + 64) % 4096]) * 0.37,
        240,
        255,
      ],
      4 * i,
    );
  gold.normalMap = new T.DataTexture(creases, 64, 64);
  gold.normalMap.needsUpdate = true;
  gold.normalMap.magFilter = T.LinearFilter;
  gold.roughnessMap = gold.normalMap;
  function part(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new T.Mesh(geo, m);
    parent.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
  }
  const drum = (r: number, h: number, y: number, m: T.Material, n = 32) =>
    part(satellite, new T.CylinderGeometry(r, r, h, n), m, 0, y);
  // Faceted foil with a tightly folded seam at each corner.
  drum(0.315, 0.47, 0, gold, 6);
  for (let face = 0; face < 6; face++) {
    const p = new T.PlaneGeometry(0.32, 0.47, 18, 26),
      a = p.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setZ(
        i,
        0.005 +
          0.009 * Math.sin(i * 11) * Math.cos(i * 0.27) +
          0.004 * Math.sin(i * 0.67),
      );
    p.computeVertexNormals();
    const theta = ((face + 0.5) * Math.PI) / 3;
    part(
      satellite,
      p,
      gold,
      0.279 * Math.sin(theta),
      0,
      0.279 * Math.cos(theta),
    ).rotation.y = theta;
    part(
      satellite,
      new T.CylinderGeometry(0.01, 0.01, 0.5, 6),
      silver,
      0.318 * Math.sin(theta + Math.PI / 6),
      0,
      0.318 * Math.cos(theta + Math.PI / 6),
    );
  }
  for (const y of [-0.244, 0.244]) drum(0.33, 0.032, y, silver, 6);
  drum(0.15, 0.045, 0.28, titanium);
  drum(0.09, 0.06, 0.325, silver);
  drum(0.205, 0.085, -0.296, titanium);
  const tube = drum(0.173, 0.135, -0.38, silver);
  const shutter = drum(0.18, 0.065, -0.46, titanium);
  const lens = drum(
    0.14,
    0.024,
    -0.503,
    new T.MeshPhysicalMaterial({
      color: "#09325b",
      clearcoat: 1,
      roughness: 0.08,
      metalness: 0.4,
    }),
  );
  const optic = new T.Group();
  satellite.add(optic);
  optic.position.y = -0.306;
  for (const part of [lens, tube, shutter]) {
    optic.add(part);
    part.position.y += 0.306;
  }
  const down = new T.Vector3(0, -1, 0),
    aim = new T.Vector3();
  const light = part(
    satellite,
    new T.SphereGeometry(0.023, 12, 8),
    new T.MeshBasicMaterial({ color: "#86ffd4" }),
    0.09,
    0.18,
    0.297,
  );
  const atlas = document.createElement("canvas");
  atlas.width = 768;
  atlas.height = 384;
  const ctx = atlas.getContext("2d")!;
  ctx.fillStyle = "#8296ab";
  ctx.fillRect(0, 0, 768, 384);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 6; j++) {
      ctx.fillStyle = ["#10264b", "#163261", "#163660", "#0d2341"][
        (i * j + i + j) % 4
      ];
      ctx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
      ctx.fillStyle = "#9babcc52";
      for (let k = 1; k < 8; k++)
        ctx.fillRect(i * 64 + 3, j * 64 + k * 8, 58, 1.5);
    }
  const cells = new T.CanvasTexture(atlas);
  cells.colorSpace = T.SRGBColorSpace;
  const panel = new T.MeshPhysicalMaterial({
    metalness: 0.31,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5,
  });
  panel.map = cells;
  for (const s of [-1, 1]) {
    const wing = new T.Group();
    satellite.add(wing);
    wings.push(wing);
    wing.position.x = s * 0.3;
    for (const a of [-1, 1]) {
      part(
        wing,
        new T.BoxGeometry(0.24, 0.018, 0.035),
        silver,
        s * 0.094,
        a * 0.072,
      );
      part(
        wing,
        new T.BoxGeometry(0.26, 0.014, 0.025),
        titanium,
        s * 0.092,
      ).rotation.z = a * 0.58;
    }
    part(wing, new T.BoxGeometry(0.085, 0.2, 0.075), titanium, s * 0.039);
    part(wing, new T.BoxGeometry(0.99, 0.51, 0.039), silver, s * 0.68);
    part(wing, new T.PlaneGeometry(0.96, 0.48), panel, s * 0.68, 0, 0.021);
    for (const t of [-1, 1])
      part(
        wing,
        new T.BoxGeometry(0.012, 0.49, 0.01),
        silver,
        s * 0.68 + t * 0.16,
        0,
        0.025,
      );
  }
  const power = { value: 0 },
    clock = { value: 0 },
    origin = { value: new T.Vector3() };
  const beam = new T.Mesh(
    new T.CylinderGeometry(1, 1, 1, 80, 1, true),
    new T.ShaderMaterial({
      uniforms: { power, clock, origin },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
 uniform vec3 origin;
 varying float along; varying vec3 normalV, eye;
 void main(){
 along=1.-uv.y;
 vec3 axis=vec3(0.,1.01,0.)-origin;
 vec3 radial=vec3(position.x,0.,position.z);
 vec3 pt=origin+axis*along+radial*mix(.055,2.08,along);
 normalV=normalize(cross(vec3(radial.z,0.,-radial.x),axis+radial*2.025));
 eye=cameraPosition-pt;
 gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
 }`,
      fragmentShader: `
 varying float along; varying vec3 normalV,eye;uniform float power,clock;
 void main(){
 float rim=pow(1.-abs(dot(normalize(normalV),normalize(eye))),3.);
 float wave=abs(fract(along*3.2-clock*.84)-.5);
 float ring=exp(-wave*wave*2600.)+.26*exp(-wave*wave*120.);
 float fade=smoothstep(0.,.045,along)*(1.-smoothstep(.83,1.,along));
 vec3 tint=mix(vec3(.055,.76,.97),vec3(.04,.94,.5),smoothstep(.1,.82,along));
 gl_FragColor=vec4(mix(tint,vec3(.8,1.,.95),ring*.52),power*fade*(.12+.38*rim+.48*ring)*(.85-.28*along));
 }`,
    }),
  );
  const core = beam.clone();
  core.material = beam.material.clone();
  core.material.uniforms = beam.material.uniforms;
  core.material.vertexShader = beam.material.vertexShader
    .replace("2.08", "1.18")
    .replace("2.025", "1.125");
  core.material.fragmentShader = beam.material.fragmentShader.replace(
    "power*fade",
    "power*.38*fade",
  );
  core.frustumCulled = false;
  beam.add(core);
  beam.frustumCulled = false;
  scene.add(beam);
  const sweep = { value: 0 },
    emitter = { value: new T.Vector3() };
  const fan = new T.Mesh(
    new T.PlaneGeometry(1, 1, 1, 1),
    new T.ShaderMaterial({
      uniforms: { clock, sweep, emitter },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float clock; uniform vec3 emitter;varying vec2 v;
    void main(){v=uv;float a=clock*1.28;vec3 end=vec3(cos(a),0.,sin(a))*(uv.x-.5)*4.8+vec3(0.,.88,0.);
    gl_Position=projectionMatrix*viewMatrix*vec4(mix(end,emitter,uv.y),1.);}`,
      fragmentShader: `uniform float sweep;varying vec2 v;
    void main(){float f=sin(v.x*3.14159)*smoothstep(0.,.32,v.y)*(1.-smoothstep(.85,1.,v.y));
    gl_FragColor=vec4(.04,.8,.67,sweep*f*.42);}`,
    }),
  );
  fan.frustumCulled = false;
  scene.add(fan);
  for (const mesh of [terrain, plants]) {
    const mat = mesh.material as T.Material;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { clock, power, sweep });
      shader.vertexShader =
        "varying vec3 field;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
 vec4 fieldPos=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 fieldPos=instanceMatrix*fieldPos;
 #endif
 field=(modelMatrix*fieldPos).xyz;
 #include <project_vertex>`,
        );
      shader.fragmentShader =
        "uniform float clock,power,sweep; varying vec3 field;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 float dist=length(field.xz);
 float a=clock*1.28;float line=dot(field.xz,vec2(-sin(a),cos(a)));
 outgoingLight+=sweep*(1.-smoothstep(1.65,2.39,dist))*vec3(.04,1.,.58)*(.12+.38*exp(-line*line*24.)+1.35*exp(-line*line*1150.));
 float pulse=abs(fract(dist*.36-clock*.42)-.5);
 float row=abs(fract(field.y*7.-clock*.49)-.5);
 outgoingLight+=power*(1.-smoothstep(1.75,2.42,dist))*vec3(.018,.83,.36)*(.19+.84*exp(-pulse*pulse*940.)+.24*exp(-row*row*180.));
 #include <opaque_fragment>`,
        );
    };
  }
  let tilt = 0,
    speed = 0,
    target = 0;
  function tick(
    dt: number,
    active: boolean,
    scanning: boolean,
    drone: T.Vector3,
  ) {
    sweep.value += ((scanning ? 1 : 0) - sweep.value) * (1 - Math.exp(-7 * dt));
    fan.visible = sweep.value > 0.002;
    emitter.value.copy(drone);
    emitter.value.y += 0.17;
    emitter.value.z += 0.42;
    speed += ((target - tilt) * 118 - speed * 8.7) * dt;
    tilt += speed * dt;
    satellite.rotation.set(-0.17 + tilt * 0.46, 0.13, -0.135 + tilt);
    wings.forEach(
      (w, i) =>
        (w.rotation.z =
          (i ? 1 : -1) *
          Math.sin(clock.value * 37) *
          Math.min(0.12, Math.abs(speed) * 0.045)),
    );
    clock.value += dt;
    power.value += ((active ? 1 : 0) - power.value) * (1 - Math.exp(-8 * dt));
    beam.visible = power.value > 0.003;
    light.scale.setScalar(1 + power.value * 0.65);
    satellite.worldToLocal(aim.set(0, 1.01, 0));
    optic.quaternion.setFromUnitVectors(
      down,
      aim.sub(optic.position).normalize(),
    );
    lens.getWorldPosition(origin.value);
  }
  return {
    satellite,
    tick,
    shake: (v: number) => {
      target = T.MathUtils.clamp(v, -0.37, 0.37);
    },
    moving: () =>
      beam.visible || fan.visible || Math.abs(tilt) + Math.abs(speed) > 0.0005,
    tilt: () => tilt,
    dispose() {
      gold.bumpMap?.dispose();
      gold.normalMap?.dispose();
    },
  };
}
