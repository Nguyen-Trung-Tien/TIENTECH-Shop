import React, { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Lazy-loaded Three.js Ambient 3D Hardware Core for HeroSection.
 * - Procedural precision-tech crystal core + dual gyroscopic circuit rings + micro-node field.
 * - Automatically pauses RAF when scrolled off-screen or when tab is hidden.
 * - Clamps pixelRatio <= 1.5 and disposes all GPU resources on unmount.
 */
const HeroHardwareCanvas = ({ theme = "light", isFlashSale = false, className = "" }) => {
  const containerRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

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
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.2);

    const isDark = theme === "dark";
    const primaryHex = isFlashSale ? 0xf43f5e : 0x2563eb;
    const secondaryHex = isFlashSale ? 0xf59e0b : 0x84cc16;
    const wireframeHex = isDark ? 0x60a5fa : 0x1d4ed8;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.65 : 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(primaryHex, isDark ? 2.4 : 1.8);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(secondaryHex, isDark ? 2.2 : 1.4, 18);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    // Master Group offset slightly right to frame the flagship product stage
    const rigGroup = new THREE.Group();
    rigGroup.position.set(1.45, 0, 0);
    scene.add(rigGroup);

    const geometries = [];
    const materials = [];

    // 1. Core precision faceted octahedron
    const coreGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x111827 : 0xe2e8f0,
      metalness: 0.72,
      roughness: 0.24,
      emissive: primaryHex,
      emissiveIntensity: isDark ? 0.26 : 0.12,
      transparent: true,
      opacity: isDark ? 0.72 : 0.45,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rigGroup.add(coreMesh);
    geometries.push(coreGeo);
    materials.push(coreMat);

    // 2. Wireframe technical shell
    const wireGeo = new THREE.IcosahedronGeometry(1.36, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: wireframeHex,
      wireframe: true,
      transparent: true,
      opacity: isDark ? 0.28 : 0.18,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    rigGroup.add(wireMesh);
    geometries.push(wireGeo);
    materials.push(wireMat);

    // 3. Outer gyroscopic orbital ring 1
    const ring1Geo = new THREE.TorusGeometry(2.05, 0.018, 12, 80);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: primaryHex,
      transparent: true,
      opacity: isDark ? 0.42 : 0.25,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI * 0.34;
    ring1.rotation.y = Math.PI * 0.18;
    rigGroup.add(ring1);
    geometries.push(ring1Geo);
    materials.push(ring1Mat);

    // 4. Inner gyroscopic orbital ring 2
    const ring2Geo = new THREE.TorusGeometry(1.68, 0.014, 12, 64);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: secondaryHex,
      transparent: true,
      opacity: isDark ? 0.45 : 0.28,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.z = Math.PI * 0.22;
    rigGroup.add(ring2);
    geometries.push(ring2Geo);
    materials.push(ring2Mat);

    // 5. Lightweight floating precision micro-nodes (72 particles)
    const particleCount = 72;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const radius = 2.1 + (i % 7) * 0.35;
      const theta = (i / particleCount) * Math.PI * 2;
      const phi = Math.acos(2 * ((i * 0.6180339887) % 1) - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = radius * Math.cos(phi) * 0.65;
    }
    const pointsGeo = new THREE.BufferGeometry();
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pointsMat = new THREE.PointsMaterial({
      color: isDark ? 0x93c5fd : primaryHex,
      size: 0.055,
      transparent: true,
      opacity: isDark ? 0.65 : 0.35,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(pointsGeo, pointsMat);
    rigGroup.add(points);
    geometries.push(pointsGeo);
    materials.push(pointsMat);

    // Pointer parallax listener on parent hero section
    const parentEl = container.parentElement || window;
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };
    parentEl.addEventListener("pointermove", handlePointerMove, { passive: true });

    // Visibility & IntersectionObserver to guarantee 0% CPU/GPU drain offscreen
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

      coreMesh.rotation.y += dt * 0.35;
      coreMesh.rotation.x += dt * 0.14;
      wireMesh.rotation.y -= dt * 0.22;
      wireMesh.rotation.z += dt * 0.12;
      ring1.rotation.z += dt * 0.28;
      ring2.rotation.y -= dt * 0.36;
      points.rotation.y += dt * 0.08;

      // Smooth pointer parallax
      const targetRotY = pointerRef.current.x * 0.28;
      const targetRotX = -pointerRef.current.y * 0.18;
      rigGroup.rotation.y += (targetRotY - rigGroup.rotation.y) * 0.06;
      rigGroup.rotation.x += (targetRotX - rigGroup.rotation.x) * 0.06;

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
        rigGroup.position.x = w < 900 ? 0 : 1.45;
      });
      resizeObserver.observe(container);
    }

    startLoop();

    return () => {
      stopLoop();
      parentEl.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibility);
      observer?.disconnect();
      resizeObserver?.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme, isFlashSale]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    />
  );
};

export default React.memo(HeroHardwareCanvas);
