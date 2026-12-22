// 3D planet for the "We work worldwide" section.
// Maps: NASA Black Marble / Blue Marble (public domain), coastlines: Natural Earth (public domain).
import * as THREE from "three";

const HOME = [47.01, 28.86]; // Chișinău
const CITIES = [
  [51.51, -0.13], [48.86, 2.35], [52.52, 13.4], [41.9, 12.5], [40.42, -3.7], [25.2, 55.27],
  [40.71, -74.01], [34.05, -118.24], [-23.55, -46.63], [35.68, 139.69], [1.35, 103.82], [-33.87, 151.21], [-26.2, 28.05],
];
const DIST = 6.2;
const LIMB = DIST / Math.sqrt(DIST * DIST - 1); // apparent radius of the unit sphere in the plane through its centre

const toVec = (lat, lon, r = 1) => {
  const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};

const PLANET_VS = `
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  void main(){
    vUv = uv; vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`;
const PLANET_FS = `
  uniform sampler2D tLights, tLand, tLines, tClouds;
  uniform vec3 uSun; uniform float uTime, uPower;
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  void main(){
    vec3 n = normalize(vN), v = normalize(-vP);
    float sun = dot(n, uSun), nv = max(dot(n, v), 0.0);
    float day = smoothstep(-0.18, 0.75, sun);
    float dusk = exp(-pow((sun - 0.02) * 4.2, 2.0));

    float land = texture2D(tLand, vUv).r;
    float mask = smoothstep(0.1, 0.24, land);
    float line = texture2D(tLines, vUv).r;
    float city = texture2D(tLights, vUv).r;

    // sea: deep ink at night, sapphire by day, with a soft sun glint
    vec3 sea = mix(vec3(0.012, 0.019, 0.036), vec3(0.026, 0.092, 0.17), day);
    vec3 h = normalize(uSun + v);
    float nh = max(dot(n, h), 0.0);
    sea += (vec3(1.0, 0.86, 0.62) * pow(nh, 90.0) * 0.26 + vec3(0.42, 0.5, 0.62) * pow(nh, 14.0) * 0.05) * smoothstep(-0.05, 0.3, sun);

    // land: engraved bronze relief
    float r = pow(land, 1.7);
    vec3 ground = mix(vec3(0.105, 0.085, 0.06), mix(vec3(0.33, 0.22, 0.105), vec3(1.0, 0.84, 0.56), r), day) * (0.35 + 1.05 * r);
    vec3 col = mix(sea, ground, mask);

    col += vec3(0.95, 0.72, 0.38) * line * mix(0.5, 0.22, day);
    col += vec3(1.0, 0.42, 0.14) * dusk * (0.07 + 0.16 * mask * r);

    // city lights come on where it is dark
    float night = 1.0 - smoothstep(-0.05, 0.5, sun);
    float tw = 0.88 + 0.12 * sin(uTime * 2.2 + vUv.x * 900.0 + vUv.y * 700.0);
    col += (vec3(1.0, 0.7, 0.32) * city * 1.35 + vec3(1.0, 0.93, 0.78) * pow(city, 3.0) * 0.9) * (0.12 + 0.88 * night) * uPower * tw;

    // drifting clouds
    float c = texture2D(tClouds, vec2(vUv.x + uTime * 0.0011, vUv.y)).r;
    vec3 cc = mix(vec3(0.045, 0.055, 0.08), vec3(0.86, 0.86, 0.88), day) + vec3(0.9, 0.42, 0.18) * dusk * 0.3;
    col = mix(col, cc, c * mix(0.22, 0.5, day));

    // air near the limb
    float rim = pow(1.0 - nv, 3.2);
    vec3 air = mix(vec3(0.2, 0.33, 0.62), vec3(0.5, 0.72, 1.0), day) + vec3(1.0, 0.5, 0.2) * dusk * 0.9;
    col += air * rim * (0.16 + 0.85 * smoothstep(-0.45, 0.6, sun));
    gl_FragColor = vec4(pow(col, vec3(0.94)), 1.0);
  }`;

