import React, { useEffect, useRef, useState } from 'react';
import {
  detectGpuCapabilities,
  getInitialGpuSnapshot,
  type GpuCapabilitiesReport,
} from '../../lib/gpuCapabilities';

export interface CreativePrismStage3DProps {
  reducedMotion?: boolean;
  isRtl?: boolean;
  activeStageIndex?: number;
  variant?: 'hero' | 'compact';
  className?: string;
}

const NODE_COLORS = ['#F97316', '#06B6D4', '#8B5CF6', '#F43F5E', '#10B981'];

/**
 * Interactive GPU-accelerated Three.js WebGL2 Studio Prism centerpiece with
 * WebGPU/WebGL2/Software-GL capability detection, RoomEnvironment reflections,
 * pointer tilt, IntersectionObserver + visibility pause, and a clean layered
 * SVG fallback when hardware WebGL2 is unavailable or reduced motion is enabled.
 */
export const CreativePrismStage3D: React.FC<CreativePrismStage3DProps> = ({
  reducedMotion = false,
  isRtl = false,
  activeStageIndex = 0,
  variant = 'hero',
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageIndexRef = useRef<number>(activeStageIndex);
  stageIndexRef.current = activeStageIndex;

  const [capabilities, setCapabilities] = useState<GpuCapabilitiesReport>(() =>
    getInitialGpuSnapshot(reducedMotion)
  );
  const [webglActive, setWebglActive] = useState(false);

  useEffect(() => {
    let active = true;
    void detectGpuCapabilities(reducedMotion).then((report) => {
      if (active) {
        setCapabilities(report);
      }
    });
    return () => {
      active = false;
    };
  }, [reducedMotion]);

  const canRender3D =
    capabilities.webgl2Available &&
    !capabilities.prefersReducedMotion &&
    !capabilities.lowPowerMode;

  useEffect(() => {
    const container = hostRef.current;
    if (!canRender3D || !container || typeof window === 'undefined') {
      setWebglActive(false);
      return;
    }

    let disposed = false;
    let rafId: number | null = null;
    let isVisible = true;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let renderer: import('three').WebGLRenderer | null = null;
    let pmremGenerator: import('three').PMREMGenerator | null = null;
    let envRenderTarget: import('three').WebGLRenderTarget | null = null;
    const geometries: Array<{ dispose: () => void }> = [];
    const materials: Array<{ dispose: () => void }> = [];

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        isVisible = false;
      } else {
        isVisible = true;
      }
    };

    const initThree = async () => {
      try {
        const THREE = await import('three');
        const { RoomEnvironment } = await import(
          'three/examples/jsm/environments/RoomEnvironment.js'
        );
        if (disposed || !container) return;

        const width = Math.max(container.clientWidth, 180);
        const height = Math.max(container.clientHeight, 140);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
        camera.position.set(0, 0.25, variant === 'hero' ? 5.2 : 4.8);

        renderer = new THREE.WebGLRenderer({
          antialias: !capabilities.isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(capabilities.maxPixelRatio);
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;

        const canvasEl = renderer.domElement;
        canvasEl.style.width = '100%';
        canvasEl.style.height = '100%';
        canvasEl.style.display = 'block';
        canvasEl.setAttribute('aria-hidden', 'true');

        container.innerHTML = '';
        container.appendChild(canvasEl);

        if (!capabilities.isSoftwareGl) {
          pmremGenerator = new THREE.PMREMGenerator(renderer);
          const roomEnv = new RoomEnvironment();
          envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
          scene.environment = envRenderTarget.texture;
          roomEnv.dispose();
        }

        // Three-point studio lighting
        const ambient = new THREE.AmbientLight('#FFFFFF', 0.45);
        const keyLight = new THREE.DirectionalLight('#A78BFA', 2.2);
        keyLight.position.set(3.5, 4.2, 4.0);
        const fillLight = new THREE.DirectionalLight('#22D3EE', 1.4);
        fillLight.position.set(-4.0, -1.5, 2.5);
        const rimLight = new THREE.DirectionalLight('#FB7185', 1.3);
        rimLight.position.set(0.5, 3.0, -3.5);
        scene.add(ambient, keyLight, fillLight, rimLight);

        // Composite 9-part Creator Studio Prism assembly
        const assembly = new THREE.Group();

        // 1. Central crystal prism
        const prismGeo = new THREE.OctahedronGeometry(0.98, 0);
        const prismMat = new THREE.MeshPhysicalMaterial({
          color: '#8B5CF6',
          roughness: 0.14,
          metalness: 0.18,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          transparent: true,
          opacity: 0.88,
        });
        geometries.push(prismGeo);
        materials.push(prismMat);
        const prismMesh = new THREE.Mesh(prismGeo, prismMat);
        prismMesh.scale.set(0.95, 1.25, 0.95);
        assembly.add(prismMesh);

        // 2. Inner cyan diamond core
        const coreGeo = new THREE.OctahedronGeometry(0.46, 0);
        const coreMat = new THREE.MeshStandardMaterial({
          color: '#22D3EE',
          emissive: '#06B6D4',
          emissiveIntensity: 0.65,
          roughness: 0.25,
          metalness: 0.35,
        });
        geometries.push(coreGeo);
        materials.push(coreMat);
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        assembly.add(coreMesh);

        // 3. Precision pink gyroscopic ring
        const ring1Geo = new THREE.TorusGeometry(1.48, 0.036, 14, 64);
        const ring1Mat = new THREE.MeshStandardMaterial({
          color: '#EC4899',
          roughness: 0.28,
          metalness: 0.65,
        });
        geometries.push(ring1Geo);
        materials.push(ring1Mat);
        const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
        ring1.rotation.set(Math.PI * 0.34, Math.PI * 0.12, 0);
        assembly.add(ring1);

        // 4. Secondary cyan orbit ring
        const ring2Geo = new THREE.TorusGeometry(1.76, 0.024, 12, 64);
        const ring2Mat = new THREE.MeshStandardMaterial({
          color: '#06B6D4',
          roughness: 0.3,
          metalness: 0.55,
        });
        geometries.push(ring2Geo);
        materials.push(ring2Mat);
        const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
        ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.22, Math.PI * 0.18);
        assembly.add(ring2);

        // 5-9. Five orbiting multi-accent creative stage nodes
        const satellites: Array<{
          mesh: import('three').Mesh;
          angle: number;
          radius: number;
          yOffset: number;
          speed: number;
        }> = [];
        const nodeGeo = new THREE.IcosahedronGeometry(0.17, 0);
        geometries.push(nodeGeo);

        NODE_COLORS.forEach((hex, idx) => {
          const nodeMat = new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 0.22,
            roughness: 0.25,
            metalness: 0.4,
          });
          materials.push(nodeMat);
          const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
          assembly.add(nodeMesh);
          satellites.push({
            mesh: nodeMesh,
            angle: (idx / NODE_COLORS.length) * Math.PI * 2,
            radius: 1.56 + (idx % 2) * 0.22,
            yOffset: ((idx % 3) - 1) * 0.26,
            speed: 0.42 + idx * 0.04,
          });
        });

        scene.add(assembly);

        const handleContextLost = (event: Event) => {
          event.preventDefault();
          isVisible = false;
          setWebglActive(false);
        };
        const handleContextRestored = () => {
          isVisible = true;
          setWebglActive(true);
        };

        canvasEl.addEventListener('webglcontextlost', handleContextLost);
        canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (!container || !renderer) return;
            const nextW = Math.max(container.clientWidth, 180);
            const nextH = Math.max(container.clientHeight, 140);
            camera.aspect = nextW / nextH;
            camera.updateProjectionMatrix();
            renderer.setSize(nextW, nextH);
          });
          resizeObserver.observe(container);
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              isVisible = Boolean(entry?.isIntersecting);
            },
            { threshold: 0.05 }
          );
          intersectionObserver.observe(container);
        }

        document.addEventListener('visibilitychange', handleVisibilityChange);

        setWebglActive(true);

        const startTime = performance.now();
        let currentRotX = 0;
        let currentRotY = 0;

        const tick = (now: number) => {
          if (disposed || !renderer) return;
          rafId = window.requestAnimationFrame(tick);
          if (!isVisible) return;

          const elapsed = (now - startTime) * 0.001;
          const targetRotY =
            pointerTargetRef.current.x * 0.45 +
            stageIndexRef.current * 0.25;
          const targetRotX = pointerTargetRef.current.y * 0.3;

          currentRotY += (targetRotY - currentRotY) * 0.07;
          currentRotX += (targetRotX - currentRotX) * 0.07;

          assembly.rotation.y = elapsed * 0.32 + currentRotY;
          assembly.rotation.x = Math.sin(elapsed * 0.45) * 0.1 + currentRotX;

          coreMesh.rotation.y = -elapsed * 0.85;
          ring1.rotation.z = elapsed * 0.24;
          ring2.rotation.z = -elapsed * 0.18;

          satellites.forEach((sat, idx) => {
            const theta = sat.angle + elapsed * sat.speed;
            sat.mesh.position.set(
              Math.cos(theta) * sat.radius,
              sat.yOffset + Math.sin(theta * 1.4 + idx) * 0.18,
              Math.sin(theta) * sat.radius
            );
            sat.mesh.rotation.x = elapsed * 0.8 + idx;
            sat.mesh.rotation.y = elapsed * 0.6;
          });

          renderer.render(scene, camera);
        };

        rafId = window.requestAnimationFrame(tick);

        return () => {
          canvasEl.removeEventListener('webglcontextlost', handleContextLost);
          canvasEl.removeEventListener(
            'webglcontextrestored',
            handleContextRestored
          );
        };
      } catch {
        if (!disposed) {
          setWebglActive(false);
        }
      }
      return undefined;
    };

    void initThree();

    return () => {
      disposed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      renderer?.dispose();
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [
    canRender3D,
    capabilities.isSoftwareGl,
    capabilities.maxPixelRatio,
    variant,
  ]);

  const tierLabel = capabilities.webgpuVerified
    ? isRtl
      ? 'WebGPU + WebGL2'
      : 'WebGPU + WebGL2'
    : capabilities.webgl2Available && !capabilities.prefersReducedMotion && !capabilities.lowPowerMode
    ? capabilities.isSoftwareGl
      ? isRtl
        ? 'عرض 3D خفيف'
        : 'WebGL2 Lite'
      : isRtl
      ? 'تسريع WebGL2 3D'
      : 'WebGL2 GPU 3D'
    : isRtl
    ? 'وضع الحماية الرسومي'
    : 'CSS Safe Stage';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = { x: nx, y: ny };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      data-cf-ui="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden rounded-[var(--cf-radius-xl)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] ${
        variant === 'hero' ? 'h-[240px] sm:h-[280px]' : 'h-[176px] sm:h-[200px]'
      } ${className}`}
    >
      {/* Multi-accent radial lighting base behind 3D canvas (no backdrop-filter over WebGL) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 25% 25%, var(--cf-electric-soft) 0%, transparent 55%), radial-gradient(circle at 80% 75%, var(--cf-cyan-soft) 0%, transparent 55%)',
        }}
      />

      {/* Active Three.js WebGL2 Canvas Mount */}
      <div
        ref={hostRef}
        className={`relative z-10 h-full w-full ${
          webglActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } transition-opacity duration-300`}
      />

      {/* Crisp SVG Studio Prism Fallback when WebGL2 is unavailable, low-power, or reduced-motion */}
      {!webglActive && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
          <svg
            viewBox="0 0 220 160"
            className="h-full max-h-[180px] w-auto"
            fill="none"
            aria-hidden="true"
          >
            <ellipse
              cx="110"
              cy="80"
              rx="66"
              ry="24"
              transform="rotate(-18 110 80)"
              stroke="#EC4899"
              strokeWidth="2.5"
              strokeOpacity="0.85"
            />
            <ellipse
              cx="110"
              cy="80"
              rx="76"
              ry="28"
              transform="rotate(22 110 80)"
              stroke="#06B6D4"
              strokeWidth="2"
              strokeOpacity="0.8"
            />
            <polygon
              points="110,22 146,80 110,138 74,80"
              fill="url(#cfPrismFallbackGrad)"
              stroke="#A78BFA"
              strokeWidth="2"
            />
            <polygon
              points="110,56 125,80 110,104 95,80"
              fill="#22D3EE"
              fillOpacity="0.9"
            />
            <circle cx="52" cy="64" r="6" fill="#F97316" />
            <circle cx="168" cy="54" r="6" fill="#06B6D4" />
            <circle cx="170" cy="108" r="6" fill="#10B981" />
            <circle cx="58" cy="112" r="5.5" fill="#F43F5E" />
            <defs>
              <linearGradient
                id="cfPrismFallbackGrad"
                x1="74"
                y1="22"
                x2="146"
                y2="138"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#8B5CF6" stopOpacity="0.9" />
                <stop offset="0.55" stopColor="#EC4899" stopOpacity="0.72" />
                <stop offset="1" stopColor="#06B6D4" stopOpacity="0.85" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      )}

      {/* Runtime-verified acceleration badge (solid surface, no backdrop-filter over canvas) */}
      <div className="pointer-events-none absolute bottom-2.5 inset-x-3 z-20 flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-xs)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2 py-0.5 font-mono font-medium text-[var(--cf-text-secondary)] shadow-[var(--cf-shadow-xs)]">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: webglActive ? 'var(--cf-mint)' : 'var(--cf-cyan)',
            }}
          />
          <span>{tierLabel}</span>
        </span>
        <span className="hidden sm:inline-flex items-center gap-1 rounded-[var(--cf-radius-xs)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2 py-0.5 font-medium text-[var(--cf-text-muted)]">
          {isRtl ? 'منشور الإنتاج التفاعلي' : 'Interactive 3D Studio Prism'}
        </span>
      </div>
    </div>
  );
};
