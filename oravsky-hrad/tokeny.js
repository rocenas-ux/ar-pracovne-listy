// Predmety do vreca: malé 3D modely a ikony. Sú to symboly vymyslené pre tento zážitok, nie skutočné exponáty.
import * as THREE from "three";
const L = (color, o = {}) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...o });
const M = (g, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); return k; };

function vedro() {
  const g = new THREE.Group(), dr = L(0xa8683a, { flatShading: true }), dr2 = L(0x8c5128, { flatShading: true }), ko = L(0x59616b), N = 14, h = 1.5;
  for (let i = 0; i < N; i++) { const u = Math.PI * 2 / N; g.add(M(new THREE.CylinderGeometry(0.78, 0.6, h + (i % 3) * 0.03, 2, 1, true, i * u + 0.02, u - 0.04), i % 2 ? dr : dr2)); }
  const dno = M(new THREE.CircleGeometry(0.62, 18), dr2, 0, -h / 2 + 0.1); dno.rotation.x = -Math.PI / 2; g.add(dno);
  for (const [y, r] of [[0.45, 0.755], [-0.42, 0.655]]) g.add(M(new THREE.CylinderGeometry(r + 0.03, r + 0.005, 0.15, 24, 1, true), ko, 0, y));
  const u = M(new THREE.TorusGeometry(0.78, 0.045, 6, 20, Math.PI), ko, 0, 0.55); u.rotation.x = 0.12; g.add(u);
  return g;
}
function platno(w, h, f) { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function listina() {
  const g = new THREE.Group();
  const t = platno(256, 320, (c) => {
    const p = c.createLinearGradient(0, 0, 256, 320); p.addColorStop(0, "#f1dcae"); p.addColorStop(1, "#dcbd84"); c.fillStyle = p; c.fillRect(0, 0, 256, 320);
    c.strokeStyle = "#5a3a1c"; c.lineCap = "round"; c.lineWidth = 3;
    for (let r = 0; r < 11; r++) { c.beginPath(); for (let x = r ? 28 : 78; x < (r === 10 ? 150 : 228); x += 4) { const y = 48 + r * 21 + Math.sin(x * 1.7 + r * 3) * 3.4 * (Math.sin(x * 0.31 + r) > -0.75); x % 44 < 6 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    c.fillStyle = "#a3261b"; c.fillRect(28, 32, 36, 34); c.strokeStyle = "#f1dcae"; c.lineWidth = 4; c.strokeRect(36, 40, 20, 18);
  });
  const p = new THREE.PlaneGeometry(1.35, 1.6, 1, 14), a = p.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, 0.1 * Math.cos(a.getY(i) * 2.6)); p.computeVertexNormals();
  g.add(M(p, L(0xffffff, { map: t })));
  for (const s of [1, -1]) { const v = M(new THREE.CylinderGeometry(0.12, 0.12, 1.42, 14), L(0xd9b983), 0, s * 0.84, -0.02); v.rotation.z = Math.PI / 2; g.add(v); const k = M(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 10), L(0x6d4122), 0, s * 0.84, -0.02); k.rotation.z = Math.PI / 2; g.add(k); }
  for (const x of [-0.06, 0.06]) { const s = M(new THREE.PlaneGeometry(0.06, 0.4), L(0xa3261b), 0.35 + x, -1.05, 0.1); s.rotation.z = x * 2; g.add(s); }
  const pe = M(new THREE.CylinderGeometry(0.27, 0.27, 0.09, 24), L(0xb8281c), 0.35, -1.3, 0.1); pe.rotation.x = Math.PI / 2; g.add(pe);
  for (const z of [0.15, 0.05]) { g.add(M(new THREE.TorusGeometry(0.2, 0.025, 6, 22), L(0x8c1a12), 0.35, -1.3, z)); g.add(M(new THREE.CircleGeometry(0.1, 5), L(0x8c1a12), 0.35, -1.3, z + (z > 0.1 ? 0.002 : -0.002))); }
  g.children.forEach((k) => { k.position.y += 0.2; }); return g;
}
function mincaTvar() { const g = new THREE.Group(); g.add(M(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), L(0xf0b429))); for (const y of [0.027, -0.027]) { const t = M(new THREE.TorusGeometry(0.15, 0.014, 5, 18), L(0xb97a12), 0, y); t.rotation.x = Math.PI / 2; g.add(t); } return g; }
export function vrecko(farba, snura) {
  const g = new THREE.Group(), b = [[0, -0.8], [0.5, -0.78], [0.76, -0.55], [0.82, -0.2], [0.68, 0.18], [0.42, 0.42], [0.24, 0.52], [0.34, 0.68], [0.5, 0.86]].map((p) => new THREE.Vector2(...p));
  const t = new THREE.LatheGeometry(new THREE.SplineCurve(b).getPoints(26), 40), a = t.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), u = Math.atan2(z, x), k = 1 + 0.07 * Math.cos(u * 10) * Math.min(1, Math.max(0, (y + 0.25) / 0.6)); a.setX(i, x * k); a.setZ(i, z * k); }
  t.computeVertexNormals(); g.add(M(t, L(farba)));
  for (const y of [0.49, 0.55]) { const s = M(new THREE.TorusGeometry(0.27, 0.04, 7, 24), L(snura), 0, y); s.rotation.x = Math.PI / 2; g.add(s); }
  for (const s of [1, -1]) { const k = M(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 7), L(snura), s * 0.12, 0.3, 0.42); k.rotation.set(-0.55, 0, s * 0.3); g.add(k); g.add(M(new THREE.SphereGeometry(0.07, 10, 8), L(snura), s * 0.19, 0.1, 0.6)); }
  return g;
}
function mesec() {
  const g = vrecko(0x9a5a2c, 0xf0b429);
  for (const [x, y, z, a, b] of [[0.72, -0.76, 0.45, 0, 0], [0.95, -0.74, 0.1, 0.12, 0.2], [0.8, -0.7, 0.35, 0.1, -0.1], [-0.7, -0.76, 0.5, 0, 0], [-0.45, -0.58, 0.78, 1.25, 0.1], [0.12, 0.84, 0.05, 0.9, 0.5], [-0.14, 0.86, 0.1, 1.2, -0.4]]) { const m = mincaTvar(); m.position.set(x, y, z); m.rotation.set(a, 0, b); g.add(m); }
  return g;
}
function prsten() {
  const g = new THREE.Group(), z = L(0xf0b429, { emissive: 0x3a2200 }), z2 = L(0xb97a12), k = new THREE.TorusGeometry(0.62, 0.13, 14, 44); k.scale(1, 1, 1.5); g.add(M(k, z, 0, -0.25));
  g.add(M(new THREE.CylinderGeometry(0.46, 0.26, 0.26, 28), z, 0, 0.5)); g.add(M(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 28), z, 0, 0.66)); g.add(M(new THREE.CylinderGeometry(0.37, 0.37, 0.02, 28), z2, 0, 0.7));
  const s = new THREE.Shape(); s.moveTo(-0.17, 0.2); s.lineTo(0.17, 0.2); s.lineTo(0.17, -0.03); s.quadraticCurveTo(0.15, -0.18, 0, -0.26); s.quadraticCurveTo(-0.15, -0.18, -0.17, -0.03); s.closePath();
  const e = M(new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }), z, 0, 0.71); e.rotation.x = -Math.PI / 2; g.add(e);
  g.rotation.x = 0.55; const v = new THREE.Group(); v.add(g); return v;                      // naklonený k divákovi, aby bolo vidno štít
}
function sindel() {
  const g = new THREE.Group(), b = new THREE.BoxGeometry(0.85, 2, 0.16, 12, 24, 1), a = b.attributes.position, c = new Float32Array(a.count * 3), h = new THREE.Color(), u = new THREE.Color(0x15100d);
  const sum = (x, y) => Math.sin(x * 9.1 + y * 3.3) * 0.5 + Math.sin(x * 23.7 - y * 5.1) * 0.3 + Math.sin(x * 47 + 2) * 0.2;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), kraj = 0.62 + 0.3 * sum(x, 0);
    if (y > kraj) a.setY(i, kraj + (y - kraj) * 0.12); a.setZ(i, a.getZ(i) * (1.15 - 0.35 * (y + 1)) + 0.012 * Math.sin(x * 60));
    const q = Math.min(1, Math.max(0, (a.getY(i) + 0.22 + 0.35 * sum(x, y)) / 0.42)); h.set(Math.sin(x * 60 + sum(x, y) * 2) > 0.2 ? 0xa56f41 : 0x8b5a32).lerp(u, q); if (q > 0.35 && q < 0.6 && Math.sin(x * 31 + y * 17) > 0.55) h.set(0xe0561a); c.set([h.r, h.g, h.b], i * 3);
  }
  b.setAttribute("color", new THREE.BufferAttribute(c, 3)); b.computeVertexNormals(); g.add(M(b, L(0xffffff, { vertexColors: true, flatShading: true }))); g.rotation.z = 0.2; const v = new THREE.Group(); v.add(g); return v;
}
function kluc() {
  const g = new THREE.Group(), z = L(0xc9d0d8), t = M(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 14), z, 0, -0.25); g.add(t);
  for (const [x, y] of [[0, 0.95], [-0.27, 0.66], [0.27, 0.66]]) g.add(M(new THREE.TorusGeometry(0.21, 0.07, 9, 24), z, x, y));
  for (const y of [0.42, 0.3]) { const p = M(new THREE.TorusGeometry(0.12, 0.05, 8, 18), z, 0, y); p.rotation.x = Math.PI / 2; g.add(p); }
  for (const [y, w] of [[-0.62, 0.36], [-0.82, 0.24], [-0.95, 0.42]]) g.add(M(new THREE.BoxGeometry(w, 0.12, 0.1), z, w / 2 + 0.05, y)); return g;
}
export const TOKENY = { vedro, listina, mesec, prsten, sindel, kluc };

