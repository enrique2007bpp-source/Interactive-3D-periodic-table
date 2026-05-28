/* app.js — Tabla Periodica 3D — transicion continua por scroll */

// ─── Escena ────────────────────────────────────────────────────────────────
const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 92);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.domElement.style.cssText = 'position:absolute;top:0;left:0;z-index:10;';
document.getElementById('root').appendChild(renderer.domElement);

// ─── Luces ─────────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const dl = new THREE.DirectionalLight(0xffffff, 0.7);
dl.position.set(5, 10, 5); scene.add(dl);
const pl1 = new THREE.PointLight(0x00d4ff, 1.2, 300);
pl1.position.set(-40, 30, 40); scene.add(pl1);
const pl2 = new THREE.PointLight(0xa855f7, 0.9, 300);
pl2.position.set(40, -20, -40); scene.add(pl2);
const pl3 = new THREE.PointLight(0xff4488, 0.6, 200);
pl3.position.set(0, 50, 0); scene.add(pl3);

// ─── Campo de estrellas ────────────────────────────────────────────────────
const starGeo = new THREE.BufferGeometry();
const sv = [];
for (let i = 0; i < 3000; i++)
  sv.push((Math.random()-.5)*800,(Math.random()-.5)*800,(Math.random()-.5)*800);
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
  color:0xffffff, size:0.25, transparent:true, opacity:0.6
})));

// ─── Anillos orbitales ─────────────────────────────────────────────────────
const rings = [];
[0x00d4ff, 0xa855f7, 0xff4488].forEach((col, i) => {
  const rg = new THREE.RingGeometry(38+i*6, 38.5+i*6, 64);
  const rm = new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:0.08, side:THREE.DoubleSide });
  const r  = new THREE.Mesh(rg, rm);
  r.rotation.x = Math.PI/2 + i*0.4; r.rotation.y = i*0.7; r.visible = false;
  scene.add(r); rings.push(r);
});

// ─── Fabrica de texturas ───────────────────────────────────────────────────
function makeTexture(el) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), col = CATS[el.cat].color;
  x.clearRect(0,0,128,128);
  x.strokeStyle = col+'99'; x.lineWidth = 2.5; x.strokeRect(2,2,124,124);
  const g = x.createRadialGradient(64,64,8,64,64,64);
  g.addColorStop(0, col+'22'); g.addColorStop(1,'transparent');
  x.fillStyle = g; x.fillRect(0,0,128,128);
  x.fillStyle='rgba(255,255,255,0.45)'; x.font='14px sans-serif'; x.textAlign='left'; x.fillText(el.n,7,20);
  x.fillStyle='#fff'; x.font='bold 38px sans-serif'; x.textAlign='center'; x.fillText(el.s,64,76);
  const nm = el.name.length>10 ? el.name.slice(0,9)+'…' : el.name;
  x.fillStyle='rgba(255,255,255,0.55)'; x.font='11px sans-serif'; x.fillText(nm,64,105);
  return new THREE.CanvasTexture(c);
}

// ─── Posiciones y meshes ───────────────────────────────────────────────────
const meshes=[],tablePos=[],spherePos=[],periodPos=[],massPos=[];
const STEP=7.5, ox=-(18/2)*STEP+STEP/2, oy=(10/2)*STEP-STEP/2;

