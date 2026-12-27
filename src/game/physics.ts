import RAPIER from '@dimforge/rapier3d-compat';
import { RESIDENTIAL_HOUSES, TOWN_BOUNDS, TOWN_LOCATIONS } from '../data/locations';
import { resolveCircleObstacles, type CircleObstacle } from './rules';

export interface CharacterPhysicsState {
  x: number;
  y: number;
  z: number;
  vy: number;
  grounded: boolean;
}

/**
 * Rapier3D physics wrapper providing solid collision resolution for Animal Town
 * buildings, fountain, boundaries, gravity, and jumping.
 */
export class PhysicsWorld {
  private world: RAPIER.World | null = null;
  private playerCollider: RAPIER.Collider | null = null;
  private playerBody: RAPIER.RigidBody | null = null;
  private controller: RAPIER.KinematicCharacterController | null = null;
  private ready = false;
  private pos: CharacterPhysicsState = { x: 0, y: 0, z: 6.2, vy: 0, grounded: true };

  // Fallback AABB list used if Rapier fails to initialize in restricted runtimes
  private fallbackBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  private fountainRadius = 3.6;

  async init(): Promise<void> {
    this.buildFallbackColliders();
    try {
      await RAPIER.init();
      this.world = new RAPIER.World({ x: 0, y: -20, z: 0 });

      // Ground plane slab
      const groundDesc = RAPIER.ColliderDesc.cuboid(80, 0.5, 80).setTranslation(0, -0.5, 0);
      this.world.createCollider(groundDesc);

      // Town central fountain collider
      const fntDesc = RAPIER.ColliderDesc.cylinder(1.5, this.fountainRadius).setTranslation(0, 1.5, 0);
      this.world.createCollider(fntDesc);

      // Building colliders (rotated to match Three.js placement)
      for (const loc of TOWN_LOCATIONS) {
        if (loc.buildingPos && loc.colliderSize) {
          const rotY = loc.buildingRotY ?? 0;
          const half = Math.sin(rotY / 2);
          const qy = half;
          const qw = Math.cos(rotY / 2);
          const bodyDesc = RAPIER.RigidBodyDesc.fixed()
            .setTranslation(loc.buildingPos.x, loc.colliderSize.y * 0.5, loc.buildingPos.z)
            .setRotation({ x: 0, y: qy, z: 0, w: qw });
          const body = this.world.createRigidBody(bodyDesc);
          const colDesc = RAPIER.ColliderDesc.cuboid(
            loc.colliderSize.x * 0.5,
            loc.colliderSize.y * 0.5,
            loc.colliderSize.z * 0.5,
          );
          this.world.createCollider(colDesc, body);
        }
      }
      for (const h of RESIDENTIAL_HOUSES) {
        const qy = Math.sin(h.rotY / 2);
        const qw = Math.cos(h.rotY / 2);
        const bodyDesc = RAPIER.RigidBodyDesc.fixed()
          .setTranslation(h.pos.x, h.colliderSize.y * 0.5, h.pos.z)
          .setRotation({ x: 0, y: qy, z: 0, w: qw });
        const body = this.world.createRigidBody(bodyDesc);
        const colDesc = RAPIER.ColliderDesc.cuboid(
          h.colliderSize.x * 0.5,
          h.colliderSize.y * 0.5,
          h.colliderSize.z * 0.5,
        );
        this.world.createCollider(colDesc, body);
      }

      // Outer town boundary walls
      const walls = [
        { x: 0, z: TOWN_BOUNDS.minZ - 1, hx: 60, hz: 1 },
        { x: 0, z: TOWN_BOUNDS.maxZ + 1, hx: 60, hz: 1 },
        { x: TOWN_BOUNDS.minX - 1, z: 0, hx: 1, hz: 60 },
        { x: TOWN_BOUNDS.maxX + 1, z: 0, hx: 1, hz: 60 },
      ];
      for (const w of walls) {
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(w.hx, 4, w.hz).setTranslation(w.x, 4, w.z));
      }

      // Player kinematic capsule
      const pBodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.85, 6.2);
      this.playerBody = this.world.createRigidBody(pBodyDesc);
      this.playerCollider = this.world.createCollider(
        RAPIER.ColliderDesc.capsule(0.42, 0.43),
        this.playerBody,
      );
      this.controller = this.world.createCharacterController(0.06);
      this.controller.enableAutostep(0.35, 0.25, true);
      this.controller.enableSnapToGround(0.2);

