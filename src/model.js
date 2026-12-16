import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export async function buildViewer(host, preview, onFallback) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute(
    "aria-label",
    "Rotatable Booster K1 robot model",
  );
  renderer.domElement.setAttribute("role", "img");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.02, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = 0.45;
  controls.maxPolarAngle = Math.PI * 0.51;
  const light = new THREE.HemisphereLight(0xfffbff, 0x879db4, 2.4);
  scene.add(light);
  const key = new THREE.DirectionalLight(0xffffff, 2.5);
  key.position.set(2, 4, 2);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xddecff, 1.1);
  fill.position.set(-2, 2, -2);
  scene.add(fill);
  let disposed = false,
    frame = 0,
    roll = null,
    target = 0,
    base = null,
    height = 1;
  const axis = new THREE.Vector3(1, 0, 0),
    turn = new THREE.Quaternion();
  const redraw = () => {
    if (!disposed) renderer.render(scene, camera);
  };
  function animate() {
    frame = 0;
    if (!roll || disposed) return;
    const next = roll.userData.angle + (target - roll.userData.angle) * 0.17;
    roll.userData.angle = Math.abs(target - next) < 0.002 ? target : next;
    roll.quaternion
      .copy(base)
      .multiply(turn.setFromAxisAngle(axis, roll.userData.angle));
    redraw();
    if (roll.userData.angle !== target) frame = requestAnimationFrame(animate);
  }
  const reset = () => {
    camera.position.set(height * 1.78, height * 0.78, height * 0.73);
    controls.target.set(0, height * 0.54, 0);
    controls.update(); // Dispatches change when the camera moves.
  };
  let widthPx = 0;
  let heightPx = 0;
  const resize = () => {
    if (disposed) return;
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    if (clientWidth === widthPx && clientHeight === heightPx) return;
    widthPx = clientWidth;
    heightPx = clientHeight;
    renderer.setSize(widthPx, heightPx, false);
    camera.aspect = widthPx / heightPx;
    // Leave room for the raised hand and keep the arms visible in narrow views.
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.tan(Math.PI / 10) / Math.min(1, camera.aspect)),
    );
    camera.updateProjectionMatrix();
    redraw();
  };
  const observer = new ResizeObserver(resize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    cancelAnimationFrame(frame);
    controls.removeEventListener("change", redraw);
    renderer.domElement.remove();
    controls.dispose();
    renderer.dispose();
    preview.hidden = false;
  }
  let file;
  try {
    file = await new GLTFLoader().loadAsync("/assets/booster-k1.glb");
  } catch (err) {
    dispose();
    throw err;
  }
  const model = file.scene;
  // The source CAD uses a single gray finish. Differentiate the housing and links for the web view.
  model.traverse((part) => {
    if (!part.isMesh) return;
    const material = part.material.clone();
    const shell = part.name;
    const dark = /Head|Arm_[123]|hand_link|Hip_|Ankle|foot_link/i.test(shell);
    material.color.set(dark ? 0x273a51 : 0xd0d9e5);
    material.roughness = 0.53;
    part.material = material;
  });
  model.rotation.x = -Math.PI / 2;
  scene.add(model);
  const bounds = new THREE.Box3().setFromObject(model);
  height = bounds.max.y - bounds.min.y;
  model.position.y = -bounds.min.y;
  roll = model.getObjectByName("Right_Arm_2");
  if (roll) {
    base = roll.quaternion.clone();
    roll.userData.angle = 0;
  }
  const grid = new THREE.GridHelper(height * 3.8, 24, 0xb5c7dd, 0xc3d6e7);
  grid.position.y = -0.004;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(height * 0.26, 48),
    new THREE.MeshBasicMaterial({
      color: 0x6783a6,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = -0.002;
  scene.add(disc);
  host.prepend(renderer.domElement);
  preview.hidden = true;
  renderer.domElement.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      dispose();
      onFallback();
    },
    { once: true },
  );
  reset();
  controls.addEventListener("change", redraw);
  observer.observe(host);
  resize();
  return {
    reset,
    pose(direction) {
      target =
        direction === "up"
          ? -Math.PI / 4
          : direction === "down"
            ? Math.PI / 4
            : 0;
      cancelAnimationFrame(frame);
      if (!roll || roll.userData.angle === target) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        roll.userData.angle = target;
      animate();
    },
  };
}
