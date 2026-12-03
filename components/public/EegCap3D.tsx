'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import type * as TT from 'three';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowsClockwise, ArrowUpRight, CaretDown, CaretLeft, CaretRight, CursorClick, X } from '@phosphor-icons/react';
import { categoryLabel, hasRealLink, nameKey, projectImages, splitTitle, TeamPhotos, TeamStack } from '@/components/public/ProjectsReel';
import type { Project } from '@/lib/types';

const DEG = Math.PI / 180;

/** Cards per page in the normal view. */
const PAGE_SIZE = 8;

/** The international 10-10 chart (it contains the 10-20 positions), read off point by point: name, x, y in pixels, nose up. */
const CHART = { cx: 913, cy: 662, radius: 573 };
const TEN_TEN: [string, number, number][] = [
  ['Fpz', 913, 207],
  ['Fp1', 772, 229],
  ['Fp2', 1053, 229],
  ['AF7', 640, 296],
  ['AF3', 772, 320],
  ['AFz', 913, 323],
  ['AF4', 1053, 320],
  ['AF8', 1185, 296],
  ['F9', 434, 347],
  ['F10', 1392, 347],
  ['F7', 542, 394],
  ['F5', 628, 415],
  ['F3', 721, 426],
  ['F1', 819, 433],
  ['Fz', 913, 433],
  ['F2', 1007, 433],
  ['F4', 1104, 426],
  ['F6', 1197, 415],
  ['F8', 1282, 394],
  ['FT9', 367, 485],
  ['FT10', 1458, 485],
  ['FT7', 479, 521],
  ['FC5', 587, 537],
  ['FC3', 696, 543],
  ['FC1', 804, 549],
  ['FCz', 913, 548],
  ['FC2', 1021, 550],
  ['FC4', 1129, 543],
  ['FC6', 1238, 537],
  ['FT8', 1346, 521],
  ['T7', 456, 662],
  ['C5', 568, 662],
  ['C3', 683, 662],
  ['C1', 797, 662],
  ['Cz', 913, 662],
  ['C2', 1027, 662],
  ['C4', 1143, 662],
  ['C6', 1257, 662],
  ['T8', 1369, 662],
  ['TP9', 367, 841],
  ['TP10', 1458, 841],
  ['TP7', 479, 805],
  ['CP5', 585, 790],
  ['CP3', 696, 786],
  ['CP1', 804, 778],
  ['CPz', 913, 776],
  ['CP2', 1021, 778],
  ['CP4', 1129, 786],
  ['CP6', 1240, 790],
  ['TP8', 1346, 805],
  ['P9', 434, 980],
  ['P10', 1392, 980],
  ['P7', 542, 933],
  ['P5', 628, 912],
  ['P3', 721, 901],
  ['P1', 820, 894],
  ['Pz', 913, 893],
  ['P2', 1004, 894],
  ['P4', 1102, 901],
  ['P6', 1197, 912],
  ['P8', 1282, 933],
  ['PO7', 643, 1034],
  ['PO3', 775, 1013],
  ['POz', 913, 1004],
  ['PO4', 1050, 1013],
  ['PO8', 1183, 1034],
  ['O1', 772, 1100],
  ['Oz', 913, 1122],
  ['O2', 1054, 1100],
];

/** Colour of each region, as on the chart. */
function regionColour(name: string): number {
  if (name === 'Fpz') return 0x0c0d11;
  if (/^FT/.test(name)) return 0x7fb59d;
  if (/^FC/.test(name)) return 0xa7c3d6;
  if (/^(Fp|AF|F)/.test(name)) return 0x6fb6e3;
  if (name === 'T7' || name === 'T8') return 0x8fb56a;
  if (/^TP/.test(name)) return 0xb7cf6a;
  if (/^CP/.test(name)) return 0xe4e29a;
  if (/^C/.test(name)) return 0xd7dae0;
  if (/^PO/.test(name)) return 0xf2b684;
  if (/^P/.test(name)) return 0xf5ef6a;
  return 0xef7f95;
}

/**
 * Where projects sit on the cap: they fill every electrode, starting at AFz (the ground) and growing outwards, left then right
 * (AFz, Fp1, Fp2, F3, F4, ...). A cap holds as many projects as it has electrodes; the next project starts a new cap.
 */
const SLOTS: string[] = (() => {
  const focus = TEN_TEN.find(([n]) => n === 'AFz')!;
  const dist = (p: [string, number, number]) => Math.hypot(p[1] - focus[1], p[2] - focus[2]);
  const sorted = [...TEN_TEN].sort((p, q) => dist(p) - dist(q));
  const used = new Set<string>();
  const order: string[] = [];
  for (const c of sorted) {
    if (used.has(c[0])) continue;
    used.add(c[0]);
    if (Math.abs(c[1] - focus[1]) < 5) {
      order.push(c[0]); // on the midline
      continue;
    }
    const twin = sorted.find((m) => !used.has(m[0]) && Math.abs(m[2] - c[2]) < 10 && Math.abs(m[1] - (2 * focus[1] - c[1])) < 10);
    const [left, right] = c[1] < focus[1] ? [c, twin] : [twin, c];
    if (left) order.push(left[0]);
    if (right) order.push(right[0]);
    if (twin) used.add(twin[0]);
  }
  return order;
})();
const SLOTS_PER_PAGE = SLOTS.length;

/** The mannequin head changes colour from page to page: black, cobalt blue, brand orange, then round again. */
const HEAD_COLOURS = [0x0b0c10, 0x1f4fd1, 0xe0531f];

/** One page of projects, handed out to the spots in order. */
function assignProjects(pageProjects: Project[]): Map<string, Project> {
  const out = new Map<string, Project>();
  pageProjects.forEach((pr, i) => {
    if (SLOTS[i]) out.set(SLOTS[i], pr);
  });
  return out;
}

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Where the cap stops at each angle round the head: low at the back and sides, up on the forehead. */
function edgeTheta(phi: number): number {
  // A smooth, level band across the forehead that drops evenly to the ears
  const t = Math.min(Math.max((Math.cos(phi) - 0.3) / 0.6, 0), 1);
  return (120 - 38 * t * t * (3 - 2 * t)) * DEG;
}

/**
 * A procedural model of an EEG cap on a mannequin head, drawn with three.js: a glossy black head,
 * a white mesh cap, rings in four colours at the electrode positions, a chin strap and the maker's mark.
 * It is built from code, so it needs no model file. Drag to turn it, scroll to zoom.
 */
