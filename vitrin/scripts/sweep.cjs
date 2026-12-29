// Isolated 60Hz motion test. Reuse the production mount, altitude and physics;
// stub only the renderer, initial mesh picking and browser event transport.
const fs = require("node:fs"),
  ts = require("typescript"),
  T = require("three"),
  assert = require("node:assert/strict");
const source = fs.readFileSync("app/studio.tsx", "utf8"),
  terrain = fs.readFileSync("app/models.ts", "utf8");
const code =
  terrain
    .slice(
      terrain.indexOf("export const wallZ"),
      terrain.indexOf("export function models"),
    )
    .replaceAll("export ", "") +
  "const software=true,rnd=()=>.5;" + terrain.slice(
    terrain.indexOf("const N = software"),
    terrain.indexOf("surface.computeVertexNormals"),
  ) +
  source
    .slice(
      source.indexOf("type Mode"),
      source.indexOf("export default function Studio"),
    )
    .replace("loaded();", "")
    .replace(
      /function hit\([\s\S]*?function press/,
      "function hit(){return canvas.pick} function press",
    );
let next,
  time = 50,
  handlers = {};
global.window = { addEventListener() {} };
global.devicePixelRatio = 1;
global.requestAnimationFrame = (fn) => {
  next = fn;
  return 1;
};
global.ResizeObserver = class {
  observe() {}
};
global.IntersectionObserver = class {
  constructor(fn) {
    this.fn = fn;
  }
  observe() {
    this.fn([{ isIntersecting: true }]);
  }
};
const renderer = class {
  shadowMap = {};
  getContext() {
    return { getExtension() {} };
  }
  setSize() {}
  setPixelRatio() {}
  render() {}
};
// Supply the same height function in the model bundle.
const init = Function(
  "T",
  "mock",
  ts.transpile(code, { target: ts.ScriptTarget.ES2022 }) +
    ";function models(){const field=new T.Mesh(surface);field.rotation.y=-Math.PI/4;field.updateMatrixWorld();return {...mock(),studioSize(){},terrain:field,alt,ready:{then:fn=>fn()}}};return mount",
)({ ...T, WebGLRenderer: renderer }, () => {
  const shadow = () => new T.Mesh();
  return {
    land: new T.Group(),
    drone: new T.Group(),
    seal: new T.Group(),
    rotors: [],
    blur: {},
    groundD: shadow(),
    backD: shadow(),
    groundQ: shadow(),
    backQ: shadow(),
    sky: {
      satellite: new T.Group(),
      tick() {},
      moving() {
        return false;
      },
      tilt() {
        return 0;
      },
      shake() {},
    },
  };
});
let failure = 0,
  count = 0;
for (const [w, h] of [
  [1440, 900],
  [1280, 720],
  [390, 844],
  [768, 1024],
]) {
  const canvas = {
    clientWidth: w,
    clientHeight: h,
    style: {},
    dataset: { readyMs: "1" },
    parentElement: { style: { setProperty() {} } },
    setPointerCapture() {},
    getBoundingClientRect() {
      return { width: w, height: h, left: 0, top: 0 };
    },
    addEventListener(k, f) {
      handlers[k] = f;
    },
  };
  const api = init(
    canvas,
    (x) => assert(!x),
    () => {},
    () => {},
  );
  function advance(n) {
    for (let i = 0; i < n && next; i++) {
      let f = next;
      next = null;
      f((time += 1000 / 60));
    }
  }
  advance(4);
  for (const pick of ["drone", "qr"]) {
    let scans = 0,
      wall = 0,
      success = 0;
    for (const x of [
      0.05, 0.15, 0.24, 0.3, 0.4, 0.45, 0.49, 0.5, 0.51, 0.58, 0.67, 0.8, 0.95,
    ])
      for (const y of [
        0.1, 0.3, 0.46, 0.54, 0.57, 0.61, 0.65, 0.69, 0.727, 0.74, 0.8, 0.91,
      ]) {
        canvas.pick = pick;
        function act(type, x, y) {
          handlers[type]({
            type,
            pointerId: 1,
            clientX: x * w,
            clientY: y * h,
            isPrimary: true,
            button: 0,
          });
        }
        act("pointerdown", pick === "qr" ? 0.824 : 0.174, 0.712);
        act("pointermove", x, y);
        advance(65);
        act("pointerup", x, y);
        advance(1);
        let d = canvas.dataset,
          docked = d.drone === "wall_lean" || d.seal === "wall";
        const scanning = d.drone === "scan";
        if (scanning) {
          scans++;
          assert(Math.abs(x - 0.5) < 0.215 && y > 0.43 && y < 0.81);
        }
        if (pick === "drone" && !docked && !scanning)
          assert.equal(d.drone, "returning");
        advance(420);
        assert.equal(d.analyzing,String(scanning));
        count++;
        if (docked) wall++;
        if (
          Math.abs(+d.groundGap) > 0.002 ||
          (!docked &&
            !scanning &&
            (d.seal !== "rest" || d.drone !== "rest" || +d.x !== -5.23))
        ) {
          failure++;
          if (failure < 5) console.log("FAIL", w, pick, x, y, d);
        } else success++;
        api.action("reset");
        advance(300);
      }
    console.log(w, pick, { wall, scans, success });
  }
}
console.log({ count, failure });
assert(!failure);