const GLOW_FS = `
  uniform vec3 uSun; uniform float uLimb; varying vec2 vP;
  void main(){
    float d = length(vP) - uLimb;
    if (d < -0.05) discard;
    vec2 dir = normalize(vP);
    float s = dot(dir, normalize(uSun.xy)) * 0.5 + 0.5;
    float lit = 0.1 + 0.9 * pow(s, 1.8);
    float x = max(d, 0.0);
    float g = exp(-x * 17.0) * 0.72 + exp(-x * 5.0) * 0.2;
    g *= smoothstep(0.42, 0.12, x);
    vec3 col = mix(vec3(0.28, 0.42, 0.8), vec3(0.52, 0.74, 1.0), s);
    float warm = exp(-pow((s - 0.62) * 5.5, 2.0));
    col = mix(col, vec3(1.0, 0.62, 0.3), warm * 0.6);
    col *= g * lit;
    gl_FragColor = vec4(col, max(col.r, max(col.g, col.b)));
  }`;

const ARC_FS = `
  uniform float uHead, uGrow; varying float vX;
  void main(){
    if (vX > uGrow) discard;
    float tail = smoothstep(uHead - 0.42, uHead, vX) * step(vX, uHead);
    float head = exp(-pow((vX - uHead) * 46.0, 2.0));
    float ends = smoothstep(0.0, 0.05, vX) * smoothstep(1.0, 0.95, vX);
    vec3 col = vec3(0.83, 0.62, 0.32) * (0.2 + tail * tail * 0.95) + vec3(1.0, 0.93, 0.78) * head * 1.4;
    col = min(col * (0.35 + 0.65 * ends), 1.0);
    gl_FragColor = vec4(col, max(col.r, max(col.g, col.b)));
  }`;