const I = (s) => `<svg viewBox="0 0 64 64" fill="none" stroke="#0B2146" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
export const IKONY = {
  listina: I('<path d="M14 8H50V48H14Z" fill="#fff"/><path d="M22 18H42M22 26H42M22 34H34"/><path d="M42 50L39 61 45 58 51 61 48 50" fill="#0B2146"/><circle cx="45" cy="45" r="8" fill="#fff"/>'),
  mesec: I('<path d="M24 18L16 6H48L40 18C58 30 60 58 32 58S6 30 24 18Z" fill="#fff"/><path d="M21 19H43"/><circle cx="32" cy="39" r="9"/><path d="M32 35V43"/>'),
  vedro: I('<path d="M12 24C12 2 52 2 52 24"/><path d="M10 24H54L48 58H16Z" fill="#fff"/><path d="M12 34H52M15 48H49M25 24L27 58M39 24L37 58"/>'),
  prsten: I('<circle cx="32" cy="42" r="18" fill="#fff"/><circle cx="32" cy="42" r="10"/><path d="M20 6H44L40 24H24Z" fill="#fff"/>'),
  sindel: I('<path d="M16 58V22L23 13 29 21 35 9 41 19 48 14V58Z" fill="#fff"/><path d="M16 34L23 25 29 33 35 22 41 31 48 26V14L41 19 35 9 29 21 23 13 16 22Z" fill="#0B2146"/><path d="M27 42V58M38 40V58"/>'),
  kluc: I('<circle cx="20" cy="20" r="12" fill="#fff"/><path d="M29 29L54 54M46 46L53 39M39 39L45 33"/>'),
};
