/* Datum property model — procedural massing for the prototype.
   Production replaces buildBuilding() with a Draco + KTX2 GLB loader that reads the
   same level metadata. The stage API (cut, presets, readout, compass) does not change. */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const PLINTH = 0.6;
const LEVEL_H = 3.0;
const FLOORS = 6;

export const LEVEL_TEXT = {
  0: { head: "All levels", body: "1,110 m² · 6 storeys · 12 units + lobby" },
  1: { head: "Level 01", body: "Lobby 64 m² · Unit 121 m²" },
  2: { head: "Level 02", body: "2 units · 92 + 93 m²" },
  3: { head: "Level 03", body: "2 units · 92 + 93 m²" },
  4: { head: "Level 04", body: "2 units · 92 + 93 m²" },
  5: { head: "Level 05", body: "2 units · 92 + 93 m²" },
  6: { head: "Level 06", body: "2 units · 101 + 84 m² · roof terrace 60 m²" }
};

const PRESETS = {
  exterior: { pos: [31, 26, 43], target: [0, 11.2, 0], up: [0, 1, 0], fov: 30 },
  street: { pos: [-17, 2.4, 33], target: [0, 9.5, 0], up: [0, 1, 0], fov: 46 },
  plan: { pos: [0.01, 46, 0.02], target: [0, 6.4, 0], up: [0, 0, -1], fov: 30 }
};

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const createStage = (canvas, opts = {}) => {
  const {
    cut: startCut = 0,
    preset: startPreset = "exterior",
    shadows = true,
    interactive = true,
    mini = false,
    autoRotate = false,
    onLevel = () => {},
    onAzimuth = () => {}
  } = opts;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: false, preserveDrawingBuffer: !mini,
      powerPreference: "high-performance"
    });
  } catch (err) {
    return null;
  }

  renderer.setClearColor(0x0f120f, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = shadows && !mini;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0f120f, 86, 160);

  /* small studio environment so glass and metal pick up a highlight */
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.26;
    pmrem.dispose();
  } catch (err) { /* lighting still works without it */ }

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  camera.position.set(...PRESETS[startPreset].pos);
  camera.fov = PRESETS[startPreset].fov || 30;

  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 300);

  /* ---------- materials ---------- */

  const clipped = (mat) => { mat.clippingPlanes = [cutPlane]; mat.clipShadows = true; return mat; };
  const M = {
    wall: clipped(new THREE.MeshStandardMaterial({ color: 0xd9d5ca, roughness: 0.94 })),
    wallEdge: clipped(new THREE.MeshStandardMaterial({ color: 0xcac6ba, roughness: 0.94 })),
    slab: clipped(new THREE.MeshStandardMaterial({ color: 0xc3bfb3, roughness: 0.92 })),
    roof: clipped(new THREE.MeshStandardMaterial({ color: 0xb9b5a9, roughness: 0.95 })),
    glass: clipped(new THREE.MeshStandardMaterial({ color: 0x3c5149, roughness: 0.08, metalness: 0.45, envMapIntensity: 2.2 })),
    frame: clipped(new THREE.MeshStandardMaterial({ color: 0xeae6db, roughness: 0.72, metalness: 0.05 })),
    metal: clipped(new THREE.MeshStandardMaterial({ color: 0x2b312b, roughness: 0.42, metalness: 0.6 })),
    inside: clipped(new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.96 })),
    floorIn: clipped(new THREE.MeshStandardMaterial({ color: 0xd3cec2, roughness: 0.95 })),
    context: new THREE.MeshStandardMaterial({ color: 0x8b8e86, roughness: 0.98 }),
    context2: new THREE.MeshStandardMaterial({ color: 0x95988f, roughness: 0.98 }),
    ground: new THREE.MeshStandardMaterial({ color: 0x1e241d, roughness: 1 }),
    paving: new THREE.MeshStandardMaterial({ color: 0xb3afa4, roughness: 0.96 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x1b1f1b, roughness: 0.98 }),
    line: new THREE.MeshBasicMaterial({ color: 0x4d5349 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x352e26, roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x35423a, roughness: 0.95 })
  };

  const building = new THREE.Group();
  scene.add(building);

  const box = (w, h, d, mat, x, yBottom, z, parent = building, shadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, yBottom + h / 2, z);
    m.castShadow = shadow; m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };

  /* ---------- context: ground, street, neighbours ---------- */

  const context = new THREE.Group();
  scene.add(context);

  const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), M.ground);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -0.34;
  groundPlane.receiveShadow = true;
  context.add(groundPlane);

  const grid = new THREE.GridHelper(120, 40, 0x30382f, 0x262e25);
  grid.position.y = -0.33;
  context.add(grid);

  box(42, 0.3, 7, M.paving, 0, -0.3, 10.5, context);         // sidewalk
  box(42, 0.14, 10, M.asphalt, 0, -0.24, 19, context);        // street
  box(20, PLINTH, 14, M.paving, 0, 0, 0, context);           // plinth

  for (let i = -3; i < 4; i++) box(2.4, 0.02, 0.16, M.line, i * 5.6, -0.24, 19, context, false);

  // neighbour masses, kept behind the subject so the camera never looks through them
  box(9, 13.5, 10, M.context, -18.6, 0, -7, context);
  box(9.6, 17, 10, M.context2, 18.9, 0, -7, context);
  box(7, 9, 9, M.context, -9.6, 0, -20.5, context);
  box(8, 12, 9, M.context2, 9.8, 0, -21, context);

  // street trees
  [-11.4, 11.4].forEach((x, i) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.9, 10), M.trunk);
    trunk.position.set(x, 1.45, 11.2); trunk.castShadow = true; context.add(trunk);
    const a = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35, 1), M.leaf);
    a.position.set(x, 3.5, 11.2); a.castShadow = true; context.add(a);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), M.leaf);
    b.position.set(x + (i ? 0.6 : -0.6), 4.35, 11.0); b.castShadow = true; context.add(b);
  });

  /* ---------- building ---------- */

  const bayX = [-5.4, -1.8, 1.8, 5.4];
  const piers = [-7.2, -3.6, 0, 3.6, 7.2];
  const barGeo = new THREE.BoxGeometry(0.032, 1.0, 0.032);
  const bars = new THREE.InstancedMesh(barGeo, M.metal, 170);
  bars.castShadow = true; bars.receiveShadow = true;
  building.add(bars);
  const dummy = new THREE.Object3D();
  let barIndex = 0;

  for (let f = 1; f <= FLOORS; f++) {
    const t = PLINTH + (f - 1) * LEVEL_H;

    // slab + interior floor plate
    box(18.4, 0.22, 12.4, M.slab, 0, t - 0.22, 0);
    box(17.6, 0.05, 11.6, M.floorIn, 0, t + 0.005, 0);

    // front facade (south, +Z)
    box(18, 0.65, 0.3, M.wall, 0, t, 5.85);
    box(18, 0.33, 0.3, M.wall, 0, t + 2.45, 5.85);
    piers.forEach((x) => box(1.2, 2.78, 0.3, M.wall, x, t, 5.85));
    bayX.forEach((x) => {
      box(2.46, 1.88, 0.09, M.frame, x, t + 0.62, 5.79);
      box(2.22, 1.64, 0.05, M.glass, x, t + 0.74, 5.86);
    });

    // rear facade (-Z)
    box(18, 2.78, 0.3, M.wall, 0, t, -5.85);
    bayX.forEach((x) => box(1.5, 1.6, 0.06, M.glass, x, t + 0.72, -6.02));

    // side facades (±X)
    [-1, 1].forEach((side) => {
      box(0.3, 2.78, 12, M.wall, side * 8.85, t, 0);
      [-3.2, 0, 3.2].forEach((z) => box(0.06, 1.5, 1.3, M.glass, side * 9.02, t + 0.78, z));
    });

    // balconies on the two middle bays, floors 2-6
    if (f >= 2) {
      [-1.8, 1.8].forEach((bx) => {
        box(3.3, 0.14, 1.25, M.slab, bx, t - 0.14, 6.6);
        box(3.3, 0.05, 0.05, M.metal, bx, t + 1.05, 7.2);
        [-1.62, 1.62].forEach((dx) => box(0.05, 1.05, 0.05, M.metal, bx + dx, t, 7.2));
        for (let i = 0; i < 17; i++) {
          dummy.position.set(bx - 1.6 + i * 0.2, t + 0.55, 7.2);
          dummy.updateMatrix();
          bars.setMatrixAt(barIndex++, dummy.matrix);
        }
      });
    }

    // interior partitions: two units per floor
    box(0.16, 2.5, 11.4, M.inside, 0, t + 0.05, 0);
    [-1, 1].forEach((side) => {
      box(4.2, 2.5, 0.16, M.inside, side * 6.3, t + 0.05, -1.3);
      box(4.2, 2.5, 0.16, M.inside, side * 6.3, t + 0.05, 2.9);
      box(0.16, 2.5, 4.4, M.inside, side * 3.4, t + 0.05, -3.5);
      box(0.16, 2.5, 2.8, M.inside, side * 3.4, t + 0.05, 3.6);
    });
  }
  bars.instanceMatrix.needsUpdate = true;

  // entrance canopy + door on the ground floor
  box(3.6, 0.16, 1.5, M.slab, -1.8, 3.24, 6.6);
  box(2.1, 2.4, 0.1, M.frame, -1.8, PLINTH, 5.88);
  box(1.86, 2.2, 0.06, M.glass, -1.8, PLINTH + 0.06, 5.94);

  // roof
  const roofY = PLINTH + FLOORS * LEVEL_H;
  box(18.4, 0.22, 12.4, M.slab, 0, roofY, 0);
  box(17.4, 0.05, 11.4, M.roof, 0, roofY + 0.22, 0);
  box(18, 1.0, 0.25, M.wall, 0, roofY + 0.22, 5.87);
  box(18, 1.0, 0.25, M.wall, 0, roofY + 0.22, -5.87);
  box(0.25, 1.0, 12, M.wall, 8.87, roofY + 0.22, 0);
  box(0.25, 1.0, 12, M.wall, -8.87, roofY + 0.22, 0);
  box(3.6, 2.4, 3.2, M.wallEdge, 4.5, roofY + 0.22, -2.6);

  // section line: accent rectangle drawn at the cut height
  const cutLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-9.2, 0, -6.2), new THREE.Vector3(9.2, 0, -6.2),
    new THREE.Vector3(9.2, 0, 6.2), new THREE.Vector3(-9.2, 0, 6.2), new THREE.Vector3(-9.2, 0, -6.2)
  ]);
  const cutLine = new THREE.Line(cutLineGeo, new THREE.LineBasicMaterial({ color: 0xf0703f }));
  cutLine.visible = false;
  scene.add(cutLine);

  /* ---------- light ---------- */

  const hemi = new THREE.HemisphereLight(0xfbf3e4, 0x0c100c, 0.42);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff0d8, 3.1);
  key.position.set(34, 38, -18);
  if (renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -40; key.shadow.camera.right = 40;
    key.shadow.camera.top = 40; key.shadow.camera.bottom = -40;
    key.shadow.camera.near = 1; key.shadow.camera.far = 140;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    key.shadow.camera.updateProjectionMatrix();
  }
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xc2cfdb, 0.62);
  fill.position.set(-16, 16, 32);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xf3c9a7, 0.3);
  rim.position.set(-26, 10, -6);
  scene.add(rim);

  /* ---------- controls ---------- */

  let controls = null;
  if (interactive) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = true;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    controls.minDistance = 14;
    controls.maxDistance = 88;
    controls.minPolarAngle = 0.02;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.target.set(...PRESETS[startPreset].target);
    controls.update();
  } else if (autoRotate && !REDUCED) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = false;
    controls.target.set(...PRESETS[startPreset].target);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.55;
    controls.update();
  }

  /* ---------- state ---------- */

  let cut = startCut;
  let currentPreset = startPreset;
  let tween = null;

  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // Cut height sits at the top of the walls on level n, just below the next
  // slab. Cutting at the slab top would keep the slab above and hide the plan.
  const cutHeight = (n) => PLINTH + (n - 1) * LEVEL_H + 2.78;

  const applyCut = (n, silent) => {
    cut = n;
    const y = n === 0 ? 0 : cutHeight(n);
    cutPlane.constant = n === 0 ? 300 : y;
    cutLine.position.y = y;
    cutLine.visible = n !== 0;
    if (!silent) onLevel(n);
  };

  // Narrow screens: pull the camera back a little and aim lower so the
  // building clears the bottom HUD plate instead of sitting behind it.
  const narrow = () => {
    const parent = canvas.parentElement;
    return parent ? parent.clientWidth < 560 : false;
  };
  const framed = (preset) => {
    const base = PRESETS[preset];
    if (!base || !narrow() || base.up[2] === -1) return base;
    const k = 1.3;
    return {
      pos: [base.pos[0] * k, base.pos[1] * k, base.pos[2] * k],
      target: [base.target[0], base.target[1] - 3.2, base.target[2]],
      up: base.up, fov: base.fov
    };
  };

  const applyPreset = (name, animate = true) => {
    const p = framed(name);
    if (!p) return;
    currentPreset = name;
    if (!animate || REDUCED || !interactive) {
      camera.position.set(...p.pos);
      camera.up.set(...p.up);
      camera.fov = p.fov || 30;
      camera.updateProjectionMatrix();
      if (controls) { controls.target.set(...p.target); controls.update(); }
      camera.lookAt(...p.target);
      tween = null;
      return;
    }
    tween = {
      t0: performance.now(), dur: 560,
      from: { pos: camera.position.clone(), target: controls.target.clone(), up: camera.up.clone(), fov: camera.fov },
      to: { pos: new THREE.Vector3(...p.pos), target: new THREE.Vector3(...p.target), up: new THREE.Vector3(...p.up), fov: p.fov || 30 }
    };
  };

  /* ---------- loop ---------- */

  let raf = 0;
  let lastAz = 999;
  const tmp = new THREE.Vector3();

  const frame = (now) => {
    raf = requestAnimationFrame(frame);

    if (tween) {
      const k = Math.min(1, (now - tween.t0) / tween.dur);
      const e = ease(k);
      camera.position.lerpVectors(tween.from.pos, tween.to.pos, e);
      controls.target.lerpVectors(tween.from.target, tween.to.target, e);
      camera.up.lerpVectors(tween.from.up, tween.to.up, e).normalize();
      camera.fov = tween.from.fov + (tween.to.fov - tween.from.fov) * e;
      camera.updateProjectionMatrix();
      if (k >= 1) tween = null;
    }

    if (controls) controls.update();
    renderer.render(scene, camera);

    if (onAzimuth) {
      tmp.copy(camera.position).sub(controls ? controls.target : new THREE.Vector3(0, 6, 0));
      const az = Math.round(Math.atan2(tmp.x, tmp.z) * 180 / Math.PI);
      if (az !== lastAz) { lastAz = az; onAzimuth(az); }
    }
  };

  const resize = () => {
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : canvas.clientWidth;
    const h = parent ? parent.clientHeight : canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mini ? 1.25 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement || canvas);
  resize();
  applyCut(startCut, true);
  applyPreset(startPreset, false);
  raf = requestAnimationFrame(frame);

  /* ---------- API ---------- */

  window.__stage = { scene, camera, renderer, cutPlane };

  return {
    setCut: (n) => applyCut(n),
    setPreset: (name) => {
      if (name === "plan" && cut === 0) applyCut(3);
      applyPreset(name, true);
    },
    getCut: () => cut,
    getPreset: () => currentPreset,
    reset: () => {
      applyCut(0);
      applyPreset("exterior", true);
    },
    /* stills rendered from the same model, used for the "renders" strip */
    captures: async () => {
      const shots = [
        { pos: [30, 6.5, 24], target: [0, 8, 0], up: [0, 1, 0] },
        { pos: [-19, 27, -24], target: [0, 11, 0], up: [0, 1, 0] },
        { pos: [16, 24, 14], target: [0, 19.6, 0], up: [0, 1, 0] }
      ];
      const saved = { pos: camera.position.clone(), up: camera.up.clone(), q: camera.quaternion.clone() };
      const out = [];
      const hadLine = cutLine.visible;
      cutLine.visible = false;
      shots.forEach((s) => {
        camera.position.set(...s.pos);
        camera.up.set(...s.up);
        camera.lookAt(...s.target);
        camera.updateMatrixWorld();
        renderer.render(scene, camera);
        out.push(canvas.toDataURL("image/jpeg", 0.9));
      });
      camera.position.copy(saved.pos); camera.up.copy(saved.up); camera.quaternion.copy(saved.q);
      cutLine.visible = hadLine;
      renderer.render(scene, camera);
      return out;
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.dispose();
    }
  };
};
