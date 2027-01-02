import * as THREE from "three";
// Ustálenie polohy listu, spoločné pre ar.html, minca.html aj oravsky-hrad. Nahrádza filter MindAR (ten pri chvení ruky nechá obraz
// poskakovať), preto sa MindAR spúšťa s FILTER_VYP. Poloha na obrazovke, vzdialenosť a natočenie sa vyhladzujú zvlášť: v pokoji silno,
// pri skutočnom pohybe rýchlo. Ojedinelý chybný odhad sa zahodí a medzi dvoma odhadmi sa obraz posúva plynulo v každej snímke.
// Použitie: const ustal = plynulaPoloha(kotva, nastavenie); v slučke ustal(dt) pred vykreslením. Obsadí kotva.onTargetUpdate.
// nastavenie: pokoj: [poloha, vzdialenosť, natočenie] v Hz (menej = pokojnejšie), pohyb: [..] = ako rýchlo sa prispôsobí,
//   skok (šírky markera), uhol (stupne) = čo je podozrivý skok, potvrdenie = koľko snímok ho musí potvrdiť, dojazd v sekundách
export const FILTER_VYP = { filterMinCF: 100, filterBeta: 0 };
// presnejšie sledovanie papiera (upravené lib/controller): jemne = poloha bodov aj na zlomky bodu, zhoda = prah podobnosti (pôvodne 0.8),
// obraz = 0 podrobnejší obraz markera (náročnejšie), 1 predvolený
export function presneSledovanie(n) { window.__mindarSledovanie = { jemne: true, zhoda: 0.7, ...n }; }
export function plynulaPoloha(kotva, st = {}) {
  const [fP, fV, fN] = st.pokoj || [1, 0.45, 0.4], [bP, bV, bN] = st.pohyb || [14, 8, 2];
  const MAX = st.skok ?? 0.15, MAX_U = (st.uhol ?? 14) * Math.PI / 180, POTVRD = st.potvrdenie ?? 3, DOJAZD = st.dojazd ?? 0.05;
  const g = kotva.group, rp = new THREE.Vector3(), rq = new THREE.Quaternion(), rs = new THREE.Vector3();
  const M = new THREE.Matrix4(), cp = new THREE.Vector3(), cq = new THREE.Quaternion(), op = new THREE.Vector3(), d3 = new THREE.Vector3();
  const mp = new THREE.Vector3(), mq = new THREE.Quaternion();                  // posledný prijatý (nevyhladený) odhad
  const kp = new THREE.Vector3(), kq = new THREE.Quaternion();                  // podozrivý odhad, čaká na potvrdenie
  const f = [0, 0, 0], v = [0, 0, 0]; let vn = 0, ma = false, mimo = 0, cas = 0, posl = 0;
  const alfa = (hz, dt) => 1 - Math.exp(-2 * Math.PI * hz * dt);
  const fq = new THREE.Quaternion(), pq = new THREE.Quaternion();
  const daleko = (a, aq, b, bq) => Math.max(a.distanceTo(b) / (rs.x || 1) / MAX, aq.angleTo(bq) / MAX_U) > 1;
  kotva.onTargetUpdate = () => {
    if (!g.visible) { ma = false; return; }
    const t = performance.now() / 1000; g.matrix.decompose(rp, rq, rs);
    if (t - posl > 1) ma = false; posl = t;                     // návrat z režimu Bez predlohy – začína sa odznova
    const dt = Math.min(0.2, Math.max(0.005, t - cas)), z = -rp.z, m = [rp.x / z, rp.y / z, Math.log(z)];
    if (!ma) {
      for (let i = 0; i < 3; i++) { f[i] = m[i]; v[i] = 0; } vn = 0; fq.copy(rq); mp.copy(rp); mq.copy(rq); op.copy(rp); cq.copy(rq); ma = true; mimo = 0; cas = t;
    } else if (daleko(rp, rq, mp, mq) && !(mimo && !daleko(rp, rq, kp, kq) && mimo + 1 >= POTVRD)) {
      mimo = mimo && !daleko(rp, rq, kp, kq) ? mimo + 1 : 1; kp.copy(rp); kq.copy(rq);     // skok: platí, až keď ho potvrdia ďalšie snímky
    } else {
      mimo = 0; cas = t; const av = alfa(1.2, dt);
      for (let i = 0; i < 3; i++) v[i] += ((m[i] - f[i]) / dt * alfa(i < 2 ? fP : fV, dt) - v[i]) * av;
      const rych = Math.hypot(v[0], v[1]);
      for (let i = 0; i < 3; i++) f[i] += (m[i] - f[i]) * alfa(i < 2 ? fP + bP * rych : fV + bV * Math.abs(v[2]), dt);
      pq.copy(fq); vn += (pq.angleTo(rq) / dt * alfa(fN, dt) - vn) * av; fq.slerp(rq, alfa(fN + bN * vn, dt));
      mp.copy(rp); mq.copy(rq);
    }
    presna.matrix.compose(mp, mq, rs);
    poloz();
  };
  function poloz() { g.matrix = M.compose(op, cq, rs); g.matrixWorldNeedsUpdate = true; }
  // presna: nevyhladená poloha bez oneskorenia – na odčítanie detskej kresby z obrazu kamery
  const presna = new THREE.Object3D(); presna.matrixAutoUpdate = false;
  const krok = (dt) => {                                             // každá snímka: plynulý presun k vyhladenej polohe
    if (!ma || !g.visible) return;
    const z = Math.exp(f[2]), k = 1 - Math.exp(-dt / DOJAZD);
    cp.set(f[0] * z, f[1] * z, -z); op.lerp(cp, k); cq.slerp(fq, k); poloz();
  };
  krok.presna = presna; return krok;
}
