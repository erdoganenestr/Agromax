import * as T from "three";

export function orbit(scene: T.Scene) {
  const satellite = new T.Group(),
    wings: T.Object3D[] = [];
  scene.add(satellite);
  const lens = new T.Object3D();
  lens.position.y = -0.515;
  satellite.add(lens);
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
  function surface(mat: T.Material) {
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
    emitter.value.x += 0.27;
    emitter.value.y += 0.29;
    emitter.value.z += 0.23;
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
    wings,
    surface,
  };
}
