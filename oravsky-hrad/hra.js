import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ZASTAVENIA, VERZIA, FINALE } from "./zastavenia.js?v=5";
import { plynulaPoloha, presneSledovanie, FILTER_VYP } from "../lib/ustalenie.js?v=1";
import { TOKENY, IKONY, vrecko } from "./tokeny.js?v=4";
const $ = (s) => document.querySelector(s), V = "4", V3 = THREE.Vector3;
const param = new URLSearchParams(location.search);
$("#verzia").textContent = "Objav vEDU · " + VERZIA + " · © OpenStreetMap contributors";
const RTG = '<svg viewBox="-16 -16 32 32"><circle r="15.5" fill="#0B2146"/><g fill="#FF9800"><circle r="3"/>' + [0, 120, 240].map((u) => `<path transform="rotate(${u})" d="M-2.6 -4.5L-6.6 -11.4A13.2 13.2 0 0 1 6.6 -11.4L2.6 -4.5A5.2 5.2 0 0 0 -2.6 -4.5Z"/>`).join("") + "</g></svg>";
$("#ilu").innerHTML = RTG + "<span>ilustračný pohľad</span>";

// ---------------- pamäť vreca ----------------
let mam = new Set();
try { mam = new Set(JSON.parse(localStorage.getItem("oravsky-hrad") || "[]")); } catch (e) {}
const uloz = () => { try { localStorage.setItem("oravsky-hrad", JSON.stringify([...mam])); } catch (e) {} $("#pocet").textContent = mam.size + "/5"; };
uloz();

// ---------------- scéna ----------------
const scena3 = { stol: new THREE.Scene() }, svet = new THREE.Group(), model = new THREE.Group();
svet.add(model); model.matrixAutoUpdate = false;
const svetla = () => { const g = new THREE.Group(); g.add(new THREE.HemisphereLight(0xe4efff, 0x8a7a62, 2.0)); const d = new THREE.DirectionalLight(0xfff1da, 2.3); d.position.set(-1.2, 1.6, 2); g.add(d); return g; };
scena3.stol.add(svetla());
const kamStol = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
let renderer = null, mindar = null, kotva = null, ustal = null, rezim = "stol", viditelny = true;
const dom = (p) => new V3(p[0], p[2], -p[1]);                 // [východ, sever, výška] -> súradnice modelu

const rovina = new THREE.Plane(), rovinaM = new THREE.Plane(new V3(1, 0, 0), 1e4), ziar = { value: 0 }, mierkaU = { value: 1 };
const hradMat = [];
function lacny(m) {                                           // jednoduchší materiál = plynulejšie na slabších telefónoch
  const n = new THREE.MeshLambertMaterial({ map: m.map, normalMap: m.normalMap, color: m.color, vertexColors: m.vertexColors, side: m.side, flatShading: m.name.startsWith("Stromy") });
  n.name = m.name; n.clippingPlanes = [rovina];
  n.onBeforeCompile = (s) => {
    s.uniforms.uZiar = ziar; s.uniforms.uMier = mierkaU;
    s.fragmentShader = "uniform float uZiar,uMier;\n" + s.fragmentShader.replace("#include <dithering_fragment>",
      "#include <dithering_fragment>\n#if NUM_CLIPPING_PLANES > 0\n float dz=(clippingPlanes[0].w-dot(vClipPosition,clippingPlanes[0].xyz))/uMier;\n gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.,.66,.12),uZiar*exp(-dz*.55));\n#endif");
  };
  hradMat.push(n); return n;
}
const loader = new GLTFLoader();
const nacitaj = (f, postup) => new Promise((ok, zle) => loader.load(f + "?v=" + V, (g) => ok(g.scene), (e) => postup && e.total && postup(e.loaded / e.total), zle));
let hrad = null; const rezy = {};
async function nacitajHrad() {
  const g = await nacitaj("hrad.glb", (p) => { p = Math.min(p, 1) * 100; $("#nac i").style.width = p + "%"; $("#spusti").textContent = "Načítavam… " + Math.floor(p) + " %"; });
  const mm = new Map();
  g.traverse((o) => { if (o.isMesh) { if (!mm.has(o.material)) mm.set(o.material, lacny(o.material)); o.material = mm.get(o.material); if (/Rieka/.test(o.material.name)) o.material.color.set(0x3f7f96); } });
  hrad = g; model.add(g);
}
function uvolniRez(id) {                                       // v pamäti ostáva vnútro len jedného miesta (slabšie telefóny)
  const p = rezy[id]; delete rezy[id];
  p.then((g) => { model.remove(g); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); }).catch(() => {});
}
function nacitajRez(z) {
  for (const id of Object.keys(rezy)) if (id !== z.id) uvolniRez(id);
  return rezy[z.id] ||= nacitaj(z.rez.subor).then((g) => {
    g.traverse((o) => { if (o.isMesh) { const m = o.material; o.material = new THREE.MeshBasicMaterial({ map: m.map, vertexColors: true, side: THREE.DoubleSide }); if (m.map) { m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.anisotropy = 4; } } });
    g.visible = false; model.add(g); return g;
  }).catch((e) => { delete rezy[z.id]; throw e; });
}
// svetelný pás RTG
const pas = new THREE.Mesh(new THREE.PlaneGeometry(330, 175), new THREE.MeshBasicMaterial({ color: 0xffa51f, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
pas.visible = false; model.add(pas);


// iskry z komína fary
const N_I = 90, iskG = new THREE.BufferGeometry(); iskG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N_I * 3), 3)); iskG.setAttribute("color", new THREE.BufferAttribute(new Float32Array(N_I * 4), 4));
const iskry = new THREE.Points(iskG, new THREE.PointsMaterial({ size: 6 * Math.min(devicePixelRatio, 1.75), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false }));
iskry.visible = false; iskry.frustumCulled = false; model.add(iskry); let iskC = 0;
function hybIskry(dt) {
  if (!iskry.visible) return; iskC += dt; const p = iskG.attributes.position, c = iskG.attributes.color, { z, vietor } = iskry.userData;
  for (let i = 0; i < N_I; i++) {
    const f = i * 0.61803 % 1, u = (iskC * (0.22 + 0.12 * f) + i * 0.37) % 1, d = 13 * u * u + 2 * u, sv = (1 - u) * (0.65 + 0.35 * Math.sin(iskC * 17 + i * 5));
    p.setXYZ(i, z[0] + vietor[0] * d + Math.sin(i * 7.1 + u * 9) * (0.25 + u), z[2] + 5.5 * u - 4 * u * u + Math.sin(i * 3.3 + u * 7) * (0.2 + u * 0.8), -(z[1] + vietor[1] * d) + Math.cos(i * 5.7 + u * 8) * (0.25 + u));
    c.setXYZW(i, 1, 0.42 - 0.34 * u, 0.02, Math.min(1, sv * 1.6));
  }
  p.needsUpdate = c.needsUpdate = true;
}

