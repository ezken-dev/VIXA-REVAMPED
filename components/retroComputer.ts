import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {SERVICES} from '@/lib/site-content';

/**
 * The cream retro computer from the hero film, built in three.js:
 * deep CRT casing with a soft inset bezel, lower panel with speaker grille,
 * dial, buttons and floppy slot, and the keyboard in front.
 *
 * Units: the visible glass is 1.50 × 1.13 and centred on the origin, facing +Z,
 * so the camera dolly in WorkRibbonCanvas lands exactly on the screen and
 * hands over to the CRT channels.
 */

const CREAM = 0xdcd7c9;
const CREAM_SHADE = 0xc3bdae;
const DARK = 0x3a3a3a;

// Screen geometry
const GLASS_W = 1.5;
const GLASS_H = 1.13;
const OPEN_W = 1.6;
const OPEN_H = 1.23;
// Casing front
const CASE_W = 1.96;
const CASE_TOP = 0.8;
const CASE_BOTTOM = -1.05;
const FRONT_Z = 0.1;

function roundedRectPath(
  path: THREE.Shape | THREE.Path,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
}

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

function keyboardTexture(anisotropy: number) {
  return canvasTexture(
    1024,
    300,
    (ctx) => {
      ctx.fillStyle = '#bdb7a8';
      ctx.fillRect(0, 0, 1024, 300);
      // rows of key widths, in units
      const rows: number[][] = [
        [1, 0.5, 1, 1, 1, 1, 0.5, 1, 1, 1, 1, 0.5, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
        [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
        [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2],
        [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.7],
        [1.5, 1.2, 1.5, 6, 1.5, 1.2, 1.5],
      ];
      const pad = 22;
      const rowH = (300 - pad * 2) / rows.length;
      const mainW = 760;
      rows.forEach((row, r) => {
        const total = row.reduce((a, b) => a + b, 0);
        const unit = mainW / total;
        let x = pad;
        row.forEach((u) => {
          const w = u * unit;
          if (!(r === 0 && u === 0.5)) {
            const y = pad + r * rowH;
            rr(ctx, x + 3, y + 3, w - 6, rowH - 6, 6);
            ctx.fillStyle = '#9e988a';
            ctx.fill();
            rr(ctx, x + 4, y + 3, w - 8, rowH - 11, 5);
            ctx.fillStyle = '#e8e4d8';
            ctx.fill();
          }
          x += w;
        });
      });
      // Number pad
      const npX = pad + mainW + 26;
      const npW = 1024 - npX - pad;
      const cw = npW / 4;
      for (let r = 1; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          const x = npX + c * cw;
          const y = pad + r * rowH;
          rr(ctx, x + 3, y + 3, cw - 6, rowH - 6, 6);
          ctx.fillStyle = '#9e988a';
          ctx.fill();
          rr(ctx, x + 4, y + 3, cw - 8, rowH - 11, 5);
          ctx.fillStyle = '#e8e4d8';
          ctx.fill();
        }
      }
    },
    anisotropy
  );
}

function grilleTexture(anisotropy: number) {
  return canvasTexture(
    256,
    64,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 64);
      ctx.fillStyle = 'rgba(40, 38, 34, 0.85)';
      for (let y = 8; y < 60; y += 9) {
        for (let x = 6; x < 252; x += 9) {
          ctx.beginPath();
          ctx.arc(x, y, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    anisotropy
  );
}

export interface RetroComputer {
  group: THREE.Group;
  /** Materials whose opacity follows the fade-in. */
  fadeMats: THREE.Material[];
  glassMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function buildRetroComputer(anisotropy: number): RetroComputer {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const texes: THREE.Texture[] = [];
  const fadeMats: THREE.Material[] = [];

  const mat = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial({transparent: true, opacity: 0, ...params});
    fadeMats.push(m);
    return m;
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    geos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const plastic = mat({color: CREAM, roughness: 0.62, metalness: 0.02});
  const plasticShade = mat({color: CREAM_SHADE, roughness: 0.7, metalness: 0.02});
  const darkMat = mat({color: DARK, roughness: 0.5, metalness: 0.1});

  // Front shell: rounded slab with the screen opening cut out, bevelled so
  // the bezel rolls softly into the screen like the hero computer
  const outer = new THREE.Shape();
  roundedRectPath(outer, -CASE_W / 2, CASE_BOTTOM, CASE_W, CASE_TOP - CASE_BOTTOM, 0.12);
  const hole = new THREE.Path();
  roundedRectPath(hole, -OPEN_W / 2, -OPEN_H / 2, OPEN_W, OPEN_H, 0.1);
  outer.holes.push(hole);
  const shellDepth = 0.14;
  const bevel = 0.045;
  const shellGeo = new THREE.ExtrudeGeometry(outer, {
    depth: shellDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: 0.04,
    bevelSegments: 4,
    curveSegments: 12,
  });
  add(shellGeo, plastic, 0, 0, FRONT_Z - shellDepth - bevel);

  // Inner bezel: the darker recessed ring between the shell and the glass
  const ring = new THREE.Shape();
  roundedRectPath(ring, -OPEN_W / 2 - 0.02, -OPEN_H / 2 - 0.02, OPEN_W + 0.04, OPEN_H + 0.04, 0.11);
  const ringHole = new THREE.Path();
  roundedRectPath(ringHole, -GLASS_W / 2, -GLASS_H / 2, GLASS_W, GLASS_H, 0.07);
  ring.holes.push(ringHole);
  const ringGeo = new THREE.ExtrudeGeometry(ring, {
    depth: 0.12,
    bevelEnabled: false,
    curveSegments: 12,
  });
  add(ringGeo, plasticShade, 0, 0, -0.15);

  // Slightly bulged CRT glass
  const glassGeo = new THREE.PlaneGeometry(GLASS_W + 0.02, GLASS_H + 0.02, 40, 30);
  const gp = glassGeo.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const nx = gp.getX(i) / (GLASS_W / 2);
    const ny = gp.getY(i) / (GLASS_H / 2);
    gp.setZ(i, 0.045 * (1 - 0.55 * nx * nx - 0.55 * ny * ny));
  }
  glassGeo.computeVertexNormals();
  const screenTex = buildScreenTexture(anisotropy);
  texes.push(screenTex);
  const glassMat = mat({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 1,
    roughness: 0.12,
    metalness: 0,
  }) as THREE.MeshStandardMaterial;
  add(glassGeo, glassMat, 0, 0, -0.06);

  // Tube housing behind, with a tapered back
  const cy = (CASE_TOP + CASE_BOTTOM) / 2;
  add(new RoundedBoxGeometry(1.86, 1.76, 1.05, 4, 0.1), plastic, 0, cy, -0.62);
  add(new RoundedBoxGeometry(1.36, 1.3, 0.7, 4, 0.12), plasticShade, 0, cy + 0.06, -1.36);

  // Lower panel: seam line, speaker grille, dial, buttons, floppy slot, LED
  const panelY = -0.86;
  add(new THREE.BoxGeometry(CASE_W - 0.16, 0.012, 0.01), plasticShade, 0, -0.69, FRONT_Z + 0.002);

  const grilleTex = grilleTexture(anisotropy);
  texes.push(grilleTex);
  const grilleMat = mat({map: grilleTex, roughness: 0.8, alphaTest: 0.05});
  add(new THREE.PlaneGeometry(0.52, 0.13), grilleMat, -0.55, panelY, FRONT_Z + 0.004);

  const dial = add(new THREE.CylinderGeometry(0.06, 0.065, 0.035, 28), plasticShade, 0.16, panelY, FRONT_Z + 0.017);
  dial.rotation.x = Math.PI / 2;
  const dialRing = add(new THREE.TorusGeometry(0.085, 0.008, 8, 32), plasticShade, 0.16, panelY, FRONT_Z + 0.004);
  dialRing.rotation.set(0, 0, 0);

  for (let i = 0; i < 4; i++) {
    add(
      new RoundedBoxGeometry(0.042, 0.042, 0.025, 2, 0.008),
      plasticShade,
      0.32 + (i % 2) * 0.06 + Math.floor(i / 2) * 0.13,
      panelY + (i % 2 === 0 ? 0.03 : -0.03),
      FRONT_Z + 0.012
    );
  }
  add(new THREE.BoxGeometry(0.3, 0.028, 0.01), darkMat, 0.66, panelY + 0.05, FRONT_Z + 0.004);
  add(new RoundedBoxGeometry(0.06, 0.11, 0.03, 2, 0.01), plasticShade, 0.88, panelY, FRONT_Z + 0.014);
  const led = mat({color: 0x103010, emissive: 0x40ff80, emissiveIntensity: 1.4});
  add(new THREE.BoxGeometry(0.03, 0.012, 0.01), led, 0.66, panelY - 0.05, FRONT_Z + 0.004);

  // Keyboard in front, tilted up at the back like the hero
  const kb = new THREE.Group();
  const kbBodyGeo = new RoundedBoxGeometry(2.08, 0.09, 0.7, 3, 0.035);
  geos.push(kbBodyGeo);
  kb.add(new THREE.Mesh(kbBodyGeo, plastic));
  const keysTex = keyboardTexture(anisotropy);
  texes.push(keysTex);
  const keysMat = mat({map: keysTex, roughness: 0.6});
  const keysGeo = new THREE.PlaneGeometry(1.96, 0.58);
  geos.push(keysGeo);
  const keys = new THREE.Mesh(keysGeo, keysMat);
  keys.rotation.x = -Math.PI / 2;
  keys.position.y = 0.047;
  kb.add(keys);
  kb.rotation.x = 0.07;
  kb.position.set(0, CASE_BOTTOM + 0.05, 0.62);
  group.add(kb);

  return {
    group,
    fadeMats,
    glassMat,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      texes.forEach((t) => t.dispose());
      fadeMats.forEach((m) => m.dispose());
    },
  };
}