ELEMS.forEach((el, i) => {
  const colInt = parseInt(CATS[el.cat].color.slice(1), 16);
  const mat = new THREE.MeshPhongMaterial({
    map:makeTexture(el), color:colInt, emissive:colInt,
    emissiveIntensity:0.12, transparent:true, opacity:0.93, shininess:90
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(6.8,6.8,0.7), mat);
  mesh.userData = { el, index:i };

  // Tabla
  let r=el.row-1, c=el.col-1;
  if (el.row===9) r=8; if (el.row===10) r=9;
  tablePos.push(new THREE.Vector3(ox+c*STEP, oy-r*STEP, 0));

  // Esfera Fibonacci
  const phi=Math.acos(1-(2*(i+.5))/ELEMS.length);
  const theta=(Math.PI*(3-Math.sqrt(5)))*i;
  spherePos.push(new THREE.Vector3(Math.sin(phi)*Math.cos(theta)*40, Math.cos(phi)*40, Math.sin(phi)*Math.sin(theta)*40));

  // Espiral por periodo
  const pAngle=(i/ELEMS.length)*Math.PI*2, period=el.period||1;
  periodPos.push(new THREE.Vector3(Math.cos(pAngle)*(20+period*6), Math.sin(pAngle)*(20+period*6), (Math.random()-.5)*10));

  // Onda por masa
  massPos.push(new THREE.Vector3((i%18-9)*7, (el.m-150)/8, Math.floor(i/18)*5-20));

  mesh.position.copy(tablePos[i]);
  scene.add(mesh); meshes.push(mesh);
});

// ─── Estado ────────────────────────────────────────────────────────────────
const MODES      = ['table','look','period','mass'];
const TOTAL_MODOS = MODES.length;
const MODO_LABELS = { table:'TABLA', look:'ESFERA', period:'PERIODOS', mass:'MASA' };
const MODO_CORTO  = { table:'TABLA', look:'ESFERA', period:'PERIODOS', mass:'MASA' };
const MODO_TOASTS = {
  table: 'Vista tabla periodica',
  look:  'Esfera — arrastra para girar',
  period:'Espiral por periodos',
  mass:  'Ordenado por masa atomica'
};
const MODO_BTN = { table:'btn-table', look:'btn-look', period:'btn-period', mass:'btn-mass' };

let mode         = 'table';
let modeIndex    = 0;
let activeCat    = null;
let searchActive = false;
let pinnedEl     = null;
let hoveredMesh  = null;
let isDrag       = false;
let lastMX=0, lastMY=0;
let sphereAngY=0, sphereAngX=0;
let clock=0;

// ─── Sistema de transicion continua ───────────────────────────────────────
// tGlobal es la posicion real en la secuencia de modos:
//   0.0 = tabla pura, 0.5 = mitad entre tabla y esfera, 1.0 = esfera pura, etc.
// Cada evento de scroll mueve tGlobal un delta pequeño.
// Los elementos interpolan su posicion en tiempo real entre floor(t) y ceil(t).
// "4 giros de rueda" = tGlobal avanza 1.0, completando la transicion al siguiente modo.

let tGlobal     = 0.0;
let tSuavizado  = 0.0;   // valor de tGlobal con inercia para suavizar el movimiento
let scrollAccum = 0;

// Cada unidad de deltaY de la rueda aporta este delta a tGlobal.
// 4 giros de rueda ≈ 4 * 120 (un click tipico de rueda) = 480 unidades.
// Queremos que 480 unidades muevan tGlobal en 1.0, asi: delta = 1/480.
const DELTA_POR_UNIDAD = 1 / 480;

function getPosParaModo(idx, mIdx) {
  const m = ((mIdx % TOTAL_MODOS) + TOTAL_MODOS) % TOTAL_MODOS;
  return [tablePos, spherePos, periodPos, massPos][m][idx];
}

// Interpolacion suave: interpola entre el modo A y el modo B segun frac
const _tmpVec = new THREE.Vector3();
function getPosInterpolada(idx, t) {
  const tNorm = ((t % TOTAL_MODOS) + TOTAL_MODOS) % TOTAL_MODOS;
  const mA    = Math.floor(tNorm) % TOTAL_MODOS;
  const mB    = (mA + 1) % TOTAL_MODOS;
  const frac  = tNorm - Math.floor(tNorm);
  // easing suave con smoothstep
  const e = frac * frac * (3 - 2*frac);
  return getPosParaModo(idx, mA).clone().lerp(getPosParaModo(idx, mB), e);
}

// ─── Indicador visual (barra central) ─────────────────────────────────────
const scrollIndicator = document.createElement('div');
scrollIndicator.style.cssText = `
  position:fixed; bottom:58px; left:50%; transform:translateX(-50%);
  z-index:200; display:flex; flex-direction:column; align-items:center; gap:7px;
  pointer-events:none; opacity:0; transition:opacity .4s;
`;
scrollIndicator.innerHTML = `
  <div id="si-labels" style="display:flex;gap:24px;font-size:10px;letter-spacing:1.5px;"></div>
  <div style="position:relative;width:220px;height:3px;background:rgba(255,255,255,0.1);border-radius:2px;">
    <div id="si-fill" style="position:absolute;top:0;left:0;height:100%;
      background:linear-gradient(90deg,#00d4ff,#a855f7);border-radius:2px;width:0%;"></div>
    <div id="si-dot" style="position:absolute;top:50%;width:10px;height:10px;border-radius:50%;
      background:#fff;transform:translate(-50%,-50%);left:0%;box-shadow:0 0 6px #00d4ff;"></div>
  </div>
`;
document.getElementById('root').appendChild(scrollIndicator);

let indicatorTimer = null;

function actualizarIndicador() {
  scrollIndicator.style.opacity = '1';

  const tN   = ((tGlobal % TOTAL_MODOS) + TOTAL_MODOS) % TOTAL_MODOS;
  const mA   = Math.floor(tN) % TOTAL_MODOS;
  const mB   = (mA+1) % TOTAL_MODOS;
  const frac = tN - Math.floor(tN);
  const pct  = Math.round(frac * 100);

  const lbls = document.getElementById('si-labels');
  lbls.innerHTML =
    `<span style="color:rgba(255,255,255,0.3);font-size:10px">${MODO_CORTO[MODES[mA]]}</span>` +
    `<span style="color:#fff;font-weight:600;font-size:11px">${Math.round(frac*4)}/4</span>` +
    `<span style="color:rgba(255,255,255,0.3);font-size:10px">${MODO_CORTO[MODES[mB]]}</span>`;

  document.getElementById('si-fill').style.width = pct+'%';
  document.getElementById('si-dot').style.left   = pct+'%';

  clearTimeout(indicatorTimer);
  indicatorTimer = setTimeout(() => { scrollIndicator.style.opacity='0'; }, 1600);
}

function manejarScroll(deltaY) {
  tGlobal += deltaY * DELTA_POR_UNIDAD;
  // Circular: wrap entre 0 y TOTAL_MODOS
  tGlobal = ((tGlobal % TOTAL_MODOS) + TOTAL_MODOS) % TOTAL_MODOS;

  // Calcular modo dominante (el mas cercano al t actual)
  const tN  = tGlobal;
  const nuevoModeIndex = Math.round(tN) % TOTAL_MODOS;
  if (nuevoModeIndex !== modeIndex) {
    modeIndex = nuevoModeIndex;
    mode = MODES[modeIndex];
    document.querySelectorAll('.nbtn').forEach(b => b.classList.remove('active'));
    document.getElementById(MODO_BTN[mode]).classList.add('active');
    document.getElementById('hud-mode').textContent = MODO_LABELS[mode];
    rings.forEach(r => r.visible = mode === 'look');
    toast(MODO_TOASTS[mode]);
  }

  actualizarIndicador();
}

// ─── Leyenda ───────────────────────────────────────────────────────────────
const legendGrid = document.getElementById('legend-grid');
Object.entries(CATS).forEach(([key, val]) => {
  const item = document.createElement('div');
  item.className = 'legend-item'; item.dataset.cat = key;
  item.innerHTML = `<div class="legend-dot" style="background:${val.color}"></div>
                    <div class="legend-lbl">${val.label}</div>`;
  item.onclick = () => filtrarCategoria(key);
  legendGrid.appendChild(item);
});

function filtrarCategoria(cat) {
  activeCat = activeCat === cat ? null : cat;
  document.querySelectorAll('.legend-item').forEach(el => {
    el.style.opacity = (!activeCat || el.dataset.cat === activeCat) ? '1' : '0.3';
  });
  actualizarOpacidad();
  toast(activeCat ? `Mostrando: ${CATS[activeCat].label}` : 'Todos los elementos visibles');
}

function actualizarOpacidad() {
  meshes.forEach(m => {
    const ok = (!activeCat || m.userData.el.cat===activeCat) &&
               (!searchActive || m.userData.el._searchMatch);
    m.material.opacity           = ok ? 0.93 : 0.05;
    m.material.emissiveIntensity = ok ? 0.12 : 0.01;
  });
}

// ─── Buscador ──────────────────────────────────────────────────────────────
function doSearch(q) {
  q = q.toLowerCase().trim();
  searchActive = q.length > 0;
  ELEMS.forEach(el => {
    el._searchMatch = !searchActive ||
      el.name.toLowerCase().includes(q) ||
      el.s.toLowerCase().includes(q)    ||
      String(el.n) === q;
  });
  actualizarOpacidad();
  document.getElementById('hud-count').textContent =
    searchActive ? ELEMS.filter(e => e._searchMatch).length : 118;
}

// ─── setMode (desde botones del navbar) ────────────────────────────────────
function setMode(m) {
  const idx = MODES.indexOf(m);
  if (idx === -1) return;
  // Anima tGlobal hacia el indice del modo elegido (el mas cercano en circular)
  // Para transicion suave, tGlobal se mueve en el bucle de animacion con inercia
  modeIndex = idx;
  mode = m;
  // Snap directo al valor entero del modo (la inercia suavizara el movimiento)
  tGlobal = idx;
  document.querySelectorAll('.nbtn').forEach(b => b.classList.remove('active'));
  document.getElementById(MODO_BTN[m]).classList.add('active');
  document.getElementById('hud-mode').textContent = MODO_LABELS[m];
  rings.forEach(r => r.visible = m === 'look');
  toast(MODO_TOASTS[m]);
}

// ─── Panel de detalles ─────────────────────────────────────────────────────
function mostrarDetalle(el, fijar=false) {
  if (fijar) pinnedEl = el;
  document.getElementById('detail-empty').style.display = 'none';
  const dc = document.getElementById('detail-content');
  dc.style.display = 'block';
  const col = CATS[el.cat].color, mPct = Math.round((el.m/294)*100);
  dc.innerHTML = `
    <div style="color:rgba(255,255,255,0.4);font-size:11px;margin-bottom:2px">
      #${el.n} &middot; Grupo ${el.group||'—'} &middot; Periodo ${el.period}</div>
    <div style="font-size:50px;font-weight:700;line-height:1;color:${col}">${el.s}</div>
    <div style="font-size:17px;font-weight:600;color:#fff;margin:4px 0 2px">${el.name}</div>
    <div style="display:inline-block;font-size:10px;padding:2px 10px;border-radius:10px;
      background:${col}22;color:${col};border:1px solid ${col}44;margin-bottom:14px">
      ${CATS[el.cat].label}</div>
    <div class="d-row"><span class="d-label">Masa atomica</span><span class="d-val">${el.m} u</span></div>
    <div style="background:rgba(255,255,255,0.05);border-radius:4px;overflow:hidden;height:3px;margin:-4px 0 8px">
      <div style="height:100%;width:${mPct}%;background:${col};border-radius:4px;transition:width .6s ease"></div></div>
    <div class="d-row"><span class="d-label">Densidad</span>
      <span class="d-val">${el.density!=null?el.density+' kg/m\u00b3':'—'}</span></div>
    <div class="d-row"><span class="d-label">Punto de fusion</span>
      <span class="d-val">${el.melt!=null?el.melt+' \u00b0C':'—'}</span></div>
    <div class="d-row"><span class="d-label">Punto de ebullicion</span>
      <span class="d-val">${el.boil!=null?el.boil+' \u00b0C':'—'}</span></div>
    ${fijar?`<div style="margin-top:12px;font-size:10px;color:rgba(255,255,255,0.25);text-align:center">
      FIJADO &middot; Clic para desfijar</div>`:''}`;
}

function ocultarDetalle() {
  if (pinnedEl) return;
  document.getElementById('detail-empty').style.display = 'flex';
  document.getElementById('detail-content').style.display = 'none';
}

// ─── Toast ─────────────────────────────────────────────────────────────────
let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ─── Raycaster y eventos de raton ─────────────────────────────────────────
const raycaster = new THREE.Raycaster();
const mouse     = new THREE.Vector2();

renderer.domElement.addEventListener('mousemove', e => {
  mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  if (isDrag && mode === 'look') {
    sphereAngY += (e.clientX - lastMX) * 0.005;
    sphereAngX += (e.clientY - lastMY) * 0.004;
  }
  lastMX = e.clientX; lastMY = e.clientY;
});

renderer.domElement.addEventListener('mousedown', e => { isDrag=true; lastMX=e.clientX; lastMY=e.clientY; });
renderer.domElement.addEventListener('mouseup',    () => { isDrag=false; });
renderer.domElement.addEventListener('mouseleave', () => { isDrag=false; });

// Rueda: mueve tGlobal continuamente (sin zoom)
renderer.domElement.addEventListener('wheel', e => {
  e.preventDefault();
  manejarScroll(e.deltaY);
}, { passive: false });

renderer.domElement.addEventListener('click', () => {
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(meshes);
  if (hits.length) {
    const el = hits[0].object.userData.el;
    if (pinnedEl === el) { pinnedEl=null; ocultarDetalle(); }
    else mostrarDetalle(el, true);
  } else { pinnedEl=null; ocultarDetalle(); }
});

// ─── Canvas de fondo ───────────────────────────────────────────────────────
const bgCanvas = document.getElementById('bg');
const bgCtx    = bgCanvas.getContext('2d');
bgCanvas.width = window.innerWidth; bgCanvas.height = window.innerHeight;

const bgParticles = Array.from({length:120}, () => ({
  x: Math.random()*bgCanvas.width, y: Math.random()*bgCanvas.height,
  r: Math.random()*1.2+0.2,
  vx:(Math.random()-.5)*.25, vy:(Math.random()-.5)*.25,
  h: Math.random()*360
}));

function dibujarFondo() {
  bgCtx.clearRect(0,0,bgCanvas.width,bgCanvas.height);
  bgParticles.forEach(p => {
    p.x+=p.vx; p.y+=p.vy;
    if(p.x<0)p.x=bgCanvas.width; if(p.x>bgCanvas.width)p.x=0;
    if(p.y<0)p.y=bgCanvas.height; if(p.y>bgCanvas.height)p.y=0;
    bgCtx.beginPath(); bgCtx.arc(p.x,p.y,p.r,0,Math.PI*2);
    bgCtx.fillStyle=`hsla(${p.h},80%,70%,0.18)`; bgCtx.fill();
  });
  requestAnimationFrame(dibujarFondo);
}
dibujarFondo();

// ─── Bucle de animacion ────────────────────────────────────────────────────
function animar() {
  requestAnimationFrame(animar);
  clock += 0.008;

  // Inercia: tSuavizado persigue a tGlobal con suavidad
  // (manejo de wrap circular: elegimos el camino mas corto)
  let diff = tGlobal - tSuavizado;
  // Ajustar diff para circular (si diff > TOTAL_MODOS/2, ir por el otro lado)
  if (diff >  TOTAL_MODOS/2) diff -= TOTAL_MODOS;
  if (diff < -TOTAL_MODOS/2) diff += TOTAL_MODOS;
  tSuavizado += diff * 0.08;
  tSuavizado = ((tSuavizado % TOTAL_MODOS) + TOTAL_MODOS) % TOTAL_MODOS;

  // Luces orbitando
  pl1.position.set(Math.cos(clock*.3)*60,  30, Math.sin(clock*.3)*60);
  pl2.position.set(Math.sin(clock*.4)*50, -20, Math.cos(clock*.4)*50);

  // Anillos
  rings.forEach((r,i) => { r.rotation.y += .003+i*.001; r.rotation.z += .002; });

  // Posicionar cada elemento interpolando en tiempo real segun tSuavizado
  meshes.forEach((m, i) => {
    const tN   = tSuavizado;
    const mA   = Math.floor(tN) % TOTAL_MODOS;
    const mB   = (mA+1) % TOTAL_MODOS;
    const frac = tN - Math.floor(tN);
    const e    = frac*frac*(3-2*frac);  // smoothstep

    const posA = getPosParaModo(i, mA);
    const posB = getPosParaModo(i, mB);
    const destino = posA.clone().lerp(posB, e);

    // En modo esfera pura (mA o mB = 1) aplicar rotacion del usuario
    if (mA === 1 || mB === 1) {
      // Interpolar entre posicion normal y esfera rotada
      if (mA === 1) {
        const sRotado = spherePos[i].clone().applyEuler(new THREE.Euler(sphereAngX, sphereAngY, 0));
        const base    = getPosParaModo(i, mB);
        destino.copy(sRotado.clone().lerp(base, e));
      } else {
        const sRotado = spherePos[i].clone().applyEuler(new THREE.Euler(sphereAngX, sphereAngY, 0));
        const base    = getPosParaModo(i, mA);
        destino.copy(base.clone().lerp(sRotado, e));
      }
    }

    // Fluctuacion suave en modo tabla
    if (mA === 0 && frac < 0.15) destino.z += Math.sin(clock + i*.28)*.25*(1-frac/0.15);

    m.position.lerp(destino, 0.1);

    // Rotacion: orientar al usuario cuando el elemento esta en la esfera
    if (mA === 1 || mB === 1) {
      const blend = mA===1 ? (1-e) : e;
      m.rotation.y = sphereAngY * blend;
      m.rotation.x = sphereAngX * .2 * blend;
    } else {
      m.rotation.x *= 0.88; m.rotation.y *= 0.88;
    }

    // Hover / fijado
    const esHov = m===hoveredMesh, esFij = pinnedEl && pinnedEl===m.userData.el;
    if (esHov || esFij) {
      m.material.emissiveIntensity = .55+Math.sin(clock*6)*.2;
      m.scale.setScalar(1.12);
    } else {
      if (m.material.opacity > .1) m.material.emissiveIntensity = .12;
      m.scale.lerp(new THREE.Vector3(1,1,1), .15);
    }
  });

  // Hover: detectar DESPUES de actualizar posiciones para que el raycaster
  // trabaje con las coordenadas reales actuales de cada mesh
  raycaster.setFromCamera(mouse, camera);
  const hits    = raycaster.intersectObjects(meshes);
  const hovered = hits.length ? hits[0].object : null;

  if (hovered !== hoveredMesh) {
    hoveredMesh = hovered;
    document.getElementById('hud-hover').textContent = hovered ? hovered.userData.el.s : '—';
    renderer.domElement.style.cursor = hovered ? 'pointer' : (mode === 'look' ? 'grab' : 'default');
  }

  // Actualizar sidebar en cada frame: asi funciona aunque los elementos esten en movimiento
  if (hoveredMesh && !pinnedEl) {
    mostrarDetalle(hoveredMesh.userData.el);
  } else if (!hoveredMesh && !pinnedEl) {
    ocultarDetalle();
  }

  renderer.render(scene, camera);
}

animar();

// ─── Redimension ───────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  bgCanvas.width=window.innerWidth; bgCanvas.height=window.innerHeight;
  camera.aspect=window.innerWidth/window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ─── Bienvenida ────────────────────────────────────────────────────────────
toast('Pasa el raton para explorar · Clic para fijar · Rueda x4 transicion de vista');