      this.ready = true;
    } catch (err) {
      console.warn('Rapier init fallback active:', err);
      this.ready = false;
    }
  }

  private buildFallbackColliders() {
    this.fallbackBoxes = [];
    for (const loc of TOWN_LOCATIONS) {
      if (loc.buildingPos && loc.colliderSize) {
        const hw = loc.colliderSize.x * 0.52;
        const hd = loc.colliderSize.z * 0.52;
        this.fallbackBoxes.push({
          minX: loc.buildingPos.x - hw,
          maxX: loc.buildingPos.x + hw,
          minZ: loc.buildingPos.z - hd,
          maxZ: loc.buildingPos.z + hd,
        });
      }
    }
    for (const h of RESIDENTIAL_HOUSES) {
      const hw = h.colliderSize.x * 0.52;
      const hd = h.colliderSize.z * 0.52;
      this.fallbackBoxes.push({
        minX: h.pos.x - hw,
        maxX: h.pos.x + hw,
        minZ: h.pos.z - hd,
        maxZ: h.pos.z + hd,
      });
    }
  }

  teleport(x: number, y: number, z: number) {
    this.pos = { x, y, z, vy: 0, grounded: y <= 0.02 };
    if (this.ready && this.playerBody) {
      this.playerBody.setNextKinematicTranslation({ x, y: y + 0.85, z });
      this.world?.step();
    }
  }

  step(
    dx: number,
    dz: number,
    vy: number,
    dt: number,
    dynamicObstacles: CircleObstacle[] = [],
  ): CharacterPhysicsState {
    const pr = 0.52;

    if (this.ready && this.world && this.playerBody && this.playerCollider && this.controller) {
      const desired = { x: dx, y: vy * dt, z: dz };
      this.controller.computeColliderMovement(this.playerCollider, desired);
      const corrected = this.controller.computedMovement();
      const cur = this.playerBody.translation();
      let nx = cur.x + corrected.x;
      const ny = Math.max(0.85, cur.y + corrected.y);
      let nz = cur.z + corrected.z;

      if (dynamicObstacles.length > 0) {
        const pushed = resolveCircleObstacles(nx, nz, pr, dynamicObstacles);
        nx = pushed.x;
        nz = pushed.z;
        // Keep clear of central fountain & world bounds after pushout
        const fDist = Math.hypot(nx, nz);
        if (fDist < this.fountainRadius + pr && fDist > 0.001) {
          const push = (this.fountainRadius + pr) / fDist;
          nx *= push;
          nz *= push;
        }
      }

      nx = Math.max(TOWN_BOUNDS.minX, Math.min(TOWN_BOUNDS.maxX, nx));
      nz = Math.max(TOWN_BOUNDS.minZ, Math.min(TOWN_BOUNDS.maxZ, nz));

      this.playerBody.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
      this.world.step();

      const feetY = ny - 0.85;
      const grounded = feetY <= 0.04 || this.controller.computedGrounded();
      this.pos = {
        x: nx,
        y: Math.max(0, feetY),
        z: nz,
        vy: grounded && vy < 0 ? 0 : vy,
        grounded,
      };
      return this.pos;
    }

    // Fallback circle/AABB slide
    let nx = Math.max(TOWN_BOUNDS.minX, Math.min(TOWN_BOUNDS.maxX, this.pos.x + dx));
    let nz = Math.max(TOWN_BOUNDS.minZ, Math.min(TOWN_BOUNDS.maxZ, this.pos.z + dz));

    if (dynamicObstacles.length > 0) {
      const pushed = resolveCircleObstacles(nx, nz, pr, dynamicObstacles);
      nx = Math.max(TOWN_BOUNDS.minX, Math.min(TOWN_BOUNDS.maxX, pushed.x));
      nz = Math.max(TOWN_BOUNDS.minZ, Math.min(TOWN_BOUNDS.maxZ, pushed.z));
    }

    // Fountain pushout
    const dist = Math.hypot(nx, nz);
    if (dist < this.fountainRadius + pr && dist > 0.001) {
      const push = (this.fountainRadius + pr) / dist;
      nx *= push;
      nz *= push;
    }

    for (const b of this.fallbackBoxes) {
      if (nx > b.minX - pr && nx < b.maxX + pr && nz > b.minZ - pr && nz < b.maxZ + pr) {
        const dl = Math.abs(nx - (b.minX - pr));
        const dr = Math.abs(b.maxX + pr - nx);
        const dtz = Math.abs(nz - (b.minZ - pr));
        const db = Math.abs(b.maxZ + pr - nz);
        const m = Math.min(dl, dr, dtz, db);
        if (m === dl) nx = b.minX - pr;
        else if (m === dr) nx = b.maxX + pr;
        else if (m === dtz) nz = b.minZ - pr;
        else nz = b.maxZ + pr;
      }
    }

    let ny = this.pos.y + vy * dt;
    let grounded = false;
    if (ny <= 0) {
      ny = 0;
      grounded = true;
    }
    this.pos = { x: nx, y: ny, z: nz, vy: grounded && vy < 0 ? 0 : vy, grounded };
    return this.pos;
  }

  dispose() {
    this.world?.free();
    this.world = null;
    this.ready = false;
  }
}
