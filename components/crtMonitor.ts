import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SERVICES} from '@/lib/site-content';

/**
 * The grey CRT monitor (public/media/crt-monitor.glb), lit to sit in the
 * room video: warm desk lamp up-left, cool window light from the right,
 * very dim ambient (set up in WorkRibbonCanvas), plus a soft contact shadow,
 * a faint glow on the desk and a phosphor haze from the screen.
 *
 * The model is offset so the centre of the CRT glass is the group origin,
 * facing +Z. Values below were tuned by rendering the scene over the room
 * video and comparing it with how objects on the desk are lit.
 */

const PLASTIC = 0x9d9b96;
/** Distance from the screen centre down to the desk, until the model loads. */
const DEFAULT_BASE_DEPTH = 2.455;

function canvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  anisotropy: number
) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** What the screen shows before the zoom: a preview of the first channel. */
export function buildScreenTexture(anisotropy: number) {
  return canvasTexture(
    1024,
    772,
    (ctx) => {
      const W = 1024;
      const H = 772;
      ctx.fillStyle = '#05080d';
      ctx.fillRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H * 0.5, W * 0.6);
      glow.addColorStop(0, '#0b2231');
      glow.addColorStop(1, '#05080d');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Stepped light bars (same motif as the channel screen)
      const bars = [300, 250, 200, 150, 105];
      for (let i = 0; i < bars.length; i++) {
        const g = ctx.createLinearGradient(0, 0, 0, bars[i]);
        g.addColorStop(0, 'rgba(0, 210, 255, 0.16)');
        g.addColorStop(1, 'rgba(0, 210, 255, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(30 + i * 52, 0, 40, bars[i]);
        ctx.fillRect(W - 70 - i * 52, 0, 40, bars[i]);
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#7ce8ff';
      ctx.font = '500 20px monospace';
      ctx.fillText('0 6   / /   S E R V I C E S', W / 2, 176);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 58px sans-serif';
      ctx.fillText('Four channels,', W / 2 - 60, 250);
      ctx.fillStyle = '#7ce8ff';
      ctx.font = 'italic 400 60px Georgia, serif';
      ctx.fillText('one team.', W / 2 + 255, 250);

      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.font = '400 22px sans-serif';
      ctx.fillText('Pick one, or run them together.', W / 2, 300);

      // Four service cards
      const cardW = 200;
      const gap = 18;
      const startX = (W - (cardW * 4 + gap * 3)) / 2;
      ctx.textAlign = 'left';
      SERVICES.slice(0, 4).forEach((svc, i) => {
        const x = startX + i * (cardW + gap);
        const y = 350;
        rr(ctx, x, y, cardW, 250, 18);
        ctx.fillStyle = 'rgba(13, 19, 29, 0.95)';
        ctx.fill();
        ctx.strokeStyle = i === 0 ? 'rgba(0, 210, 255, 0.55)' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#7ce8ff';
        ctx.font = '500 15px monospace';
        ctx.fillText(svc.ch, x + 18, y + 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 23px sans-serif';
        const words = svc.title.split(' ');
        let line = '';
        let ly = y + 78;
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > cardW - 36 && line) {
            ctx.fillText(line, x + 18, ly);
            line = w;
            ly += 28;
          } else {
            line = test;
          }
        }
        ctx.fillText(line, x + 18, ly);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let k = 0; k < 3; k++) {
          ctx.fillRect(x + 18, y + 150 + k * 24, cardW - 36 - k * 30, 9);
        }
      });

      // Channel badge, bottom left
      ctx.fillStyle = '#7ce8ff';
      ctx.font = '500 30px monospace';
      ctx.fillText('CH 01', 56, H - 52);

      // Scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    },
    anisotropy
  );
}


export interface CrtMonitor {
  group: THREE.Group;
  /** Materials whose opacity follows the fade-in (fx planes carry userData.maxOpacity). */
  fadeMats: THREE.Material[];
  /** Screen brightness (1 = normal); also drives the light it casts. */
  setGlow: (k: number) => void;
  /** Screen centre to desk, in model units. */
  baseDepth: () => number;
  dispose: () => void;
}

