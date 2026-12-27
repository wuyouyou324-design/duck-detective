import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export class AssetManager {
  private loader = new GLTFLoader();
  private cache = new Map<string, Promise<GLTF>>();
  private textures: THREE.Texture[] = [];

  loadGLB(filename: string): Promise<GLTF> {
    const existing = this.cache.get(filename);
    if (existing) return existing;
    const promise = new Promise<GLTF>((resolve, reject) => {
      this.loader.load(
        `/models/${filename}`,
        (gltf) => resolve(gltf),
        undefined,
        (err) => reject(err),
      );
    });
    this.cache.set(filename, promise);
    return promise;
  }

  createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#53823d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = 2 + Math.random() * 8;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(98, 146, 62, 0.38)' : i % 3 === 1 ? 'rgba(62, 102, 46, 0.32)' : 'rgba(124, 162, 76, 0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Delicate clover speckles
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 198, 0.45)' : 'rgba(248, 212, 128, 0.35)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.anisotropy = maxAnisotropy;
    this.textures.push(tex);
    return tex;
  }

  createCobbleTexture(maxAnisotropy: number, repeat = 6): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#8b7c64';
    ctx.fillRect(0, 0, 256, 256);

    const rows = 8;
    const cols = 6;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset + 3;
        const y = r * rh + 3;
        const tone = 166 + Math.floor(Math.sin(r * 13 + c * 7) * 18);
        ctx.fillStyle = `rgb(${tone}, ${tone - 16}, ${tone - 36})`;
        ctx.beginPath();
        ctx.roundRect(x, y, cw - 6, rh - 6, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 74, 52, 0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = maxAnisotropy;
    this.textures.push(tex);
    return tex;
  }

  createContactShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(24, 18, 12, 0.55)');
    grad.addColorStop(0.55, 'rgba(24, 18, 12, 0.22)');
    grad.addColorStop(1, 'rgba(24, 18, 12, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(tex);
    return tex;
  }

  dispose() {
    for (const tex of this.textures) tex.dispose();
    this.textures = [];
    this.cache.clear();
  }
}

export function createContactShadowDisc(
  tex: THREE.CanvasTexture,
  radius: number,
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}
