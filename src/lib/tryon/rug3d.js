/**
 * 3D rug on the visitor's floor (PLACE AT: src/lib/tryon/rug3d.js – NEW FILE).
 *
 * The live camera picture is a <video> under a transparent WebGL canvas. This file draws the product's .glb on an
 * invisible floor in that canvas, and lets the visitor move / resize / turn / tilt it. Free: only Three.js (MIT), no
 * account, no API key, no server. Loaded on demand (dynamic import), so nobody downloads it until they press "Try it on".
 *
 * How the picture is faked (honestly "approximate", like the rest of the try-on):
 *   - a virtual camera sits CAMERA_HEIGHT metres above the floor and looks down at an angle (the "Tilt" slider);
 *   - the rug lies on the floor plane y = 0. Dragging it casts a ray from the finger onto that plane, so it follows the
 *     finger exactly and gets smaller towards the horizon, like a real rug would;
 *   - the model's units are METRES (glTF standard), so 100 % size = the real size of the rug you modelled.
 *
 * The file may come out of Blender (Y-up, flat on XZ) or trimesh / CAD (Z-up, flat on XY): the thinnest axis of the model
 * is taken as "up", so both lie flat without any setting.
 */
import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  HemisphereLight,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  MathUtils,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const CAMERA_HEIGHT = 1.4; // m: a phone held at chest height
const MAX_DISTANCE = 12; // m: the rug cannot be dragged further than this (towards the horizon it would be a dot)
const MIN_DISTANCE = 0.35; // m: nor closer than this to the feet of the visitor
const START_NDC = new Vector2(0, -0.15); // where the rug first lands on screen (centre, a little low)

/** Soft contact shadow: a blurred dark rectangle, drawn once. */
function shadowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.shadowColor = "rgba(0,0,0,1)";
  g.shadowBlur = 14;
  g.fillStyle = "rgba(0,0,0,1)";
  g.fillRect(24, 24, 80, 80);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/**
 * @param {HTMLCanvasElement} canvas  transparent canvas laid over the camera picture
 * @param {string} url                the .glb (same-origin: /models/… or /sanity-models/…)
 * @returns {Promise<{ setView, moveBy, resize, dimensions, dispose }>}
 */
