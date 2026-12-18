import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { SocialPlatform } from '../../types';

interface OrbGlobeProps {
  onSelectPlatform?: (platform: SocialPlatform) => void;
}

interface PlatformCardMeta {
  platform: SocialPlatform;
  label: string;
  color: string;
  metric: string;
  role: string;
}

const PLATFORM_CARDS: PlatformCardMeta[] = [
  { platform: 'instagram', label: 'Instagram', color: '#E1306C', metric: '42.8K', role: 'Reels & Visuals' },
  { platform: 'linkedin', label: 'LinkedIn', color: '#0A66C2', metric: '19.6K', role: 'B2B Authority' },
  { platform: 'x', label: 'X', color: '#111111', metric: '15.2K', role: 'Real-Time Pulse' },
  { platform: 'youtube', label: 'YouTube', color: '#FF0000', metric: '31.4K', role: 'Long & Shorts' },
  { platform: 'facebook', label: 'Facebook', color: '#1877F2', metric: '28.4K', role: 'Community' },
  { platform: 'pinterest', label: 'Pinterest', color: '#E60023', metric: '8.9K', role: 'Discovery' },
  { platform: 'whatsapp', label: 'WhatsApp', color: '#25D366', metric: '3.9K', role: 'Direct Support' },
  { platform: 'telegram', label: 'Telegram', color: '#26A5E4', metric: '11.2K', role: 'Broadcast' },
  { platform: 'snapchat', label: 'Snapchat', color: '#FFFC00', metric: '7.4K', role: 'Stories' },
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawAppIcon(
  ctx: CanvasRenderingContext2D,
  platform: SocialPlatform,
  color: string,
  x: number,
  y: number,
  size: number,
) {
  drawRoundedRect(ctx, x, y, size, size, size * 0.24);
  ctx.fillStyle = color;
  ctx.fill();

  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';

  switch (platform) {
    case 'instagram': {
      const pad = size * 0.24;
      drawRoundedRect(ctx, x + pad, y + pad, size - pad * 2, size - pad * 2, size * 0.14);
      ctx.lineWidth = size * 0.075;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + size * 0.67, y + size * 0.33, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'facebook': {
      ctx.font = `bold ${Math.round(size * 0.62)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('f', cx + size * 0.02, cy + size * 0.04);
      break;
    }
    case 'linkedin': {
      ctx.font = `bold ${Math.round(size * 0.48)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('in', cx, cy + size * 0.02);
      break;
    }
    case 'x': {
      ctx.font = `bold ${Math.round(size * 0.52)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('𝕏', cx, cy + size * 0.02);
      break;
    }
    case 'youtube': {
      const rw = size * 0.62;
      const rh = size * 0.44;
      drawRoundedRect(ctx, cx - rw / 2, cy - rh / 2, rw, rh, size * 0.11);
      ctx.fill();
      ctx.fillStyle = '#FF0000';
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.08, cy - size * 0.11);
      ctx.lineTo(cx + size * 0.14, cy);
      ctx.lineTo(cx - size * 0.08, cy + size * 0.11);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'pinterest': {
      ctx.font = `bold ${Math.round(size * 0.56)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', cx, cy + size * 0.03);
      break;
    }
    case 'whatsapp': {
      ctx.lineWidth = size * 0.075;
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.02, size * 0.27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.02, size * 0.11, 0.2, Math.PI * 1.1);
      ctx.stroke();
      break;
    }
    case 'telegram': {
      ctx.beginPath();
      ctx.moveTo(x + size * 0.74, y + size * 0.28);
      ctx.lineTo(x + size * 0.22, y + size * 0.49);
      ctx.lineTo(x + size * 0.44, y + size * 0.57);
      ctx.lineTo(x + size * 0.56, y + size * 0.74);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'snapchat': {
      ctx.fillStyle = '#111111';
      ctx.beginPath();
      ctx.arc(cx, cy - size * 0.06, size * 0.18, Math.PI, 0);
      ctx.lineTo(cx + size * 0.22, cy + size * 0.2);
      ctx.lineTo(cx - size * 0.22, cy + size * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function createCardTexture(
  meta: PlatformCardMeta,
  idx: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 352;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);

  const isDark = idx % 2 === 1;
  const bg = isDark ? '#18181B' : '#FFFFFF';
  const fg = isDark ? '#F4F4F5' : '#18181B';
  const muted = isDark ? 'rgba(244,244,245,0.16)' : 'rgba(24,24,27,0.1)';
  const subtleText = isDark ? 'rgba(244,244,245,0.72)' : 'rgba(24,24,27,0.65)';

  ctx.clearRect(0, 0, 256, 176);

  drawRoundedRect(ctx, 2, 2, 252, 172, 14);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(24,24,27,0.16)';
  ctx.stroke();

  // Prominent App Icon (hero centerpiece on every card)
  drawAppIcon(ctx, meta.platform, meta.color, 16, 16, 48);

  // Platform title & role beside the large app icon
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = 'bold 17px Inter, system-ui, sans-serif';
  ctx.fillText(meta.label, 74, 31);

  ctx.fillStyle = subtleText;
  ctx.font = '600 11px Inter, system-ui, sans-serif';
  ctx.fillText(meta.role, 74, 51);

  // Big metric top-right
  ctx.fillStyle = fg;
  ctx.font = 'bold 16px Inter, system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(meta.metric, 240, 31);
  ctx.fillStyle = '#7FB23A';
  ctx.font = 'bold 11px Inter, system-ui, sans-serif';
  ctx.fillText('+24.8%', 240, 50);
  ctx.textAlign = 'left';

  const variant = idx % 3;

  if (variant === 0) {
    // Mini analytics bar chart
    const heights = [26, 42, 32, 54, 46, 62, 52];
    heights.forEach((bh, i) => {
      const bx = 18 + i * 32;
      const by = 154 - bh;
      drawRoundedRect(ctx, bx, by, 22, bh, 5);
      ctx.fillStyle = i === heights.length - 2 ? meta.color : i === heights.length - 1 ? '#7FB23A' : muted;
      ctx.fill();
    });
  } else if (variant === 1) {
    // Trend line + action pill
    const pts = [126, 114, 120, 96, 104, 82, 88, 74];
    ctx.beginPath();
    pts.forEach((py, i) => {
      const px = 18 + i * 31;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = '#7FB23A';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    drawRoundedRect(ctx, 16, 136, 92, 22, 7);
    ctx.fillStyle = meta.color;
    ctx.fill();
    ctx.fillStyle = meta.platform === 'snapchat' ? '#111111' : '#FFFFFF';
    ctx.font = 'bold 10px Inter, system-ui, sans-serif';
    ctx.fillText('CONNECTED', 29, 147.5);

    drawRoundedRect(ctx, 116, 136, 122, 22, 7);
    ctx.fillStyle = muted;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.fillText('Auto Sync Active', 132, 147.5);
  } else {
    // Clean channel status rows
    const rows = [
      { name: 'Publishing', pct: 0.85, col: '#22C55E' },
      { name: 'Engagement', pct: 0.68, col: meta.color === '#111111' ? '#3B82F6' : meta.color },
      { name: 'Reach Growth', pct: 0.76, col: '#7FB23A' },
    ];
    rows.forEach((row, r) => {
      const ry = 84 + r * 26;
      ctx.fillStyle = subtleText;
      ctx.font = '600 11px Inter, system-ui, sans-serif';
      ctx.fillText(row.name, 16, ry + 6);

      drawRoundedRect(ctx, 108, ry, 130, 11, 5.5);
      ctx.fillStyle = muted;
      ctx.fill();
      drawRoundedRect(ctx, 108, ry, 130 * row.pct, 11, 5.5);
      ctx.fillStyle = row.col;
      ctx.fill();
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createCurvedPlateGeometry(width: number, height: number, sphereRadius: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 8, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const r2 = x * x + y * y;
    const zOffset = Math.sqrt(Math.max(0.01, sphereRadius * sphereRadius - r2)) - sphereRadius;
    pos.setZ(i, zOffset);
  }
  geo.computeVertexNormals();
  return geo;
}

export function OrbGlobe({ onSelectPlatform }: OrbGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectPlatform);

  useEffect(() => {
    onSelectRef.current = onSelectPlatform;
  }, [onSelectPlatform]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const initialAspect = container.clientWidth / Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(36, initialAspect, 0.1, 100);
    camera.position.set(0, 0, initialAspect < 1 ? 5.55 / initialAspect : 5.55);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Depth-only inner occluder sphere
    const occluderGeo = new THREE.SphereGeometry(1.52, 32, 24);
    const occluderMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
    });
    const occluderMesh = new THREE.Mesh(occluderGeo, occluderMat);
    globeGroup.add(occluderMesh);

    // Non-overlapping curved plates with crisp, uniform thin gaps
    const RADIUS = 1.62;
    const CARD_W = 0.68;
    const CARD_H = 0.485;
    const GAP_X = 0.035;
    const cardGeo = createCurvedPlateGeometry(CARD_W, CARD_H, RADIUS);

    const LATITUDES = [-74, -55.5, -37, -18.5, 0, 18.5, 37, 55.5, 74];

    const textures: THREE.CanvasTexture[] = [];
    const materials: THREE.MeshBasicMaterial[] = [];
    const plates: { mesh: THREE.Mesh; platform: SocialPlatform }[] = [];

    let cardIndex = 0;
    for (const latDeg of LATITUDES) {
      const phi = (latDeg * Math.PI) / 180;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);
      const circumference = 2 * Math.PI * RADIUS * cosPhi;
      const cols = Math.max(3, Math.floor(circumference / (CARD_W + GAP_X)));

      for (let c = 0; c < cols; c++) {
        const theta = (c / cols) * Math.PI * 2 + latDeg * 0.025;
        const x = RADIUS * cosPhi * Math.cos(theta);
        const y = RADIUS * sinPhi;
        const z = RADIUS * cosPhi * Math.sin(theta);

        const meta = PLATFORM_CARDS[cardIndex % PLATFORM_CARDS.length];
        const texture = createCardTexture(meta, cardIndex, maxAnisotropy);
        textures.push(texture);

        const mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.05,
          side: THREE.FrontSide,
        });
        materials.push(mat);

        const mesh = new THREE.Mesh(cardGeo, mat);
        mesh.position.set(x, y, z);
        mesh.lookAt(x * 2, y * 2, z * 2);
        mesh.userData = { platform: meta.platform };

        globeGroup.add(mesh);
        plates.push({ mesh, platform: meta.platform });
        cardIndex++;
      }
    }

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0;
    let velY = 0.0028;
    let hoveredMesh: THREE.Mesh | null = null;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;
        velY = dx * 0.0045;
        velX = dy * 0.0045;
        globeGroup.rotation.y += velY;
        globeGroup.rotation.x = Math.max(-1.0, Math.min(1.0, globeGroup.rotation.x + velX));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
      renderer.domElement.style.cursor = 'grab';
    };

    const onClick = (e: MouseEvent) => {
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(plates.map((p) => p.mesh));
      if (hits.length > 0) {
        const plat = hits[0].object.userData.platform as SocialPlatform | undefined;
        if (plat) onSelectRef.current?.(plat);
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('click', onClick);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.position.z = aspect < 1 ? 5.55 / aspect : 5.55;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);

      if (!isDragging) {
        if (!reducedMotion) {
          globeGroup.rotation.y += velY;
          globeGroup.rotation.x = Math.max(-1.0, Math.min(1.0, globeGroup.rotation.x + velX));
        }
        velX *= 0.94;
        velY = velY * 0.96 + 0.0022 * 0.04;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(plates.map((p) => p.mesh));
      const nextHover = hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
      if (nextHover !== hoveredMesh) {
        hoveredMesh = nextHover;
        if (hoveredMesh?.userData.platform) {
          onSelectRef.current?.(hoveredMesh.userData.platform as SocialPlatform);
        }
      }

      for (const { mesh } of plates) {
        const target = mesh === hoveredMesh ? 1.12 : 1;
        mesh.scale.lerp(new THREE.Vector3(target, target, 1), 0.16);
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('click', onClick);
      occluderGeo.dispose();
      occluderMat.dispose();
      cardGeo.dispose();
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full" aria-label="Interactive 3D social sphere" />;
}
