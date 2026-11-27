import {useEffect, useRef} from 'react';

interface Bubble3D {
  x: number; // world x centered at 0
  y: number; // world y centered at 0
  z: number; // depth 60..540
  radius: number;
  speedY: number;
  alpha: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  tintMix: number;
}

interface Cube3D {
  x: number;
  y: number;
  z: number;
  size: number;
  speedY: number;
  rotX: number;
  rotY: number;
  rotSpeedX: number;
  rotSpeedY: number;
  alpha: number;
}

const CUBE_VERTICES: Array<[number, number, number]> = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];

const CUBE_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function createBubble3D(width: number, height: number, randomY: boolean): Bubble3D {
  const z = 70 + Math.random() * 440;
  const spread = 1.45;
  return {
    x: (Math.random() - 0.5) * width * spread,
    y: randomY ? (Math.random() - 0.5) * height * spread : height * 0.72 + Math.random() * 140,
    z,
    radius: 2.2 + Math.pow(Math.random(), 1.4) * 7.5,
    speedY: 16 + Math.random() * 28,
    alpha: 0.25 + Math.random() * 0.62,
    driftAmp: 10 + Math.random() * 22,
    driftFreq: 0.35 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    tintMix: Math.random(),
  };
}

function createCube3D(width: number, height: number, randomY: boolean): Cube3D {
  return {
    x: (Math.random() - 0.5) * width * 1.15,
    y: randomY ? (Math.random() - 0.5) * height * 1.1 : height * 0.68 + Math.random() * 160,
    z: 200 + Math.random() * 320,
    size: 16 + Math.random() * 22,
    speedY: 9 + Math.random() * 14,
    rotX: Math.random() * Math.PI * 2,
    rotY: Math.random() * Math.PI * 2,
    rotSpeedX: (Math.random() - 0.5) * 0.55,
    rotSpeedY: (Math.random() - 0.5) * 0.65,
    alpha: 0.08 + Math.random() * 0.12,
  };
}

