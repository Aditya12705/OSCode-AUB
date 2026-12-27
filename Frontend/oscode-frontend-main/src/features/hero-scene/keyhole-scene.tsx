"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { redesignPalette } from "@/lib/tokens";
import { StaticMonument } from "./static-monument";

function withAlpha(hex: string, alpha: number) {
  const value = hex.replace("#", "");
  return `rgba(${parseInt(value.slice(0, 2), 16)}, ${parseInt(value.slice(2, 4), 16)}, ${parseInt(value.slice(4, 6), 16)}, ${alpha})`;
}


function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl")),
    );
  } catch {
    return false;
  }
}

/** Crops the mark (top 80%) of the original logo into an sRGB texture. */
function makeLogoMarkTexture(): THREE.Texture | null {
  const canvas = document.createElement("canvas");
  const size = 1024;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const img = new window.Image();
  img.src = "/brand/oscode-logo.png";
  const paint = () => {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(
      img,
      0,
      0,
      img.naturalWidth,
      img.naturalHeight * 0.8,
      0,
      0,
      size,
      size,
    );
    texture.needsUpdate = true;
  };
  if (img.complete) paint();
  else img.addEventListener("load", paint);
  return texture;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, withAlpha(redesignPalette.cyan, 0.26));
    g.addColorStop(0.5, withAlpha(redesignPalette.cyan, 0.07));
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(canvas);
}

