// Rótulos dos lugares (sprites), com redução de sobreposição por prioridade (D-015).
import { D, Hg } from './planta.js';
import { STYLE } from './cidade.js';
import { BRIDGES } from './colisao.js';
import { SEMNAI } from './areopago-tribunal.js';
import { nomePorto } from '../ui/pireu-mapa.js';
import { P } from '../estado.js';

// lugares em destaque: rótulo dourado, visível de longe
const DESTAQUES = new Set(['house', 'agora', 'propylaea', 'erechtheion', 'pnyx', 'theatre', 'academy', 'lyceum', 'olives']);
const LABELS = [];
let ORDEM = null, visiveis = true;
const _v = new THREE.Vector3();

function makeLabel(scene, text, x, y, z, opt) {
  const c = document.createElement('canvas');
  let ctx = c.getContext('2d');
  ctx.font = 'bold 30px system-ui,Arial,sans-serif';
  c.width = Math.ceil(ctx.measureText(text).width) + 20; c.height = 44;
  ctx = c.getContext('2d');
  ctx.font = 'bold 30px system-ui,Arial,sans-serif'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,15,5,.9)'; ctx.strokeText(text, 10, 23);
  ctx.fillStyle = opt.color || '#fff'; ctx.fillText(text, 10, 23);
  const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false, fog: false }));
  sp.position.set(x, y, z); sp.renderOrder = 999;
  LABELS.push({ sp, w: c.width, h: c.height, range: opt.range || 150, x, z, prio: opt.prio || 1 });
  scene.add(sp);
}

export function construirRotulos(scene) {
  D.locations.forEach(l => {
    const top = Hg(l.x, l.z) + (STYLE[l.id] ? Math.max(STYLE[l.id].h, 2) : 2) + 3, dest = DESTAQUES.has(l.id);
    const col = l.type === 'gate' ? '#ffb27a' : (dest ? '#ffd76a' : '#ffffff');
    makeLabel(scene, l.name, l.x, top, l.z, { color: col, range: dest ? 520 : (l.type === 'gate' ? 220 : 120), prio: dest ? 5 : (l.type === 'gate' ? 4 : (l.type === 'rural' || l.type === 'hill' ? 3 : 2)) });
  });
  [['Colina das Musas', 'musas'], ['Colina das Ninfas', 'ninfas'], ['Licabeto (não explorável)', 'licabeto']].forEach(a => {
    const h = D.terrain_hills.find(t => t.id === a[1]);
    makeLabel(scene, a[0], h.x, Hg(h.x, h.z) + 4, h.z, { color: '#c9e0b0', range: 260, prio: 3 });
  });
  makeLabel(scene, 'Santuário das Veneráveis (lugar incerto)', SEMNAI.x, Hg(SEMNAI.x, SEMNAI.z) + 3.4, SEMNAI.z, { color: '#e6dcc4', range: 13, prio: 2 });   // D-145
  BRIDGES.forEach(b => makeLabel(scene, 'Ponte', b.x, b.deckY + 3, b.z, { color: '#a9d6f5', range: 60, prio: 1 }));
}

export function alternarRotulos() { visiveis = !visiveis; return visiveis; }

// dentro: nomes escondidos (ex.: Nikos dentro do Partenon, onde os nomes de fora atravessariam as paredes)
export function atualizarRotulos(camera, dentro) {
  const H = window.innerHeight, W = window.innerWidth, k = 2 * Math.tan(camera.fov * Math.PI / 360) / H * 0.55, cp = camera.position;
  if (nomePorto(P.x, P.z)) dentro = true;   // no porto, os nomes da cidade ficam longe e atravessam os abrigos
  if (!ORDEM) ORDEM = LABELS.slice().sort((a, b) => b.prio - a.prio);
  camera.updateMatrixWorld();
  const acc = [];
  for (const L of ORDEM) {
    let vis = visiveis && !dentro && Math.hypot(L.x - cp.x, L.z - cp.z) < L.range;
    if (vis) {
      _v.copy(L.sp.position).project(camera);
      if (_v.z > 1 || _v.z < -1) vis = false;
      else {
        const sx = (_v.x * 0.5 + 0.5) * W, sy = (-_v.y * 0.5 + 0.5) * H, hw = L.w * 0.55 / 2 + 3, hh = L.h * 0.55 / 2 + 1;
        for (const a of acc) if (sx - hw < a.x1 && sx + hw > a.x0 && sy - hh < a.y1 && sy + hh > a.y0) { vis = false; break; }
        if (vis) acc.push({ x0: sx - hw, x1: sx + hw, y0: sy - hh, y1: sy + hh });
      }
    }
    L.sp.visible = vis;
    if (vis) L.sp.scale.set(L.w * k, L.h * k, 1);
  }
}
