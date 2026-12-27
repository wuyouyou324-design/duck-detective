import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SEASON_1_CASES } from '../data/cases';
import { TOWN_LOCATIONS } from '../data/locations';
import { NPCS } from '../data/npcs';
import { audioManager } from '../audio/audioManager';
import { AssetManager, createContactShadowDisc } from './assets';
import { PhysicsWorld } from './physics';
import { distanceXZ, findNearestLocation, type CircleObstacle } from './rules';
import { buildAnimalTown, type LightingRig } from './world';
import type { CaseDefinition, NpcDefinition, QualityPreset, Vec3 } from '../types/game';

interface ActiveNpc {
  def: NpcDefinition;
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  idleAction: THREE.AnimationAction | null;
  walkAction: THREE.AnimationAction | null;
  waypointIdx: number;
  waitTimer: number;
  pos: THREE.Vector3;
  yaw: number;
  marker: THREE.Mesh;
}

interface ActiveClue {
  id: string;
  group: THREE.Group;
  beacon: THREE.Mesh;
  pos: Vec3;
  labelKey: string;
}

export interface EngineCallbacks {
  getPhase: () => string;
  getModal: () => string;
  getCurrentCase: () => CaseDefinition;
  getCollectedClues: () => string[];
  getQuality: () => QualityPreset;
  getSensitivity: () => number;
  getInvertY: () => boolean;
  onLocationChange: (locId: string) => void;
  onNearbyPrompt: (prompt: { kind: 'npc' | 'clue'; id: string; labelKey: string } | null) => void;
  onInteractClue: (clueId: string) => void;
  onInteractNpc: (npcId: string) => void;
  onPlayerTransform: (pos: Vec3, yaw: number) => void;
  onTickElapsed: (dt: number) => void;
  onReady: () => void;
}