export default function KeyholeScene({
  className = "",
  variant = "hero",
}: {
  className?: string;
  variant?: "hero" | "notfound";
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fallback =
    typeof window !== "undefined" &&
    (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !supportsWebGL());

  useEffect(() => {
    if (fallback) return;
    const mount = mountRef.current;
    if (!mount) return;

    const isDesktop = window.innerWidth >= 1024;
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2),
    );
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    const baseCameraZ = variant === "notfound" ? 6.6 : isDesktop ? 7.4 : 6.4;
    const logoX = variant === "hero" && isDesktop ? 1.9 : 0;
    const lookX = variant === "hero" && isDesktop ? 0.6 : 0;
    const logoSize = variant === "hero" ? (isDesktop ? 2.85 : 3.0) : 2.6;
    const logoY = 0.05;
    camera.position.set(lookX, 0.3, baseCameraZ);
    camera.lookAt(lookX, 0.05, 0);

    const markTexture = makeLogoMarkTexture();
    const glowTexture = makeGlowTexture();

    // ── Atmospheric dot-matrix background (cinematic, plain dark depth) ──
    const bgUniforms = { uTime: { value: 0 }, uAspect: { value: 1 } };
    const bgMaterial = new THREE.ShaderMaterial({
      uniforms: bgUniforms,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAspect;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * noise(p);
            p *= 2.03;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = vUv;
          // Slow drifting cloud fields
          float n1 = fbm(vec2(uv.x * 1.9 + uTime * 0.014, uv.y * 1.4 - uTime * 0.009));
          float n2 = fbm(vec2(uv.x * 3.1 - uTime * 0.01 + 1.7, uv.y * 2.4 + 0.6));

          // Cool teal nebula on the left, warm ember glow on the right.
          float left = smoothstep(0.55, 0.02, uv.x);
          float right = smoothstep(0.55, 1.0, uv.x);
          vec3 col = vec3(0.006, 0.008, 0.012);
          col += vec3(0.08, 0.23, 0.26) * left * (0.32 + n1 * 0.78);
          col += vec3(0.62, 0.36, 0.13) * right * (0.28 + n2 * 0.78);

          // Soft vertical light shaft behind the headline zone.
          float shaft = exp(-pow((uv.x - 0.36) * 3.6, 2.0)) * smoothstep(0.12, 0.95, uv.y);
          col += vec3(0.5, 0.68, 0.78) * shaft * 0.34;

          // Fine ordered-dither stipple over the cloud shapes.
          vec2 grid = floor(uv * vec2(310.0, 190.0));
          float dither = hash(grid);
          float ridge = smoothstep(0.32, 0.82, n1 * 0.62 + n2 * 0.5);
          float dotOn = step(1.0 - ridge * 0.5, dither);
          col = mix(col, col * 1.8 + vec3(0.02, 0.045, 0.055), dotOn * 0.3);

          // Sparse cold stars in the dark upper field.
          vec2 starGrid = floor(uv * vec2(90.0, 56.0));
          float star = step(0.996, hash(starGrid + 4.7));
          float twinkle = 0.5 + 0.5 * sin(uTime * 1.6 + hash(starGrid) * 6.2831);
          star *= smoothstep(0.34, 0.78, uv.x);
          col += vec3(0.55, 0.85, 0.95) * star * (0.22 + 0.35 * twinkle);

          // Darken the left column behind the text, plus a cinematic vignette.
          float scrim = 0.55 + 0.45 * smoothstep(0.16, 0.6, uv.x);
          float vignette = smoothstep(1.15, 0.38, length((uv - 0.5) * vec2(1.0, 0.9)));
          col *= scrim * mix(0.5, 1.0, vignette);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const bgGeometry = new THREE.PlaneGeometry(18, 11);
    const bgMesh = new THREE.Mesh(bgGeometry, bgMaterial);
    bgMesh.position.set(0, 0, -7);
    bgMesh.frustumCulled = false;
    if (variant !== "notfound") scene.add(bgMesh);

    // ── GPU particle logo: dense dot-grid sampled from the original mark ──
    const uniforms = {
      uMap: { value: markTexture },
      uColor: { value: new THREE.Color(0x5bc5fa) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uEnergy: { value: 0 },
      uTime: { value: 0 },
      uDensity: { value: isDesktop ? 104 : 76 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uColor;
        uniform vec2 uPointer;
        uniform float uEnergy;
        uniform float uTime;
        uniform float uDensity;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        void main() {
          vec2 delta = vUv - uPointer;
          float dptr = length(delta);
          float scatter = smoothstep(0.3, 0.0, dptr) * uEnergy;
          vec2 dir = dptr > 0.0001 ? delta / dptr : vec2(0.0);

          // Scatter the dot cells outward from the cursor.
          vec2 cellRef = floor(vUv * uDensity);
          float jitterHash = hash(cellRef);
          vec2 uv = vUv + dir * scatter * (0.08 + 0.1 * jitterHash);

          vec4 mark = texture2D(uMap, uv);
          float inMark = step(0.35, mark.a) * step(0.18, mark.b);

          // Dense jittered dot grid covering every part of the mark.
          vec2 cell = uv * uDensity;
          vec2 g = floor(cell);
          vec2 f = fract(cell) - 0.5;
          vec2 jitter = (vec2(hash(g), hash(g + 7.3)) - 0.5) * 0.34;
          float d = length(f - jitter);
          float dotA = smoothstep(0.4, 0.16, d);
          float shimmer = 0.78 + 0.22 * sin(uTime * 1.8 + hash(g) * 6.2831);

          float fill = 0.06 * shimmer;
          float alpha = inMark * clamp(fill + dotA * 0.98, 0.0, 1.0);
          if (alpha < 0.01) discard;

          vec3 col = uColor * (0.82 + 0.35 * dotA) * (0.9 + 0.2 * shimmer);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const logoGeometry = new THREE.PlaneGeometry(logoSize, logoSize);
    const logoMesh = new THREE.Mesh(logoGeometry, material);
    logoMesh.position.set(logoX, logoY, 0);
    scene.add(logoMesh);

    // Soft glow behind.
    const haloMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.4,
    });
    const halo = new THREE.Sprite(haloMaterial);
    halo.scale.set(logoSize * 1.55, logoSize * 1.55, 1);
    halo.position.set(logoX, logoY, -0.6);
    if (variant !== "notfound") scene.add(halo);

    // Pointer flashlight glow.
    const beamMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.3,
    });
    const beamSprite = new THREE.Sprite(beamMaterial);
    beamSprite.scale.set(1.8, 1.8, 1);
    if (variant !== "notfound") scene.add(beamSprite);

    // ── Pointer + focus + scroll ────────────────────────────────────────
    let targetX = 0;
    let targetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let lastPointerAt = -10000;
    let scatterEnergy = 0;
    const start = performance.now();

    function setFromClient(clientX: number, clientY: number) {
      const rect = mount!.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      targetX = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
      targetY = Math.max(-1, Math.min(1, -(((clientY - rect.top) / rect.height) * 2 - 1)));
      lastPointerAt = performance.now();
    }
    function onPointerMove(event: PointerEvent) {
      setFromClient(event.clientX, event.clientY);
    }
    function onTouchMove(event: TouchEvent) {
      const touch = event.touches[0];
      if (touch) setFromClient(touch.clientX, touch.clientY);
    }
    const host = mount.closest("section") ?? window;
    host.addEventListener("pointermove", onPointerMove as EventListener, { passive: true });
    mount.addEventListener("touchmove", onTouchMove, { passive: true });

    const focusHost = mount.closest("section");
    function onFocusIn(event: FocusEvent) {
      const target = event.target as HTMLElement | null;
      if (!target || !focusHost) return;
      const rect = target.getBoundingClientRect();
      setFromClient(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
    focusHost?.addEventListener("focusin", onFocusIn);

    let scrollProgress = 0;
    function onScroll() {
      if (variant !== "hero") return;
      scrollProgress = Math.max(0, Math.min(1, window.scrollY / Math.max(window.innerHeight, 1)));
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function resize() {
      const rect = mount!.getBoundingClientRect();
      const width = Math.max(rect.width, 1);
      const height = Math.max(rect.height, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      bgUniforms.uAspect.value = width / height;
    }
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    let frame = 0;
    let visible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    visibilityObserver.observe(mount);

    function animate() {
      frame = requestAnimationFrame(animate);
      if (!visible && variant === "hero") return;
      const now = performance.now();
      const elapsed = (now - start) / 1000;

      const idle = now - lastPointerAt > 2200;
      const driftX = idle ? Math.sin(elapsed * 0.42) * 0.4 : 0;
      const driftY = idle ? Math.cos(elapsed * 0.33) * 0.22 : 0;
      pointerX += (targetX + driftX - pointerX) * 0.07;
      pointerY += (targetY + driftY - pointerY) * 0.07;

      camera.position.x = lookX + pointerX * 0.45;
      camera.position.y = 0.3 + pointerY * 0.22 + scrollProgress * 0.2;
      camera.position.z = baseCameraZ - scrollProgress * 3.6;
      camera.lookAt(lookX, 0.05, 0);

      const vh = 2 * camera.position.z * Math.tan((34 * Math.PI) / 360);
      const vw = vh * camera.aspect;
      const worldPX = lookX + targetX * (vw / 2);
      const worldPY = 0.05 + targetY * (vh / 2);
      const active = now - lastPointerAt < 1500;

      // UV position of the cursor on the logo plane (plane is logoSize wide).
      const uvx = (worldPX - logoX) / logoSize + 0.5;
      const uvy = (worldPY - logoY) / logoSize + 0.5;
      uniforms.uPointer.value.set(uvx, uvy);
      const insideLogo =
        uvx > -0.05 && uvx < 1.05 && uvy > -0.05 && uvy < 1.05;
      const targetEnergy = active && insideLogo ? 1 : 0;
      scatterEnergy += (targetEnergy - scatterEnergy) * 0.12;
      uniforms.uEnergy.value = scatterEnergy;
      uniforms.uTime.value = elapsed;
      bgUniforms.uTime.value = elapsed;

      halo.position.x = logoX;
      beamSprite.position.set(worldPX, worldPY, 0.5);
      beamMaterial.opacity = active ? 0.45 : 0.12;

      renderer.render(scene, camera);
    }
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibilityObserver.disconnect();
      host.removeEventListener("pointermove", onPointerMove as EventListener);
      mount.removeEventListener("touchmove", onTouchMove);
      focusHost?.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("scroll", onScroll);
      logoGeometry.dispose();
      material.dispose();
      bgGeometry.dispose();
      bgMaterial.dispose();
      markTexture?.dispose();
      glowTexture.dispose();
      haloMaterial.dispose();
      beamMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [variant, fallback]);

  if (fallback) {
    return <StaticMonument className={className} variant={variant} />;
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={className}
      style={{ touchAction: "pan-y" }}
    />
  );
}