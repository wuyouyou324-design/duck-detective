import * as THREE from 'three';
import { RESIDENTIAL_HOUSES, TOWN_LOCATIONS } from '../data/locations';
import type { AssetManager } from './assets';
import { createContactShadowDisc } from './assets';
import type { TimeOfDay } from '../types/game';

export interface LightingRig {
  key: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  rim: THREE.DirectionalLight;
  lampLights: THREE.PointLight[];
  clouds: THREE.Group[];
  setTimeOfDay: (tod: TimeOfDay) => void;
}

const enhancedMaterials = new WeakSet<THREE.Material>();

function enhanceStylizedMaterials(obj: THREE.Object3D, cast: boolean) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial && !enhancedMaterials.has(m)) {
          enhancedMaterials.add(m);
          const sm = m as THREE.MeshStandardMaterial;
          // Calibrate Blender linear colors once so matte PBR stays rich and vibrant
          sm.envMapIntensity = sm.metalness > 0.4 ? 0.78 : 0.28;
          if (sm.name && sm.name.includes('Water')) {
            sm.color.setHex(0x2899c4);
            sm.roughness = 0.10;
            sm.metalness = 0.16;
            sm.emissive.setHex(0x0c3c52);
            sm.emissiveIntensity = 0.35;
          } else if (sm.name && sm.name.includes('WarmWindow')) {
            sm.emissiveIntensity = 0.62;
          } else if (sm.name && sm.name.includes('Leaf')) {
            sm.color.multiplyScalar(0.92);
          } else if (sm.name && sm.name.includes('FntStone')) {
            sm.color.multiplyScalar(0.90);
          } else if (sm.metalness < 0.4) {
            sm.color.multiplyScalar(0.94);
          }
          sm.needsUpdate = true;
        }
      }
    }
  });
}

function enableShadows(obj: THREE.Object3D, cast: boolean) {
  enhanceStylizedMaterials(obj, cast);
}