// Reusable scratch math objects (zero GC in loop)
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vMove = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _npcDir = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class DuckDetectiveEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private assets = new AssetManager();
  private physics = new PhysicsWorld();
  private lighting: LightingRig | null = null;
  private duckGroup: THREE.Group | null = null;
  private duckMixer: THREE.AnimationMixer | null = null;
  private duckActions: Record<string, THREE.AnimationAction> = {};
  private currentDuckAnim = 'Idle';
  private specialAnimTimer = 0;

  private activeNpcs: ActiveNpc[] = [];
  private activeClues: ActiveClue[] = [];
  private clueCrateTemplate: THREE.Object3D | null = null;
  private shadowTex: THREE.CanvasTexture;

  private playerYaw = Math.PI;
  private playerVy = 0;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private stepDist = 0;
  private squashX = 1;
  private squashY = 1;

  // Third-person camera orbit angles
  private camYaw = 0;
  private camPitch = 0.34;
  private camDist = 9.2;
  private dragging = false;
  private dragPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private titleTime = 0;

  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchRun = false;
  private interactQueued = false;
  private jumpQueued = false;
  private disposed = false;
  private frameId = 0;
  private lastFrameMs = 0;
  private currentCaseId = '';
  private lastLocId = '';
  private lastPromptKey = '';
  private transformSyncTimer = 0;
  private elapsedSyncTimer = 0;

  private dustPool: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }> = [];
  private dustCursor = 0;
  private npcObstacles: CircleObstacle[] = [];

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, cb: EngineCallbacks) {
    this.container = container;
    this.cb = cb;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && cb.getQuality() !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fc3e8);

    // Mandatory studio environment map (calibrated softly so matte stylized PBR stays vibrant)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as unknown as { environmentIntensity: number }).environmentIntensity = 0.35;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / Math.max(1, h), 0.2, 240);
    this.camera.position.set(0, 7, 16);

    this.shadowTex = this.assets.createContactShadowTexture();

    // Pre-allocated dust/sparkle particle pool (zero GC!)
    const pGeo = new THREE.SphereGeometry(0.11, 6, 5);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf9e5a7, transparent: true, opacity: 0.7 });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.dustPool.push({ mesh, vel: new THREE.Vector3(), life: 0 });
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    void this.boot();
  }

  private async boot() {
    await this.physics.init();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const shadows = !this.isSoftwareGl && this.cb.getQuality() === 'high';
    const { lighting } = await buildAnimalTown(this.scene, this.assets, maxAniso, shadows);
    this.lighting = lighting;

    // Load Duck Detective (with 6 Blender Actions!)
    const [duckGltf, clueGltf, ...npcGltfs] = await Promise.all([
      this.assets.loadGLB('duck_detective.glb'),
      this.assets.loadGLB('prop_clue_crate.glb'),
      ...NPCS.map((n) => this.assets.loadGLB(n.model)),
    ]);

    if (this.disposed) return;

    this.clueCrateTemplate = clueGltf.scene;

    const charMats = new WeakSet<THREE.Material>();
    const duck = duckGltf.scene;
    duck.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = !this.isSoftwareGl;
        c.receiveShadow = true;
        const sm = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (sm?.isMeshStandardMaterial && !charMats.has(sm)) {
          charMats.add(sm);
          sm.envMapIntensity = sm.metalness > 0.4 ? 0.80 : 0.28;
          if (sm.name?.includes('DuckYellow')) {
            sm.color.setHex(0xffcc24);
            sm.roughness = 0.34;
          } else if (sm.name?.includes('DuckOrange')) {
            sm.color.setHex(0xf26f16);
          } else if (sm.metalness < 0.4) {
            sm.color.multiplyScalar(0.94);
          }
          sm.needsUpdate = true;
        }
      }
    });
    duck.add(createContactShadowDisc(this.shadowTex, 0.72));
    duck.position.set(0, 0, 6.2);
    duck.rotation.y = this.playerYaw;
    this.scene.add(duck);
    this.duckGroup = duck;

    // Wire all 6 Blender-exported animations
    this.duckMixer = new THREE.AnimationMixer(duck);
    for (const clip of duckGltf.animations) {
      const action = this.duckMixer.clipAction(clip);
      if (clip.name === 'Investigate' || clip.name === 'Discovery' || clip.name === 'Turn') {
        action.loop = THREE.LoopOnce;
        action.clampWhenFinished = false;
      }
      this.duckActions[clip.name] = action;
    }
    if (this.duckActions.Idle) {
      this.duckActions.Idle.play();
      this.currentDuckAnim = 'Idle';
    }

    // Spawn all 8 distinct Blender animal NPCs
    const markerGeo = new THREE.OctahedronGeometry(0.18, 0);
    NPCS.forEach((def, idx) => {
      const gltf = npcGltfs[idx];
      const grp = gltf.scene;
      grp.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = !this.isSoftwareGl;
          c.receiveShadow = true;
          const sm = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (sm?.isMeshStandardMaterial && !charMats.has(sm)) {
            charMats.add(sm);
            sm.envMapIntensity = sm.metalness > 0.4 ? 0.80 : 0.28;
            if (sm.metalness < 0.4) {
              sm.color.multiplyScalar(0.94);
            }
            sm.needsUpdate = true;
          }
        }
      });
      grp.add(createContactShadowDisc(this.shadowTex, 0.76));
      const p0 = def.patrolPoints[0];
      grp.position.set(p0.x, 0, p0.z);

      const markerMat = new THREE.MeshBasicMaterial({ color: 0xf7c948 });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.y = 2.35;
      grp.add(marker);

      this.scene.add(grp);

      const mixer = new THREE.AnimationMixer(grp);
      const idleClip = THREE.AnimationClip.findByName(gltf.animations, 'Idle');
      const walkClip = THREE.AnimationClip.findByName(gltf.animations, 'Walk');
      const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
      const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
      idleAction?.play();

      this.activeNpcs.push({
        def,
        group: grp,
        mixer,
        idleAction,
        walkAction,
        waypointIdx: 1 % def.patrolPoints.length,
        waitTimer: 0.6 + (idx % 3) * 0.8,
        pos: new THREE.Vector3(p0.x, 0, p0.z),
        yaw: 0,
        marker,
      });
    });

    this.syncCaseWorld(this.cb.getCurrentCase());

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.cb.onReady();
    this.lastFrameMs = performance.now();
    this.tick();
  }

  public applyQuality(quality: QualityPreset) {
    if (this.isSoftwareGl) return;
    const dpr = quality === 'low' ? 1 : quality === 'medium' ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = quality !== 'low';
  }

  public teleportPlayer(pos: Vec3, yaw: number) {
    this.physics.teleport(pos.x, pos.y, pos.z);
    this.playerYaw = yaw;
    this.playerVy = 0;
    if (this.duckGroup) {
      this.duckGroup.position.set(pos.x, pos.y, pos.z);
      this.duckGroup.rotation.y = yaw;
    }
  }

  public setTouchMove(x: number, z: number) {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
  }

  public setTouchRun(running: boolean) {
    this.touchRun = running;
  }

  public triggerJump() {
    this.jumpQueued = true;
  }

  public triggerInteract() {
    this.interactQueued = true;
  }

  public triggerDuckAction(name: 'Investigate' | 'Discovery') {
    if (!this.duckActions[name]) return;
    this.playDuckAnim(name, true);
    this.specialAnimTimer = name === 'Investigate' ? 1.15 : 0.95;
    this.spawnBurst(this.duckGroup?.position ?? new THREE.Vector3(), name === 'Discovery' ? 12 : 6, 0xffdd57);
  }

  public syncCaseWorld(caseDef: CaseDefinition) {
    this.currentCaseId = caseDef.id;
    this.lighting?.setTimeOfDay(caseDef.timeOfDay);

    // Toggle NPC visibility per case
    const hidden = new Set(caseDef.hiddenNpcs ?? []);
    for (const npc of this.activeNpcs) {
      npc.group.visible = !hidden.has(npc.def.id);
    }

    // Clear old clue crates
    for (const c of this.activeClues) {
      this.scene.remove(c.group);
    }
    this.activeClues = [];

    // Spawn physical clue crates for this case
    if (!this.clueCrateTemplate) return;
    const collected = new Set(this.cb.getCollectedClues());
    const ringGeo = new THREE.TorusGeometry(0.62, 0.045, 8, 24);
    for (const clue of caseDef.clues) {
      if (clue.fromNpcId) continue; // Obtained through NPC dialogue
      const grp = new THREE.Group();
      const crate = this.clueCrateTemplate.clone();
      grp.add(crate);

      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xffd152,
        transparent: true,
        opacity: 0.78,
      });
      const beacon = new THREE.Mesh(ringGeo, beaconMat);
      beacon.rotation.x = Math.PI / 2;
      beacon.position.y = 0.08;
      grp.add(beacon);

      grp.position.set(clue.position.x, clue.position.y, clue.position.z);
      grp.visible = !collected.has(clue.id);
      this.scene.add(grp);

      this.activeClues.push({
        id: clue.id,
        group: grp,
        beacon,
        pos: clue.position,
        labelKey: clue.nameKey,
      });
    }
  }

  private playDuckAnim(name: string, force = false) {
    if (!force && this.currentDuckAnim === name) return;
    const next = this.duckActions[name];
    if (!next) return;
    const prev = this.duckActions[this.currentDuckAnim];
    if (prev && prev !== next) {
      prev.fadeOut(0.16);
    }
    next.reset().fadeIn(0.16).play();
    this.currentDuckAnim = name;
  }

  private spawnBurst(origin: Vec3, count: number, hexColor: number) {
    for (let i = 0; i < count; i++) {
      const p = this.dustPool[this.dustCursor % this.dustPool.length];
      this.dustCursor++;
      p.mesh.visible = true;
      p.mesh.position.set(origin.x, origin.y + 0.35, origin.z);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(hexColor);
      p.vel.set(
        (Math.random() - 0.5) * 3.4,
        1.4 + Math.random() * 2.2,
        (Math.random() - 0.5) * 3.4,
      );
      p.life = 0.45 + Math.random() * 0.25;
    }
  }

  private handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      if (this.cb.getPhase() === 'playing' && this.cb.getModal() === 'none') {
        e.preventDefault();
      }
    }
    if (code === 'Space' && !this.keys.has(code)) {
      this.jumpQueued = true;
    }
    if (code === 'KeyE' && !this.keys.has(code)) {
      this.interactQueued = true;
    }
    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.target !== this.renderer.domElement || this.dragPointerId !== null) return;
    this.dragging = true;
    this.dragPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (
      !this.dragging ||
      e.pointerId !== this.dragPointerId ||
      this.cb.getPhase() !== 'playing' ||
      this.cb.getModal() !== 'none'
    ) {
      return;
    }
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const sens = this.cb.getSensitivity() * 0.0065;
    const inv = this.cb.getInvertY() ? -1 : 1;
    this.camYaw -= dx * sens;
    this.camPitch = Math.max(0.14, Math.min(0.95, this.camPitch + dy * sens * inv));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.dragPointerId) {
      this.dragging = false;
      this.dragPointerId = null;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.cb.getPhase() !== 'playing' || this.cb.getModal() !== 'none') return;
    this.camDist = Math.max(5.2, Math.min(16, this.camDist + e.deltaY * 0.006));
  };

  private onWindowBlur = () => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchRun = false;
    this.dragging = false;
    this.dragPointerId = null;
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastFrameMs) / 1000, 0.05);
    this.lastFrameMs = now;

    const phase = this.cb.getPhase();
    const modal = this.cb.getModal();
    const caseDef = this.cb.getCurrentCase();
    if (caseDef.id !== this.currentCaseId) {
      this.syncCaseWorld(caseDef);
    }

    // Animate drifting clouds always
    if (this.lighting) {
      for (const c of this.lighting.clouds) {
        c.position.x += dt * 0.45;
        if (c.position.x > 65) c.position.x = -65;
      }
    }

    // Update collected clue crate visibility & beacon spin
    const collectedSet = new Set(this.cb.getCollectedClues());
    for (const c of this.activeClues) {
      const visible = !collectedSet.has(c.id);
      c.group.visible = visible;
      if (visible) {
        c.beacon.rotation.z += dt * 1.4;
        const pulse = 1 + Math.sin(now * 0.004) * 0.14;
        c.beacon.scale.set(pulse, pulse, 1);
      }
    }

    // Update living NPCs (patrolling & gently facing player when nearby)
    const pPos = this.duckGroup?.position ?? _camTarget;
    for (const npc of this.activeNpcs) {
      if (!npc.group.visible) continue;
      npc.mixer.update(dt);
      npc.marker.rotation.y += dt * 1.8;
      npc.marker.position.y = 2.35 + Math.sin(now * 0.003 + npc.waypointIdx) * 0.12;

      const distToPlayer = Math.hypot(pPos.x - npc.pos.x, pPos.z - npc.pos.z);
      if (phase === 'playing' && distToPlayer < 4.0) {
        // Turn politely to face Detective Duck!
        const targetYaw = Math.atan2(pPos.x - npc.pos.x, pPos.z - npc.pos.z);
        npc.yaw = dampAngle(npc.yaw, targetYaw, 6, dt);
        npc.group.rotation.y = npc.yaw;
        if (npc.walkAction && npc.walkAction.isRunning()) {
          npc.walkAction.fadeOut(0.2);
          npc.idleAction?.reset().fadeIn(0.2).play();
        }
      } else if (npc.waitTimer > 0) {
        npc.waitTimer -= dt;
        if (npc.walkAction && npc.walkAction.isRunning()) {
          npc.walkAction.fadeOut(0.2);
          npc.idleAction?.reset().fadeIn(0.2).play();
        }
      } else {
        const wp = npc.def.patrolPoints[npc.waypointIdx];
        _npcDir.set(wp.x - npc.pos.x, 0, wp.z - npc.pos.z);
        const d = _npcDir.length();
        if (d < 0.35) {
          npc.waypointIdx = (npc.waypointIdx + 1) % npc.def.patrolPoints.length;
          npc.waitTimer = 1.6 + Math.random() * 1.8;
        } else {
          _npcDir.divideScalar(d);
          npc.pos.x += _npcDir.x * npc.def.speed * dt;
          npc.pos.z += _npcDir.z * npc.def.speed * dt;
          npc.group.position.set(npc.pos.x, 0, npc.pos.z);
          const ty = Math.atan2(_npcDir.x, _npcDir.z);
          npc.yaw = dampAngle(npc.yaw, ty, 5, dt);
          npc.group.rotation.y = npc.yaw;
          if (npc.idleAction && npc.walkAction && !npc.walkAction.isRunning()) {
            npc.idleAction.fadeOut(0.2);
            npc.walkAction.reset().fadeIn(0.2).play();
          }
        }
      }
    }

    // Update dust/sparkle particle pool
    for (const p of this.dustPool) {
      if (p.life > 0) {
        p.life -= dt;
        p.vel.y -= 5.0 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.scale.setScalar(Math.max(0.01, p.life * 1.6));
        if (p.life <= 0) p.mesh.visible = false;
      }
    }

    if (this.duckGroup && this.duckMixer) {
      this.duckMixer.update(dt);

      if (phase === 'title') {
        // Live World Camera Tour / Showcase over Animal Town square & Duck Detective!
        this.titleTime += dt;
        const ang = Math.sin(this.titleTime * 0.22) * 0.65 + 0.35;
        this.camera.position.set(
          Math.sin(ang) * 14.5 + 3.0,
          6.8 + Math.sin(this.titleTime * 0.35) * 0.8,
          Math.cos(ang) * 14.5 + 2.0,
        );
        this.camera.lookAt(-2.0, 2.2, 2.0);
        this.playDuckAnim('Idle');
      } else if (phase === 'playing' && modal === 'none') {
        this.updatePlayerGameplay(dt, collectedSet);
      } else {
        // Keep camera gently framing player while modal is open
        this.updateCamera(dt);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updatePlayerGameplay(dt: number, collectedSet: Set<string>) {
    if (!this.duckGroup) return;

    this.elapsedSyncTimer += dt;
    if (this.elapsedSyncTimer >= 1.0) {
      this.cb.onTickElapsed(this.elapsedSyncTimer);
      this.elapsedSyncTimer = 0;
    }

    let inX = this.touchMoveX;
    let inZ = this.touchMoveZ;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;

    const inputLen = Math.hypot(inX, inZ);
    if (inputLen > 1) {
      inX /= inputLen;
      inZ /= inputLen;
    }

    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchRun;
    const moveSpeed = (running ? 9.4 : 5.8) * Math.min(1, inputLen);

    // Movement vector relative to camera yaw
    _vForward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    _vRight.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
    _vMove.set(0, 0, 0);
    _vMove.addScaledVector(_vForward, inZ);
    _vMove.addScaledVector(_vRight, inX);
    const moving = _vMove.lengthSq() > 0.0025;
    if (moving) _vMove.normalize();

    // Coyote time & Jump buffer
    if (this.jumpQueued) {
      this.jumpBuffer = 0.12;
      this.jumpQueued = false;
    } else if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
    }

    const wasGrounded = this.coyoteTimer > 0.01;
    if (this.jumpBuffer > 0 && this.coyoteTimer > 0) {
      this.playerVy = 8.4;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.squashX = 0.85;
      this.squashY = 1.22;
      audioManager.playJump();
      this.spawnBurst(this.duckGroup.position, 4, 0xefe2c0);
    }

    this.npcObstacles.length = 0;
    for (const npc of this.activeNpcs) {
      if (!npc.group.visible) continue;
      this.npcObstacles.push({ x: npc.pos.x, z: npc.pos.z, radius: 0.62 });
    }

    this.playerVy -= 21 * dt;
    const state = this.physics.step(
      _vMove.x * moveSpeed * dt,
      _vMove.z * moveSpeed * dt,
      this.playerVy,
      dt,
      this.npcObstacles,
    );
    this.playerVy = state.vy;
    if (state.grounded) {
      if (!wasGrounded && this.coyoteTimer <= 0) {
        this.squashX = 1.2;
        this.squashY = 0.82;
        audioManager.playLand();
      }
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    this.duckGroup.position.set(state.x, state.y, state.z);

    // Squash & stretch recovery
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 12, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 12, dt);
    this.duckGroup.scale.set(this.squashX, this.squashY, this.squashX);

    if (moving) {
      const targetYaw = Math.atan2(_vMove.x, _vMove.z);
      this.playerYaw = dampAngle(this.playerYaw, targetYaw, 11, dt);
      this.duckGroup.rotation.y = this.playerYaw;
      if (state.grounded) {
        this.stepDist += moveSpeed * dt;
        if (this.stepDist > (running ? 2.1 : 1.7)) {
          this.stepDist = 0;
          audioManager.playFootstep(running);
          this.spawnBurst(this.duckGroup.position, 2, 0xe8d9b8);
        }
      }
    }

    // Drive Blender animations smoothly!
    if (this.specialAnimTimer > 0) {
      this.specialAnimTimer -= dt;
    } else if (moving) {
      this.playDuckAnim(running ? 'Run' : 'Walk');
    } else {
      this.playDuckAnim('Idle');
    }

    this.updateCamera(dt);

    // Sync player transform & location periodically to store (not at 60Hz!)
    this.transformSyncTimer += dt;
    if (this.transformSyncTimer >= 0.25) {
      this.transformSyncTimer = 0;
      const p = { x: state.x, y: state.y, z: state.z };
      this.cb.onPlayerTransform(p, this.playerYaw);
      const nearest = findNearestLocation(p, TOWN_LOCATIONS);
      if (nearest.id !== this.lastLocId) {
        this.lastLocId = nearest.id;
        this.cb.onLocationChange(nearest.id);
      }
    }

    // Detect closest interactable clue or NPC
    let best: { kind: 'npc' | 'clue'; id: string; labelKey: string; dist: number } | null = null;
    for (const clue of this.activeClues) {
      if (collectedSet.has(clue.id)) continue;
      const d = distanceXZ(state, clue.pos);
      if (d < 3.0 && (!best || d < best.dist)) {
        best = { kind: 'clue', id: clue.id, labelKey: clue.labelKey, dist: d };
      }
    }
    for (const npc of this.activeNpcs) {
      if (!npc.group.visible) continue;
      const d = distanceXZ(state, { x: npc.pos.x, y: 0, z: npc.pos.z });
      if (d < 3.3 && (!best || d < best.dist)) {
        best = { kind: 'npc', id: npc.def.id, labelKey: npc.def.nameKey, dist: d };
      }
    }

    const promptKey = best ? `${best.kind}:${best.id}` : '';
    if (promptKey !== this.lastPromptKey) {
      this.lastPromptKey = promptKey;
      this.cb.onNearbyPrompt(best ? { kind: best.kind, id: best.id, labelKey: best.labelKey } : null);
    }

    if (this.interactQueued) {
      this.interactQueued = false;
      if (best?.kind === 'clue') {
        this.triggerDuckAction('Discovery');
        this.cb.onInteractClue(best.id);
      } else if (best?.kind === 'npc') {
        this.triggerDuckAction('Investigate');
        audioManager.playQuack();
        this.cb.onInteractNpc(best.id);
      }
    }
  }

  private updateCamera(dt: number) {
    if (!this.duckGroup) return;
    const p = this.duckGroup.position;
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist + 1.8;
    _camDesired.set(
      p.x + Math.sin(this.camYaw) * horiz,
      Math.max(1.2, p.y + vert),
      p.z + Math.cos(this.camYaw) * horiz,
    );
    _camTarget.set(p.x, p.y + 1.35, p.z);
    const k = 1 - Math.exp(-9 * dt);
    this.camera.position.lerp(_camDesired, k);
    this.camera.lookAt(_camTarget);
  }

  public dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.physics.dispose();
    this.assets.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function dampAngle(a: number, b: number, lambda: number, dt: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * (1 - Math.exp(-lambda * dt));
}

export function getCaseById(caseId: string): CaseDefinition {
  return SEASON_1_CASES.find((c) => c.id === caseId) ?? SEASON_1_CASES[0];
}