export function AmbientLights() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', {alpha: true});
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let bubbles: Bubble3D[] = [];
    let cubes: Cube3D[] = [];
    let animId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let paused = document.visibilityState === 'hidden';
    let targetTiltX = 0;
    let targetTiltY = 0;
    let tiltX = 0;
    let tiltY = 0;

    let particleColor = 'rgba(255, 135, 135, 0.9)';
    let glowColor = 'rgba(239, 68, 68, 0.4)';
    let accentColor = '#ef4444';
    let isLightTheme = false;

    const syncThemeColors = () => {
      const root = document.documentElement;
      const styles = getComputedStyle(root);
      particleColor = styles.getPropertyValue('--particle-color').trim() || 'rgba(255, 135, 135, 0.9)';
      glowColor = styles.getPropertyValue('--bg-glow-1').trim() || 'rgba(239, 68, 68, 0.4)';
      accentColor = styles.getPropertyValue('--accent').trim() || '#ef4444';
      isLightTheme = root.getAttribute('data-theme') === 'white';
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bubbleTarget = width < 768 ? 28 : 48;
      const cubeTarget = width < 768 ? 4 : 7;

      if (bubbles.length === 0) {
        bubbles = Array.from({length: bubbleTarget}, () => createBubble3D(width, height, true));
      } else if (bubbles.length < bubbleTarget) {
        while (bubbles.length < bubbleTarget) bubbles.push(createBubble3D(width, height, true));
      } else {
        bubbles.length = bubbleTarget;
      }

      if (cubes.length === 0) {
        cubes = Array.from({length: cubeTarget}, () => createCube3D(width, height, true));
      } else if (cubes.length < cubeTarget) {
        while (cubes.length < cubeTarget) cubes.push(createCube3D(width, height, true));
      } else {
        cubes.length = cubeTarget;
      }
    };

    syncThemeColors();
    resize();

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (width <= 0 || height <= 0) return;
      targetTiltX = ((e.clientX / width) - 0.5) * 38;
      targetTiltY = ((e.clientY / height) - 0.5) * 24;
    };

    const onVisibility = () => {
      paused = document.visibilityState === 'hidden';
      if (!paused) {
        lastTime = performance.now();
        animId = window.requestAnimationFrame(tick);
      } else if (animId) {
        window.cancelAnimationFrame(animId);
        animId = 0;
      }
    };

    const themeObserver = new MutationObserver(syncThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const fov = 420;

    const tick = (now: number) => {
      if (paused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      tiltX += (targetTiltX - tiltX) * 0.05;
      tiltY += (targetTiltY - tiltY) * 0.05;

      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle 3D rotating wireframe cubes in deep background
      ctx.save();
      ctx.lineWidth = 1;
      for (let i = 0; i < cubes.length; i++) {
        const c = cubes[i];
        c.y -= c.speedY * dt;
        c.rotX += c.rotSpeedX * dt;
        c.rotY += c.rotSpeedY * dt;

        if (c.y < -height * 0.85) {
          cubes[i] = createCube3D(width, height, false);
          continue;
        }

        const cosX = Math.cos(c.rotX);
        const sinX = Math.sin(c.rotX);
        const cosY = Math.cos(c.rotY);
        const sinY = Math.sin(c.rotY);

        const projected: Array<[number, number]> = [];
        for (let v = 0; v < CUBE_VERTICES.length; v++) {
          const [vx, vy, vz] = CUBE_VERTICES[v];
          // Rotate Y then X
          const rx = vx * cosY - vz * sinY;
          const rz1 = vx * sinY + vz * cosY;
          const ry = vy * cosX - rz1 * sinX;
          const rz = vy * sinX + rz1 * cosX;

          const worldX = c.x + rx * c.size - tiltX * (320 / c.z);
          const worldY = c.y + ry * c.size - tiltY * (320 / c.z);
          const worldZ = c.z + rz * c.size;
          const scale = fov / Math.max(60, fov + worldZ);
          projected.push([cx + worldX * scale, cy + worldY * scale]);
        }

        ctx.globalAlpha = isLightTheme ? c.alpha * 1.4 : c.alpha;
        ctx.strokeStyle = isLightTheme ? accentColor : particleColor;
        ctx.beginPath();
        for (let e = 0; e < CUBE_EDGES.length; e++) {
          const [a, b] = CUBE_EDGES[e];
          ctx.moveTo(projected[a][0], projected[a][1]);
          ctx.lineTo(projected[b][0], projected[b][1]);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 2. Depth-sorted 3D rising luminous bubbles
      bubbles.sort((a, b) => b.z - a.z);

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speedY * dt;

        if (b.y < -height * 0.85) {
          bubbles[i] = createBubble3D(width, height, false);
          continue;
        }

        const swayX = Math.sin(elapsed * b.driftFreq + b.phase) * b.driftAmp;
        const scale = fov / (fov + b.z);
        const screenX = cx + (b.x + swayX - tiltX * (260 / b.z)) * scale;
        const screenY = cy + (b.y - tiltY * (260 / b.z)) * scale;

        if (screenX < -50 || screenX > width + 50 || screenY < -50 || screenY > height + 50) {
          continue;
        }

        const depthFactor = Math.max(0.25, Math.min(1.25, 360 / b.z));
        const r = b.radius * scale * 1.35;
        const fadeEdge =
          Math.min(1, Math.max(0, (height - screenY + 20) / 110)) *
          Math.min(1, Math.max(0, (screenY + 30) / 130));
        const alpha = Math.min(0.95, b.alpha * depthFactor * fadeEdge);
        if (alpha <= 0.015) continue;

        const haloR = r * 2.6;
        ctx.save();
        ctx.globalAlpha = alpha;

        const halo = ctx.createRadialGradient(screenX, screenY, 0, screenX, screenY, haloR);
        if (isLightTheme) {
          halo.addColorStop(0, 'rgba(37, 99, 235, 0.72)');
          halo.addColorStop(0.45, particleColor);
          halo.addColorStop(1, 'rgba(37, 99, 235, 0)');
        } else {
          halo.addColorStop(0, b.tintMix > 0.25 ? '#ffffff' : particleColor);
          halo.addColorStop(0.32, particleColor);
          halo.addColorStop(0.66, glowColor);
          halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(screenX, screenY, haloR, 0, Math.PI * 2);
        ctx.fill();

        // 3D glossy bubble core + subtle top-left specular highlight
        ctx.fillStyle = isLightTheme
          ? 'rgba(59, 130, 246, 0.7)'
          : b.tintMix > 0.3
            ? 'rgba(255, 255, 255, 0.92)'
            : particleColor;
        ctx.beginPath();
        ctx.arc(screenX, screenY, Math.max(1.1, r * 0.62), 0, Math.PI * 2);
        ctx.fill();

        if (r > 3.2 && !isLightTheme) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(screenX - r * 0.2, screenY - r * 0.2, Math.max(0.7, r * 0.18), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animId = window.requestAnimationFrame(tick);
    };

    if (!paused) {
      animId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', onResize, {passive: true});
    window.addEventListener('pointermove', onPointerMove, {passive: true});
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <>
      <div className="ambient-bg" aria-hidden="true" />
      <div className="ambient-grid" aria-hidden="true" />
      <div className="ambient-orb-1" aria-hidden="true" />
      <div className="ambient-orb-2" aria-hidden="true" />
      <div className="ambient-orb-3" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />
    </>
  );
}