function addPathSegment(
  parent: THREE.Group,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  width: number,
  mat: THREE.Material,
) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const geo = new THREE.BoxGeometry(width, 0.06, len);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x1 + x2) * 0.5, 0.02, (z1 + z2) * 0.5);
  mesh.rotation.y = Math.atan2(dx, dz);
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export async function buildAnimalTown(
  scene: THREE.Scene,
  assets: AssetManager,
  maxAnisotropy: number,
  shadowsEnabled: boolean,
): Promise<{ townGroup: THREE.Group; lighting: LightingRig }> {
  const townGroup = new THREE.Group();
  scene.add(townGroup);

  const shadowTex = assets.createContactShadowTexture();
  const grassTex = assets.createGrassTexture(maxAnisotropy);
  const cobbleTex = assets.createCobbleTexture(maxAnisotropy, 5);
  const pathTex = assets.createCobbleTexture(maxAnisotropy, 2);

  // Extended rolling meadow terrain (never a floating box!)
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  townGroup.add(ground);

  // Central Town Square cobblestone plaza
  const plazaMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    color: 0xffffff,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.08, 36), plazaMat);
  plaza.position.y = 0.02;
  plaza.receiveShadow = true;
  townGroup.add(plaza);

  // Stone border ring around square
  const borderMat = new THREE.MeshStandardMaterial({ color: 0xc9bca4, roughness: 0.88 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(11.55, 0.24, 8, 48), borderMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  townGroup.add(ring);

  // Cobblestone paths radiating to every district
  const pathMat = new THREE.MeshStandardMaterial({
    map: pathTex,
    color: 0xffffff,
    roughness: 0.86,
  });
  const paths: Array<[number, number, number, number, number]> = [
    [0, 0, -17, -12, 3.6], // Bakery
    [0, 0, 18, -12, 3.6], // Police
    [0, 0, -18, 12, 3.2], // Detective Office
    [0, 0, 18, 11, 3.2], // Cafe
    [0, 0, 0, -25, 4.4], // Museum grand boulevard
    [0, 0, 0, 24, 4.0], // Park promenade
    [-17, -12, -31, -2, 2.8], // Bakery -> Residential
    [-18, 12, -30, 3, 2.8], // Office -> Residential
  ];
  for (const [x1, z1, x2, z2, w] of paths) {
    addPathSegment(townGroup, x1, z1, x2, z2, w, pathMat);
  }

  // Natural perimeter hills ringing the valley so horizon feels rich & cinematic
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x5c844a, roughness: 0.96 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x4f7541, roughness: 0.96 });
  const hillGeo = new THREE.SphereGeometry(1, 16, 10);
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + 0.14;
    const dist = 62 + (i % 3) * 14;
    const hill = new THREE.Mesh(hillGeo, i % 2 === 0 ? hillMat : hillMat2);
    const sx = 16 + (i % 4) * 5;
    const sy = 6.5 + (i % 3) * 3.8;
    hill.scale.set(sx, sy, sx * 0.85);
    hill.position.set(Math.cos(ang) * dist, -1.6, Math.sin(ang) * dist);
    townGroup.add(hill);
  }

  // Soft garden pond in Willowbrook Park
  const pondMat = new THREE.MeshStandardMaterial({
    color: 0x3b8ca8,
    roughness: 0.14,
    metalness: 0.18,
  });
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.1, 24), pondMat);
  pond.position.set(9.5, 0.03, 23.5);
  townGroup.add(pond);
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.25, 8, 28), borderMat);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.position.set(9.5, 0.08, 23.5);
  townGroup.add(pondRim);

  // Load all Blender GLB town assets in parallel!
  const [
    fntGltf,
    lampGltf,
    benchGltf,
    treeGltf,
    cafeTblGltf,
    ...buildingGltfs
  ] = await Promise.all([
    assets.loadGLB('prop_fountain.glb'),
    assets.loadGLB('prop_lamp.glb'),
    assets.loadGLB('prop_bench.glb'),
    assets.loadGLB('prop_tree_oak.glb'),
    assets.loadGLB('prop_cafe_table.glb'),
    ...TOWN_LOCATIONS.filter((l) => l.model).map((l) => assets.loadGLB(l.model!)),
    assets.loadGLB('building_house_a.glb'),
    assets.loadGLB('building_house_b.glb'),
  ]);

  // Place Central Fountain
  const fountain = fntGltf.scene.clone();
  enableShadows(fountain, shadowsEnabled);
  townGroup.add(fountain);

  // Place main district buildings
  const locWithModels = TOWN_LOCATIONS.filter((l) => l.model);
  locWithModels.forEach((loc, idx) => {
    const b = buildingGltfs[idx].scene.clone();
    b.position.set(loc.buildingPos!.x, 0, loc.buildingPos!.z);
    b.rotation.y = loc.buildingRotY ?? 0;
    enableShadows(b, shadowsEnabled);
    townGroup.add(b);
  });

  // Place residential cottages
  const houseAGltf = buildingGltfs[buildingGltfs.length - 2];
  const houseBGltf = buildingGltfs[buildingGltfs.length - 1];
  for (const h of RESIDENTIAL_HOUSES) {
    const src = h.model === 'building_house_a.glb' ? houseAGltf : houseBGltf;
    const mesh = src.scene.clone();
    mesh.position.set(h.pos.x, 0, h.pos.z);
    mesh.rotation.y = h.rotY;
    enableShadows(mesh, shadowsEnabled);
    townGroup.add(mesh);
  }

  // Place vintage streetlamps + a few real point lights
  const lampPositions: Array<[number, number, number]> = [
    [-8.5, -8.5, 0.78],
    [8.5, -8.5, -0.78],
    [-8.5, 8.5, 2.35],
    [8.5, 8.5, -2.35],
    [-3.2, -18.5, 0],
    [3.2, -18.5, 0],
    [-4.5, 19.5, 1.5],
    [4.5, 19.5, -1.5],
    [-25, -4, 1.5],
    [-25, 4, 1.5],
  ];
  const lampLights: THREE.PointLight[] = [];
  lampPositions.forEach(([x, z, rot], idx) => {
    const lamp = lampGltf.scene.clone();
    lamp.position.set(x, 0, z);
    lamp.rotation.y = rot;
    enableShadows(lamp, shadowsEnabled && idx < 2);
    townGroup.add(lamp);
    if (idx < 4) {
      const pt = new THREE.PointLight(0xffcf82, 0, 14, 1.6);
      pt.position.set(x, 3.4, z);
      townGroup.add(pt);
      lampLights.push(pt);
    }
  });

  // Place park benches & café umbrellas
  const benches: Array<[number, number, number]> = [
    [-5.2, 7.6, -2.6],
    [5.2, 7.6, 2.6],
    [-4.8, 22.5, 0.4],
    [4.8, 23.0, -0.5],
    [-9.2, -15.5, 0.45],
  ];
  for (const [x, z, rot] of benches) {
    const bench = benchGltf.scene.clone();
    bench.position.set(x, 0, z);
    bench.rotation.y = rot;
    enableShadows(bench, shadowsEnabled);
    townGroup.add(bench);
  }

  const tables: Array<[number, number]> = [
    [13.6, 12.2],
    [15.8, 8.6],
    [12.0, 7.2],
  ];
  for (const [x, z] of tables) {
    const tbl = cafeTblGltf.scene.clone();
    tbl.position.set(x, 0, z);
    enableShadows(tbl, shadowsEnabled);
    townGroup.add(tbl);
  }

  // Place stylized Blender oak trees forming lush natural groves
  const treeCoords: Array<[number, number, number]> = [
    [-12, -24, 1.05], [12, -24, 1.1], [-22, -25, 1.2], [22, -25, 1.15],
    [-32, -18, 1.1], [32, -18, 1.2], [-42, -10, 1.25], [-42, 4, 1.05],
    [-41, 16, 1.18], [-29, 24, 1.1], [-16, 27, 1.2], [-7, 29, 1.08],
    [4, 32, 1.25], [16, 29, 1.12], [27, 24, 1.16], [33, 12, 1.05],
    [42, -6, 1.22], [43, 8, 1.14], [10, -37, 1.3], [-10, -37, 1.25],
    [-25, 19, 0.92], [25, -4, 0.88], [16, 20, 0.95], [-10, 18, 0.90],
  ];
  treeCoords.forEach(([x, z, s], i) => {
    const tr = treeGltf.scene.clone();
    tr.position.set(x, 0, z);
    tr.scale.setScalar(s * (0.9 + (i % 3) * 0.1));
    tr.rotation.y = (i * 1.37) % (Math.PI * 2);
    enableShadows(tr, false);
    const disc = createContactShadowDisc(shadowTex, 2.2 * s);
    tr.add(disc);
    townGroup.add(tr);
  });

  // Instanced wildflowers around meadow & park (fast single draw call!)
  const flowerGeo = new THREE.SphereGeometry(0.16, 6, 5);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 90);
  const dummy = new THREE.Object3D();
  const palette = [0xf7d154, 0xf28c8c, 0x9ec5f8, 0xfff7dc, 0xd8a8f2];
  const color = new THREE.Color();
  for (let i = 0; i < 90; i++) {
    const ang = (i * 2.39996) % (Math.PI * 2);
    const rad = 13 + ((i * 7.3) % 28);
    dummy.position.set(Math.cos(ang) * rad, 0.14, Math.sin(ang) * rad);
    dummy.scale.setScalar(0.75 + (i % 4) * 0.18);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    color.setHex(palette[i % palette.length]);
    flowers.setColorAt(i, color);
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  flowers.computeBoundingSphere();
  townGroup.add(flowers);

  // Soft stylized drifting clouds
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.95 });
  for (let i = 0; i < 7; i++) {
    const c = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), cloudMat);
    p2.position.set(2.8, -0.4, 0.4);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), cloudMat);
    p3.position.set(-2.5, -0.5, -0.3);
    c.add(p1, p2, p3);
    c.scale.set(1.2, 0.58, 0.85);
    c.position.set(-45 + i * 16, 26 + (i % 3) * 4, -30 + ((i * 19) % 55));
    townGroup.add(c);
    clouds.push(c);
  }

  // Three-point warm/cool studio lighting rig (calibrated for rich filmic contrast)
  const hemi = new THREE.HemisphereLight(0x8ec5ff, 0x5d4c36, 0.52);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffdfb0, 1.55);
  key.position.set(26, 36, 22);
  if (shadowsEnabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 5;
    key.shadow.camera.far = 110;
    const d = 38;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
  }
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x9cbcff, 0.42);
  rim.position.set(-24, 18, -28);
  scene.add(rim);

  const setTimeOfDay = (tod: TimeOfDay) => {
    if (tod === 'morning') {
      const sky = new THREE.Color(0x8fc3e8);
      scene.background = sky;
      scene.fog = new THREE.Fog(0xbad6e8, 48, 132);
      key.color.setHex(0xffdfa8);
      key.intensity = 1.62;
      key.position.set(28, 34, 24);
      hemi.color.setHex(0x9fd0ff);
      hemi.groundColor.setHex(0x5b4d34);
      hemi.intensity = 0.52;
      rim.color.setHex(0xa8c6ff);
      rim.intensity = 0.36;
      lampLights.forEach((l) => (l.intensity = 0));
      cloudMat.color.setHex(0xfff5e4);
    } else if (tod === 'dusk') {
      const sky = new THREE.Color(0xc97b55);
      scene.background = sky;
      scene.fog = new THREE.Fog(0xc68262, 42, 120);
      key.color.setHex(0xffa762);
      key.intensity = 1.55;
      key.position.set(-34, 16, 16);
      hemi.color.setHex(0xffb98a);
      hemi.groundColor.setHex(0x3a2e42);
      hemi.intensity = 0.48;
      rim.color.setHex(0x7c96d4);
      rim.intensity = 0.6;
      lampLights.forEach((l) => (l.intensity = 4.2));
      cloudMat.color.setHex(0xf4be9a);
    } else {
      const sky = new THREE.Color(0x162036);
      scene.background = sky;
      scene.fog = new THREE.Fog(0x1b273e, 36, 108);
      key.color.setHex(0x9cb8f5);
      key.intensity = 0.95;
      key.position.set(-18, 34, -22);
      hemi.color.setHex(0x415882);
      hemi.groundColor.setHex(0x171824);
      hemi.intensity = 0.45;
      rim.color.setHex(0xffcb7a);
      rim.intensity = 0.42;
      lampLights.forEach((l) => (l.intensity = 9.0));
      cloudMat.color.setHex(0x3f4e6b);
    }
  };

  setTimeOfDay('morning');

  return {
    townGroup,
    lighting: { key, hemi, rim, lampLights, clouds, setTimeOfDay },
  };
}
