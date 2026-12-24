import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RO, EN } from "./i18n.js";
const DICT = { ro: RO, en: EN };

const isTouch = matchMedia("(hover: none)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- Preloader ---------------- */
document.body.classList.add("loading");
const bar = document.getElementById("preloaderBar");
const count = document.getElementById("preloaderCount");
let p = 0;
const loadTimer = setInterval(() => {
  p = Math.min(100, p + Math.random() * 12 + 3);
  bar.style.width = p + "%";
  count.textContent = Math.floor(p);
  if (p >= 100) {
    clearInterval(loadTimer);
    setTimeout(() => {
      document.getElementById("preloader").classList.add("done");
      document.body.classList.remove("loading");
      document.querySelector(".hero").classList.add("is-ready");
    }, 300);
  }
}, 70);

/* ---------------- Hover effects ---------------- */
if (!isTouch) {
  /* Magnetic */
  document.querySelectorAll(".magnetic").forEach((el) => {
    el.style.transition = "transform .6s cubic-bezier(.19,1,.22,1)";
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * 0.3}px, ${y * 0.4}px)`;
    });
    el.addEventListener("mouseleave", () => (el.style.transform = ""));
  });

  /* 3D tilt + spotlight */
  document.querySelectorAll(".tilt").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", px * 100 + "%");
      el.style.setProperty("--my", py * 100 + "%");
      el.style.transform = `rotateY(${(px - 0.5) * 14}deg) rotateX(${(0.5 - py) * 14}deg)`;
    });
    el.addEventListener("mouseleave", () => (el.style.transform = ""));
  });
}

/* ---------------- Header ---------------- */
const header = document.getElementById("header");
let lastY = 0;
addEventListener("scroll", () => {
  const y = scrollY;
  header.classList.toggle("scrolled", y > 40);
  header.classList.toggle("hidden", y > lastY && y > 400 && !nav.classList.contains("open"));
  lastY = y;
}, { passive: true });

const burger = document.getElementById("burger");
const nav = document.getElementById("nav");
burger.addEventListener("click", () => {
  burger.classList.toggle("open");
  nav.classList.toggle("open");
  header.classList.toggle("menu-open", nav.classList.contains("open"));
  document.body.style.overflow = nav.classList.contains("open") ? "hidden" : "";
});
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
  burger.classList.remove("open"); nav.classList.remove("open");
  header.classList.remove("menu-open"); document.body.style.overflow = "";
}));

/* ---------------- Reveal on scroll ---------------- */
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      en.target.classList.add("in");
      en.target.querySelectorAll(".word").forEach((w) => w.classList.add("in"));
      io.unobserve(en.target);
    }
  });
}, { threshold: 0.15, rootMargin: "0px 0px -50px 0px" });
document.querySelectorAll(".reveal-up, .step, .contact__title").forEach((el, i) => {
  if (el.classList.contains("reveal-up")) el.style.transitionDelay = (i % 4) * 0.08 + "s";
  io.observe(el);
});

/* ---------------- Word-by-word text light ---------------- */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) return frag.append(part);
          const s = document.createElement("span");
          s.className = "w"; s.textContent = part; frag.append(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
  el._words = el.querySelectorAll(".w");
  updateWords(el);
}
function updateWords(el) {
  const words = el._words || [];
  const r = el.getBoundingClientRect();
  const progress = (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35);
  const lit = Math.floor(Math.max(0, Math.min(1, progress)) * words.length);
  words.forEach((w, i) => w.classList.toggle("lit", i < lit));
}
const splitEls = document.querySelectorAll(".split-words");
addEventListener("scroll", () => splitEls.forEach(updateWords), { passive: true });

/* ---------------- Language (RU / RO / EN) ---------------- */
const LANGS = ["ru", "ro", "en"];
const i18nEls = document.querySelectorAll("[data-i18n]");
i18nEls.forEach((el) => (el._ru = el.innerHTML));
const phEls = document.querySelectorAll("[data-i18n-ph]");
phEls.forEach((el) => (el._ru = el.placeholder));
const META = {
  ru: { title: document.title, desc: document.querySelector('meta[name="description"]').content },
  ro: { title: "BROK Studio — creare site-uri, aplicații și boți Telegram", desc: "BROK Studio: creăm site-uri premium, aplicații mobile, boți Telegram și design. Lucrăm online în toată lumea. Consultație gratuită." },
  en: { title: "BROK Studio — websites, mobile apps and Telegram bots", desc: "BROK Studio builds premium websites, mobile apps, Telegram bots and design. Working online worldwide. Free consultation." },
};
function setLang(lang) {
  if (!LANGS.includes(lang)) lang = "ru";
  const d = DICT[lang] || {};
  document.documentElement.lang = lang;
  document.title = META[lang].title;
  document.querySelector('meta[name="description"]').content = META[lang].desc;
  i18nEls.forEach((el) => { el.innerHTML = d[el.dataset.i18n] || el._ru; });
  phEls.forEach((el) => { el.placeholder = d[el.dataset.i18nPh] || el._ru; });
  splitEls.forEach(splitWords);
  document.querySelectorAll("#lang button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
  document.getElementById("lang").dataset.active = lang;
  try { localStorage.setItem("lang", lang); } catch (e) {}
}
document.querySelectorAll("#lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
let startLang = "en";
try {
  const nl = (navigator.language || "").toLowerCase();
  startLang = localStorage.getItem("lang") || (nl.startsWith("ro") || nl.startsWith("mo") ? "ro" : /^(ru|uk|be|kk)/.test(nl) ? "ru" : "en");
} catch (e) {}
setLang(startLang);

/* ---------------- Counters ---------------- */
const cio = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target, to = +el.dataset.to, t0 = performance.now(), dur = 2000;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    cio.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll(".counter").forEach((c) => cio.observe(c));

/* ---------------- Quick order form ---------------- */
const chips = document.querySelectorAll("#ofType .chip");
chips.forEach((c) => c.addEventListener("click", () => {
  chips.forEach((x) => x.classList.remove("active")); c.classList.add("active");
}));
const RU_MSG = {
  "of.errName": "Введите имя.", "of.errPhone": "Введите корректный номер телефона.",
  "of.errSend": "Сервер формы не отвечает. Отправьте эту же заявку в WhatsApp в одно касание — данные уже заполнены.", "of.sending": "Отправляем…",
  "of.wa": "Здравствуйте! Заявка на консультацию с сайта.\nИмя: {name}\nТелефон: {phone}\nУслуга: {type}\nЗадача: {msg}",
};
const tr = (k) => (DICT[document.documentElement.lang] || RU_MSG)[k] || RU_MSG[k];
const FORM_ENDPOINT = "/api/lead";
const orderForm = document.getElementById("orderForm");
const ofError = document.getElementById("ofError");
const ofSubmit = document.getElementById("ofSubmit");
const showErr = (msg, el) => { ofError.textContent = msg; ofError.hidden = false; if (el) { el.classList.add("invalid"); el.focus(); } };
const ofWa = document.getElementById("ofWa");
orderForm.querySelectorAll("input").forEach((i) => i.addEventListener("input", () => { i.classList.remove("invalid"); ofError.hidden = true; ofWa.hidden = true; }));
orderForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (orderForm.elements._honey.value) return;
  const nameEl = document.getElementById("ofName"), phoneEl = document.getElementById("ofPhone");
  const name = nameEl.value.trim(), phone = phoneEl.value.trim();
  const msg = document.getElementById("ofMsg").value.trim();
  const type = document.querySelector("#ofType .chip.active").textContent.trim();
  if (!name) return showErr(tr("of.errName"), nameEl);
  if (phone.replace(/\D/g, "").length < 6) return showErr(tr("of.errPhone"), phoneEl);
  ofError.hidden = true;
  const label = ofSubmit.innerHTML;
  ofSubmit.disabled = true; ofSubmit.innerHTML = `<span>${tr("of.sending")}</span>`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        name, phone, type, msg, lang: document.documentElement.lang, _honey: orderForm.elements._honey.value,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || res.status);
    orderForm.querySelector(".order__fields").hidden = true;
    document.getElementById("ofDone").hidden = false;
  } catch (err) {
    const text = tr("of.wa").replace("{name}", name).replace("{phone}", phone).replace("{type}", type).replace("{msg}", msg || "—");
    ofWa.href = "https://wa.me/37360299020?text=" + encodeURIComponent(text);
    showErr(tr("of.errSend"));
    ofWa.hidden = false;
    ofSubmit.disabled = false; ofSubmit.innerHTML = label;
  } finally {
    clearTimeout(timer);
  }
});

/* ---------------- Privacy policy dialog ---------------- */
const privacy = document.getElementById("privacy");
const closePrivacy = () => { privacy.close(); document.body.style.overflow = ""; };
document.querySelectorAll("[data-open-privacy]").forEach((b) => b.addEventListener("click", () => {
  if (typeof privacy.showModal === "function") privacy.showModal(); else privacy.setAttribute("open", "");
  document.body.style.overflow = "hidden";
}));
document.getElementById("ppClose").addEventListener("click", closePrivacy);
document.getElementById("ppOk").addEventListener("click", closePrivacy);
privacy.addEventListener("click", (e) => { if (e.target === privacy) closePrivacy(); });
privacy.addEventListener("close", () => (document.body.style.overflow = ""));

/* ---------------- Floating contact button ---------------- */
const fab = document.getElementById("fab");
document.getElementById("fabBtn").addEventListener("click", () => fab.classList.toggle("open"));
document.addEventListener("click", (e) => { if (!fab.contains(e.target)) fab.classList.remove("open"); });
const contactSec = document.getElementById("contact");
addEventListener("scroll", () => {
  const r = contactSec.getBoundingClientRect();
  const show = scrollY > innerHeight * 0.8 && r.top > innerHeight * 0.6;
  fab.classList.toggle("show", show);
  if (!show) fab.classList.remove("open");
}, { passive: true });

/* ---------------- 3D: Hero ---------------- */
function heroScene() {
  const canvas = document.getElementById("hero3d");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 9);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  // Env-like lighting
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const key = new THREE.DirectionalLight(0xfff1d0, 3); key.position.set(5, 5, 5); scene.add(key);
  const rim = new THREE.PointLight(0xd4af6a, 60, 30); rim.position.set(-5, -2, 3); scene.add(rim);
  const back = new THREE.PointLight(0x6a7cff, 25, 30); back.position.set(3, -4, -4); scene.add(back);

  const group = new THREE.Group();
  scene.add(group);

  // Gold torus knot
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af6a, metalness: 1, roughness: 0.22 });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(1.3, 0.38, 260, 40, 2, 3), goldMat);
  group.add(knot);

  // Glass-like wire icosahedron
  const ico = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.6, 1),
    new THREE.MeshBasicMaterial({ color: 0xd4af6a, wireframe: true, transparent: true, opacity: 0.12 })
  );
  group.add(ico);

  // Orbiting small spheres
  const orbs = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.08 + Math.random() * 0.08, 24, 24), goldMat);
    m.userData = { r: 3 + Math.random() * 0.8, s: 0.2 + Math.random() * 0.4, o: Math.random() * 6.28, tilt: Math.random() * 1.2 - 0.6 };
    group.add(m); orbs.push(m);
  }

  // Particles
  const N = 1400, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 6 + Math.random() * 14, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = r * Math.cos(ph) - 6;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xe8cf95, size: 0.035, transparent: true, opacity: 0.8 }));
  scene.add(points);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const mobile = w < 860;
    group.position.set(mobile ? 0 : 2.6, mobile ? 1.6 : 0, 0);
    group.scale.setScalar(mobile ? 0.6 : 1);
  };
  addEventListener("resize", resize); resize();

  let tx = 0, ty = 0, mx = 0, my = 0;
  addEventListener("mousemove", (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  const clock = new THREE.Clock();
  (function render() {
    requestAnimationFrame(render);
    if (!visible) return;
    const t = clock.getElapsedTime() * (reduced ? 0.1 : 1);
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    const sc = Math.min(scrollY / innerHeight, 1);
    knot.rotation.x = t * 0.25 + my * 0.8;
    knot.rotation.y = t * 0.35 + mx * 0.8;
    ico.rotation.x = -t * 0.1; ico.rotation.y = -t * 0.15;
    group.position.y += ((innerWidth < 860 ? 1.6 : 0) + sc * 2 - group.position.y) * 0.1;
    group.rotation.z = sc * 0.6;
    orbs.forEach((o) => {
      const d = o.userData, a = t * d.s + d.o;
      o.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r * d.tilt, Math.sin(a) * d.r);
    });
    points.rotation.y = t * 0.02 + mx * 0.2;
    points.rotation.x = my * 0.2;
    rim.position.x = -5 + Math.sin(t) * 2;
    renderer.render(scene, camera);
  })();
}

/* ---------------- 3D: Contact wave ---------------- */
function contactScene() {
  const canvas = document.getElementById("contact3d");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 3.5, 9); camera.lookAt(0, 0, 0);

  const geo = new THREE.PlaneGeometry(30, 20, 120, 80);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xd4af6a) } },
    vertexShader: `
      uniform float uTime; varying float vH;
      void main(){
        vec3 p = position;
        float h = sin(p.x*0.5 + uTime)*0.5 + sin(p.z*0.6 + uTime*0.8)*0.4 + sin((p.x+p.z)*0.3 - uTime*0.6)*0.6;
        p.y += h; vH = h;
        vec4 mv = modelViewMatrix * vec4(p,1.0);
        gl_PointSize = (2.0 + h) * (12.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vH;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(uColor * (0.6 + vH*0.4), (1.0 - d*2.0) * (0.55 + vH*0.35));
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.position.y = -2;
  scene.add(pts);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener("resize", resize); resize();

  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
  const clock = new THREE.Clock();
  (function render() {
    requestAnimationFrame(render);
    if (!visible) return;
    mat.uniforms.uTime.value = clock.getElapsedTime() * (reduced ? 0.1 : 1);
    renderer.render(scene, camera);
  })();
}

/* ---------------- Portfolio: bot video ---------------- */
(() => {
  const card = document.getElementById("botCard"), video = document.getElementById("botVideo"), btn = document.getElementById("botPlay");
  const caps = document.querySelectorAll("#botCaps .botcap__i"), dots = document.querySelectorAll("#botCaps i");
  const CUES = [0, 4.2, 6.0, 10.8, 15.2, 18.75, 21.35]; // seconds: when each step starts in the video
  let cur = -1, stopped = reduced; // stopped: paused by the visitor (or by the reduced-motion setting)
  const step = () => {
    let i = CUES.length - 1;
    while (i > 0 && video.currentTime < CUES[i]) i--;
    if (i === cur) return;
    cur = i;
    caps.forEach((c, k) => c.classList.toggle("on", k === i));
    dots.forEach((d, k) => d.classList.toggle("on", k <= i));
  };
  const small = matchMedia("(max-width: 860px)");
  const pick = () => {
    const name = `assets/bot/bot-${small.matches ? "card" : "wide"}`;
    if (video.dataset.src === name) return;
    video.dataset.src = name; video.poster = name + ".jpg"; video.src = name + ".mp4";
  };
  const play = () => { if (!stopped) video.play().catch(() => {}); };
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); pick(); small.addEventListener("change", () => { pick(); play(); }); } }, { rootMargin: "800px 0px" });
  near.observe(card);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { pick(); play(); } else video.pause(); }, { threshold: 0.3 }).observe(video);
  video.addEventListener("play", () => card.classList.add("is-playing"));
  video.addEventListener("pause", () => card.classList.remove("is-playing"));
  video.addEventListener("timeupdate", step); video.addEventListener("seeked", step);
  btn.addEventListener("click", () => { stopped = !video.paused; if (stopped) video.pause(); else video.play().catch(() => {}); });
  step();
})();

/* ---------------- 3D: Globe (loaded when the section is near) ---------------- */
const globeCanvas = document.getElementById("globe3d");
const globeIO = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return;
  globeIO.disconnect();
  import("./globe.js").then((m) => m.initGlobe(globeCanvas)).catch((err) => console.warn("Globe unavailable", err));
}, { rootMargin: "900px 0px" });
globeIO.observe(globeCanvas);

try { heroScene(); contactScene(); } catch (e) { console.warn("WebGL unavailable", e); }
