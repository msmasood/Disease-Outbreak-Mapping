"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, Layers, Compass, RotateCcw } from "lucide-react";

export type EarthLayerMode = "risk" | "ndvi" | "lst" | "precip";

export interface GlobePin {
  id: string;
  label: string;
  sublabel: string;
  lat: number;
  lon: number;
  riskScore: number;
  ndvi?: number;
  lstCelsius?: number;
  precipMm?: number;
  detail?: string;
}

interface OrbitalEarthGlobeProps {
  pins: GlobePin[];
  selectedPinId?: string | null;
  onSelectPin?: (pin: GlobePin) => void;
  heightClass?: string;
  initialLayer?: EarthLayerMode;
  compactDock?: boolean;
}

// Pre-allocated math helpers outside animation loop (zero GC churn)
const _targetSpherical = new THREE.Spherical();
const _curSpherical = new THREE.Spherical();
const _targetDir = new THREE.Vector3();
const _pinPos = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();

function latLonToVector3(
  lat: number,
  lon: number,
  radius: number,
  target: THREE.Vector3
): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  target.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return target;
}

// Simplified accurate continental outlines (lon, lat pairs) for crisp procedural Earth albedo
const CONTINENT_POLYGONS: [number, number][][] = [
  // North America
  [
    [-168, 66], [-140, 70], [-115, 68], [-92, 62], [-78, 52], [-60, 47],
    [-68, 42], [-76, 35], [-81, 25], [-88, 29], [-97, 26], [-96, 19],
    [-87, 21], [-83, 10], [-78, 8], [-86, 13], [-105, 20], [-112, 24],
    [-117, 32], [-124, 41], [-125, 49], [-138, 59], [-156, 58], [-166, 60],
  ],
  // Greenland
  [
    [-52, 60], [-42, 61], [-32, 68], [-20, 76], [-32, 82], [-56, 81],
    [-68, 76], [-56, 68],
  ],
  // South America
  [
    [-78, 9], [-71, 12], [-61, 10], [-50, 2], [-35, -6], [-38, -14],
    [-42, -23], [-52, -33], [-64, -41], [-68, -55], [-74, -52], [-72, -38],
    [-71, -18], [-81, -5], [-79, 2],
  ],
  // Europe
  [
    [-9, 37], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [5, 60],
    [14, 68], [28, 71], [42, 67], [48, 56], [42, 47], [30, 46], [26, 41],
    [22, 37], [15, 38], [12, 44], [5, 43], [-5, 36],
  ],
  // UK & Ireland
  [
    [-6, 50], [1, 51], [-1, 58], [-6, 57],
  ],
  // Africa
  [
    [-17, 15], [-16, 21], [-10, 32], [-5, 36], [10, 37], [12, 33], [24, 32],
    [33, 31], [38, 22], [43, 12], [51, 11], [48, 4], [41, -2], [40, -14],
    [35, -24], [28, -33], [18, -34], [14, -22], [12, -8], [9, 4], [2, 6],
    [-8, 5], [-15, 11],
  ],
  // Madagascar
  [
    [44, -25], [47, -25], [50, -14], [47, -13], [44, -19],
  ],
  // Asia & Arabian Peninsula
  [
    [35, 31], [36, 36], [42, 41], [48, 46], [52, 55], [60, 68], [78, 73],
    [106, 75], [136, 72], [170, 66], [164, 57], [142, 54], [135, 44],
    [129, 35], [122, 39], [121, 31], [116, 23], [108, 21], [109, 12],
    [104, 10], [103, 2], [99, 8], [97, 16], [90, 22], [84, 18], [80, 9],
    [76, 8], [72, 21], [67, 25], [58, 25], [51, 26], [56, 22], [59, 22],
    [53, 16], [44, 13], [40, 20],
  ],
  // Japan
  [
    [130, 31], [135, 34], [141, 38], [144, 44], [140, 42], [136, 37], [131, 34],
  ],
  // Indonesia / Sumatra / Java / Borneo
  [
    [95, 5], [105, -6], [115, -8], [106, -7], [98, 2],
  ],
  [
    [109, 1], [118, 5], [118, -3], [110, -3],
  ],
  // Australia
  [
    [114, -22], [122, -17], [131, -12], [137, -15], [142, -11], [146, -18],
    [153, -27], [150, -37], [141, -38], [135, -34], [124, -34], [115, -34],
    [113, -26],
  ],
  // New Zealand
  [
    [167, -46], [174, -41], [178, -37], [173, -36], [171, -43],
  ],
  // Antarctica
  [
    [-180, -72], [-120, -73], [-60, -64], [0, -70], [60, -68], [120, -67],
    [180, -72], [180, -90], [-180, -90],
  ],
];