export function initGlobe(canvas) {
  const box = canvas.parentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.z = DIST;

  const sun = new THREE.Vector3(-0.74, 0.5, 0.34).normalize(); // fixed in view space: dawn on the upper left
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true };

  /* Textures: single-channel, 4K only when the screen can show it */
  const big = canvas.clientWidth * renderer.getPixelRatio() > 1000 && renderer.capabilities.maxTextureSize >= 4096;
  const loader = new THREE.TextureLoader();
  const load = (name) => new Promise((done) => {
    loader.load(`assets/globe/${name}.webp`, (t) => {
      t.format = THREE.RedFormat; t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      done(t);
    }, undefined, () => done(null));
  });

  const root = new THREE.Group(); scene.add(root);   // tilt + entrance scale
  const globe = new THREE.Group(); root.add(globe);  // spin
  const U = {
    tLights: { value: null }, tLand: { value: null }, tLines: { value: null }, tClouds: { value: null },
    uSun: { value: sun }, uTime: { value: 0 }, uPower: { value: 0 },
  };
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96),
    new THREE.ShaderMaterial({ uniforms: U, vertexShader: PLANET_VS, fragmentShader: PLANET_FS })));

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.ShaderMaterial({
    ...add, uniforms: { uSun: { value: sun }, uLimb: { value: LIMB } },
    vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: GLOW_FS,
  }));
  scene.add(glow);

  /* Pins and flight paths */
  const up = new THREE.Vector3(0, 0, 1);
  const flat = (lat, lon, geo, color, r = 1.004) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, ...add }));
    const p = toVec(lat, lon);
    m.position.copy(p).multiplyScalar(r); m.quaternion.setFromUnitVectors(up, p);
    globe.add(m); return m;
  };
  const dotGeo = new THREE.CircleGeometry(0.0105, 24), ringGeo = new THREE.RingGeometry(0.92, 1, 48);
  const beacon = flat(...HOME, new THREE.CircleGeometry(0.017, 32), 0x5ee08a, 1.0085);
  beacon.material.blending = THREE.NormalBlending; beacon.renderOrder = 5;
  const homeRings = [0, 0.5].map((o) => ({ m: flat(...HOME, ringGeo, 0x5ee08a, 1.005), o }));

  const a = toVec(...HOME);
  const arcs = CITIES.map((c, i) => {
    const b = toVec(...c), ang = a.angleTo(b), pts = [];
    for (let k = 0; k <= 72; k++) {
      const t = k / 72, s = Math.sin(ang);
      const p = a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(b, Math.sin(t * ang) / s);
      pts.push(p.multiplyScalar(1.004 + Math.sin(Math.PI * t) * (0.03 + 0.105 * ang)));
    }
    const mat = new THREE.ShaderMaterial({
      ...add, uniforms: { uHead: { value: -1 }, uGrow: { value: 0 } },
      vertexShader: "varying float vX; void main(){ vX = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: ARC_FS,
    });
    globe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, 0.0042, 6), mat));
    return { u: mat.uniforms, dot: flat(...c, dotGeo, 0xffe2a8), ring: flat(...c, ringGeo, 0xffd98f), off: (i * 0.618) % 1, dur: 3.2 + ang * 1.5, i };
  });

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas); resize();

  /* Drag to spin (horizontal only, so the page still scrolls on phones) */
  const START = -((HOME[1] + 90 - 6) * Math.PI) / 180;
  let spin = START, vel = 0, drag = null, mx = 0, my = 0, tx = 0, ty = 0;
  box.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    drag = { x: e.clientX, id: e.pointerId }; vel = 0;
    box.setPointerCapture(e.pointerId); box.classList.add("is-drag");
  });
  box.addEventListener("pointermove", (e) => {
    const r = box.getBoundingClientRect();
    if (e.pointerType === "mouse") { tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5; }
    if (!drag || e.pointerId !== drag.id) return;
    const d = ((e.clientX - drag.x) / r.width) * 3.2;
    drag.x = e.clientX; spin += d; vel = d * 60;
  });
  const drop = () => { drag = null; box.classList.remove("is-drag"); };
  box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
  box.addEventListener("pointerleave", () => { tx = ty = 0; });

  let visible = false, ready = false, raf = 0, last = 0, life = 0;
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4);
  const frame = (now) => {
    raf = visible && ready ? requestAnimationFrame(frame) : 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    life += dt;
    const t = reduced ? 6 : life;
    if (!drag && !reduced) { spin += (0.075 + vel) * dt; vel *= Math.exp(-dt * 2.4); }
    mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4);

    const intro = ease(t / 2.6);
    root.scale.setScalar(0.86 + 0.14 * intro); glow.scale.copy(root.scale);
    root.rotation.set(0.5 + my * 0.25, mx * 0.3, 0.1);
    globe.rotation.y = spin - (1 - intro) * 2.4;
    U.uTime.value = t; U.uPower.value = ease((t - 0.7) / 2.4);

    arcs.forEach((r) => {
      const from = 1.6 + r.i * 0.16;
      r.u.uGrow.value = ease((t - from) / 1.8) * 1.001;
      const k = ((t - from) / r.dur + r.off) % 1, head = k * 1.7 - 0.1; // 0..1 in flight, then the city pings
      r.u.uHead.value = t > from ? head : -1;
      const hit = (head - 1) / 0.55, on = hit > 0 && hit < 1 && t > from + 1;
      r.ring.visible = on;
      if (on) { r.ring.scale.setScalar(0.012 + hit * 0.055); r.ring.material.opacity = (1 - hit) * 0.9; }
      r.dot.material.opacity = ease((t - from - 1) / 0.8) * (on ? 1 : 0.75);
    });
    homeRings.forEach((r) => {
      const k = (t * 0.42 + r.o) % 1;
      r.m.scale.setScalar(0.02 + k * 0.11); r.m.material.opacity = (1 - k) * (1 - k) * ease((t - 1) / 1);
    });
    renderer.render(scene, camera);
    if (reduced) { cancelAnimationFrame(raf); raf = 0; }
  };
  const wake = () => { if (visible && ready && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }, { threshold: 0.05 }).observe(box);

  const q = big ? "-4k" : "-2k";
  Promise.all([load("lights" + q), load("land" + q), load("lines" + q), load("clouds")]).then(([l, g, n, c]) => {
    U.tLights.value = l; U.tLand.value = g; U.tLines.value = n; U.tClouds.value = c;
    ready = true; box.classList.add("is-ready"); wake();
  });
}