export default function EegCap3D({ projects, team = [] }: { projects: Project[]; team?: { name: string; image?: string }[] }) {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const tipRef = React.useRef<HTMLDivElement>(null);
  const bubbleRef = React.useRef<HTMLDivElement>(null);
  const hintOn = React.useRef(true);
  const apiRef = React.useRef<{
    setSpin: (on: boolean) => void;
    reset: () => void;
    top: () => void;
    setLabels: (on: boolean) => void;
    select: (name: string | null) => void;
    dolly: (distance: number) => void;
  } | null>(null);
  const [page3d, setPage3d] = React.useState(0);
  // The "Click a project" bubble is for a first visit only: hidden until we know, shown if never dismissed, remembered once the visitor interacts
  const [touched, setTouched] = React.useState(true);
  React.useEffect(() => {
    try {
      if (!localStorage.getItem('brainx-3d-hint-seen')) setTouched(false);
    } catch {
      /* storage blocked: the hint simply stays hidden */
    }
  }, []);
  const markTouched = React.useCallback(() => {
    setTouched(true);
    try {
      localStorage.setItem('brainx-3d-hint-seen', '1');
    } catch {
      /* ignore */
    }
  }, []);
  const pageCount3d = Math.max(1, Math.ceil(projects.length / SLOTS_PER_PAGE));
  const safePage3d = Math.min(page3d, pageCount3d - 1);
  const assigned = React.useMemo(() => assignProjects(projects.slice(safePage3d * SLOTS_PER_PAGE, (safePage3d + 1) * SLOTS_PER_PAGE)), [projects, safePage3d]);
  const headColour = HEAD_COLOURS[safePage3d % HEAD_COLOURS.length];
  const [selected, setSelected] = React.useState<string | null>(null);
  const [wide, setWide] = React.useState(false);
  const [, setSpin] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const compactRef = React.useRef<HTMLDivElement>(null);
  const bigRef = React.useRef<HTMLDivElement>(null);
  const [geo, setGeo] = React.useState({ scale: 0.32, cut: 0 });
  const [labels, setLabels] = React.useState(false);
  const [view, setView] = React.useState<'3d' | 'cards'>('3d');
  const [modal, setModal] = React.useState<Project | null>(null);
  const [page, setPage] = React.useState(0);
  const [filter, setFilter] = React.useState<'all' | 'inhouse' | 'students'>('all');

  React.useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    setReady(false);
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import('three');
      const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
      const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
      if (disposed) return;

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.2;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.touchAction = 'pan-y';

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 1.1;

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      const HOME = new THREE.Vector3(3.9, 0.7, 6.0);
      camera.position.copy(HOME);

      scene.add(new THREE.HemisphereLight(0xffffff, 0x20242c, 0.55));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(3, 4, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0x6b9bff, 1.4);
      rim.position.set(-4, 2, -3);
      scene.add(rim);

      const rig = new THREE.Group();
      rig.rotation.y = 1.2; // the face turns to the right, as in the photo
      scene.add(rig);

      // ── Head: a sphere pushed into a skull, a nose, a jaw and a chin ──
      const SX = 0.9;
      const SY = 1.08;
      const SZ = 1.1;
      const smooth = (a: number, b: number, x: number) => {
        const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
        return t * t * (3 - 2 * t);
      };

      const headGeo = new THREE.SphereGeometry(1, 128, 96);
      {
        const pos = headGeo.attributes.position as TT.BufferAttribute;
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          const n = v.clone().normalize();
          // jaw and chin: below the eyes the head narrows and the chin comes forward
          const low = smooth(-0.1, -1, n.y);
          const front = smooth(-0.1, 0.9, n.z);
          v.x *= 1 - 0.2 * low;
          v.z += 0.1 * low * front;
          v.y -= 0.03 * low * front;
          // nose
          const dn = n.distanceTo(new THREE.Vector3(0, -0.1, 1).normalize());
          v.addScaledVector(n, 0.13 * Math.exp(-(dn * dn) / 0.022));
          // brow ridge and cheekbones
          const db = Math.abs(n.y - 0.12);
          v.z += 0.008 * Math.exp(-(db * db) / 0.012) * front;
          const dc = Math.hypot(Math.abs(n.x) - 0.5, n.y + 0.18);
          v.addScaledVector(n, 0.045 * Math.exp(-(dc * dc) / 0.03) * front);
          v.set(v.x * SX, v.y * SY, v.z * SZ);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        headGeo.computeVertexNormals();
      }
      const black = new THREE.MeshPhysicalMaterial({
        color: headColour,
        roughness: 0.2,
        metalness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      });
      const headMesh = new THREE.Mesh(headGeo, black);
      rig.add(headMesh);

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 1.5, 48, 1, true), black);
      neck.position.set(0, -1.5, -0.2);
      rig.add(neck);
      // matte, so the blue rim light does not tint the ring on the ground
      const baseMat = new THREE.MeshBasicMaterial({ color: 0x050506 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.12, 48), baseMat);
      base.position.set(0, -2.28, -0.2);
      rig.add(base);

      // ── Cap: a fabric net, cut along a hairline that rises over the forehead ──
      const capRadius = 1.045;
      const point = (theta: number, phi: number, r = capRadius) =>
        new THREE.Vector3(r * Math.sin(theta) * Math.sin(phi) * SX, r * Math.cos(theta) * SY, r * Math.sin(theta) * Math.cos(phi) * SZ);
      const normalAt = (theta: number, phi: number) => {
        const p = point(theta, phi, 1);
        return new THREE.Vector3(p.x / (SX * SX), p.y / (SY * SY), p.z / (SZ * SZ)).normalize();
      };

      const SEG_PHI = 160;
      const SEG_T = 56;
      const capPos: number[] = [];
      const capUv: number[] = [];
      const capIdx: number[] = [];
      for (let j = 0; j <= SEG_PHI; j++) {
        const phi = (j / SEG_PHI) * Math.PI * 2;
        const maxT = edgeTheta(phi);
        for (let i = 0; i <= SEG_T; i++) {
          const t = (i / SEG_T) * maxT;
          const p = point(t, phi);
          capPos.push(p.x, p.y, p.z);
          capUv.push((j / SEG_PHI) * 12, (i / SEG_T) * 6);
        }
      }
      for (let j = 0; j < SEG_PHI; j++) {
        for (let i = 0; i < SEG_T; i++) {
          const a = j * (SEG_T + 1) + i;
          const b = (j + 1) * (SEG_T + 1) + i;
          capIdx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
      const capGeo = new THREE.BufferGeometry();
      capGeo.setAttribute('position', new THREE.Float32BufferAttribute(capPos, 3));
      capGeo.setAttribute('uv', new THREE.Float32BufferAttribute(capUv, 2));
      capGeo.setIndex(capIdx);
      capGeo.computeVertexNormals();

      // A woven net, drawn once into a canvas and tiled over the cap
      const net = document.createElement('canvas');
      net.width = 128;
      net.height = 128;
      {
        const c = net.getContext('2d')!;
        c.fillStyle = '#f5f6f8';
        c.fillRect(0, 0, 128, 128);
        c.strokeStyle = 'rgba(105,112,130,0.95)';
        c.lineWidth = 3;
        for (let k = -128; k <= 256; k += 16) {
          c.beginPath();
          c.moveTo(k, 0);
          c.lineTo(k + 128, 128);
          c.stroke();
          c.beginPath();
          c.moveTo(k, 128);
          c.lineTo(k + 128, 0);
          c.stroke();
        }
      }
      const netTex = new THREE.CanvasTexture(net);
      netTex.wrapS = netTex.wrapT = THREE.RepeatWrapping;
      netTex.repeat.set(9, 9);
      netTex.colorSpace = THREE.SRGBColorSpace;
      netTex.anisotropy = 8;
      const cap = new THREE.Mesh(
        capGeo,
        new THREE.MeshStandardMaterial({ map: netTex, emissive: 0x30333c, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }),
      );
      rig.add(cap);

      // Stitched seam round the edge of the cap
      const seamPts: TT.Vector3[] = [];
      for (let j = 0; j <= 200; j++) {
        const phi = (j / 200) * Math.PI * 2;
        seamPts.push(point(edgeTheta(phi), phi, capRadius + 0.004));
      }
      const seam = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seamPts, true), 300, 0.012, 6, true),
        new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.7 }),
      );
      rig.add(seam);

      // ── Electrodes: every position of the chart,  ──
      // The flat chart maps onto the scalp by distance from the vertex (the outer circle is 90 degrees down) and direction from the nose.
      const spots = TEN_TEN.map(([name, x, y]) => {
        const dx = x - CHART.cx;
        const dy = CHART.cy - y;
        const r = Math.min(Math.hypot(dx, dy) / CHART.radius, 1);
        return { name, theta: name === 'Cz' ? 0 : r * 90 * DEG, phi: Math.atan2(-dx, dy), fid: false };
      });

      const ringGeo = new THREE.TorusGeometry(0.07, 0.022, 14, 28);
      const holeGeo = new THREE.CircleGeometry(0.054, 24);
      const N = spots.length;
      const rings = new THREE.InstancedMesh(
        ringGeo,
        new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
        N,
      );
      const holes = new THREE.InstancedMesh(holeGeo, new THREE.MeshBasicMaterial({ color: 0x08090c }), N);
      const dummy = new THREE.Object3D();
      const zAxis = new THREE.Vector3(0, 0, 1);
      const labelGroup = new THREE.Group();
      const labelMeshes: TT.Mesh[] = [];
      labelGroup.visible = false;

      const pos: TT.Vector3[] = [];
      const nrm: TT.Vector3[] = [];
      const quat: TT.Quaternion[] = [];
      const baseCol: TT.Color[] = [];
      const index = new Map<string, number>();
      spots.forEach((sp, i) => {
        const n = normalAt(sp.theta, sp.phi);
        const p = point(sp.theta, sp.phi, capRadius + 0.012);
        pos.push(p);
        nrm.push(n);
        quat.push(new THREE.Quaternion().setFromUnitVectors(zAxis, n));
        baseCol.push(new THREE.Color(regionColour(sp.name)));
        index.set(sp.name, i);

        // The name is printed on the cap itself, just below its hole: a flat patch lying on the fabric, upright when seen from the front
        const tag = document.createElement('canvas');
        tag.width = 192;
        tag.height = 84;
        const c = tag.getContext('2d')!;
        c.font = '800 62px Arial, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#1b2030';
        c.fillText(sp.name, 96, 46);
        const tex = new THREE.CanvasTexture(tag);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        const tangentUp = (at: TT.Vector3, nn: TT.Vector3) => {
          // straight up the cap; across the crown, where that runs out, towards the back of the head, so every name reads upright and none is turned
          const s = smooth(0.8, 0.84, nn.y);
          const ref = new THREE.Vector3(0, 1 - s, -s);
          return ref.addScaledVector(nn, -ref.dot(nn)).normalize();
        };
        const up0 = tangentUp(p, n);
        const gap = assigned.has(sp.name) ? 0.17 : 0.142;
        const q = p.clone().addScaledVector(up0, -gap);
        // drop it back onto the cap
        const e = Math.hypot(q.x / SX, q.y / SY, q.z / SZ);
        const onCap = q.multiplyScalar((capRadius + 0.006) / e);
        const n2 = new THREE.Vector3(onCap.x / (SX * SX), onCap.y / (SY * SY), onCap.z / (SZ * SZ)).normalize();
        const up2 = tangentUp(onCap, n2);
        const right2 = new THREE.Vector3().crossVectors(up2, n2).normalize();
        // lies flat on the cap like printing; drawn without depth testing so no neighbouring ring or picture covers it
        // (it is hidden per frame once its patch of cap turns away from the camera)
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(0.125, 0.0547),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }),
        );
        label.matrixAutoUpdate = false;
        label.matrix.makeBasis(right2, up2, n2).setPosition(onCap);
        label.renderOrder = 5;
        label.userData = { n: n2, p: onCap };
        labelMeshes.push(label);
        labelGroup.add(label);
      });
      rig.add(holes, rings, labelGroup);

      // ── Every electrode that owns a project shows that project's picture inside its hole ──
      const pictures = new Map<number, TT.Mesh>();
      const pictureTexes: TT.CanvasTexture[] = [];
      for (const [name, project] of assigned) {
        const at = index.get(name);
        if (at === undefined) continue;
        const src = projectImages(project)[0];
        const face = document.createElement('canvas');
        face.width = face.height = 384;
        const fc = face.getContext('2d')!;
        fc.fillStyle = '#ffffff';
        fc.fillRect(0, 0, 384, 384);
        const tex = new THREE.CanvasTexture(face);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        pictureTexes.push(tex);
        if (src) {
          const im = new Image();
          im.onload = () => {
            if (disposed) return;
            const cover = src.startsWith('/media/');
            const k = (cover ? Math.max : Math.min)(384 / im.width, 384 / im.height) * (cover ? 1 : 0.86);
            fc.fillStyle = '#ffffff';
            fc.fillRect(0, 0, 384, 384);
            fc.drawImage(im, (384 - im.width * k) / 2, (384 - im.height * k) / 2, im.width * k, im.height * k);
            tex.needsUpdate = true;
          };
          im.src = src;
        }
        const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.054, 48), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        // a gold rim, the colour of an electrode, so it reads as something to look at even from a distance
        const gold = new THREE.Mesh(new THREE.RingGeometry(0.054, 0.068, 48), new THREE.MeshBasicMaterial({ color: 0xd9a826, toneMapped: false }));
        gold.position.z = 0.0004;
        mesh.add(gold);
        mesh.matrixAutoUpdate = false;
        rig.add(mesh);
        pictures.set(at, mesh);
      }
      const placePicture = (i: number, picture: TT.Mesh) => {
        // at rest it already covers its ring; hovered or chosen, it swells further and lifts off the cap
        dummy.position.copy(pos[i]).addScaledVector(nrm[i], 0.022 + 0.03 * cur.glow[i]);
        dummy.quaternion.copy(quat[i]);
        dummy.scale.setScalar(1.55 + 1.1 * cur.glow[i]);
        dummy.updateMatrix();
        picture.matrix.copy(dummy.matrix);
      };

      // Which electrodes open a project; the rest stay decorative
      const live: number[] = [];
      for (const name of assigned.keys()) {
        const i = index.get(name);
        if (i !== undefined && i < N) live.push(i);
      }

      // A thin pulsing ring marks the electrodes that open something, and a larger invisible disc makes them easy to hit
      const halo = new THREE.InstancedMesh(
        new THREE.RingGeometry(0.098, 0.108, 48),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, depthWrite: false }),
        Math.max(live.length, 1),
      );
      halo.count = live.length;
      const hit = new THREE.InstancedMesh(
        new THREE.CircleGeometry(0.115, 20),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
        Math.max(live.length, 1),
      );
      hit.count = live.length;
      live.forEach((i, k) => {
        dummy.position.copy(pos[i]).addScaledVector(nrm[i], 0.03);
        dummy.quaternion.copy(quat[i]);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        hit.setMatrixAt(k, dummy.matrix);
      });
      hit.instanceMatrix.needsUpdate = true;
      rig.add(halo, hit);

      // ── Hover and selection: every electrode eases towards its target size, glow and dimming ──
      const cur = { s: new Float32Array(N).fill(1), glow: new Float32Array(N), dim: new Float32Array(N) };
      const tgt = { s: new Float32Array(N).fill(1), glow: new Float32Array(N), dim: new Float32Array(N) };
      let hover = -1;
      let selectedIdx = -1;
      let dirty = true;
      const tint = new THREE.Color();
      const white = new THREE.Color(1, 1, 1);
      const retarget = () => {
        const focus = hover >= 0 || selectedIdx >= 0;
        for (let i = 0; i < N; i++) {
          const active = i === hover || i === selectedIdx;
          tgt.s[i] = active ? (i === hover ? 1.4 : 1.3) : 1;
          tgt.glow[i] = active ? 1 : 0;
          tgt.dim[i] = focus && !active ? 1 : 0;
        }
        dirty = true;
      };
      const paint = (dt: number) => {
        const k = 1 - Math.exp(-dt * 9);

        let moving = false;
        for (let i = 0; i < N; i++) {
          for (const key of ['s', 'glow', 'dim'] as const) {
            const d = tgt[key][i] - cur[key][i];
            if (Math.abs(d) > 0.003) {
              cur[key][i] += d * k;
              moving = true;
            } else cur[key][i] = tgt[key][i];
          }
        }
        pictures.forEach((m, i) => placePicture(i, m));
        if (!moving && !dirty) return;
        dirty = moving;
        for (let i = 0; i < N; i++) {
          dummy.quaternion.copy(quat[i]);
          dummy.scale.setScalar(cur.s[i]);
          dummy.position.copy(pos[i]);
          dummy.updateMatrix();
          rings.setMatrixAt(i, dummy.matrix);
          dummy.position.copy(pos[i]).addScaledVector(nrm[i], -0.004);
          dummy.updateMatrix();
          holes.setMatrixAt(i, dummy.matrix);
          tint.copy(baseCol[i]).multiplyScalar(1 - 0.5 * cur.dim[i]).lerp(white, cur.glow[i] * 0.3);
          rings.setColorAt(i, tint);
        }
        rings.instanceMatrix.needsUpdate = true;
        holes.instanceMatrix.needsUpdate = true;
        if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
      };
      paint(1);

      // ── Chin strap and its buckle, one band each side ──
      const strapMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.8 });
      for (const side of [1, -1]) {
        const start = point(100 * DEG, side * 82 * DEG, capRadius);
        const curve = new THREE.CatmullRomCurve3([
          start,
          new THREE.Vector3(side * 0.86, -0.28, 0.3),
          new THREE.Vector3(side * 0.7, -0.78, 0.62),
          new THREE.Vector3(side * 0.34, -1.04, 0.82),
          new THREE.Vector3(0, -1.08, 0.86),
        ]);
        const band = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.036, 8, false), strapMat);
        band.scale.set(1, 1, 1);
        rig.add(band);
        const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 22), strapMat);
        buckle.position.copy(curve.getPoint(0.62));
        buckle.lookAt(buckle.position.clone().add(new THREE.Vector3(side, 0, 0.3)));
        rig.add(buckle);
      }
      // two clips under the ear
      for (const side of [1, -1]) {
        const clip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 18), strapMat);
        clip.position.copy(point(100 * DEG, side * 112 * DEG, capRadius + 0.01));
        clip.lookAt(clip.position.clone().multiplyScalar(2));
        clip.rotateX(Math.PI / 2);
        rig.add(clip);
      }

      // ── Maker's mark, up the side of the cap ──
      const label = document.createElement('canvas');
      label.width = 128;
      label.height = 512;
      {
        const c = label.getContext('2d')!;
        c.translate(64, 256);
        c.rotate(-Math.PI / 2);
        c.fillStyle = '#7a808c';
        c.font = '700 74px Arial, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('actiCAP', 0, 0);
      }
      const labelTex = new THREE.CanvasTexture(label);
      labelTex.colorSpace = THREE.SRGBColorSpace;
      const mark = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.64),
        new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthWrite: false }),
      );
      {
        const th = 88 * DEG;
        const ph = 86 * DEG;
        mark.position.copy(point(th, ph, capRadius + 0.018));
        mark.lookAt(mark.position.clone().add(normalAt(th, ph)));
        mark.position.y -= 0.02;
      }
      rig.add(mark);

      // ── A soft floor shadow ──
      const shadowCanvas = document.createElement('canvas');
      shadowCanvas.width = shadowCanvas.height = 128;
      {
        const c = shadowCanvas.getContext('2d')!;
        const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
        g.addColorStop(0, 'rgba(0,0,0,0.55)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 3.6),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.37;
      scene.add(floor);

      // ── Controls ──
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, -0.55, 0);
      controls.enablePan = false;
      controls.enableZoom = false; // the wheel zooms only over the head itself (below), so everywhere else it scrolls the page
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 4.6;
      controls.maxDistance = 10;
      controls.minPolarAngle = 0.03;
      controls.maxPolarAngle = Math.PI * 0.62;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 0.7;
      controls.update();

      // Glide the camera round the head (never through it) to a new view
      let spinWanted = false;
      let tween: { dir0: TT.Vector3; dist0: number; q: TT.Quaternion; dist1: number; r0: number; r1: number; t: number } | null = null;
      const goTo = (to: TT.Vector3, rot: number | null) => {
        const a = camera.position.clone().sub(controls.target);
        const b = to.clone().sub(controls.target);
        tween = {
          dir0: a.clone().normalize(),
          dist0: a.length(),
          q: new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize()),
          dist1: b.length(),
          r0: rig.rotation.y,
          r1: rot ?? rig.rotation.y,
          t: 0,
        };
        spinWanted = false;
        setSpin(false);
      };
      const qId = new THREE.Quaternion();
      const step = (dt: number) => {
        if (!tween) return;
        tween.t = Math.min(tween.t + dt / 0.75, 1);
        const e = tween.t * tween.t * (3 - 2 * tween.t);
        const q = qId.clone().slerp(tween.q, e);
        camera.position.copy(controls.target).addScaledVector(tween.dir0.clone().applyQuaternion(q), tween.dist0 + (tween.dist1 - tween.dist0) * e);
        rig.rotation.y = tween.r0 + (tween.r1 - tween.r0) * e;
        if (tween.t >= 1) tween = null;
      };
      controls.addEventListener('start', () => {
        tween = null;
      });
      const select = (name: string | null) => {
        const i = name ? (index.get(name) ?? -1) : -1;
        if (i === selectedIdx) return;
        selectedIdx = i;
        retarget();
        if (i >= 0) {
          const n = nrm[i].clone().applyQuaternion(rig.quaternion).normalize();
          const dist = 7.2;
          controls.target.set(0, -0.55, 0);
          goTo(controls.target.clone().addScaledVector(n, dist), null);
        }
      };
      apiRef.current = {
        setSpin: (on) => {
          spinWanted = on;
        },
        reset: () => {
          controls.target.set(0, -0.55, 0);
          goTo(HOME.clone(), 1.2);
        },
        top: () => {
          controls.target.set(0, -0.55, 0);
          goTo(new THREE.Vector3(0, 7.2, 0.5), Math.PI);
        },
        setLabels: (on) => {
          labelGroup.visible = on;
        },
        select,
        dolly: (d) => {
          const dir = camera.position.clone().sub(controls.target).normalize();
          goTo(controls.target.clone().addScaledVector(dir, d), null);
        },
      };

      // ── Pointing: a ray from the cursor; only an electrode that is not hidden behind the head counts ──
      const ray = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const el = renderer.domElement;
      const pick = (cx: number, cy: number): number => {
        const r = el.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const first = ray.intersectObjects([hit, cap, headMesh, neck], false)[0];
        return first && first.object === hit && first.instanceId !== undefined ? live[first.instanceId] : -1;
      };
      let moveQueued = false;
      let pending = { x: 0, y: 0 };
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse' || e.buttons !== 0) return;
        pending = { x: e.clientX, y: e.clientY };
        if (moveQueued) return;
        moveQueued = true;
        requestAnimationFrame(() => {
          moveQueued = false;
          const i = pick(pending.x, pending.y);
          if (i === hover) return;
          hover = i;
          el.style.cursor = i >= 0 ? 'pointer' : '';
          retarget();
        });
      };
      const onLeave = () => {
        if (hover < 0) return;
        hover = -1;
        el.style.cursor = '';
        retarget();
      };
      let down: { x: number; y: number; t: number } | null = null;
      const onDown = (e: PointerEvent) => {
        down = { x: e.clientX, y: e.clientY, t: performance.now() };
      };
      const onUp = (e: PointerEvent) => {
        if (!down) return;
        const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        const quick = performance.now() - down.t < 600;
        down = null;
        if (moved > 6 || !quick) return;
        const i = pick(e.clientX, e.clientY);
        setSelected(i >= 0 ? spots[i].name : null);
      };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('pointerdown', onDown);
      el.addEventListener('pointerup', onUp);
      const onWheel = (e: WheelEvent) => {
        const r = el.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        if (!ray.intersectObjects([cap, headMesh, neck], false).length) return; // beside the model: let the page scroll
        e.preventDefault();
        tween = null;
        const offset = camera.position.clone().sub(controls.target);
        const next = Math.min(Math.max(offset.length() * Math.exp(e.deltaY * 0.0012), controls.minDistance), controls.maxDistance);
        camera.position.copy(controls.target).addScaledVector(offset.normalize(), next);
      };
      el.addEventListener('wheel', onWheel, { passive: false });

      // The small title that follows the electrode under the cursor (or the chosen one)
      const tip = tipRef.current;
      const tipPoint = new THREE.Vector3();
      const tipNormal = new THREE.Vector3();
      let tipFor = -2;
      const placeTip = () => {
        if (!tip) return;
        const i = hover;
        if (i < 0) {
          tip.style.opacity = '0';
          tipFor = -2;
          return;
        }
        if (tipFor !== i) {
          const project = assigned.get(spots[i].name);
          tip.textContent = `${spots[i].name} · ${project ? splitTitle(project.title)[0] : ''}`;
          tipFor = i;
        }
        tipPoint.copy(pos[i]).applyMatrix4(rig.matrixWorld);
        tipNormal.copy(nrm[i]).applyQuaternion(rig.quaternion);
        const facing = tipNormal.dot(camera.position.clone().sub(tipPoint).normalize()) > 0.02;
        tipPoint.project(camera);
        const x = (tipPoint.x * 0.5 + 0.5) * mount.clientWidth;
        const y = (-tipPoint.y * 0.5 + 0.5) * mount.clientHeight;
        tip.style.transform = `translate(${Math.round(x + 16)}px, ${Math.round(y - 38)}px)`;
        tip.style.opacity = facing ? '1' : '0';
      };

      if (reduce) setSpin(false);

      // ── Size, and draw only while on screen ──
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.objectFit = 'contain';
      const fit = () => {
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      let sized = false;
      let fitTimer = 0;
      const resize = () => {
        if (!sized) {
          sized = true;
          fit();
          return;
        }
        window.clearTimeout(fitTimer);
        fitTimer = window.setTimeout(fit, 160);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(mount);

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      io.observe(mount);

      let raf = 0;
      let last = performance.now();
      const frame = () => {
        raf = requestAnimationFrame(frame);
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!visible) return;
        step(dt);
        controls.autoRotate = spinWanted && !tween && hover < 0 && selectedIdx < 0;
        paint(dt);
        const pulse = performance.now() / 1000;
        live.forEach((i, k) => {
          dummy.position.copy(pos[i]).addScaledVector(nrm[i], 0.012);
          dummy.quaternion.copy(quat[i]);
          dummy.scale.setScalar((1 + 0.16 * (0.5 + 0.5 * Math.sin(pulse * 1.7 + k * 1.3))) * cur.s[i]);
          dummy.updateMatrix();
          halo.setMatrixAt(k, dummy.matrix);
        });
        halo.instanceMatrix.needsUpdate = true;
        if (labelGroup.visible) {
          for (const m of labelMeshes) {
            tipPoint.copy(m.userData.p).applyMatrix4(rig.matrixWorld);
            tipNormal.copy(m.userData.n).applyQuaternion(rig.quaternion);
            m.visible = tipNormal.dot(camera.position.clone().sub(tipPoint).normalize()) > 0.12;
          }
        }
        controls.update();
        renderer.render(scene, camera);
        placeTip();
        const bub = bubbleRef.current;
        if (bub) {
          const spotName = SLOTS.find((n) => assigned.has(n));
          const bi = spotName ? index.get(spotName) : undefined;
          if (bi === undefined || !hintOn.current) bub.style.opacity = '0';
          else {
            tipPoint.copy(pos[bi]).applyMatrix4(rig.matrixWorld);
            tipNormal.copy(nrm[bi]).applyQuaternion(rig.quaternion);
            const facing = tipNormal.dot(camera.position.clone().sub(tipPoint).normalize()) > 0.2;
            tipPoint.project(camera);
            bub.style.transform = `translate(${Math.round((tipPoint.x * 0.5 + 0.5) * mount.clientWidth + 22)}px, ${Math.round((-tipPoint.y * 0.5 + 0.5) * mount.clientHeight - 10)}px)`;
            bub.style.opacity = facing ? '1' : '0';
          }
        }
      };
      frame();
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(fitTimer);
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        el.removeEventListener('pointerdown', onDown);
        el.removeEventListener('pointerup', onUp);
        el.removeEventListener('wheel', onWheel);
        ro.disconnect();
        io.disconnect();
        controls.dispose();
        scene.traverse((o) => {
          const m = o as TT.Mesh;
          if (m.geometry) m.geometry.dispose();
          const mat = m.material as TT.Material | TT.Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        });
        netTex.dispose();
        pictureTexes.forEach((t) => t.dispose());
        labelTex.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      apiRef.current = null;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assigned, headColour]);

  // The chosen electrode lives in React state; the scene follows it
  React.useEffect(() => {
    if (ready) apiRef.current?.select(selected);
  }, [selected, ready]);

  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Left and right walk through this cap's projects in the order they were placed
  const order = React.useMemo(() => SLOTS.filter((n) => assigned.has(n)), [assigned]);
  const step = React.useCallback(
    (dir: 1 | -1) => {
      setSelected((cur) => {
        if (!cur || order.length < 2) return cur;
        const at = order.indexOf(cur);
        return order[(at + dir + order.length) % order.length];
      });
    },
    [order],
  );
  React.useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, step]);

  const chosen = selected ? assigned.get(selected) : undefined;
  hintOn.current = !touched && !selected;
  React.useEffect(() => {
    if (selected) markTouched();
  }, [selected, markTouched]);
  const big = Boolean(chosen) && expanded && wide;
  React.useEffect(() => {
    setExpanded(false);
  }, [selected]);
  const toggleExpanded = () => setExpanded((v) => !v);
  // Expanding never resizes anything: the model is scaled down with a transform and a second, full-width panel is revealed with a clip,
  // so only the compositor moves. These are the numbers that needs: how far to scale the model, and how much taller the big panel is.
  React.useEffect(() => {
    if (!wide || !chosen) return;
    const measure = () => {
      const m = mountRef.current?.clientHeight || 600;
      const bh = bigRef.current?.offsetHeight || 0;
      const ch = compactRef.current?.offsetHeight || 0;
      const next = { scale: Math.min(1, 208 / m), cut: Math.max(0, bh - ch) };
      setGeo((prev) => (Math.abs(prev.scale - next.scale) < 0.001 && prev.cut === next.cut ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    [mountRef.current, bigRef.current, compactRef.current].forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [wide, selected, chosen]);
  const firstRun = React.useRef(true);
  React.useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (wide) apiRef.current?.dolly(big ? 9.8 : 7.4);
  }, [big, wide]);
  const photos = React.useMemo(() => Object.fromEntries(team.filter((m) => m.image).map((m) => [nameKey(m.name), m.image as string])), [team]);

  const cards = view === 'cards';
  const isStudent = (p: Project) => p.category === 'students' || p.category === 'student';
  const filtered = projects.filter((p) => (filter === 'all' ? true : filter === 'students' ? isStudent(p) : !isStudent(p)));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const toggle = (
    <div className="absolute right-4 top-3 z-20 sm:right-8 lg:right-12">
      <button
        type="button"
        onClick={() => {
          setSelected(null);
          setModal(null);
          setView(cards ? '3d' : 'cards');
        }}
        className="inline-flex h-10 cursor-pointer items-center gap-2 border-2 border-[#0b0d11] bg-[#0b0d11] px-4 font-mono text-[0.72rem] font-bold uppercase tracking-[0.16em] text-white transition-colors hover:bg-white hover:text-[#0b0d11]"
      >
        {cards ? 'Switch to 3D view' : 'Switch to normal view'}
      </button>
    </div>
  );

  return (
    <div>
      {toggle}
      {cards ? (
        <TeamPhotos.Provider value={photos}>
          <div role="tablist" aria-label="Project category" className="mb-10 flex flex-wrap items-end gap-x-9 gap-y-2 border-b-2 border-[#0b0d11]/15">
            {([['all', 'All'], ['inhouse', 'In-house'], ['students', 'Students']] as const).map(([key, label]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(key);
                    setPage(0);
                  }}
                  className="relative cursor-pointer pb-3 pt-1"
                >
                  <span
                    className={`bx-heavy text-[1.5rem] leading-none transition-[-webkit-text-stroke-color] duration-300 sm:text-[1.9rem] ${active ? 'text-[#0b0d11]' : 'text-transparent'}`}
                    style={{ WebkitTextStroke: `2px ${active ? '#0b0d11' : 'rgba(11,13,17,0.4)'}` }}
                  >
                    {label}
                  </span>
                  {active ? <motion.span layoutId="project-tab" aria-hidden="true" className="absolute inset-x-0 -bottom-[2px] h-[4px] bg-[#0b0d11]" transition={{ type: 'spring', stiffness: 500, damping: 40 }} /> : null}
                </button>
              );
            })}
          </div>
          <ul className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
            {filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE).map((p) => {
              const [title] = splitTitle(p.title);
              const img = projectImages(p)[0];
              const electrode = [...assigned.entries()].find(([, pr]) => pr === p)?.[0];
              const colour = electrode ? hex(regionColour(electrode)) : '#ff5a2c';
              return (
                <li key={p.id} className="flex">
                  <button
                    type="button"
                    onClick={() => setModal(p)}
                    className="group/card flex w-full cursor-pointer flex-col overflow-hidden border-[3px] border-[#0b0d11] bg-white text-left text-[#0b0d11] shadow-[6px_6px_0_0_#0b0d11] transition-[transform,box-shadow] duration-300 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[10px_10px_0_0_#0b0d11]"
                  >
                    <span className="relative block overflow-hidden bg-[#eef1f6]">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={img}
                          alt=""
                          draggable={false}
                          className={`aspect-[4/3] w-full transition-transform duration-700 ease-out group-hover/card:scale-[1.05] ${img.startsWith('/media/') ? 'object-cover' : 'object-contain p-4'}`}
                        />
                      ) : (
                        <span className="block aspect-[4/3]" />
                      )}
                    </span>
                    <span className="bx-heavy block break-words px-4 py-3.5 text-[1.15rem] leading-tight">{title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {pageCount > 1 ? (
            <nav aria-label="Project pages" className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setPage(safePage - 1)}
                disabled={safePage === 0}
                aria-label="Previous page"
                className="grid h-10 w-10 cursor-pointer place-items-center border-2 border-[#0b0d11] bg-white font-mono text-sm font-bold text-[#0b0d11] transition-colors hover:bg-[#0b0d11] hover:text-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-[#0b0d11]"
              >
                ‹
              </button>
              {Array.from({ length: pageCount }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPage(i)}
                  aria-label={`Page ${i + 1}`}
                  aria-current={i === safePage ? 'page' : undefined}
                  className={`grid h-10 w-10 cursor-pointer place-items-center border-2 border-[#0b0d11] font-mono text-sm font-bold transition-colors ${
                    i === safePage ? 'bg-[#0b0d11] text-white' : 'bg-white text-[#0b0d11] hover:bg-[#0b0d11]/10'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage(safePage + 1)}
                disabled={safePage >= pageCount - 1}
                aria-label="Next page"
                className="grid h-10 w-10 cursor-pointer place-items-center border-2 border-[#0b0d11] bg-white font-mono text-sm font-bold text-[#0b0d11] transition-colors hover:bg-[#0b0d11] hover:text-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-[#0b0d11]"
              >
                ›
              </button>
            </nav>
          ) : null}
        </TeamPhotos.Provider>
      ) : null}
      <div hidden={cards} className="relative lg:grid lg:grid-cols-[calc(100%-26rem-3rem)_26rem] lg:items-start lg:gap-12">
      <div
        className="relative min-w-0 lg:origin-top-left lg:transition-transform lg:duration-700 lg:ease-[cubic-bezier(0.22,1,0.36,1)] lg:will-change-transform"
        style={big ? { transform: `scale(${geo.scale})` } : undefined}
      >
        <div className="relative">
          <div
            ref={mountRef}
            onPointerDown={markTouched}
            role="img"
            aria-label="A 3D model of an EEG cap. Each electrode that has a research project can be selected."
            className="relative h-[min(72svh,42rem)] min-h-[26rem] w-full cursor-grab touch-pan-y active:cursor-grabbing"
          />
          <div ref={bubbleRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-opacity duration-300">
            <div className="absolute bottom-0 left-0 animate-bounce">
              <div className="relative flex items-center gap-2 border-[3px] border-[#0b0d11] bg-white px-3.5 py-2.5 text-[#0b0d11] shadow-[4px_4px_0_0_#0b0d11]">
                <CursorClick className="h-7 w-7 text-[#ff5a2c]" weight="fill" aria-hidden />
                <span className="bx-heavy whitespace-nowrap text-lg leading-none">Click a project</span>
                <span aria-hidden="true" className="absolute -bottom-[11px] left-3 h-0 w-0 border-x-[9px] border-t-[11px] border-x-transparent border-t-[#0b0d11]" />
                <span aria-hidden="true" className="absolute -bottom-[6px] left-[15px] h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent border-t-white" />
              </div>
            </div>
          </div>
          <div
            ref={tipRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 whitespace-nowrap bg-[#0b0d11] px-2.5 py-1 font-mono text-[0.68rem] font-bold uppercase tracking-[0.14em] text-white opacity-0 transition-opacity duration-200"
          />
        </div>
        {pageCount3d > 1 ? (
          <nav aria-label="Project pages" className="mt-6 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setPage3d(safePage3d - 1);
              }}
              disabled={safePage3d === 0}
              aria-label="Previous page"
              className="grid h-10 w-10 cursor-pointer place-items-center border-2 border-[#0b0d11] bg-white font-mono text-sm font-bold text-[#0b0d11] transition-colors hover:bg-[#0b0d11] hover:text-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-[#0b0d11]"
            >
              ‹
            </button>
            {Array.from({ length: pageCount3d }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setSelected(null);
                  setPage3d(i);
                }}
                aria-label={`Page ${i + 1}`}
                aria-current={i === safePage3d ? 'page' : undefined}
                className={`flex h-10 min-w-10 cursor-pointer items-center justify-center gap-2 border-2 border-[#0b0d11] px-3 font-mono text-sm font-bold transition-colors ${
                  i === safePage3d ? 'bg-[#0b0d11] text-white' : 'bg-white text-[#0b0d11] hover:bg-[#0b0d11]/10'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setPage3d(safePage3d + 1);
              }}
              disabled={safePage3d >= pageCount3d - 1}
              aria-label="Next page"
              className="grid h-10 w-10 cursor-pointer place-items-center border-2 border-[#0b0d11] bg-white font-mono text-sm font-bold text-[#0b0d11] transition-colors hover:bg-[#0b0d11] hover:text-white disabled:cursor-default disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-[#0b0d11]"
            >
              ›
            </button>
          </nav>
        ) : null}
        {!ready ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#0b0d11]/45">
            Loading
          </div>
        ) : null}

        <div className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 px-1 transition-opacity duration-300 ${big ? 'lg:invisible lg:opacity-0' : ''}`}>
          <div className="sr-only focus-within:not-sr-only focus-within:pointer-events-auto focus-within:flex focus-within:flex-wrap focus-within:items-center focus-within:gap-2">
            <span className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#0b0d11]/55">Select an electrode</span>
            {[...assigned.entries()].map(([name, pr]) => (
              <button
                key={name}
                type="button"
                onClick={() => setSelected(selected === name ? null : name)}
                aria-pressed={selected === name}
                aria-label={`${name}: ${pr.title}`}
                className="inline-flex h-8 cursor-pointer items-center gap-2 border-2 border-white/30 bg-[#0b0d11] px-2.5 font-mono text-xs font-bold text-white transition-colors hover:border-white aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-[#0b0d11]"
              >
                <span aria-hidden="true" className="h-2.5 w-2.5" style={{ background: hex(regionColour(name)) }} />
                {name}
              </button>
            ))}
          </div>
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              onClick={() => {
                apiRef.current?.setLabels(!labels);
                setLabels(!labels);
              }}
              aria-pressed={labels}
              aria-label="Show electrode names"
              className="grid h-11 w-11 cursor-pointer place-items-center border-2 border-[#0b0d11] bg-[#0b0d11] font-mono text-sm font-bold text-white transition-colors hover:bg-white hover:text-[#0b0d11] aria-pressed:bg-white aria-pressed:text-[#15171c]"
            >
              Aa
            </button>
            <button
              type="button"
              onClick={() => apiRef.current?.reset()}
              aria-label="Reset the view"
              className="grid h-11 w-11 cursor-pointer place-items-center border-2 border-[#0b0d11] bg-[#0b0d11] text-white transition-colors hover:bg-white hover:text-[#0b0d11]"
            >
              <ArrowsClockwise className="h-5 w-5" weight="bold" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      {chosen && !wide ? <div aria-hidden="true" className="fixed inset-0 z-30 bg-[#0b0d11]/40" onClick={() => setSelected(null)} /> : null}
      <TeamPhotos.Provider value={photos}>
        <div ref={compactRef} className={`min-w-0 transition-[opacity,filter] ${big ? 'lg:pointer-events-none lg:opacity-0 lg:blur-lg lg:duration-300' : 'lg:opacity-100 lg:blur-0 lg:delay-150 lg:duration-500'}`}>
          <AnimatePresence mode="wait">
            {chosen && selected ? (
              <ProjectPanel key={selected} project={chosen} electrode={selected} wide={wide} open={expanded && !wide} onToggle={toggleExpanded} onClose={() => setSelected(null)} onStep={order.length > 1 ? step : undefined} />
            ) : null}
          </AnimatePresence>
        </div>
        {chosen && selected && wide ? (
          <div
            key={selected}
            ref={bigRef}
            aria-hidden={!big}
            inert={!big}
            className="absolute right-0 top-0 z-20 w-[calc(100%-15rem)]"
            style={{
              opacity: big ? 1 : 0,
              filter: big ? 'blur(0px)' : 'blur(18px)',
              transform: big ? 'translateX(0) scale(1)' : 'translateX(3rem) scale(0.97)',
              transformOrigin: 'right top',
              visibility: big ? 'visible' : 'hidden',
              pointerEvents: big ? 'auto' : 'none',
              transition: big
                ? 'opacity 550ms cubic-bezier(0.22,1,0.36,1) 120ms, filter 650ms cubic-bezier(0.22,1,0.36,1) 120ms, transform 750ms cubic-bezier(0.22,1,0.36,1), visibility 0s'
                : 'opacity 350ms ease, filter 450ms ease, transform 600ms cubic-bezier(0.22,1,0.36,1), visibility 0s linear 600ms',
            }}
          >
            <ProjectPanel project={chosen} electrode={selected} wide open onToggle={toggleExpanded} onClose={() => setSelected(null)} onStep={order.length > 1 ? step : undefined} />
          </div>
        ) : null}
      </TeamPhotos.Provider>
      </div>
      <TeamPhotos.Provider value={photos}>
      {createPortal(
        <AnimatePresence>
        {modal ? (
          <motion.div
            key="modal"
            role="dialog"
            aria-modal="true"
            aria-label={modal.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0b0d11]/70 p-4 backdrop-blur-sm"
            onClick={() => setModal(null)}
          >
            <ProjectModal project={modal} electrode={[...assigned.entries()].find(([, pr]) => pr === modal)?.[0]} onClose={() => setModal(null)} />
          </motion.div>
        ) : null}
        </AnimatePresence>,
        document.body,
      )}
      </TeamPhotos.Provider>
    </div>
  );
}

/** A centred sheet with the whole write-up, opened from a card in the normal view. */
function ProjectModal({ project, electrode, onClose }: { project: Project; electrode?: string; onClose: () => void }) {
  const [name, subtitle] = splitTitle(project.title);
  const gallery = projectImages(project);
  const [shown, setShown] = React.useState(0);
  const img = gallery[shown] ?? gallery[0];
  const colour = electrode ? hex(regionColour(electrode)) : '#ff5a2c';
  const external = /^https?:\/\//.test(project.link);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="max-h-[calc(100svh-2rem)] w-full max-w-3xl overflow-y-auto overscroll-contain bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-[#0b0d11] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]"
    >
      <div className="sticky top-0 z-10 flex items-stretch justify-between bg-[#0b0d11] text-white">
        <span className="flex items-stretch">
          <span className="flex items-center px-6 py-5 font-mono text-[0.95rem] font-bold uppercase tracking-[0.2em]">{categoryLabel(project)}</span>
        </span>
        <button type="button" onClick={onClose} aria-label="Close" className="grid w-16 cursor-pointer place-items-center transition-colors hover:bg-white hover:text-[#0b0d11]">
          <X className="h-7 w-7" weight="bold" aria-hidden />
        </button>
      </div>
      {img ? (
        <div className="bg-[#eef1f6]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" className={`h-[min(40svh,20rem)] w-full ${img.startsWith('/media/') ? 'object-cover' : 'object-contain p-4'}`} />
        </div>
      ) : null}
      {gallery.length > 1 ? (
        <ul className="flex flex-wrap gap-2 px-6 pt-4">
          {gallery.slice(0, 8).map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setShown(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-pressed={shown === i}
                className={`block h-12 w-[4.2rem] cursor-pointer overflow-hidden bg-[#eef1f6] outline outline-2 outline-offset-2 transition-opacity ${shown === i ? 'opacity-100 outline-[#1f63d1]' : 'opacity-60 outline-transparent hover:opacity-100'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="px-6 pb-6 pt-5">
        <h2 className="bx-heavy text-[2.2rem] leading-[1.03]">{name}</h2>
        {subtitle ? <p className="mt-2 text-[1.1rem] font-bold leading-snug text-[#1f63d1]">{subtitle}</p> : null}
        <p className="mt-4 text-[1rem] leading-[1.7] text-[#2b303b]">{project.description}</p>
        {project.tags?.length ? (
          <ul className="mt-3 flex flex-wrap gap-1">
            {project.tags.map((t) => (
              <li key={t} className="border border-[#0b0d11] px-1.5 py-px font-mono text-[0.52rem] font-bold uppercase tracking-[0.08em]">
                {t}
              </li>
            ))}
          </ul>
        ) : null}
        {project.members?.length ? (
          <div className="mt-5 border-t-[3px] border-[#0b0d11] pt-4">
            <TeamStack members={project.members} size="md" />
          </div>
        ) : null}
        {hasRealLink(project) ? (
          <a
            href={project.link}
            target={external ? '_blank' : undefined}
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 font-mono text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#1f63d1] underline decoration-2 underline-offset-4"
          >
            Open the link <ArrowUpRight className="h-4 w-4" weight="bold" aria-hidden />
          </a>
        ) : null}
      </div>
    </motion.div>
  );
}

/** The write-up for the chosen electrode: a white record card beside the model on a desktop, a sheet from the bottom on a phone. */
function ProjectPanel({
  project,
  electrode,
  wide,
  open,
  onToggle,
  onClose,
  onStep,
}: {
  project: Project;
  electrode: string;
  wide: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onStep?: (dir: 1 | -1) => void;
}) {
  const [name, subtitle] = splitTitle(project.title);
  const gallery = projectImages(project);
  const [shown, setShown] = React.useState(0);
  const img = gallery[shown] ?? gallery[0];
  const colour = hex(regionColour(electrode));
  const external = /^https?:\/\//.test(project.link);
  const ease = [0.22, 1, 0.36, 1] as const;
  const allTags = project.tags ?? [];
  const team = project.members ?? [];

  const container = {
    hidden: { opacity: 0, ...(wide ? { x: 28 } : { y: 48 }) },
    show: { opacity: 1, x: 0, y: 0, transition: { duration: 0.45, ease, staggerChildren: 0.06, delayChildren: 0.1 } },
    exit: { opacity: 0, ...(wide ? { x: 28 } : { y: 48 }), transition: { duration: 0.25 } },
  };
  const item = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
  };

  return (
    <motion.aside
      aria-label={`Project at electrode ${electrode}`}
      variants={container}
      initial="hidden"
      animate="show"
      exit="exit"
      className={`@container fixed inset-x-0 bottom-0 z-40 overflow-y-auto bg-white text-[#0b0d11] shadow-[0_-20px_50px_-10px_rgba(0,0,0,0.8)] transition-[max-height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] lg:relative lg:z-auto lg:max-h-none lg:min-w-0 lg:overflow-visible lg:shadow-[0_30px_70px_-20px_rgba(0,0,0,0.9)] ${
        open ? 'max-h-[70svh]' : 'max-h-[44svh]'
      }`}
    >
      {/* Black strip: which electrode, what kind of project, and the way out */}
      <motion.div variants={item} className="flex items-stretch justify-between bg-[#0b0d11] text-white">
        <span className="flex items-stretch">
          <span className="bx-heavy flex items-center px-4 py-2.5 text-xl leading-none text-[#0b0d11]" style={{ background: colour }}>
            {electrode}
          </span>
          <span className="flex items-center px-4 font-mono text-[0.7rem] font-bold uppercase tracking-[0.18em]">{categoryLabel(project)}</span>
        </span>
        <span className="flex items-stretch">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid w-12 cursor-pointer place-items-center text-white transition-colors hover:bg-white hover:text-[#0b0d11]"
          >
            <X className="h-5 w-5" weight="bold" aria-hidden />
          </button>
        </span>
      </motion.div>

      {onStep ? (
        <>
          <button
            type="button"
            onClick={() => onStep(-1)}
            aria-label="Previous project"
            className="absolute left-0 top-[8rem] z-10 hidden h-12 w-10 -translate-y-1/2 cursor-pointer place-items-center lg:grid bg-[#0b0d11] text-white transition-colors hover:bg-[#ff5a2c]"
          >
            <CaretLeft className="h-5 w-5" weight="bold" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => onStep(1)}
            aria-label="Next project"
            className="absolute right-0 top-[8rem] z-10 hidden h-12 w-10 -translate-y-1/2 cursor-pointer place-items-center lg:grid bg-[#0b0d11] text-white transition-colors hover:bg-[#ff5a2c]"
          >
            <CaretRight className="h-5 w-5" weight="bold" aria-hidden />
          </button>
        </>
      ) : null}

      <div key={String(open)} style={{ animation: 'bx-fade-in 0.35s ease both' }} className={open ? 'lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]' : ''}>
        {/* Pictures: one on top when closed, the whole set beside the words when open */}
        <motion.div variants={item} className="hidden lg:flex lg:flex-col">
          {img ? (
            <div className="relative flex-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <motion.img
                key={img}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35 }}
                src={img}
                alt=""
                className={`w-full ${open ? 'h-full min-h-[16rem]' : 'h-40'} ${
                  img.startsWith('/media/') ? 'object-cover' : 'bg-[#eef1f6] object-contain p-4'
                }`}
              />
              <span aria-hidden="true" className="absolute bottom-0 left-0 h-2 w-24" style={{ background: colour }} />
            </div>
          ) : null}
          <AnimatePresence initial={false}>
            {open && gallery.length > 1 ? (
              <motion.ul
                key="gallery"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.7, ease }}
                className="flex shrink-0 flex-wrap gap-2 overflow-hidden p-3.5"
              >
                {gallery.slice(0, 8).map((src, i) => (
                  <li key={src}>
                    <button
                      type="button"
                      onClick={() => setShown(i)}
                      aria-label={`Show photo ${i + 1}`}
                      aria-pressed={shown === i}
                      className={`block h-12 w-[4.2rem] cursor-pointer overflow-hidden bg-[#eef1f6] transition-[opacity,outline-color] duration-300 outline outline-2 outline-offset-2 ${
                        shown === i ? 'opacity-100 outline-[#1f63d1]' : 'opacity-60 outline-transparent hover:opacity-100'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
                    </button>
                  </li>
                ))}
              </motion.ul>
            ) : null}
          </AnimatePresence>
        </motion.div>

        <div className={`px-5 pb-5 pt-4 transition-[padding] duration-700 ${open ? 'lg:px-12 lg:pb-12 lg:pt-10' : ''}`}>
          <motion.h2 variants={item} className={`bx-heavy break-words text-[1.7rem] leading-[1.05] sm:text-[1.9rem] ${open ? 'lg:text-[2.2rem]' : 'lg:text-[1.8rem]'}`}>
            {name}
          </motion.h2>
          {subtitle ? (
            <motion.p variants={item} className={`mt-3 font-bold leading-snug text-[#1f63d1] ${open ? 'text-[1.05rem]' : 'text-[0.92rem]'}`}>
              {subtitle}
            </motion.p>
          ) : null}

          <motion.div variants={item}>
            <p
              className={`mt-4 overflow-hidden leading-[1.7] text-[#2b303b] transition-[max-height,font-size] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? 'text-[0.95rem]' : 'text-[0.88rem]'}`}
              style={{
                maxHeight: open ? '24rem' : '5rem',
                WebkitMaskImage: open ? undefined : 'linear-gradient(to bottom, #000 62%, transparent)',
                maskImage: open ? undefined : 'linear-gradient(to bottom, #000 62%, transparent)',
              }}
            >
              {project.description}
            </p>
          </motion.div>

          {open && allTags.length ? (
            <motion.ul initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }} className="mt-5 flex flex-wrap gap-1.5">
              {allTags.map((t) => (
                <li key={t} className="border border-[#0b0d11] px-2 py-0.5 font-mono text-[0.62rem] font-bold uppercase tracking-[0.1em] text-[#0b0d11]">
                  {t}
                </li>
              ))}
            </motion.ul>
          ) : null}

          {team.length ? (
            <motion.div variants={item} className="mt-5 border-t-[3px] border-[#0b0d11] pt-4">
              <TeamStack members={team} size="md" />
            </motion.div>
          ) : null}

          <AnimatePresence initial={false}>
            {open && hasRealLink(project) ? (
              <motion.div
                key="link"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.7, ease }}
                className="overflow-hidden"
              >
                <a
                  href={project.link}
                  target={external ? '_blank' : undefined}
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 font-mono text-[0.7rem] font-bold uppercase tracking-[0.16em] text-[#1f63d1] underline decoration-2 underline-offset-4"
                >
                  Open the link <ArrowUpRight className="h-4 w-4" weight="bold" aria-hidden />
                </a>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <motion.div variants={item} className="mt-5">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={open}
              className="group/cta inline-flex cursor-pointer items-center gap-4 bg-[#0b0d11] py-1 pl-4 pr-1 font-mono text-[0.7rem] font-bold uppercase tracking-[0.18em] text-white"
            >
              <span>{open ? 'Show less' : 'View project'}</span>
              <span className="grid h-7 w-7 place-items-center bg-[#ff5a2c] text-white transition-colors group-hover/cta:bg-[#1f63d1]">
                <CaretDown className={`h-4 w-4 transition-transform duration-700 ${open ? 'rotate-180' : ''}`} weight="bold" aria-hidden />
              </span>
            </button>
          </motion.div>
        </div>
      </div>
    </motion.aside>
  );
}