function paintEarthTexture(
  layer: EarthLayerMode,
  pins: GlobePin[]
): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  const lonToX = (lon: number) => ((lon + 180) / 360) * width;
  const latToY = (lat: number) => ((90 - lat) / 180) * height;

  // 1. Deep ocean bathymetric backdrop
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (layer === "lst") {
    oceanGrad.addColorStop(0, "#091326");
    oceanGrad.addColorStop(0.5, "#0d1f3c");
    oceanGrad.addColorStop(1, "#091326");
  } else if (layer === "precip") {
    oceanGrad.addColorStop(0, "#051120");
    oceanGrad.addColorStop(0.5, "#092138");
    oceanGrad.addColorStop(1, "#051120");
  } else {
    oceanGrad.addColorStop(0, "#071426");
    oceanGrad.addColorStop(0.5, "#0c2240");
    oceanGrad.addColorStop(1, "#071426");
  }
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle bathymetric shelf texture bands
  ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
  ctx.lineWidth = 1;
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = latToY(lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let lon = -165; lon <= 180; lon += 15) {
    const x = lonToX(lon);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  // Equator highlight
  ctx.strokeStyle = "rgba(34, 211, 238, 0.16)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, latToY(0));
  ctx.lineTo(width, latToY(0));
  ctx.stroke();

  // 2. Continents filled by active Earth observation layer
  for (const poly of CONTINENT_POLYGONS) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const x = lonToX(lon);
      const y = latToY(lat);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    const landGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (layer === "ndvi") {
      landGrad.addColorStop(0, "#1e293b");
      landGrad.addColorStop(0.24, "#115e59");
      landGrad.addColorStop(0.45, "#0f766e");
      landGrad.addColorStop(0.52, "#10b981");
      landGrad.addColorStop(0.66, "#0d9488");
      landGrad.addColorStop(0.84, "#334155");
      landGrad.addColorStop(1, "#cbd5e1");
    } else if (layer === "lst") {
      landGrad.addColorStop(0, "#1e3a5f");
      landGrad.addColorStop(0.25, "#0f766e");
      landGrad.addColorStop(0.42, "#d97706");
      landGrad.addColorStop(0.55, "#ea580c");
      landGrad.addColorStop(0.7, "#b45309");
      landGrad.addColorStop(0.86, "#1e3a5f");
      landGrad.addColorStop(1, "#334155");
    } else if (layer === "precip") {
      landGrad.addColorStop(0, "#172536");
      landGrad.addColorStop(0.35, "#1e3a52");
      landGrad.addColorStop(0.5, "#0369a1");
      landGrad.addColorStop(0.65, "#1e3a52");
      landGrad.addColorStop(1, "#1e293b");
    } else {
      // Risk composite: refined NASA midnight terrain
      landGrad.addColorStop(0, "#334155");
      landGrad.addColorStop(0.25, "#1e3338");
      landGrad.addColorStop(0.45, "#1f3a36");
      landGrad.addColorStop(0.56, "#243b31");
      landGrad.addColorStop(0.75, "#2b3942");
      landGrad.addColorStop(1, "#475569");
    }

    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.strokeStyle =
      layer === "ndvi"
        ? "rgba(45, 212, 191, 0.55)"
        : layer === "lst"
          ? "rgba(251, 191, 36, 0.45)"
          : "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // 3. Layer-specific atmospheric/biome heat blooms
  if (layer === "precip") {
    const rainZones: [number, number, number][] = [
      [-60, -3, 180],
      [34, 0, 150],
      [89, 22, 170],
      [105, 10, 160],
      [68, 26, 130],
      [115, -2, 175],
    ];
    for (const [lon, lat, r] of rainZones) {
      const cx = lonToX(lon);
      const cy = latToY(lat);
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      g.addColorStop(0, "rgba(56, 189, 248, 0.72)");
      g.addColorStop(0.45, "rgba(14, 165, 233, 0.34)");
      g.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Outbreak risk radial heatmaps for active pins
  for (const pin of pins) {
    const cx = lonToX(pin.lon);
    const cy = latToY(pin.lat);
    const radius = layer === "risk" ? 72 + pin.riskScore * 55 : 44;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    if (pin.riskScore >= 0.7) {
      g.addColorStop(0, "rgba(244, 63, 94, 0.85)");
      g.addColorStop(0.35, "rgba(245, 158, 11, 0.45)");
      g.addColorStop(1, "rgba(244, 63, 94, 0)");
    } else if (pin.riskScore >= 0.45) {
      g.addColorStop(0, "rgba(245, 158, 11, 0.78)");
      g.addColorStop(0.4, "rgba(20, 184, 166, 0.34)");
      g.addColorStop(1, "rgba(245, 158, 11, 0)");
    } else {
      g.addColorStop(0, "rgba(20, 184, 166, 0.72)");
      g.addColorStop(0.45, "rgba(34, 211, 238, 0.25)");
      g.addColorStop(1, "rgba(20, 184, 166, 0)");
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Composite 9-part procedural Earth Observation Satellite (Sentinel/MODIS inspired)
function createSatelliteProbe(): THREE.Group {
  const group = new THREE.Group();

  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xd4a024,
    metalness: 0.88,
    roughness: 0.28,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.82,
    roughness: 0.32,
  });
  const solarPanelMat = new THREE.MeshStandardMaterial({
    color: 0x0f2e5e,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
    metalness: 0.65,
    roughness: 0.22,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    metalness: 0.3,
    roughness: 0.12,
  });

  // 1. Primary hexagonal satellite bus
  const bus = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.14, 6),
    goldFoilMat
  );
  bus.rotation.z = Math.PI / 2;
  group.add(bus);

  // 2. Fore optical payload collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.056, 0.05, 12),
    titaniumMat
  );
  collar.position.set(0, -0.06, 0);
  group.add(collar);

  // 3. Multispectral nadir sensor lens
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.025, 16),
    lensMat
  );
  lens.position.set(0, -0.09, 0);
  group.add(lens);

  // 4 & 5. Port & starboard solar wing yokes
  const yokeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8);
  yokeGeo.rotateZ(Math.PI / 2);
  const leftYoke = new THREE.Mesh(yokeGeo, titaniumMat);
  leftYoke.position.set(-0.1, 0, 0);
  group.add(leftYoke);
  const rightYoke = new THREE.Mesh(yokeGeo, titaniumMat);
  rightYoke.position.set(0.1, 0, 0);
  group.add(rightYoke);

  // 6 & 7. Dual solar array wings
  const wingGeo = new THREE.BoxGeometry(0.24, 0.008, 0.085);
  const leftWing = new THREE.Mesh(wingGeo, solarPanelMat);
  leftWing.position.set(-0.26, 0, 0);
  group.add(leftWing);
  const rightWing = new THREE.Mesh(wingGeo, solarPanelMat);
  rightWing.position.set(0.26, 0, 0);
  group.add(rightWing);

  // 8. Parabolic telemetry dish via LatheGeometry
  const dishPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.025, 0.006),
    new THREE.Vector2(0.048, 0.022),
  ];
  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(dishPts, 16),
    titaniumMat
  );
  dish.position.set(0, 0.075, 0.02);
  dish.rotation.x = 0.4;
  group.add(dish);

  // 9. Translucent nadir remote-sensing scan swath cone
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 0.56, 20, 1, true),
    scanMat
  );
  scanCone.position.set(0, -0.37, 0);
  group.add(scanCone);

  return group;
}