// ---------------- pohľad: cieľ, šírka záberu v metroch, otočenie, sklon ----------------
const PREHLAD = { ciel: dom([-3, 32, 52]), sirka: 185, yaw: 0, sklon: 12 };
const uhol = (n) => Math.atan2(n[0], n[1]);                   // rez smeruje k divákovi (von = -n)
PREHLAD.yaw = uhol([0.92711, -0.37479]) - 0.35;
const P = { ciel: PREHLAD.ciel.clone(), sirka: 900, yaw: PREHLAD.yaw - 1.6, sklon: 40 }, C = { ciel: PREHLAD.ciel.clone(), sirka: PREHLAD.sirka, yaw: PREHLAD.yaw, sklon: PREHLAD.sklon };
let zoom = 1, rychlost = 2.4;
let domov = PREHLAD, volne = true;                            // volne = dá sa posúvať (počas letu do studne nie)
const nastav = (p, r = 2.4) => { domov = p; posunute(false); C.ciel.copy(p.ciel); C.sirka = p.sirka; let d = (p.yaw - C.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; C.yaw += d; C.sklon = p.sklon; zoom = 1; rychlost = r;
  if (p.presne && rezim === "ar" && viditelny) {               // nad papierom sa hrad natočí podľa toho, odkiaľ sa telefón práve pozerá
    const k = svet.worldToLocal(new V3()), v = THREE.MathUtils.radToDeg(Math.atan2(k.y, Math.hypot(k.x, k.z)));
    C.sklon = Math.min(80, Math.max(-20, p.sklon - v - 26)); C.yaw += Math.atan2(k.x, k.z); C.sirka = p.sirka * 1.2;
  } };
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
let posunY = 0;
function poloz() {
  const s = 1 / P.sirka, ar = rezim === "ar";
  mierkaU.value = s;
  model.matrix.makeRotationX(THREE.MathUtils.degToRad(P.sklon + (ar ? 26 : 0)));
  model.matrix.multiply(m1.makeRotationY(P.yaw)).multiply(m1.makeScale(s, s, s)).multiply(m2.makeTranslation(-P.ciel.x, -P.ciel.y, -P.ciel.z));
  svet.position.set(0, ar ? 0 : posunY, ar ? 0.28 : 0);
  svet.updateMatrixWorld(true);
  if (kotva && ar) mierkaU.value = s * kotva.group.matrixWorld.getMaxScaleOnAxis();
  rovina.copy(rovinaM).applyMatrix4(model.matrixWorld);
}

// ---------------- prechody ----------------
const behy = new Set();
const beh = (ms, f) => new Promise((ok) => { const b = { t: 0, ms, f, ok }; behy.add(b); });
const jemne = (u) => u * u * (3 - 2 * u);
const cakaj = (ms) => beh(ms, () => {});

// ---------------- ovládanie ----------------
// jeden prst otáča, dva prsty približujú a posúvajú; na počítači koliesko a pravé tlačidlo
function posunute(ano) { $("#domov").hidden = !ano; }
const zv = (f) => { const z0 = zoom; zoom = Math.min(7, Math.max(0.55, zoom * f)); rychlost = 6; posunute(true); return zoom / z0; };
$("#plus").onclick = () => zv(1.25); $("#minus").onclick = () => zv(0.8);
$("#domov").onclick = () => nastav(domov, 4);
const bp = new V3(), bq = new V3(), HR = [dom([-150, -150, -5]), dom([150, 150, 115])];
function podPrstom(x, y, v) {                                 // bod modelu pod prstom, v hĺbke stredu otáčania
  const kam = kamera(), z = v.copy(P.ciel).applyMatrix4(model.matrixWorld).project(kam).z;
  return model.worldToLocal(v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, z).unproject(kam));
}
function posun(d) {
  if (!volne) return;
  for (const c of [C.ciel, P.ciel]) { c.add(d); c.x = Math.min(HR[1].x, Math.max(HR[0].x, c.x)); c.y = Math.min(HR[1].y, Math.max(HR[0].y, c.y)); c.z = Math.min(HR[0].z, Math.max(HR[1].z, c.z)); }
  posunute(true);
}
const tahaj = (x0, y0, x1, y1) => { podPrstom(x0, y0, bp); podPrstom(x1, y1, bq); posun(bp.sub(bq)); };
const zvNa = (f, x, y) => { const k = zv(f); if (volne && k !== 1) { podPrstom(x, y, bp); C.ciel.add(bp.sub(P.ciel).multiplyScalar(1 - 1 / k)); } };
function otoc(dx, dy) {
  C.yaw += dx * 0.008;
  if (aktRez) { const s = uhol(akt.rez.n); C.yaw = Math.min(s + 0.95, Math.max(s - 0.95, C.yaw)); }   // pri RTG sa rez neotočí chrbtom
  naklon(dy * 0.25); rychlost = Math.max(rychlost, 14); posunute(true);
}
{ const prsty = new Map(), el = $("#ar"); let pred = null, draha = 0;   // prst môže začať aj na čísle alebo na predmete
  const dva = () => { const [a, b] = [...prsty.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
  addEventListener("pointerdown", (e) => { if (!e.target.closest("#ar,#ziara,.bod")) return; if (!prsty.size) draha = 0; prsty.set(e.pointerId, [e.clientX, e.clientY, e.button === 2 || e.shiftKey]); pred = prsty.size === 2 ? dva() : null; });
  addEventListener("click", (e) => { if (draha > 12 && e.target.closest("#ziara,.bod")) { e.stopPropagation(); e.preventDefault(); } draha = 0; }, true);   // ťahanie nie je ťuknutie
  addEventListener("pointermove", (e) => {
    const p = prsty.get(e.pointerId); if (!p || !viditelny) return; const x = p[0], y = p[1];
    p[0] = e.clientX; p[1] = e.clientY; draha += Math.hypot(p[0] - x, p[1] - y);
    if (prsty.size === 1) { if (p[2]) tahaj(x, y, p[0], p[1]); else otoc(p[0] - x, p[1] - y); }
    if (prsty.size === 2 && pred) { const n = dva(); tahaj(pred.x, pred.y, n.x, n.y); if (pred.d > 20 && n.d > 20) zvNa(n.d / pred.d, n.x, n.y); pred = n; }
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (e) => { prsty.delete(e.pointerId); pred = prsty.size === 2 ? dva() : null; });
  el.addEventListener("wheel", (e) => { e.preventDefault(); if (viditelny) zvNa(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  for (const t of ["gesturestart", "gesturechange"]) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
}
function naklon(d) { C.sklon = Math.min(80, Math.max(-20, C.sklon + d)); }

// ---------------- panel ----------------
function panel(nadpis, text, tl = [], otazka = false) {
  $("#nadpis").textContent = nadpis; $("#text").textContent = text;
  const t = $("#tlac"); t.innerHTML = ""; t.className = otazka ? "otazka" : ""; t.hidden = !tl.length;
  for (const b of tl) { const e = document.createElement("button"); if (b.ikona) { e.id = "rtg"; e.innerHTML = b.ikona; } e.append(b.text); if (b.hl) e.className = "hl"; e.onclick = () => b.ak(e); t.append(e); }
  vyska();
}
function vyska() { const h = innerWidth > innerHeight && innerHeight <= 520 ? 0 : $("#panel").offsetHeight; $("#ovl").style.bottom = h + "px"; posunCiel = h / innerHeight / 2; }
let posunCiel = 0, novyPapier = false;

// ---------------- hra ----------------
let stav = "prehlad", akt = null, aktRez = null, token = null, krok = 0;   // krok = poradové číslo zastavenia, zruší staré prechody
const bodyEl = ZASTAVENIA.map((z, i) => { const b = document.createElement("button"); b.className = "bod"; b.textContent = i + 1; b.setAttribute("aria-label", z.nazov); b.onclick = () => otvor(z); $("#body").append(b); return b; });
function farbyBodov() { bodyEl.forEach((b, i) => { b.classList.toggle("caka", !ZASTAVENIA[i].hotovo); b.classList.toggle("mam", mam.has(ZASTAVENIA[i].id)); }); }
function prehlad() {
  krok++; volne = true; stav = "prehlad"; akt = null; nastav(PREHLAD); farbyBodov();
  $("#ilu").hidden = $("#hlbka").hidden = $("#ziara").hidden = true;
  if (token) { model.remove(token); token = null; }
  iskry.visible = false; koniecFinale(); zavriRez();
  const vsetko = mam.size >= 5;
  panel("Vyberte si miesto", vsetko ? "Máte všetkých päť predmetov. Otvorte vrece, alebo si miesta pozrite znova." : "Prstom hrad otáčate, dvoma prstami ho priblížite a posuniete. Ťuknite na číslo.", vsetko ? [{ text: "Otvoriť vrece", hl: true, ak: finale }] : []);
}
function otvor(z) {
  if (!z.hotovo) { panel(z.nazov, "Toto miesto pripravujeme."); return; }
  krok++; stav = "zastavenie"; akt = z; nacitajRez(z).catch(() => {});
  nastav({ presne: true, ciel: dom(z.pohlad.ciel), sirka: z.pohlad.sirka, yaw: uhol(z.rez.n) + THREE.MathUtils.degToRad(z.pohlad.bok), sklon: z.pohlad.sklon });
  panel(z.nazov, z.prilet, [{ text: "RTG", ikona: RTG, hl: true, ak: rtg }, { text: "Späť", ak: prehlad }]);
}
const RED = 150;                                              // odkiaľ pás začína [m pred rezom]
function rovinaNa(z, o) { rovinaM.normal.set(z.rez.n[0], 0, -z.rez.n[1]); rovinaM.constant = -(z.rez.off - o);
  pas.quaternion.setFromUnitVectors(new V3(0, 0, 1), rovinaM.normal); pas.position.copy(dom([0, 45, 65])); pas.position.addScaledVector(rovinaM.normal, -rovinaM.distanceToPoint(pas.position)); }
async function rtg(btn) {
  const z = akt, k = krok; btn.disabled = true;
  let g; try { g = await nacitajRez(z); } catch (e) { if (k === krok) panel(z.nazov, "Vnútro hradu sa nepodarilo načítať. Skontrolujte internet a skúste to znova.", [{ text: "RTG", ikona: RTG, hl: true, ak: rtg }, { text: "Späť", ak: prehlad }]); return; }
  if (k !== krok) return;
  stav = "rtg"; aktRez = g; g.visible = true; pas.visible = true; $("#ilu").hidden = false;
  panel(z.nazov, "RTG svieti cez múry…");
  volne = false; nastav({ presne: true, ciel: dom(z.pohladRtg.ciel), sirka: z.pohladRtg.sirka, yaw: uhol(z.rez.n) + THREE.MathUtils.degToRad(z.pohladRtg.bok), sklon: z.pohladRtg.sklon });   // najprv sa hrad natočí rezom k dieťaťu
  rovinaNa(z, RED); ziar.value = 1; await cakaj(900); if (k !== krok) return;
  await beh(3200, (u) => { if (k !== krok) return; rovinaNa(z, RED * (1 - jemne(u))); ziar.value = Math.min(1, (1 - u) * 6); });
  if (k !== krok) return;
  pas.visible = false; ziar.value = 0;
  if (z.iskry) { iskry.userData = z.iskry; iskry.visible = true; }
  panel(z.nazov, z.rtg);
  token = TOKENY[z.token.typ](); token.scale.setScalar(z.token.mier || 1); token.position.copy(dom(z.token.kde)); model.add(token);
  if (z.let) {
    const L = z.let, a = dom(L.od), b = dom(L.po), s0 = C.sirka, h = $("#hlbka"); await cakaj((L.pred || 0.9) * 1000); if (k !== krok) return;
    h.hidden = !L.metre;
    await beh(L.trvanie * 1000, (u) => { if (k !== krok) return; const q = jemne(u); rychlost = 9; C.ciel.lerpVectors(a, b, q); C.sirka = THREE.MathUtils.lerp(s0, L.sirka, Math.min(1, q * 3)); if (L.metre) h.innerHTML = Math.round(q * L.metre) + " m<small>pod nádvorím</small>"; });
    if (k !== krok) return;
  }
  volne = true; domov = { presne: true, ciel: C.ciel.clone(), sirka: C.sirka, yaw: uhol(z.rez.n), sklon: z.pohladRtg.sklon };
  stav = "predmet"; $("#ziara").hidden = false;
  panel(z.nazov, z.najdene, [{ text: "Vziať predmet", hl: true, ak: otazka }, { text: "Späť", ak: prehlad }]);
}
$("#ziara").onclick = () => otazka();
function otazka() {
  if (stav !== "predmet") return; const z = akt; stav = "otazka"; $("#ziara").hidden = true;
  const odp = [{ text: z.dobre, ak: () => vezmi(z) }, { text: z.zle, ak: (e) => { e.classList.add("zle"); e.disabled = true; $("#text").textContent = z.pomocka; vyska(); } }];
  if (Math.random() < 0.5) odp.reverse();
  panel(z.otazka, "", odp, true);
}
async function vezmi(z) {
  const k = krok; stav = "vrece"; const uz = mam.has(z.id); mam.add(z.id);
  panel("Správne!", z.predmet + " letí do vreca.");
  const o = token.position.clone(), s = token.scale.x; await beh(650, (u) => { if (token) { token.position.y = o.y + jemne(u) * 3; token.scale.setScalar(s * (1 + u * 1.4)); } });
  if (k !== krok) return uloz();
  const od = token.position.clone(), s1 = token.scale.x, r = $("#vrece").getBoundingClientRect(), kam = kamera(), c = new V3();
  await beh(800, (u) => { if (!token) return; const q = jemne(u);
    const d = token.getWorldPosition(new V3()).project(kam).z; c.set((r.left + r.width / 2) / innerWidth * 2 - 1, 1 - (r.top + r.height / 2) / innerHeight * 2, d).unproject(kam); model.worldToLocal(c);
    token.position.lerpVectors(od, c, q); token.scale.setScalar(s1 * (1 - q * 0.85)); });
  uloz(); $("#vrece").classList.remove("skok"); void $("#vrece").offsetWidth; $("#vrece").classList.add("skok");
  if (k !== krok) return; if (token) { model.remove(token); token = null; }
  panel(z.predmet + (uz ? " už máte" : " je vo vreci"), mam.size >= 5 ? "Máte všetkých päť predmetov!" : "Predmety si telefón zapamätá.", mam.size >= 5 ? [{ text: "Otvoriť vrece", hl: true, ak: finale }, { text: "Späť na hrad", ak: prehlad }] : [{ text: "Späť na hrad", hl: true, ak: prehlad }]);
}
async function zavriRez() {
  if (!aktRez) return; const g = aktRez; aktRez = null; pas.visible = false; ziar.value = 0;
  const k = krok, c0 = rovinaM.constant;
  await beh(900, (u) => { if (k === krok) rovinaM.constant = c0 + jemne(u) * RED; });
  if (aktRez !== g) g.visible = false; if (k === krok) rovinaM.constant = 1e4;
}
$("#vrece").onclick = () => {
  $("#vtext").textContent = mam.size ? `Máte ${mam.size} z 5 predmetov.` : "Zatiaľ je prázdne. Predmety nájdete cez RTG.";
  $("#mriezka").innerHTML = ZASTAVENIA.map((z) => mam.has(z.id) ? `<div class="mam">${IKONY[z.token.typ]}<span>${z.predmet}<br>${z.rok}</span></div>` : "<div><b>?</b><span>" + z.nazov + "</span></div>").join("");
  $("#otvor").hidden = mam.size < 5; $("#vrecko").hidden = false;
};
$("#otvor").onclick = () => { $("#vrecko").hidden = true; finale(); };
$("#vspat").onclick = () => { $("#vrecko").hidden = true; };
$("#odznova").onclick = () => { mam.clear(); uloz(); $("#vrecko").hidden = true; prehlad(); };

// ---------------- finále: zoradenie predmetov a príbeh hradu ----------------
const fin = new THREE.Group(); fin.visible = false; scena3.stol.add(fin); let finVrece = null, finT = null;
function koniecFinale() { if (!fin.visible) return; fin.visible = false; svet.visible = true; if (finT) { fin.remove(finT); finT = null; } document.body.classList.remove("fin"); }
const karta = (z, el = "button") => { const e = document.createElement(el); e.className = "karta"; e.innerHTML = IKONY[z.typ || z.token.typ] + `<span>${z.predmet}</span><b>${z.rok}</b>`; return e; };
function finale() {
  krok++; stav = "finale"; akt = null; aktRez = null; if (token) { model.remove(token); token = null; }
  iskry.visible = pas.visible = false; ziar.value = 0; rovinaM.constant = 1e4; for (const id of Object.keys(rezy)) uvolniRez(id);
  $("#ilu").hidden = $("#hlbka").hidden = $("#ziara").hidden = true;
  if (rezim === "ar") spustiStol();                             // vrece sa otvára na obrazovke, papier netreba držať v zábere
  document.body.classList.add("fin"); svet.visible = false; fin.visible = true; posunute(false);
  if (!finVrece) { finVrece = vrecko(0xc9a56b, 0xff9800); fin.add(finVrece); }
  finVrece.scale.setScalar(0.23); finVrece.position.set(0, 0, 0);
  const poradie = [...ZASTAVENIA].sort((a, b) => a.rok - b.rok), pomiesane = [2, 4, 0, 3, 1].map((i) => poradie[i]); let n = 0;
  panel("Vrece je plné", FINALE.uvod); const t = $("#tlac"); t.className = "karty"; t.hidden = false;
  for (const z of pomiesane) {
    const e = karta(z); t.append(e);
    e.onclick = () => {
      if (z !== poradie[n]) { e.classList.remove("nie"); void e.offsetWidth; e.classList.add("nie"); $("#text").textContent = FINALE.zle; vyska(); return; }
      n++; e.disabled = true; e.classList.add("ano"); e.style.order = n - 9; $("#text").textContent = FINALE.uvod; vyska();
      if (n === 5) { const k = krok; cakaj(900).then(() => { if (k === krok) pribeh([...poradie, FINALE.bonus], 0); }); }
    };
  }
  vyska();
}
async function pribeh(P_, i) {                                  // predmet vyletí z vreca a prehovorí
  const k = krok, z = P_[i]; if (finT) fin.remove(finT);
  const vr = finVrece, y0 = vr.position.y, s0 = vr.scale.x; finT = TOKENY[z.typ || z.token.typ](); finT.scale.setScalar(0.001); fin.add(finT); const t = finT;
  panel(z.predmet + " · " + z.rok, z.pribeh, [{ text: "Ďalej", hl: true, ak: () => { krok++; i + 1 < P_.length ? pribeh(P_, i + 1) : zaver(P_); } }]);
  await beh(1100, (u) => { if (k !== krok) return; const q = jemne(u); vr.position.y = THREE.MathUtils.lerp(y0, -0.36, q); vr.scale.setScalar(THREE.MathUtils.lerp(s0, 0.13, q)); const w = jemne(Math.max(0, (u - 0.25) / 0.75)); t.position.set(0, THREE.MathUtils.lerp(-0.25, 0.1, w), 0.05); t.scale.setScalar(0.02 + 0.2 * w); });
}
function zaver(P_) {
  if (finT) { fin.remove(finT); finT = null; } finVrece.position.y = 0.05; finVrece.scale.setScalar(0.23);
  panel("Príbeh hradu", FINALE.zaver + " " + FINALE.list, [{ text: "Späť na hrad", hl: true, ak: prehlad }]);
  const os = document.createElement("div"); os.className = "karty os"; for (const z of P_.slice(0, 5)) { const e = karta(z, "div"); os.append(e); } $("#tlac").prepend(os); vyska();
}

// ---------------- úvodné video bez pozadia (hore farba, dole maska); hrad sa ukáže až po ňom ----------------
const PV = { farba: 1136 / 1696, maska: 560 / 1696, pomer: 640 / 1136 };
const vid = document.createElement("video"); vid.muted = vid.playsInline = true; vid.setAttribute("playsinline", ""); vid.setAttribute("muted", ""); vid.preload = "auto";
const uv = { scena: new THREE.Scene(), kam: new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), plocha: null, bezi: false, konci: false, stoji: 0, cas: -1, x: 0, y: 0 };
let zvukCtx = null, zvukBuf = null, zvukHra = null;
const video = fetch("uvod.mp4?v=" + V).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { vid.src = URL.createObjectURL(b); vid.load(); return true; }).catch(() => false);
const zvukData = fetch("uvod.mp3?v=" + V).then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null);
function odomkni() {                                          // musí bežať priamo v ťuknutí, inak iPhone video ani zvuk nepustí
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; zvukCtx = new (window.AudioContext || window.webkitAudioContext)(); zvukCtx.resume(); zvukData.then((d) => d && zvukCtx && zvukCtx.decodeAudioData(d, (b) => { zvukBuf = b; }, () => {})); } catch (e) {}
  if (vid.src) vid.play().then(() => { if (!uv.bezi) { vid.pause(); vid.currentTime = 0; } }).catch(() => {});
}
function ticho() { if (zvukHra) { try { zvukHra.stop(); } catch (e) {} zvukHra = null; } }
async function uvod() {
  document.body.classList.add("uvod"); stav = "uvod"; svet.visible = false; $("#preskoc").hidden = false;
  const ok = await Promise.race([video, new Promise((x) => setTimeout(x, 12000))]); if (stav !== "uvod") return;
  if (!ok) return koniecUvodu();
  const t = new THREE.VideoTexture(vid); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  uv.plocha = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, uniforms: { map: { value: t }, sila: { value: 0 } },
    vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 vUv;uniform sampler2D map;uniform float sila;void main(){float y=clamp(vUv.y,.004,.996);vec3 f=texture2D(map,vec2(vUv.x,${1 - PV.farba}+y*${PV.farba})).rgb;float a=clamp((texture2D(map,vec2(vUv.x,y*${PV.maska})).g-.03)/.93,0.,1.);if(a<.01)discard;gl_FragColor=vec4(min(f,vec3(a)),a)*sila;}` }));
  uv.plocha.frustumCulled = false; uv.scena.add(uv.plocha); vid.currentTime = 0; uv.bezi = true;
}
function hybUvod(dt) {
  if (!uv.plocha) return;
  const hraj = uv.bezi && viditelny && !document.hidden, u = uv.plocha.material.uniforms.sila, c = innerWidth / innerHeight;
  if (uv.bezi) {
    if (hraj && vid.paused && !vid.ended) vid.play().catch(() => {});
    if (!hraj && !vid.paused) vid.pause();
    const ide = hraj && !vid.paused && vid.currentTime > 0 && !vid.ended;
    if (ide && !zvukHra && zvukBuf && zvukCtx.state === "running" && vid.currentTime < zvukBuf.duration) { zvukHra = zvukCtx.createBufferSource(); zvukHra.buffer = zvukBuf; zvukHra.connect(zvukCtx.destination); zvukHra.start(0, vid.currentTime); }
    if (!hraj) ticho();
    uv.stoji = hraj && vid.currentTime === uv.cas ? uv.stoji + dt : 0; uv.cas = vid.currentTime;
    if (vid.ended || vid.error || uv.stoji > 6) return koniecUvodu();      // video sa nepohlo: dieťa nečaká, ide rovno na hrad
    if (vid.currentTime > 0) u.value = viditelny ? Math.min(1, u.value + dt * 3) : Math.max(0, u.value - dt * 4);
  } else { u.value -= dt * 2; if (u.value <= 0) return ukazHrad(); }
  // takmer na celú obrazovku, čelom k dieťaťu; jemne sleduje, kde je papier
  let x = 0, y = 0; if (rezim === "ar" && viditelny) { q.setFromMatrixPosition(kotva.group.matrixWorld).project(mindar.camera); x = Math.max(-.04, Math.min(.04, q.x)); y = Math.max(-.08, Math.min(.08, q.y)); }
  const f = 1 - Math.exp(-dt * 6); uv.x += (x - uv.x) * f; uv.y += (y - uv.y) * f;
  const sy = Math.min(1, c / PV.pomer); uv.plocha.scale.set(sy * PV.pomer / c, sy, 1); uv.plocha.position.set(uv.x, uv.y, 0);
}
function koniecUvodu() {                                      // video sa rozplynie, potom vyrastie hrad
  if (stav !== "uvod") return; uv.bezi = false; ticho(); vid.pause(); $("#preskoc").hidden = true;
  if (!uv.plocha) ukazHrad();
}
function ukazHrad() {
  zahodUvod(); document.body.classList.remove("uvod"); svet.visible = true; P.sirka = 900; P.yaw = PREHLAD.yaw - 1.6; P.sklon = 40; prehlad(); rozmer();
}
function zahodUvod() {                                        // uvoľní pamäť telefónu
  if (uv.plocha) { uv.plocha.material.uniforms.map.value.dispose(); uv.plocha.material.dispose(); uv.plocha.geometry.dispose(); uv.scena.clear(); uv.plocha = null; }
  const u = vid.src; vid.removeAttribute("src"); vid.load(); if (u) URL.revokeObjectURL(u); if (zvukCtx) { zvukCtx.close().catch(() => {}); zvukCtx = zvukBuf = null; }
}
$("#preskoc").onclick = koniecUvodu;

// ---------------- kamera: papier alebo stôl ----------------
const kamera = () => rezim === "ar" ? mindar.camera : kamStol;
async function spustiAR() {
  if (!mindar) {
    const { MindARThree } = await import("../lib/mindar-image-three.prod.js?v=2");
    presneSledovanie(); mindar = new MindARThree({ container: $("#ar"), imageTargetSrc: "targets.mind?v=" + V, uiLoading: "no", uiScanning: "no", uiError: "no", ...FILTER_VYP, missTolerance: 30, warmupTolerance: 3 });
    renderer = mindar.renderer; pripravRenderer();
    kotva = mindar.addAnchor(0); ustal = plynulaPoloha(kotva);
    const papier = new THREE.Mesh(new THREE.PlaneGeometry(1.129, 1.597), new THREE.MeshBasicMaterial({ color: 0xf4f1ea, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 0.8, depthWrite: false, depthTest: false })); papier.position.y = -0.106; papier.renderOrder = -1; kotva.group.add(papier);
    mindar.scene.add(svetla());
    kotva.onTargetFound = () => { $("#mier").hidden = true; viditelny = true; window.__najdene = true; if (novyPapier) { novyPapier = false; svet.updateWorldMatrix(true, false); nastav(domov); } };
    kotva.onTargetLost = () => { if (rezim === "ar") { $("#mier").hidden = false; viditelny = false; } };
  }
  kotva.visible = false; kotva.group.visible = false;       // pri návrate na papier hľadaj list nanovo
  await mindar.start();
  rezim = "ar"; viditelny = false; novyPapier = true; document.body.classList.remove("stol"); $("#mier").hidden = false; $("#poloz").textContent = "Bez papiera"; kotva.group.add(svet);
}
function spustiStol() {
  if (mindar && rezim === "ar") { try { mindar.stop(); } catch (e) {} }
  if (!renderer) { renderer = new THREE.WebGLRenderer({ antialias: devicePixelRatio < 2, alpha: true }); $("#ar").append(renderer.domElement); pripravRenderer(); }
  rezim = "stol"; viditelny = true; document.body.classList.add("stol"); $("#mier").hidden = true; $("#poloz").textContent = "Späť na papier"; scena3.stol.add(svet); nastav(domov); rozmer();
}
function pripravRenderer() { renderer.localClippingEnabled = true; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setClearColor(0, 0); renderer.setAnimationLoop(slucka); }
function rozmer() {
  vyska(); if (rezim !== "stol" || !renderer) return; const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); Object.assign(renderer.domElement.style, { position: "absolute", left: 0, top: 0 });
  kamStol.aspect = w / h; const t = Math.tan(THREE.MathUtils.degToRad(15)); kamStol.position.z = Math.max(0.5 / (t * Math.min(1, kamStol.aspect)), 0.5 / t); kamStol.updateProjectionMatrix(); kamStol.updateMatrixWorld();
}
addEventListener("resize", () => setTimeout(rozmer, 60));
$("#poloz").onclick = async () => {
  $("#poloz").disabled = true;
  try { if (rezim === "ar") spustiStol(); else await spustiAR(); } catch (e) { console.warn(e); spustiStol(); panel($("#nadpis").textContent, "Kamera nie je dostupná. Pokračujte bez nej."); }
  $("#poloz").disabled = false;
};
async function zacni(ar) {
  $("#spusti").disabled = $("#bez").disabled = true; $("#chyba").textContent = ""; odomkni();
  try { if (ar) await spustiAR(); else spustiStol(); }
  catch (e) { console.warn(e); $("#chyba").textContent = "Kamera sa nespustila. Povoľte ju v prehliadači alebo pokračujte bez kamery."; $("#spusti").disabled = $("#bez").disabled = false; return; }
  $("#start").hidden = true; $("#hra").hidden = false; uvod(); rozmer();
}
$("#spusti").onclick = () => zacni(true); $("#bez").onclick = () => zacni(false);

// ---------------- slučka ----------------
let cas0 = 0, kyv = 0; const q = new V3(); let fps = 0;
function naObraz(el, bod, kam) {
  q.copy(bod).applyMatrix4(model.matrixWorld).project(kam); const x = (q.x + 1) / 2 * innerWidth, y = (1 - q.y) / 2 * innerHeight, ok = viditelny && q.z < 1 && x > 10 && x < innerWidth - 10 && y > 60 && y < innerHeight - 40;
  el.style.visibility = ok ? "visible" : "hidden"; if (ok) el.style.transform = `translate(${x}px,${y}px)`;
}
// čísla na hrade sa nesmú prekrývať: v obraze sa od seba odtlačia
function rozloz(kam) {
  const b = ZASTAVENIA.map((z) => { q.copy(dom(z.bod)).applyMatrix4(model.matrixWorld).project(kam); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight - 26]; });
  for (let n = 0; n < 12; n++) for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) { let dx = b[i][0] - b[j][0], dy = b[i][1] - b[j][1]; const d = Math.hypot(dx, dy) || 1, o = (58 - d) / 2; if (o > 0) { dx *= o / d; dy *= o / d; b[i][0] += dx; b[i][1] += dy; b[j][0] -= dx; b[j][1] -= dy; } }
  b.forEach(([x, y], i) => { const e = bodyEl[i], ok = viditelny && x > 16 && x < innerWidth - 16 && y > 70 && y < innerHeight - 60; e.style.visibility = ok ? "visible" : "hidden"; if (ok) e.style.transform = `translate(${x}px,${y}px)`; });
}
function slucka(t) {
  const dt = Math.min(0.1, (t - cas0) / 1000 || 0.016); cas0 = t; if (ustal && rezim === "ar") ustal(dt); fps += (1 / dt - fps) * 0.05;
  if (viditelny) for (const b of [...behy]) { b.t += dt * 1000; const u = Math.min(1, b.t / b.ms); b.f(u); if (u >= 1) { behy.delete(b); b.ok(); } }   // bez papiera sa dej zastaví
  const f = 1 - Math.exp(-dt * rychlost); P.ciel.lerp(C.ciel, f); P.sirka += (C.sirka / zoom - P.sirka) * f; P.yaw += (C.yaw - P.yaw) * f; P.sklon += (C.sklon - P.sklon) * f;
  posunY += (posunCiel * 2 * kamStol.position.z * Math.tan(THREE.MathUtils.degToRad(15)) * 0.9 - posunY) * f;
  kyv += dt; if (token) token.rotation.y = Math.sin(kyv * 1.3) * 0.7 - P.yaw;   // predmet sa kýve čelom k dieťaťu
  hybIskry(dt);
  if (fin.visible) { fin.position.y = posunY; finVrece.rotation.y += dt * 0.35; if (finT) finT.rotation.y = Math.sin(kyv * 1.1) * 0.75; }
  poloz(); const kam = kamera();
  const pr = stav === "prehlad"; bodyEl.forEach((b) => { b.hidden = !pr; }); if (pr) rozloz(kam);
  if (!$("#ziara").hidden && token) naObraz($("#ziara"), token.position, kam);
  hybUvod(dt);
  renderer.render(rezim === "ar" ? mindar.scene : scena3.stol, kam);
  if (uv.plocha) { renderer.autoClear = false; renderer.render(uv.scena, uv.kam); renderer.autoClear = true; }
}
window.__stav = () => ({ rezim, stav, viditelny, fps: Math.round(fps), troj: renderer.info.render.triangles, volania: renderer.info.render.calls, mam: [...mam], P: { ...P, ciel: P.ciel.toArray() } });
window.__hra = { uv, vid, zvuk: () => !!zvukHra, iskry, finale, mam, otvor, ZASTAVENIA, P, C };
nacitajHrad().then(() => { $("#nac i").style.width = "100%"; $("#spusti").textContent = "Spustiť kameru"; $("#spusti").disabled = $("#bez").disabled = false; if (param.has("stol")) zacni(false); })
  .catch((e) => { console.error(e); $("#spusti").textContent = "Chyba načítania"; $("#chyba").textContent = "Hrad sa nepodarilo načítať. Skontrolujte internet a obnovte stránku."; });