export function buildCrtMonitor(anisotropy: number, url: string): CrtMonitor {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const texes: THREE.Texture[] = [];
  const fadeMats: THREE.Material[] = [];
  let baseDepth = DEFAULT_BASE_DEPTH;

  const fade = <M extends THREE.Material>(m: M, maxOpacity = 1): M => {
    m.transparent = true;
    m.opacity = 0;
    m.userData.maxOpacity = maxOpacity;
    fadeMats.push(m);
    return m;
  };

  const plastic = fade(
    new THREE.MeshStandardMaterial({color: PLASTIC, roughness: 0.55, metalness: 0})
  );
  const screenTex = buildScreenTexture(anisotropy);
  texes.push(screenTex);
  const glassMat = fade(
    new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 1,
      roughness: 0.5,
      metalness: 0,
      envMapIntensity: 0.15,
    })
  );

  // The screen lights what is in front of it (kept low: the bezel is
  // beside the glass, not in front of it)
  const screenLight = new THREE.PointLight(0x8fd2ff, 0, 40, 1.5);
  screenLight.position.set(0, -1.2, 2.5);
  group.add(screenLight);

  // Soft light/shadow planes, sized for the model
  const radial = (stops: [number, string][]) =>
    canvasTexture(
      256,
      256,
      (ctx) => {
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        stops.forEach(([o, c]) => g.addColorStop(o, c));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
      },
      anisotropy
    );
  const fxMat = (tex: THREE.Texture, blending: THREE.Blending, maxOpacity: number) => {
    texes.push(tex);
    return fade(
      new THREE.MeshBasicMaterial({
        map: tex,
        depthWrite: false,
        blending,
        toneMapped: false,
      }),
      maxOpacity
    );
  };
  const addPlane = (
    w: number,
    h: number,
    m: THREE.Material,
    y: number,
    z: number,
    flat: boolean,
    order = 0
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    if (flat) mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, y, z);
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  const shadowMat = fxMat(
    radial([
      [0, 'rgba(0,0,0,0.9)'],
      [0.6, 'rgba(0,0,0,0.5)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
    THREE.NormalBlending,
    0.85
  );
  const poolMat = fxMat(
    radial([
      [0, 'rgba(90,190,255,0.5)'],
      [0.5, 'rgba(60,150,230,0.15)'],
      [1, 'rgba(40,120,200,0)'],
    ]),
    THREE.AdditiveBlending,
    0.5
  );
  const hazeMat = fxMat(
    radial([
      [0, 'rgba(120,205,255,0.3)'],
      [0.6, 'rgba(70,160,240,0.08)'],
      [1, 'rgba(40,120,220,0)'],
    ]),
    THREE.AdditiveBlending,
    0.45
  );
  const shadow = addPlane(5.6, 5.2, shadowMat, -baseDepth + 0.005, -1.8, true, -2);
  const pool = addPlane(6, 6, poolMat, -baseDepth + 0.01, 2.4, true, -1);
  addPlane(4.6, 3.6, hazeMat, 0, 0.25, false);

  new GLTFLoader().load(
    url,
    (gltf) => {
      const model = gltf.scene;
      // Screen faces +X in the model: turn it to face +Z and centre the
      // curved glass on the origin
      const pivot = new THREE.Group();
      model.rotation.y = -Math.PI / 2;
      model.position.set(0, -0.3681, -1.7858);
      pivot.add(model);

      model.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const orig = mesh.material as THREE.MeshStandardMaterial;
        const name = orig?.name || '';
        if (mesh.name === 'Object_4' || name === 'Screen') {
          // Map the CRT texture across the curved glass
          const pos = mesh.geometry.attributes.position;
          const uvs = mesh.geometry.attributes.uv;
          if (pos && uvs) {
            for (let i = 0; i < pos.count; i++) {
              const u = (0.7432662 - pos.getZ(i)) / (2 * 0.7432662);
              const v = (pos.getY(i) + 0.411058) / (0.7459795 + 0.411058);
              uvs.setXY(i, Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
            }
            uvs.needsUpdate = true;
          }
          mesh.material = glassMat;
        } else if (name.startsWith('Input') && orig?.isMeshStandardMaterial) {
          mesh.material = fade(orig.clone());
        } else {
          mesh.material = plastic;
        }
        geos.push(mesh.geometry);
      });

      // Measure where the desk is (bottom of the model)
      pivot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(pivot);
      if (Number.isFinite(box.min.y)) {
        baseDepth = -box.min.y;
        shadow.position.y = -baseDepth + 0.005;
        pool.position.y = -baseDepth + 0.01;
      }
      group.add(pivot);
    },
    undefined,
    () => {
      // Network failure: a simple box monitor so the zoom still works
      const body = new THREE.BoxGeometry(4.4, 4, 3.6);
      const face = new THREE.PlaneGeometry(3.5, 2.5);
      geos.push(body, face);
      const b = new THREE.Mesh(body, plastic);
      b.position.set(0, -0.4, -1.75);
      const f = new THREE.Mesh(face, glassMat);
      f.position.z = 0.06;
      group.add(b, f);
    }
  );

  return {
    group,
    fadeMats,
    setGlow: (k: number) => {
      glassMat.emissiveIntensity = k;
      screenLight.intensity = 1.5 * k * (glassMat.opacity || 0);
    },
    baseDepth: () => baseDepth,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      texes.forEach((t) => t.dispose());
      fadeMats.forEach((m) => m.dispose());
    },
  };
}
