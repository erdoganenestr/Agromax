"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useState, useEffect, useRef, useMemo } from "react";
import * as T from "three";

function terrain(mode: number, wave: boolean) {
  const pos: number[] = [],
    rgb: number[] = [];
  const { sin, cos, PI } = Math;
  const n = wave ? 130 : 135;
  for (let i = 0; i < n; i++) {
    const a = (i / n - 0.5) * PI,
      count = wave ? 300 : Math.floor(n * 2 * cos(a));
    for (let j = 0; j < count; j++) {
      let b = (j / count) * 2 * PI + mode * 1.8,
        x = cos(a) * sin(b),
        y = sin(a),
        z = cos(a) * cos(b);
      const h =
        sin(5 * x + 3 * y + sin(5 * z) + mode) +
        0.65 * cos(7 * y - 4 * z + 2 * sin(4 * x)) +
        0.43 * sin(12 * z + 8 * x + sin(y * 13)) +
        0.18 * cos(23 * y + 13 * x + 8 * z) +
        0.07 * sin(x * 50 + y * 40);
      const r =
        0.922 + 0.013 * Math.round(h * 4) + 0.004 * sin(j * 53 + i * 331);
      let t = Math.min(
        1,
        Math.max(
          0,
          0.5 +
            h * 0.24 +
            0.2 * y -
            0.11 * x +
            0.07 * sin(25 * h) +
            0.08 * cos(j * 145 + i * 74),
        ),
      );
      if (wave) {
        x = (j / count) * 5 - 2.5;
        z = (i / n) * 3 - 1.5;
        y = 0.23 * sin(3 * x + z * 3) + 0.14 * cos(x * 4 - z * 2);
        pos.push(x, y, z);
        t = 0.6 + y;
      } else pos.push(x * r, y * r, z * r);
      rgb.push(
        0.014 + 0.93 * t ** 3,
        0.066 + 0.934 * t ** 1.36,
        0.06 + 0.84 * t ** 1.55,
      );
    }
  }
  return { p: new Float32Array(pos), c: new Float32Array(rgb) };
}
let supported: boolean | undefined;
function supportsGPU() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return (supported ??= !!document
    .createElement("canvas")
    .getContext("webgl2"));
}
type Data = ReturnType<typeof terrain>;
function Cloud({ data, wave }: { data: Data; wave: boolean }) {
  const ref = useRef<T.Points>(null!);
  const initial = useMemo(() => ({ time: { value: 0 }, s: { value: 1 } }), []);
  useFrame(({ pointer, gl, size }, dt) => {
    const p = ref.current,
      uniforms = (p.material as T.ShaderMaterial).uniforms;
    uniforms.time.value += Math.min(dt, 0.06);
    uniforms.s.value =
      gl.getDrawingBufferSize(new T.Vector2()).y * (wave ? 0.003 : 0.007);
    const scroll =
      gl.domElement.getBoundingClientRect().top / window.innerHeight;
    p.rotation.y +=
      ((wave ? 0 : uniforms.time.value * 0.105 + scroll * 0.64) +
        pointer.x * 0.48 -
        p.rotation.y) *
      0.075;
    p.rotation.x +=
      ((wave ? 0.52 : 0.18) - pointer.y * 0.32 - p.rotation.x) * 0.08;
    p.rotation.z = wave ? 0 : 0.28;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.p, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.c, 3]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={initial}
        vertexColors
        vertexShader={`
 uniform float time,s; varying vec3 ink;
 void main(){vec3 p=position; ${wave ? "p.y+=.18*sin(time+p.x*2.+p.z*3.);" : ""}
 vec4 v=modelViewMatrix*vec4(p,1.);
 ink=color*clamp(1.03+(v.z+4.)*.22,.38,1.23);
 gl_Position=projectionMatrix*v;gl_PointSize=max(1.,s*4./-v.z);}`}
        fragmentShader={`varying vec3 ink;void main(){vec2 uv=gl_PointCoord;gl_FragColor=vec4(ink*(.76+.24*step(.35,uv.x)+.10*step(uv.y,.22)),1.);}`}
      />
    </points>
  );
}
export default function Globe({ mode = 0, wave = false }) {
  const root = useRef<HTMLDivElement>(null),
    fallback = useRef<HTMLCanvasElement>(null);
  const [live, set] = useState(false),
    [gpu, enable] = useState(false),
    [ready, show] = useState(false);
  const data = useMemo(() => terrain(mode, wave), [mode, wave]);
  useEffect(() => {
    const el = root.current!,
      c = fallback.current!.getContext("2d")!;
    c.clearRect(0, 0, 800, 800);
    const { p, rgb } = { p: data.p, rgb: data.c };
    for (let i = 0; i < p.length; i += 3) {
      if (!wave && p[i + 2] < 0) continue;
      c.fillStyle =
        "rgb(" +
        [0, 1, 2].map((j) => Math.floor(rgb[i + j] * 255)).join(",") +
        ")";
      c.fillRect(
        400 + p[i] * 320,
        400 - p[i + 1] * 320 + (wave ? p[i + 2] * 120 : 0),
        wave ? 3 : 10,
        wave ? 3 : 10,
      );
    }
    const ob = new IntersectionObserver(([e]) => {
      set(e.isIntersecting);
      if (e.isIntersecting && supportsGPU()) enable(true);
    });
    ob.observe(el);
    return () => ob.disconnect();
  }, [data, wave]);
  return (
    <div ref={root} className="globe" aria-hidden>
      <canvas
        ref={fallback}
        width="800"
        height="800"
        style={{ opacity: ready ? 0 : 1 }}
      />
      {gpu && (
        <Canvas
          dpr={[1, 1.6]}
          frameloop={live ? "always" : "never"}
          gl={{ antialias: false, alpha: true }}
          camera={{ position: [0, 0, 4], fov: 35 }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", () => {
              show(false);
              enable(false);
            });
            requestAnimationFrame(() => show(true));
          }}
        >
          <Cloud wave={wave} data={data} />
        </Canvas>
      )}
    </div>
  );
}
