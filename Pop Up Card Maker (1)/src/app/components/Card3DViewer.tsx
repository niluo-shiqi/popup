import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Card dimensions in Three.js world units
const CARD_W = 8;           // spine length (left–right)
const CARD_H = 5;           // each panel height
const MAX_POPUP_H = 3.5;    // tallest possible popup element
const OPEN_ANGLE = Math.PI / 4; // 45° per panel → 90° total opening

// At 45° each: panel top z-extent from spine
// front panel top: z = -CARD_H * sin(45°) ≈ -3.54 (toward viewer)
// back panel top:  z = +CARD_H * sin(45°) ≈ +3.54 (away from viewer)
const PANEL_TOP_Z = CARD_H * Math.sin(OPEN_ANGLE); // ≈ 3.54
const PANEL_TOP_Y = CARD_H * Math.cos(OPEN_ANGLE); // ≈ 3.54

export interface PopupLayer3D {
  id: number;
  depth: number;   // 0–100: z-position (0 = front panel side, 100 = back panel side)
  color: string;   // CSS hex color
  width: number;   // 0–100 → element width as % of card width
  height: number;  // 0–100 → popup element height
}

interface Card3DViewerProps {
  layers: PopupLayer3D[];
  cardColor?: string;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function safeColor(hex: string): THREE.Color {
  const c = new THREE.Color();
  try { c.set(hex); } catch { c.set(0xfef9ef); }
  return c;
}

function disposeMesh(obj: THREE.Object3D) {
  const mesh = obj as THREE.Mesh;
  mesh.geometry?.dispose();
  if (Array.isArray(mesh.material)) {
    mesh.material.forEach((m: THREE.Material) => m.dispose());
  } else {
    (mesh.material as THREE.Material)?.dispose();
  }
}

function buildCardPanels(scene: THREE.Scene, cardColor: string) {
  scene.children.filter(o => o.userData.cardPart).forEach(o => {
    disposeMesh(o);
    scene.remove(o);
  });

  const cardMat = new THREE.MeshLambertMaterial({
    color: safeColor(cardColor),
    side: THREE.DoubleSide,
  });

  // Each panel: translate geometry so bottom edge is at y=0 (the fold line),
  // then rotate the mesh — pivoting around that bottom edge (= world origin).
  const addPanel = (rotX: number) => {
    const geo = new THREE.PlaneGeometry(CARD_W, CARD_H);
    geo.translate(0, CARD_H / 2, 0);   // bottom edge → y = 0
    const mesh = new THREE.Mesh(geo, cardMat.clone());
    mesh.rotation.x = rotX;
    mesh.userData.cardPart = true;
    scene.add(mesh);
    return mesh;
  };

  // front panel: top edge ends up at (x, PANEL_TOP_Y, -PANEL_TOP_Z)  → tilts toward viewer
  addPanel(-OPEN_ANGLE);
  // back panel:  top edge ends up at (x, PANEL_TOP_Y, +PANEL_TOP_Z)  → tilts away from viewer
  addPanel(+OPEN_ANGLE);

  // Spine cylinder along X-axis at y=0, z=0
  const spineMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, CARD_W + 0.4, 10),
    new THREE.MeshLambertMaterial({ color: 0x666666 }),
  );
  spineMesh.rotation.z = Math.PI / 2;
  spineMesh.userData.cardPart = true;
  scene.add(spineMesh);

  // Thin outline along each panel's outer (top) edge for visual depth
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x999999 });
  const addEdge = (z: number) => {
    const pts = [
      new THREE.Vector3(-CARD_W / 2, PANEL_TOP_Y, z),
      new THREE.Vector3( CARD_W / 2, PANEL_TOP_Y, z),
    ];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), edgeMat);
    line.userData.cardPart = true;
    scene.add(line);
  };
  addEdge(-PANEL_TOP_Z); // front panel top edge
  addEdge(+PANEL_TOP_Z); // back panel top edge
}

