import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCcw, Orbit } from "lucide-react";

const SLOT_COLORS = {
  case: 0x3b82f6,
  mainboard: 0x6366f1,
  cpu: 0x06b6d4,
  cooler: 0x22d3ee,
  ram: 0x84cc16,
  gpu: 0x2563eb,
  ssd: 0xf59e0b,
  psu: 0x10b981,
};

/**
 * Interactive 3D Tempered-Glass PC Chassis for PCBuilderPage.
 * - Drag mouse/touch to orbit 360° around the PC rig.
 * - Each of the 8 build slots (CPU, Mainboard, RAM, GPU, SSD, PSU, Case, Cooler)
 *   lights up & animates into the rig in real time as the customer picks components.
 * - Cooling fans spin smoothly proportional to estimatedWattage.
 * - Pauses RAF when off-screen / tab hidden and disposes all WebGL resources cleanly.
 */
const PCChassis3DCanvas = ({
  selected = {},
  estimatedWattage = 0,
  theme = "dark",
  resetLabel = "Reset view",
  autoOrbitLabel = "Auto-orbit",
  dragHint = "Drag to rotate 360°",
}) => {
  const containerRef = useRef(null);
  const selectedRef = useRef(selected);
  const wattageRef = useRef(estimatedWattage);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const autoOrbitRef = useRef(true);
  const rotationRef = useRef({ y: -0.52, x: 0.14 });
  const targetRotRef = useRef({ y: -0.52, x: 0.14 });

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    wattageRef.current = estimatedWattage;
  }, [estimatedWattage]);

  useEffect(() => {
    autoOrbitRef.current = autoOrbit;
  }, [autoOrbit]);

  const handleResetView = () => {
    targetRotRef.current = { y: -0.52, x: 0.14 };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 260;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.35, 5.8);

    const isDark = theme === "dark";

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, isDark ? 0.7 : 1.0));
    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.4 : 1.6);
    dirLight.position.set(4, 6, 5);
    scene.add(dirLight);
    const blueRim = new THREE.PointLight(0x3b82f6, 1.8, 12);
    blueRim.position.set(-3, 2, 3);
    scene.add(blueRim);
    const limeRim = new THREE.PointLight(0x84cc16, 1.1, 10);
    limeRim.position.set(3, -1.5, 2.5);
    scene.add(limeRim);

    const rig = new THREE.Group();
    scene.add(rig);

    const geometries = [];
    const materials = [];

    const track = (geo, mat) => {
      geometries.push(geo);
      materials.push(mat);
      return new THREE.Mesh(geo, mat);
    };

    // Chassis Outer Frame (Case)
    const caseGeo = new THREE.BoxGeometry(2.15, 2.95, 1.35);
    const caseGlassMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x0f172a : 0xcbd5e1,
      transparent: true,
      opacity: isDark ? 0.22 : 0.16,
      roughness: 0.15,
      metalness: 0.2,
    });
    const caseMesh = track(caseGeo, caseGlassMat);
    rig.add(caseMesh);

    const edgesGeo = new THREE.EdgesGeometry(caseGeo);
    const edgesMat = new THREE.LineBasicMaterial({
      color: isDark ? 0x475569 : 0x64748b,
      transparent: true,
      opacity: 0.75,
    });
    const caseEdges = new THREE.LineSegments(edgesGeo, edgesMat);
    rig.add(caseEdges);
    geometries.push(edgesGeo);
    materials.push(edgesMat);

    // Helper for internal hardware slot meshes
    const partMaterials = {};
    const partMeshes = {};

    const createPart = (slotId, geo, pos) => {
      const mat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1e293b : 0x94a3b8,
        emissive: SLOT_COLORS[slotId] || 0x3b82f6,
        emissiveIntensity: 0.04,
        metalness: 0.65,
        roughness: 0.3,
        transparent: true,
        opacity: 0.28,
      });
      const mesh = track(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      rig.add(mesh);
      partMaterials[slotId] = mat;
      partMeshes[slotId] = mesh;
      return mesh;
    };

    // 1. Mainboard (backplate inside chassis)
    createPart("mainboard", new THREE.BoxGeometry(1.5, 1.9, 0.08), [-0.08, 0.28, -0.46]);

    // 2. CPU (center-upper socket)
    createPart("cpu", new THREE.BoxGeometry(0.42, 0.42, 0.12), [-0.12, 0.68, -0.34]);

    // 3. Cooler (tower heatsink + glowing fan ring in front of CPU)
    const coolerGroup = new THREE.Group();
    coolerGroup.position.set(-0.12, 0.68, -0.1);
    const coolerMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x1e293b : 0x94a3b8,
      emissive: SLOT_COLORS.cooler,
      emissiveIntensity: 0.05,
      metalness: 0.7,
      roughness: 0.25,
      transparent: true,
      opacity: 0.28,
    });
    const coolerBlock = track(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 24), coolerMat);
    coolerBlock.rotation.x = Math.PI / 2;
    coolerGroup.add(coolerBlock);

    const fanBladeGeo = new THREE.BoxGeometry(0.42, 0.05, 0.03);
    const fanBladeMat = new THREE.MeshBasicMaterial({
      color: SLOT_COLORS.cooler,
      transparent: true,
      opacity: 0.35,
    });
    const fanRotor = new THREE.Group();
    fanRotor.position.z = 0.13;
    const blade1 = track(fanBladeGeo, fanBladeMat);
    const blade2 = new THREE.Mesh(fanBladeGeo, fanBladeMat);
    blade2.rotation.z = Math.PI / 2;
    fanRotor.add(blade1, blade2);
    coolerGroup.add(fanRotor);
    rig.add(coolerGroup);
    partMaterials.cooler = coolerMat;
    partMeshes.cooler = coolerGroup;

    // 4. RAM (2 vertical DIMM sticks next to CPU)
    const ramGroup = new THREE.Group();
    ramGroup.position.set(0.36, 0.68, -0.28);
    const ramMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x1e293b : 0x94a3b8,
      emissive: SLOT_COLORS.ram,
      emissiveIntensity: 0.05,
      metalness: 0.65,
      roughness: 0.25,
      transparent: true,
      opacity: 0.28,
    });
    const ramGeo = new THREE.BoxGeometry(0.07, 0.62, 0.22);
    const stick1 = track(ramGeo, ramMat);
    stick1.position.x = -0.07;
    const stick2 = new THREE.Mesh(ramGeo, ramMat);
    stick2.position.x = 0.07;
    ramGroup.add(stick1, stick2);
    rig.add(ramGroup);
    partMaterials.ram = ramMat;
    partMeshes.ram = ramGroup;

    // 5. GPU (horizontal flagship graphics card)
    createPart("gpu", new THREE.BoxGeometry(1.48, 0.28, 0.68), [-0.04, -0.14, -0.04]);

    // 6. SSD (M.2 NVMe stick between CPU & GPU)
    createPart("ssd", new THREE.BoxGeometry(0.56, 0.12, 0.06), [-0.1, 0.18, -0.37]);

    // 7. PSU (bottom power supply shroud)
    createPart("psu", new THREE.BoxGeometry(1.88, 0.56, 1.15), [0, -1.12, 0]);

    // Front intake fan rings (decorative subtle tech aura)
    const frontFans = [];
    const ringGeo = new THREE.TorusGeometry(0.26, 0.025, 10, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: SLOT_COLORS.case,
      transparent: true,
      opacity: 0.35,
    });
    geometries.push(ringGeo);
    materials.push(ringMat);
    [-0.62, 0.04, 0.7].forEach((yPos) => {
      const fanRing = new THREE.Mesh(ringGeo, ringMat);
      fanRing.rotation.y = Math.PI / 2;
      fanRing.position.set(1.02, yPos, 0);
      rig.add(fanRing);
      frontFans.push(fanRing);
    });

    // Pointer Drag 360° Interaction
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotRef.current.y += dx * 0.01;
      targetRotRef.current.x = Math.max(
        -0.55,
        Math.min(0.55, targetRotRef.current.x + dy * 0.008),
      );
    };
    const onPointerUp = (e) => {
      isDragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
    };

    const domEl = renderer.domElement;
    domEl.style.touchAction = "none";
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointermove", onPointerMove);
    domEl.addEventListener("pointerup", onPointerUp);
    domEl.addEventListener("pointercancel", onPointerUp);

    let isVisible = true;
    let isTabVisible = typeof document !== "undefined" ? !document.hidden : true;
    let rafId = null;
    let lastTime = performance.now();

    const animate = (now) => {
      if (!isVisible || !isTabVisible) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (autoOrbitRef.current && !isDragging) {
        targetRotRef.current.y += dt * 0.28;
      }

      rotationRef.current.y += (targetRotRef.current.y - rotationRef.current.y) * 0.12;
      rotationRef.current.x += (targetRotRef.current.x - rotationRef.current.x) * 0.12;
      rig.rotation.y = rotationRef.current.y;
      rig.rotation.x = rotationRef.current.x;

      const currentSelected = selectedRef.current || {};
      const hasCase = Boolean(currentSelected.case);
      edgesMat.color.setHex(hasCase ? SLOT_COLORS.case : isDark ? 0x475569 : 0x64748b);
      edgesMat.opacity = hasCase ? 0.95 : 0.65;
      ringMat.opacity = hasCase ? 0.85 : 0.28;

      // Animate each internal part's glow & scale smoothly
      Object.keys(partMaterials).forEach((slotId) => {
        const active = Boolean(currentSelected[slotId]);
        const mat = partMaterials[slotId];
        const targetOpacity = active ? 0.95 : 0.2;
        const targetEmissive = active ? (isDark ? 0.55 : 0.38) : 0.03;
        mat.opacity += (targetOpacity - mat.opacity) * 0.14;
        mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * 0.14;

        const mesh = partMeshes[slotId];
        if (mesh) {
          const targetScale = active ? 1 : 0.92;
          mesh.scale.x += (targetScale - mesh.scale.x) * 0.14;
          mesh.scale.y += (targetScale - mesh.scale.y) * 0.14;
          mesh.scale.z += (targetScale - mesh.scale.z) * 0.14;
        }
      });

      // Spin cooler rotor proportional to wattage
      const rpmSpeed = currentSelected.cooler
        ? 3.2 + Math.min(6, (wattageRef.current || 0) / 100)
        : 0.7;
      fanRotor.rotation.z -= dt * rpmSpeed;
      fanBladeMat.opacity = currentSelected.cooler ? 0.95 : 0.25;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (rafId === null && isVisible && isTabVisible) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    let observer;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          isVisible = Boolean(entries[0]?.isIntersecting);
          if (isVisible) startLoop();
          else stopLoop();
        },
        { threshold: 0.05 },
      );
      observer.observe(container);
    }

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const w = Math.max(1, Math.round(entry.contentRect.width));
        const h = Math.max(1, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
      resizeObserver.observe(container);
    }

    startLoop();

    return () => {
      stopLoop();
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointermove", onPointerMove);
      domEl.removeEventListener("pointerup", onPointerUp);
      domEl.removeEventListener("pointercancel", onPointerUp);
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
      resizeObserver?.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [theme]);

  return (
    <div className="relative w-full h-[230px] sm:h-[260px] rounded-xl bg-gradient-to-b from-[var(--surface-0)] to-[var(--surface-2)]/60 border border-[var(--border-subtle)] overflow-hidden select-none">
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Interactive HUD Controls */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
        <span className="px-2 py-0.5 rounded-md bg-[var(--surface-1)]/85 border border-[var(--border-subtle)] text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          3D RIG PREVIEW
        </span>
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => setAutoOrbit((prev) => !prev)}
            aria-label={autoOrbitLabel}
            title={autoOrbitLabel}
            className={`size-7 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${
              autoOrbit
                ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]"
                : "bg-[var(--surface-1)]/90 text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]"
            }`}
          >
            <Orbit className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label={resetLabel}
            title={resetLabel}
            className="size-7 rounded-md bg-[var(--surface-1)]/90 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-2 inset-x-0 flex justify-center">
        <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-1)]/80 border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-muted)]">
          {dragHint}
        </span>
      </div>
    </div>
  );
};

export default React.memo(PCChassis3DCanvas);