const LAYER_LABELS: { id: EarthLayerMode; label: string; unit: string }[] = [
  { id: "risk", label: "Composite Risk", unit: "P(outbreak) 0.0–1.0" },
  { id: "ndvi", label: "NDVI Vegetation", unit: "Sentinel-2 10m index" },
  { id: "lst", label: "Thermal LST", unit: "MODIS °C surface" },
  { id: "precip", label: "Precipitation", unit: "CHIRPS / IMERG mm" },
];

export default function OrbitalEarthGlobe({
  pins,
  selectedPinId,
  onSelectPin,
  heightClass = "h-[580px] lg:h-[640px]",
  initialLayer = "risk",
  compactDock = false,
}: OrbitalEarthGlobeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [layer, setLayer] = useState<EarthLayerMode>(initialLayer);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const activePin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) ?? pins[0] ?? null,
    [pins, selectedPinId]
  );

  // Mutable refs so React UI state never recreates WebGL context
  const onSelectPinRef = useRef(onSelectPin);
  onSelectPinRef.current = onSelectPin;
  const pinsRef = useRef(pins);
  pinsRef.current = pins;
  const earthMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const flyTargetRef = useRef<{ lat: number; lon: number } | null>(null);
  const pinsGroupRef = useRef<THREE.Group | null>(null);
  const clickableMeshesRef = useRef<THREE.Object3D[]>([]);

  // Trigger camera fly-to whenever selectedPinId changes
  useEffect(() => {
    if (activePin) {
      flyTargetRef.current = { lat: activePin.lat, lon: activePin.lon };
    }
  }, [activePin]);

  // Swap Earth surface texture when layer or pins change without tearing down WebGL
  useEffect(() => {
    const mat = earthMatRef.current;
    const renderer = rendererRef.current;
    if (!mat || !renderer) return;
    const prevMap = mat.map;
    const nextMap = paintEarthTexture(layer, pins);
    nextMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    mat.map = nextMap;
    mat.needsUpdate = true;
    if (prevMap) prevMap.dispose();
  }, [layer, pins]);

  // Rebuild 3D pin markers when pins array changes
  useEffect(() => {
    const group = pinsGroupRef.current;
    if (!group) return;
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mt) => mt.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
    }

    const clickables: THREE.Object3D[] = [];
    const globeRadius = 2.02;

    for (const pin of pins) {
      const pinColor =
        pin.riskScore >= 0.7
          ? 0xf43f5e
          : pin.riskScore >= 0.45
            ? 0xf59e0b
            : 0x14b8a6;
      const isSelected = activePin?.id === pin.id;

      const markerGroup = new THREE.Group();
      const pos = latLonToVector3(pin.lat, pin.lon, globeRadius, new THREE.Vector3());
      markerGroup.position.copy(pos);
      markerGroup.lookAt(pos.clone().multiplyScalar(2));

      // Stem column scaled by riskScore
      const stemH = 0.08 + pin.riskScore * 0.26;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.018, stemH, 10),
        new THREE.MeshStandardMaterial({
          color: pinColor,
          emissive: pinColor,
          emissiveIntensity: isSelected ? 1.0 : 0.55,
          roughness: 0.3,
          metalness: 0.4,
        })
      );
      stem.rotation.x = Math.PI / 2;
      stem.position.z = stemH / 2;
      markerGroup.add(stem);

      // Tip sphere beacon
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(isSelected ? 0.048 : 0.036, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: pinColor,
          emissiveIntensity: 1.1,
          roughness: 0.2,
          metalness: 0.1,
        })
      );
      head.position.z = stemH + 0.02;
      head.userData = { pinId: pin.id };
      markerGroup.add(head);

      // Base topographic ring on globe surface
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.045, isSelected ? 0.095 : 0.072, 24),
        new THREE.MeshBasicMaterial({
          color: pinColor,
          transparent: true,
          opacity: isSelected ? 0.9 : 0.55,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      ring.position.z = 0.008;
      markerGroup.add(ring);

      // Invisible generous proxy hit sphere for reliable raycast clicking
      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitProxy.position.z = stemH * 0.6;
      hitProxy.userData = { pinId: pin.id };
      hitProxy.layers.set(1);
      markerGroup.add(hitProxy);
      clickables.push(hitProxy);

      group.add(markerGroup);
    }

    clickableMeshesRef.current = clickables;
  }, [pins, activePin]);

  // Main WebGL lifecycle (initialized once on mount)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL probe (immediately disposed)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement("canvas");
        const gl = probeCanvas.getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x050914, 0.032);

    // Mandatory procedural RoomEnvironment for PBR metallic reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(1.9, 1.5, 5.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.5;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.7;

    // Cancel scripted fly-to as soon as user interacts
    const onControlStart = () => {
      flyTargetRef.current = null;
    };
    controls.addEventListener("start", onControlStart);

    // 3-point warm/cool orbital lighting rig
    const keySun = new THREE.DirectionalLight(0xfff4e0, 2.35);
    keySun.position.set(6, 3.5, 5);
    scene.add(keySun);

    const hemiFill = new THREE.HemisphereLight(0x60a5fa, 0x0b1224, 0.75);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.25);
    rimLight.position.set(-5, -1.5, -4.5);
    scene.add(rimLight);

    // Procedural starfield (Instanced/Points)
    const starCount = 750;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + ((i * 7919) % 1000) / 1000 * 24;
      const theta = ((i * 104729) % 3600) / 3600 * Math.PI * 2;
      const phi = Math.acos(2 * (((i * 224737) % 1000) / 1000) - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.08,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Primary Earth sphere with procedural CanvasTexture
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const initialTex = paintEarthTexture(initialLayer, pinsRef.current);
    initialTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const earthGeo = new THREE.SphereGeometry(2.0, 64, 64);
    const earthMat = new THREE.MeshStandardMaterial({
      map: initialTex,
      roughness: 0.62,
      metalness: 0.14,
    });
    earthMatRef.current = earthMat;
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // Atmospheric Fresnel rim glow shader
    const atmoGeo = new THREE.SphereGeometry(2.14, 64, 64);
    const atmoMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.66 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
          gl_FragColor = vec4(0.14, 0.78, 0.92, 1.0) * intensity * 1.15;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // Pins container attached to globe
    const pinsGroup = new THREE.Group();
    pinsGroupRef.current = pinsGroup;
    globeGroup.add(pinsGroup);

    // Sun-synchronous satellite orbital ring & composite 3D satellite
    const orbitRadius = 2.68;
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.z = THREE.MathUtils.degToRad(26);
    orbitGroup.rotation.x = THREE.MathUtils.degToRad(14);
    scene.add(orbitGroup);

    const orbitPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      orbitPoints.push(
        new THREE.Vector3(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius)
      );
    }
    const orbitCurve = new THREE.CatmullRomCurve3(orbitPoints, true);
    const orbitTubeGeo = new THREE.TubeGeometry(orbitCurve, 128, 0.006, 6, true);
    const orbitTubeMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.35,
    });
    orbitGroup.add(new THREE.Mesh(orbitTubeGeo, orbitTubeMat));

    const satellite = createSatelliteProbe();
    orbitGroup.add(satellite);

    // Second equatorial telemetry ring
    const eqRingGeo = new THREE.TorusGeometry(2.42, 0.004, 8, 100);
    const eqRingMat = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.2,
    });
    const eqRing = new THREE.Mesh(eqRingGeo, eqRingMat);
    eqRing.rotation.x = Math.PI / 2 - 0.18;
    scene.add(eqRing);

    // WebGL context loss safety
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    // Pointer raycasting for clicking pins (layer 1 only)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);

    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // drag, not click

      const rect = renderer.domElement.getBoundingClientRect();
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(clickableMeshesRef.current, false);
      if (hits.length > 0) {
        const pinId = hits[0].object.userData?.pinId as string | undefined;
        const found = pinsRef.current.find((p) => p.id === pinId);
        if (found) {
          flyTargetRef.current = { lat: found.lat, lon: found.lon };
          onSelectPinRef.current?.(found);
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Trigger initial pins build by syncing current ref
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Advance satellite along orbital ring
      const satAngle = elapsed * 0.28;
      satellite.position.set(
        Math.cos(satAngle) * orbitRadius,
        0,
        Math.sin(satAngle) * orbitRadius
      );
      satellite.lookAt(0, 0, 0);
      satellite.rotateX(-Math.PI / 2);

      // Gentle ambient rotation when no fly-to active
      if (flyTargetRef.current) {
        const { lat, lon } = flyTargetRef.current;
        latLonToVector3(lat, lon, 1, _pinPos);
        _targetDir.copy(_pinPos).applyQuaternion(globeGroup.quaternion).normalize();
        const currentDist = camera.position.length();
        const desiredDist = Math.min(Math.max(currentDist, 4.4), 5.3);

        _curSpherical.setFromVector3(camera.position);
        _targetSpherical.setFromVector3(_targetDir.multiplyScalar(desiredDist));

        // Shortest azimuthal wrap
        let dTheta = _targetSpherical.theta - _curSpherical.theta;
        while (dTheta > Math.PI) dTheta -= Math.PI * 2;
        while (dTheta < -Math.PI) dTheta += Math.PI * 2;

        _curSpherical.theta += dTheta * (1 - Math.exp(-3.8 * delta));
        _curSpherical.phi = THREE.MathUtils.damp(
          _curSpherical.phi,
          THREE.MathUtils.clamp(_targetSpherical.phi, 0.35, Math.PI - 0.35),
          3.8,
          delta
        );
        _curSpherical.radius = THREE.MathUtils.damp(
          _curSpherical.radius,
          desiredDist,
          3.5,
          delta
        );
        camera.position.setFromSpherical(_curSpherical);
        camera.lookAt(0, 0, 0);

        if (
          Math.abs(dTheta) < 0.015 &&
          Math.abs(_targetSpherical.phi - _curSpherical.phi) < 0.015
        ) {
          flyTargetRef.current = null;
        }
      } else if (!isSoftwareGl) {
        globeGroup.rotation.y += delta * 0.055;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Start focused on first active pin (Indus / Gulf region)
    if (pinsRef.current.length > 0) {
      const p0 = pinsRef.current[0];
      latLonToVector3(p0.lat, p0.lon, 5.2, camera.position);
      camera.lookAt(0, 0, 0);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLost
      );
      envRT.dispose();
      earthGeo.dispose();
      earthMat.map?.dispose();
      earthMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      orbitTubeGeo.dispose();
      orbitTubeMat.dispose();
      eqRingGeo.dispose();
      eqRingMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [initialLayer]);

  const activeLayerMeta =
    LAYER_LABELS.find((l) => l.id === layer) ?? LAYER_LABELS[0];

  return (
    <div
      className={`relative w-full ${heightClass} bg-[#050914] overflow-hidden rounded-xl border border-slate-800`}
    >
      {/* Dedicated WebGL mount node (isolated from React HUD overlays) */}
      {!webglFailed ? (
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D Earth outbreak risk globe"
        />
      ) : (
        <div className="absolute inset-0 w-full h-full">
          <Image
            src="/images/hero-orbital-earth.jpg"
            alt="Orbital Earth view showing disease outbreak remote sensing layers"
            fill
            className="object-cover"
            referrerPolicy="no-referrer"
            priority
          />
        </div>
      )}

      {/* Minimal top-left orbital coordinate readout (solid rgba surface, no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-wrap items-center gap-3">
        <div className="bg-[#090F1E]/90 border border-slate-700/80 rounded-lg px-3 py-2 text-xs">
          <div className="text-slate-400 font-medium">
            Active Earth Layer · {activeLayerMeta.unit}
          </div>
          <div className="font-mono tabular-nums text-cyan-300 font-semibold mt-0.5">
            {activeLayerMeta.label}
            {activePin
              ? ` · ${activePin.lat.toFixed(2)}°, ${activePin.lon.toFixed(2)}°`
              : ""}
          </div>
        </div>
      </div>

      {/* Active hotspot telemetry readout in top-right (compact, unobtrusive) */}
      {activePin && !compactDock && (
        <div className="pointer-events-none hidden sm:block absolute top-4 right-4 z-10 max-w-xs bg-[#090F1E]/92 border border-slate-700/80 rounded-lg px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-4">
            <span className="font-semibold text-white">{activePin.label}</span>
            <span
              className={`font-mono tabular-nums font-semibold ${
                activePin.riskScore >= 0.7
                  ? "text-rose-400"
                  : activePin.riskScore >= 0.45
                    ? "text-amber-400"
                    : "text-teal-400"
              }`}
            >
              Risk {activePin.riskScore.toFixed(2)}
            </span>
          </div>
          <div className="text-slate-400 mt-0.5">{activePin.sublabel}</div>
          {(activePin.ndvi !== undefined ||
            activePin.lstCelsius !== undefined) && (
            <div className="mt-2 pt-2 border-t border-slate-800 flex items-center gap-3 font-mono tabular-nums text-[11px] text-slate-300">
              {activePin.ndvi !== undefined && (
                <span>NDVI {activePin.ndvi.toFixed(2)}</span>
              )}
              {activePin.lstCelsius !== undefined && (
                <span>LST {activePin.lstCelsius.toFixed(1)}°C</span>
              )}
              {activePin.precipMm !== undefined && (
                <span>Rain {activePin.precipMm}mm</span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,94%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-slate-300 bg-[#090F1E]/95 border border-b-0 border-slate-700/80 rounded-t-md hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Orbital Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-[#090F1E]/95 border border-slate-700/80 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            {/* Layer Switcher */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mr-1">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                Layer
              </span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-900/90 border border-slate-800 rounded-lg">
                {LAYER_LABELS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLayer(item.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      layer === item.id
                        ? "bg-teal-600 text-white"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fly-to Region Selector */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                Focus
              </span>
              <div className="flex items-center gap-1 overflow-x-auto max-w-[380px]">
                {pins.slice(0, 6).map((pin) => (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => {
                      flyTargetRef.current = { lat: pin.lat, lon: pin.lon };
                      onSelectPin?.(pin);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      activePin?.id === pin.id
                        ? "bg-slate-800 border-cyan-500/70 text-white"
                        : "bg-slate-900/70 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
                    }`}
                  >
                    {pin.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (pins[0]) {
                    flyTargetRef.current = {
                      lat: pins[0].lat,
                      lon: pins[0].lon,
                    };
                    onSelectPin?.(pins[0]);
                  }
                }}
                aria-label="Reset globe orientation"
                className="inline-flex items-center justify-center h-7 w-7 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:border-slate-500 transition-colors shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