function rebuildLayers(group: THREE.Group, layers: PopupLayer3D[]) {
  while (group.children.length > 0) {
    const child = group.children[0];
    disposeMesh(child);
    group.remove(child);
  }

  // Popup elements live between the two panel top edges:
  //   z ∈ (-PANEL_TOP_Z, +PANEL_TOP_Z)
  // depth=0  → z = -PANEL_TOP_Z * 0.85 (near front panel)
  // depth=50 → z = 0                    (at the fold)
  // depth=100→ z = +PANEL_TOP_Z * 0.85  (near back panel)
  const maxZ = PANEL_TOP_Z * 0.84;

  layers.forEach(layer => {
    const w = Math.max(0.3, (layer.width  / 100) * CARD_W * 0.78);
    const h = Math.max(0.15, (layer.height / 100) * MAX_POPUP_H + 0.15);
    const z = ((layer.depth / 100) * 2 - 1) * maxZ;

    // Popup element: vertical plane in the XY plane, bottom at y ≈ 0, facing +Z
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0); // bottom edge at y = 0

    const mat = new THREE.MeshLambertMaterial({
      color: safeColor(layer.color),
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0.08, z);
    group.add(mesh);

    // Black edge outline for readability
    const edgesGeo = new THREE.EdgesGeometry(geo);
    const edges = new THREE.LineSegments(
      edgesGeo,
      new THREE.LineBasicMaterial({ color: 0x222222 }),
    );
    edges.position.set(0, 0.08, z);
    group.add(edges);
  });
}

// ─── component ────────────────────────────────────────────────────────────────

export function Card3DViewer({ layers, cardColor = '#fef9ef' }: Card3DViewerProps) {
  const mountRef      = useRef<HTMLDivElement>(null);
  const sceneRef      = useRef<THREE.Scene | null>(null);
  const layerGroupRef = useRef<THREE.Group | null>(null);

  // One-time Three.js setup
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    // ── Scene ──
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdde2ee);
    scene.fog = new THREE.FogExp2(0xdde2ee, 0.025);
    sceneRef.current = scene;

    // ── Lighting ──
    scene.add(new THREE.AmbientLight(0xffffff, 0.65));

    // Key light from upper-left-front — illuminates the inside faces
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
    keyLight.position.set(-4, 12, 6);
    scene.add(keyLight);

    // Fill light from upper-right-back
    const fillLight = new THREE.DirectionalLight(0xeeeeff, 0.35);
    fillLight.position.set(6, 8, -6);
    scene.add(fillLight);

    // ── Grid floor at y = 0 ──
    const grid = new THREE.GridHelper(24, 24, 0xaaaaaa, 0xcccccc);
    scene.add(grid);

    // ── Camera ──
    // Positioned INSIDE the tent opening, above and to one side, looking down at the fold.
    // The card interior spans z ∈ [-3.54, +3.54], so z ≈ 1 puts us inside the tent.
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(5, 10, 2);
    camera.lookAt(0, 1.5, 0);

    // ── Renderer ──
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    // ── OrbitControls — interactive pan / rotate / zoom ──
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.5, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.minDistance = 4;
    controls.maxDistance = 35;
    // Prevent going below the floor grid
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.update();

    // ── Popup layer group ──
    const layerGroup = new THREE.Group();
    scene.add(layerGroup);
    layerGroupRef.current = layerGroup;

    // ── Render loop ──
    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      controls.dispose();
      scene.traverse(o => disposeMesh(o));
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
      sceneRef.current      = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    buildCardPanels(sceneRef.current, cardColor);
  }, [cardColor]);

  useEffect(() => {
    if (!layerGroupRef.current) return;
    rebuildLayers(layerGroupRef.current, layers);
  }, [layers]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-gray-300 shadow-inner bg-gray-200"
         style={{ height: 400 }}>
      <div ref={mountRef} className="w-full h-full" />

      {/* Interaction hint */}
      <div className="absolute bottom-2.5 right-3 pointer-events-none select-none">
        <span className="text-xs bg-black/40 text-white px-2.5 py-1 rounded-full">
          Drag to rotate · Scroll to zoom · Right-drag to pan
        </span>
      </div>

      {/* Angle badge */}
      <div className="absolute bottom-2.5 left-3 pointer-events-none select-none">
        <span className="text-xs bg-black/40 text-white px-2.5 py-1 rounded-full">
          90° opening
        </span>
      </div>
    </div>
  );
}