export async function createRug3D(canvas, url) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.75;
  scene.add(new HemisphereLight(0xffffff, 0x8a7a6a, 0.55));
  const sun = new DirectionalLight(0xffffff, 0.8);
  sun.position.set(1.5, 4, 1);
  scene.add(sun);

  const camera = new PerspectiveCamera(60, 1, 0.05, 60);
  camera.position.set(0, CAMERA_HEIGHT, 0);
  camera.rotation.order = "YXZ";

  /* ---- the model ---- */
  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(url);
  } catch (e) {
    renderer.dispose();
    envTarget.dispose();
    pmrem.dispose();
    throw e;
  }
  const model = gltf.scene;
  // 1 · lie flat: the thinnest side is the thickness
  let box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const lay = new Group(); // takes the orientation, so `model` itself stays untouched
  lay.add(model);
  if (size.z <= size.x && size.z <= size.y)
    lay.rotation.x = -Math.PI / 2; // Z-up file (trimesh, CAD): Z → Y
  else if (size.x < size.y && size.x < size.z) lay.rotation.z = Math.PI / 2; // thin along X: X → Y
  lay.updateMatrixWorld(true);
  // 2 · centre it on the origin and rest it on the floor (done on `lay`, whose axes are the world's)
  box = new Box3().setFromObject(lay);
  const centre = box.getCenter(new Vector3());
  lay.position.set(-centre.x, -box.min.y + 0.001, -centre.z); // 1 mm above the floor: no flicker with the shadow
  lay.updateMatrixWorld(true);
  const real = box.getSize(new Vector3()); // metres
  // a model exported in cm / mm would be absurd in metres: bring it to a sane size instead of showing nothing
  const longest = Math.max(real.x, real.z);
  let unit = 1;
  if (longest > 8 || longest < 0.2) unit = 2 / longest;
  const dims = { w: real.x * unit, d: real.z * unit }; // metres, after that correction

  model.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((m) => {
      m.side = DoubleSide;
      if (m.map) m.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      m.envMapIntensity = 1;
    });
  });

  const rug = new Group(); // position / turn / size act on this one
  rug.add(lay);
  const shadow = new Mesh(
    new PlaneGeometry(real.x * 1.25, real.z * 1.25),
    new MeshBasicMaterial({
      map: shadowTexture(),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      color: new Color(0x000000),
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.0005;
  rug.add(shadow);
  rug.scale.setScalar(unit);
  scene.add(rug);

  /* ---- placement ---- */
  const floor = new Plane(new Vector3(0, 1, 0), 0);
  const ray = new Raycaster();
  const hitPoint = new Vector3();
  const ndc = new Vector2();
  let view = { size: 100, turn: 0, tilt: 50 };
  let placed = false;
  let dead = false;
  let frame = 0;

  const draw = () => {
    frame = 0;
    if (!dead) renderer.render(scene, camera);
  };
  const invalidate = () => {
    if (!frame && !dead) frame = requestAnimationFrame(draw);
  };

  /** The floor point under a screen position (NDC), or null above the horizon. */
  const floorAt = (point) => {
    ray.setFromCamera(point, camera);
    const hit = ray.ray.intersectPlane(floor, hitPoint);
    if (!hit) return null;
    const flat = Math.hypot(hit.x, hit.z);
    if (flat > MAX_DISTANCE) hit.multiplyScalar(MAX_DISTANCE / flat);
    return hit.clone();
  };
  const clampToFloor = (p) => {
    const flat = Math.hypot(p.x, p.z) || 1e-6;
    const k = MathUtils.clamp(flat, MIN_DISTANCE, MAX_DISTANCE) / flat;
    p.x *= k;
    p.z *= k;
    p.y = 0;
    return p;
  };
  const aim = (tilt) => {
    // Tilt 0 = looking straight down at the floor, 80 = almost along it
    camera.rotation.set(-MathUtils.degToRad(90 - tilt), 0, 0);
    camera.updateMatrixWorld(true);
  };
  aim(view.tilt);

  const place = () => {
    const spot = floorAt(START_NDC) ?? new Vector3(0, 0, -2.5);
    rug.position.copy(clampToFloor(spot));
    placed = true;
  };

  const api = {
    /** { size: % of real size, turn: degrees about the vertical, tilt: camera angle 10–80 } */
    setView(next) {
      if (!next) return;
      const tiltChanged = next.tilt !== view.tilt;
      if (tiltChanged && placed) {
        // keep the rug at the same spot on the SCREEN while the camera tilts, like the 2D preview did
        const at = rug.position.clone().project(camera);
        ndc.set(at.x, at.y);
        aim(next.tilt);
        const spot = floorAt(ndc);
        if (spot) rug.position.copy(clampToFloor(spot));
      } else aim(next.tilt);
      view = { ...view, ...next };
      rug.rotation.y = -MathUtils.degToRad(view.turn);
      rug.scale.setScalar(unit * (view.size / 100));
      if (!placed) place();
      invalidate();
    },
    /** One-finger drag, in CSS pixels relative to the canvas: the rug follows the finger on the floor. */
    moveBy(from, to) {
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      const toNdc = (p) => new Vector2((p.x / w) * 2 - 1, -((p.y / h) * 2 - 1));
      const a = floorAt(toNdc(from));
      const b = floorAt(toNdc(to));
      if (!a || !b) return;
      rug.position.add(b.sub(a));
      clampToFloor(rug.position);
      invalidate();
    },
    resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w >= h ? 48 : 62; // a webcam is wide and flat; a phone held upright is tall
      camera.updateProjectionMatrix();
      invalidate();
    },
    /** Real size at 100 %, in metres: { w, d } */
    dimensions: () => ({ ...dims }),
    dispose() {
      dead = true;
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material)
          ? o.material
          : o.material
            ? [o.material]
            : [];
        mats.forEach((m) => {
          for (const k of Object.keys(m)) if (m[k]?.isTexture) m[k].dispose();
          m.dispose();
        });
      });
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // give the GPU context back at once: a kiosk opens and closes this many times
    },
  };
  api.resize();
  return api;
}
