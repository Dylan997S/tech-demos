import * as THREE from "three"
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"
import type { AmmoModule } from "./loadAmmo"
import type { LabParams, SceneId } from "./types"

type Ammo = AmmoModule

type SoftKind = "volume" | "cloth" | "rope"

type SoftRecord = {
  kind: SoftKind
  mesh: THREE.Object3D
  body: AmmoInstance
  association?: number[][]
  pinned?: Set<number>
}

type RigidRecord = {
  mesh: THREE.Object3D
  body: AmmoInstance
  dynamic: boolean
}

type AmmoInstance = any

type GrabState = {
  soft: SoftRecord
  nodeIndex: number
  pointerId: number
}

const MARGIN = 0.05
const JELLY_COLORS = [0xff6b8a, 0x5ee0c0, 0xffc857, 0x7aa2ff, 0xd48cff]

export class SoftBodyLab {
  private readonly ammo: Ammo
  private readonly canvas: HTMLCanvasElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly camera: THREE.PerspectiveCamera
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointer = new THREE.Vector2()
  private readonly timer = new THREE.Timer()
  private readonly tmpDir = new THREE.Vector3()
  private readonly tmpHit = new THREE.Vector3()
  private readonly orbitTarget = new THREE.Vector3(0, 2, 0)
  private spherical = new THREE.Spherical(14, 1.05, 0.55)

  private world: AmmoInstance | null = null
  private helpers: AmmoInstance | null = null
  private transformAux: AmmoInstance | null = null
  private gravityVec: AmmoInstance | null = null
  private windVec: AmmoInstance | null = null
  private forceVec: AmmoInstance | null = null

  private softBodies: SoftRecord[] = []
  private rigidBodies: RigidRecord[] = []
  private ownedAmmo: AmmoInstance[] = []
  private jellyCount = 0

  private sceneId: SceneId = "jelly"
  private params: LabParams
  private paused = false
  private running = false
  private fps = 60
  private fpsFrames = 0
  private fpsTime = 0
  private elapsed = 0

  private grab: GrabState | null = null
  private orbiting = false
  private lastPointer = { x: 0, y: 0 }
  private pointerDownAt = { x: 0, y: 0, t: 0 }
  private pointerHitSoft = false

  onFps?: (fps: number) => void

  constructor(canvas: HTMLCanvasElement, ammo: Ammo, params: LabParams) {
    this.canvas = canvas
    this.ammo = ammo
    this.params = { ...params }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x12141a)
    this.scene.fog = new THREE.Fog(0x12141a, 22, 48)

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120)
    this.applyCamera()

    const hemi = new THREE.HemisphereLight(0xdde7ff, 0x2a241c, 1.05)
    this.scene.add(hemi)
    const key = new THREE.DirectionalLight(0xfff4e5, 2.4)
    key.position.set(-8, 14, 7)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.near = 1
    key.shadow.camera.far = 40
    key.shadow.camera.left = -16
    key.shadow.camera.right = 16
    key.shadow.camera.top = 16
    key.shadow.camera.bottom = -16
    this.scene.add(key)
    const fill = new THREE.DirectionalLight(0x9bb7ff, 0.55)
    fill.position.set(8, 4, -6)
    this.scene.add(fill)

    this.bindInput()
    this.resize()
    this.buildWorld()
    this.loadScene(this.sceneId)
  }

  start() {
    if (this.running) return
    this.running = true
    this.timer.connect(document)
    this.renderer.setAnimationLoop(() => this.tick())
  }

  dispose() {
    this.running = false
    this.renderer.setAnimationLoop(null)
    this.timer.dispose()
    this.unbindInput()
    this.clearSceneObjects()
    this.destroyWorld()
    this.renderer.dispose()
  }

  resize() {
    const parent = this.canvas.parentElement
    const width = parent?.clientWidth || this.canvas.clientWidth || 1
    const height = parent?.clientHeight || this.canvas.clientHeight || 1
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height, false)
  }

  setParams(params: LabParams) {
    this.params = { ...params }
    this.applyWorldParams()
    this.applySoftParams()
  }

  setPaused(paused: boolean) {
    this.paused = paused
  }

  setScene(sceneId: SceneId) {
    if (sceneId === this.sceneId && this.softBodies.length > 0) return
    this.sceneId = sceneId
    this.safeLoad(sceneId)
  }

  resetScene() {
    this.safeLoad(this.sceneId)
  }

  private safeLoad(sceneId: SceneId) {
    try {
      this.loadScene(sceneId)
    } catch (error) {
      console.error("Soft-body scene failed", error)
    }
  }

  spawnJelly() {
    if (!this.world) return
    const kind = this.jellyCount % 2 === 0 ? "cube" : "sphere"
    const x = (Math.random() - 0.5) * 4.5
    const z = (Math.random() - 0.5) * 3.2
    const y = 5.4 + Math.random() * 1.4
    this.createJelly(kind, new THREE.Vector3(x, y, z), JELLY_COLORS[this.jellyCount % JELLY_COLORS.length])
    this.jellyCount += 1
  }

  private tick() {
    try {
      this.stepFrame()
    } catch (error) {
      console.error("Soft-body lab frame failed", error)
      this.renderer.setAnimationLoop(null)
    }
  }

  private stepFrame() {
    this.timer.update()
    const dt = Math.min(this.timer.getDelta(), 0.033)
    this.elapsed += dt
    this.fpsFrames += 1
    this.fpsTime += dt
    if (this.fpsTime >= 0.4) {
      this.fps = Math.round(this.fpsFrames / this.fpsTime)
      this.fpsFrames = 0
      this.fpsTime = 0
      this.onFps?.(this.fps)
    }

    if (!this.paused) {
      this.applyWind()
      this.applyGrabForce()
      const world = this.world as { stepSimulation: (dt: number, maxSub: number, fixed: number) => void }
      world.stepSimulation(dt, 8, 1 / 120)
      this.syncSoftBodies()
      this.syncRigidBodies()
    }

    this.renderer.render(this.scene, this.camera)
  }

  private buildWorld() {
    const Ammo = this.ammo
    const collisionConfiguration = new Ammo.btSoftBodyRigidBodyCollisionConfiguration()
    const dispatcher = new Ammo.btCollisionDispatcher(collisionConfiguration)
    const broadphase = new Ammo.btDbvtBroadphase()
    const solver = new Ammo.btSequentialImpulseConstraintSolver()
    const softBodySolver = new Ammo.btDefaultSoftBodySolver()
    this.world = new Ammo.btSoftRigidDynamicsWorld(
      dispatcher,
      broadphase,
      solver,
      collisionConfiguration,
      softBodySolver,
    )
    this.helpers = new Ammo.btSoftBodyHelpers()
    this.transformAux = new Ammo.btTransform()
    this.gravityVec = new Ammo.btVector3(0, -this.params.gravity, 0)
    this.windVec = new Ammo.btVector3(0, 0, 0)
    this.forceVec = new Ammo.btVector3(0, 0, 0)
    this.ownedAmmo.push(
      collisionConfiguration,
      dispatcher,
      broadphase,
      solver,
      softBodySolver,
      this.world,
      this.helpers,
      this.transformAux,
      this.gravityVec,
      this.windVec,
      this.forceVec,
    )
    this.applyWorldParams()
  }

  private destroyWorld() {
    // Destroy dependents before the world configuration they point at.
    for (const obj of [...this.ownedAmmo].reverse()) {
      try {
        this.ammo.destroy(obj)
      } catch {
        // Ammo may already have released helper wrappers.
      }
    }
    this.ownedAmmo = []
    this.world = null
    this.helpers = null
  }

  private loadScene(sceneId: SceneId) {
    this.clearSceneObjects()
    this.destroyWorld()
    this.buildWorld()
    this.jellyCount = 0
    this.grab = null

    this.addGround()
    if (sceneId === "jelly") {
      this.orbitTarget.set(0, 1.6, 0)
      this.spherical.set(13.5, 1.08, 0.62)
      this.buildJellyScene()
    } else if (sceneId === "cloth") {
      this.orbitTarget.set(0, 3.4, 0)
      this.spherical.set(12.2, 1.18, 0.72)
      this.buildClothScene()
    } else {
      this.orbitTarget.set(0, 2.2, 0)
      this.spherical.set(14.5, 1.12, 0.42)
      this.buildRopeScene()
    }
    this.applyCamera()
    this.applySoftParams()
  }

  private buildJellyScene() {
    this.addBox(new THREE.Vector3(0, 0.7, -2.6), new THREE.Vector3(5.2, 0.35, 1.6), 0, 0x3d4454)
    this.addBox(new THREE.Vector3(-3.4, 1.55, 1.4), new THREE.Vector3(2.4, 0.3, 2.2), 0, 0x4a5366)
    this.addBox(new THREE.Vector3(3.3, 2.15, 0.6), new THREE.Vector3(2.2, 0.3, 2.4), 0, 0x4a5366)
    this.createJelly("cube", new THREE.Vector3(-1.3, 4.6, 0.2), 0xff6b8a)
    this.createJelly("sphere", new THREE.Vector3(1.1, 5.5, -0.4), 0x5ee0c0)
    this.createJelly("cube", new THREE.Vector3(0.2, 6.6, 1.1), 0xffc857)
    this.jellyCount = 3
  }

  private buildClothScene() {
    const rodY = 6.4
    this.addBox(new THREE.Vector3(0, rodY, 0), new THREE.Vector3(6.4, 0.12, 0.12), 0, 0xc9b48a)
    this.addBox(new THREE.Vector3(-3.15, rodY / 2, 0), new THREE.Vector3(0.18, rodY, 0.18), 0, 0x8d7a58)
    this.addBox(new THREE.Vector3(3.15, rodY / 2, 0), new THREE.Vector3(0.18, rodY, 0.18), 0, 0x8d7a58)

    const width = 5.6
    const height = 5.4
    const segsX = 22
    const segsY = 20
    const geometry = new THREE.PlaneGeometry(width, height, segsX, segsY)
    geometry.translate(0, rodY - height / 2 - 0.08, 0)

    const material = new THREE.MeshStandardMaterial({
      color: 0xe8d7b8,
      side: THREE.DoubleSide,
      roughness: 0.78,
      metalness: 0.02,
    })
    const cloth = new THREE.Mesh(geometry, material)
    cloth.castShadow = true
    cloth.receiveShadow = true
    cloth.frustumCulled = false
    this.scene.add(cloth)

    const Ammo = this.ammo
    const top = rodY - 0.08
    const bottom = top - height
    const left = -width / 2
    const right = width / 2
    const c00 = this.track(new Ammo.btVector3(left, top, 0))
    const c01 = this.track(new Ammo.btVector3(right, top, 0))
    const c10 = this.track(new Ammo.btVector3(left, bottom, 0))
    const c11 = this.track(new Ammo.btVector3(right, bottom, 0))
    const body = (this.helpers as { CreatePatch: (...args: unknown[]) => AmmoInstance }).CreatePatch(
      (this.world as { getWorldInfo: () => AmmoInstance }).getWorldInfo(),
      c00,
      c01,
      c10,
      c11,
      segsX + 1,
      segsY + 1,
      1 + 2,
      true,
    )

    const cfg = (body as { get_m_cfg: () => Record<string, (n: number) => void> }).get_m_cfg()
    cfg.set_viterations(14)
    cfg.set_piterations(14)
    cfg.set_collisions(0x11)
    cfg.set_kDF(0.2)
    cfg.set_kLF(0.05)
    ;(body as { generateBendingConstraints: (d: number, m: unknown) => void }).generateBendingConstraints(
      2,
      (body as { get_m_materials: () => { at: (n: number) => unknown } }).get_m_materials().at(0),
    )
    ;(body as { setTotalMass: (m: number, fromFaces: boolean) => void }).setTotalMass(0.85, false)
    this.ammo.castObject(body, this.ammo.btCollisionObject).getCollisionShape().setMargin(MARGIN * 3)
    ;(this.world as { addSoftBody: (b: AmmoInstance, g: number, m: number) => void }).addSoftBody(body, 1, -1)
    ;(body as { setActivationState: (s: number) => void }).setActivationState(4)

    const nodes = (body as { get_m_nodes: () => { size: () => number; at: (n: number) => { get_m_x: () => { y: () => number } } } }).get_m_nodes()
    const pinned = new Set<number>()
    for (let i = 0; i < nodes.size(); i += 1) {
      if (nodes.at(i).get_m_x().y() > top - 0.12) {
        ;(body as { setMass: (n: number, m: number) => void }).setMass(i, 0)
        pinned.add(i)
      }
    }

    this.softBodies.push({ kind: "cloth", mesh: cloth, body, pinned })
  }

  private buildRopeScene() {
    this.addBox(new THREE.Vector3(-5.2, 1.7, 0), new THREE.Vector3(1.1, 3.4, 3.4), 0, 0x5b5348)
    this.addBox(new THREE.Vector3(5.2, 1.7, 0), new THREE.Vector3(1.1, 3.4, 3.4), 0, 0x5b5348)
    this.addBox(new THREE.Vector3(-5.2, 3.55, 0), new THREE.Vector3(1.4, 0.28, 3.7), 0, 0x7a6a52)
    this.addBox(new THREE.Vector3(5.2, 3.55, 0), new THREE.Vector3(1.4, 0.28, 3.7), 0, 0x7a6a52)

    const zs = [-1.15, 0, 1.15]
    const ropes: SoftRecord[] = []
    for (const z of zs) {
      ropes.push(this.createRope(new THREE.Vector3(-4.55, 3.45, z), new THREE.Vector3(4.55, 3.45, z), 18, 0xc4a574))
    }

    const plankCount = 7
    for (let i = 0; i < plankCount; i += 1) {
      const t = (i + 1) / (plankCount + 1)
      const x = THREE.MathUtils.lerp(-4.2, 4.2, t)
      const plank = this.addBox(new THREE.Vector3(x, 3.15, 0), new THREE.Vector3(0.78, 0.1, 2.55), 0.28, 0xb08958)
      for (const rope of ropes) {
        const nodeIndex = this.nearestNode(rope.body, plank.mesh.position)
        ;(rope.body as { appendAnchor: (n: number, b: AmmoInstance, disable: boolean, influence: number) => void }).appendAnchor(
          nodeIndex,
          plank.body,
          true,
          0.85,
        )
      }
    }

    const weightXs = [-1.6, 1.7]
    for (const x of weightXs) {
      const weight = this.addSphere(new THREE.Vector3(x, 1.15, 0), 0.38, 1.8, 0x3a3f4a)
      const mid = ropes[1]
      const nodeIndex = this.nearestNode(mid.body, new THREE.Vector3(x, 2.4, 0))
      const hanger = this.createRope(
        this.nodePosition(mid.body, nodeIndex),
        weight.mesh.position.clone().add(new THREE.Vector3(0, 0.38, 0)),
        6,
        0x8c7350,
      )
      ;(hanger.body as { appendAnchor: (n: number, b: AmmoInstance, disable: boolean, influence: number) => void }).appendAnchor(
        0,
        this.findAnchorBody(mid, nodeIndex),
        true,
        0.2,
      )
      const last = (hanger.body as { get_m_nodes: () => { size: () => number } }).get_m_nodes().size() - 1
      ;(hanger.body as { appendAnchor: (n: number, b: AmmoInstance, disable: boolean, influence: number) => void }).appendAnchor(
        last,
        weight.body,
        true,
        1,
      )
    }
  }

  private findAnchorBody(rope: SoftRecord, nodeIndex: number) {
    const pos = this.nodePosition(rope.body, nodeIndex)
    let best = this.rigidBodies[0]
    let bestDist = Infinity
    for (const rigid of this.rigidBodies) {
      if (!rigid.dynamic) continue
      const dist = rigid.mesh.position.distanceTo(pos)
      if (dist < bestDist) {
        best = rigid
        bestDist = dist
      }
    }
    return best.body
  }

  private createRope(from: THREE.Vector3, to: THREE.Vector3, segments: number, color: number) {
    const Ammo = this.ammo
    const start = this.track(new Ammo.btVector3(from.x, from.y, from.z))
    const end = this.track(new Ammo.btVector3(to.x, to.y, to.z))
    const body = (this.helpers as { CreateRope: (...args: unknown[]) => AmmoInstance }).CreateRope(
      (this.world as { getWorldInfo: () => AmmoInstance }).getWorldInfo(),
      start,
      end,
      segments,
      0,
    )
    const cfg = (body as { get_m_cfg: () => Record<string, (n: number) => void> }).get_m_cfg()
    cfg.set_viterations(14)
    cfg.set_piterations(10)
    cfg.set_collisions(0x11)
    ;(body as { setTotalMass: (m: number, fromFaces: boolean) => void }).setTotalMass(0.85, false)
    const ropeMat = (body as { get_m_materials: () => { at: (n: number) => { set_m_kLST: (n: number) => void } } })
      .get_m_materials()
      .at(0)
    ropeMat.set_m_kLST(0.95)
    this.ammo.castObject(body, this.ammo.btCollisionObject).getCollisionShape().setMargin(MARGIN * 2)
    ;(this.world as { addSoftBody: (b: AmmoInstance, g: number, m: number) => void }).addSoftBody(body, 1, -1)
    ;(body as { setActivationState: (s: number) => void }).setActivationState(4)

    const nodeCount = (body as { get_m_nodes: () => { size: () => number } }).get_m_nodes().size()
    ;(body as { setMass: (n: number, m: number) => void }).setMass(0, 0)
    ;(body as { setMass: (n: number, m: number) => void }).setMass(nodeCount - 1, 0)

    const points = this.ropePoints(body)
    const curve = new THREE.CatmullRomCurve3(points)
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, Math.max(12, nodeCount * 2), 0.07, 7, false),
      new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04 }),
    )
    mesh.castShadow = true
    mesh.frustumCulled = false
    this.scene.add(mesh)

    const record: SoftRecord = { kind: "rope", mesh, body, pinned: new Set([0, nodeCount - 1]) }
    this.softBodies.push(record)
    return record
  }

  private createJelly(kind: "cube" | "sphere", position: THREE.Vector3, color: number) {
    const geometry =
      kind === "cube"
        ? new THREE.BoxGeometry(1.25, 1.25, 1.25, 5, 5, 5)
        : new THREE.SphereGeometry(0.78, 18, 14)
    geometry.translate(position.x, position.y, position.z)
    this.processVolumeGeometry(geometry)

    const material = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.22,
      metalness: 0.02,
      transmission: 0.28,
      thickness: 0.8,
      transparent: true,
      opacity: 0.92,
      clearcoat: 0.4,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    this.scene.add(mesh)

    const ammoVertices = Array.from(geometry.userData.ammoVertices as Float32Array)
    const ammoIndices = Array.from(geometry.userData.ammoIndices as Uint16Array | Uint32Array)
    const body = (this.helpers as { CreateFromTriMesh: (...args: unknown[]) => AmmoInstance }).CreateFromTriMesh(
      (this.world as { getWorldInfo: () => AmmoInstance }).getWorldInfo(),
      ammoVertices,
      ammoIndices,
      ammoIndices.length / 3,
      true,
    )

    const cfg = (body as { get_m_cfg: () => Record<string, (n: number) => void> }).get_m_cfg()
    cfg.set_viterations(28)
    cfg.set_piterations(28)
    cfg.set_collisions(0x11)
    cfg.set_kDF(0.18)
    cfg.set_kPR(kind === "sphere" ? 220 : 140)
    ;(body as { setTotalMass: (m: number, fromFaces: boolean) => void }).setTotalMass(kind === "sphere" ? 8 : 10, false)
    this.ammo.castObject(body, this.ammo.btCollisionObject).getCollisionShape().setMargin(MARGIN)
    ;(this.world as { addSoftBody: (b: AmmoInstance, g: number, m: number) => void }).addSoftBody(body, 1, -1)
    ;(body as { setActivationState: (s: number) => void }).setActivationState(4)

    this.softBodies.push({
      kind: "volume",
      mesh,
      body,
      association: geometry.userData.ammoIndexAssociation as number[][],
    })
  }

  private processVolumeGeometry(bufGeometry: THREE.BufferGeometry) {
    const posOnly = new THREE.BufferGeometry()
    posOnly.setAttribute("position", bufGeometry.getAttribute("position"))
    posOnly.setIndex(bufGeometry.getIndex())
    const indexed = mergeVertices(posOnly)
    const vertices = bufGeometry.attributes.position.array as Float32Array
    const idxVertices = indexed.attributes.position.array as Float32Array
    const indices = indexed.index!.array
    const association: number[][] = []
    const numIdx = idxVertices.length / 3
    const numVerts = vertices.length / 3

    for (let i = 0; i < numIdx; i += 1) {
      const linked: number[] = []
      const i3 = i * 3
      for (let j = 0; j < numVerts; j += 1) {
        const j3 = j * 3
        if (
          Math.abs(idxVertices[i3] - vertices[j3]) < 1e-6 &&
          Math.abs(idxVertices[i3 + 1] - vertices[j3 + 1]) < 1e-6 &&
          Math.abs(idxVertices[i3 + 2] - vertices[j3 + 2]) < 1e-6
        ) {
          linked.push(j3)
        }
      }
      association.push(linked)
    }

    bufGeometry.userData.ammoVertices = idxVertices
    bufGeometry.userData.ammoIndices = indices
    bufGeometry.userData.ammoIndexAssociation = association
  }

  private addGround() {
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.6, 28),
      new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.92, metalness: 0.04 }),
    )
    ground.position.set(0, -0.3, 0)
    ground.receiveShadow = true
    this.scene.add(ground)
    this.addRigidBody(ground, new this.ammo.btBoxShape(this.vec(14, 0.3, 14)), 0)

    const grid = new THREE.GridHelper(28, 28, 0x4b5568, 0x343a48)
    grid.position.y = 0.01
    this.scene.add(grid)
  }

  private addBox(position: THREE.Vector3, size: THREE.Vector3, mass: number, color: number) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.06 }),
    )
    mesh.position.copy(position)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.scene.add(mesh)
    const body = this.addRigidBody(
      mesh,
      new this.ammo.btBoxShape(this.vec(size.x * 0.5, size.y * 0.5, size.z * 0.5)),
      mass,
    )
    return { mesh, body }
  }

  private addSphere(position: THREE.Vector3, radius: number, mass: number, color: number) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 20, 16),
      new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.18 }),
    )
    mesh.position.copy(position)
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.scene.add(mesh)
    const body = this.addRigidBody(mesh, new this.ammo.btSphereShape(radius), mass)
    return { mesh, body }
  }

  private addRigidBody(mesh: THREE.Object3D, shape: AmmoInstance, mass: number) {
    const Ammo = this.ammo
    ;(shape as { setMargin: (m: number) => void }).setMargin(MARGIN)
    const transform = this.track(new Ammo.btTransform())
    ;(transform as { setIdentity: () => void }).setIdentity()
    ;(transform as { setOrigin: (v: AmmoInstance) => void }).setOrigin(this.vec(mesh.position.x, mesh.position.y, mesh.position.z))
    const quat = mesh.quaternion
    ;(transform as { setRotation: (q: AmmoInstance) => void }).setRotation(
      this.track(new Ammo.btQuaternion(quat.x, quat.y, quat.z, quat.w)),
    )
    const motionState = this.track(new Ammo.btDefaultMotionState(transform))
    const inertia = this.track(new Ammo.btVector3(0, 0, 0))
    if (mass > 0) {
      ;(shape as { calculateLocalInertia: (m: number, i: AmmoInstance) => void }).calculateLocalInertia(mass, inertia)
    }
    const info = this.track(new Ammo.btRigidBodyConstructionInfo(mass, motionState, shape, inertia))
    const body = this.track(new Ammo.btRigidBody(info))
    ;(body as { setFriction: (n: number) => void }).setFriction(0.55)
    ;(body as { setRestitution: (n: number) => void }).setRestitution(0.28)
    ;(this.world as { addRigidBody: (b: AmmoInstance) => void }).addRigidBody(body)
    if (mass > 0) {
      ;(body as { setActivationState: (s: number) => void }).setActivationState(4)
    }
    this.rigidBodies.push({ mesh, body, dynamic: mass > 0 })
    this.track(shape)
    return body
  }

  private launchBall(clientX: number, clientY: number) {
    this.setPointerFromClient(clientX, clientY)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const origin = this.raycaster.ray.origin.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(1.4))
    const ball = this.addSphere(origin, 0.28, 1.6, 0x1f2430)
    const speed = 18
    const velocity = this.raycaster.ray.direction.clone().multiplyScalar(speed)
    ;(ball.body as { setLinearVelocity: (v: AmmoInstance) => void }).setLinearVelocity(
      this.vec(velocity.x, velocity.y, velocity.z),
    )
  }

  private applyWorldParams() {
    if (!this.world || !this.gravityVec) return
    ;(this.gravityVec as { setValue: (x: number, y: number, z: number) => void }).setValue(0, -this.params.gravity, 0)
    ;(this.world as { setGravity: (v: AmmoInstance) => void }).setGravity(this.gravityVec)
    const info = (this.world as { getWorldInfo: () => { set_m_gravity: (v: AmmoInstance) => void } }).getWorldInfo()
    info.set_m_gravity(this.gravityVec)
  }

  private applySoftParams() {
    const stiffness = THREE.MathUtils.clamp(this.params.stiffness, 0.05, 1)
    const damping = THREE.MathUtils.clamp(this.params.damping, 0, 1)
    for (const soft of this.softBodies) {
      const material = (soft.body as { get_m_materials: () => { at: (n: number) => Record<string, (n: number) => void> } })
        .get_m_materials()
        .at(0)
      const localStiffness = soft.kind === "cloth" ? Math.max(0.18, stiffness * 0.72) : stiffness
      material.set_m_kLST(localStiffness)
      material.set_m_kAST(localStiffness)
      material.set_m_kVST(Math.max(0.15, localStiffness))
      const cfg = (soft.body as { get_m_cfg: () => Record<string, (n: number) => void> }).get_m_cfg()
      cfg.set_kDP(damping * 0.35)
      cfg.set_kDG(damping * 0.2)
      cfg.set_kLF(0.2 + damping * 0.4)
      if (soft.kind === "volume") {
        cfg.set_kPR(80 + stiffness * 180)
      }
    }
  }

  private applyWind() {
    if (!this.windVec) return
    const gust =
      this.params.wind *
      (0.55 + 0.45 * Math.sin(this.elapsed * 1.7) * Math.sin(this.elapsed * 0.62 + 0.4))
    // Cloth faces the camera, so wind must blow along Z to billow the curtain.
    ;(this.windVec as { setValue: (x: number, y: number, z: number) => void }).setValue(
      gust * 0.18,
      gust * 0.03,
      gust,
    )
    for (const soft of this.softBodies) {
      const forceScale = soft.kind === "cloth" ? 2.3 : soft.kind === "rope" ? 0.55 : 0.45
      ;(this.forceVec as { setValue: (x: number, y: number, z: number) => void }).setValue(
        gust * 0.18 * forceScale,
        gust * 0.03 * forceScale,
        gust * forceScale,
      )
      const nodes = (soft.body as { get_m_nodes: () => { size: () => number } }).get_m_nodes()
      for (let i = 0; i < nodes.size(); i += 1) {
        if (soft.pinned?.has(i)) continue
        ;(soft.body as { addForce: (v: AmmoInstance, n: number) => void }).addForce(this.forceVec, i)
        const addAero = (soft.body as { addAeroForceToNode?: (v: AmmoInstance, i: number) => void }).addAeroForceToNode
        if (typeof addAero === "function") addAero.call(soft.body, this.windVec, i)
      }
    }
  }

  private applyGrabForce() {
    if (!this.grab || !this.forceVec) return
    const node = (this.grab.soft.body as { get_m_nodes: () => { at: (n: number) => { get_m_x: () => { x: () => number; y: () => number; z: () => number } } } })
      .get_m_nodes()
      .at(this.grab.nodeIndex)
    const pos = node.get_m_x()
    const pull = this.grab.soft.kind === "volume" ? 90 : 55
    ;(this.forceVec as { setValue: (x: number, y: number, z: number) => void }).setValue(
      (this.tmpHit.x - pos.x()) * pull,
      (this.tmpHit.y - pos.y()) * pull,
      (this.tmpHit.z - pos.z()) * pull,
    )
    ;(this.grab.soft.body as { addForce: (v: AmmoInstance, n: number) => void }).addForce(
      this.forceVec,
      this.grab.nodeIndex,
    )
  }

  private syncSoftBodies() {
    for (const soft of this.softBodies) {
      if (soft.kind === "volume") this.syncVolume(soft)
      else if (soft.kind === "cloth") this.syncCloth(soft)
      else this.syncRope(soft)
    }
  }

  private syncVolume(soft: SoftRecord) {
    const mesh = soft.mesh as THREE.Mesh
    const geometry = mesh.geometry
    const positions = geometry.attributes.position.array as Float32Array
    const normals = geometry.attributes.normal.array as Float32Array
    const association = soft.association ?? []
    const nodes = (soft.body as { get_m_nodes: () => { at: (n: number) => { get_m_x: () => { x: () => number; y: () => number; z: () => number }; get_m_n: () => { x: () => number; y: () => number; z: () => number } } } }).get_m_nodes()
    for (let j = 0; j < association.length; j += 1) {
      const node = nodes.at(j)
      const p = node.get_m_x()
      const n = node.get_m_n()
      for (const index of association[j]) {
        positions[index] = p.x()
        positions[index + 1] = p.y()
        positions[index + 2] = p.z()
        normals[index] = n.x()
        normals[index + 1] = n.y()
        normals[index + 2] = n.z()
      }
    }
    geometry.attributes.position.needsUpdate = true
    geometry.attributes.normal.needsUpdate = true
    geometry.computeBoundingSphere()
  }

  private syncCloth(soft: SoftRecord) {
    const mesh = soft.mesh as THREE.Mesh
    const positions = mesh.geometry.attributes.position.array as Float32Array
    const nodes = (soft.body as { get_m_nodes: () => { size: () => number; at: (n: number) => { get_m_x: () => { x: () => number; y: () => number; z: () => number } } } }).get_m_nodes()
    const count = Math.min(nodes.size(), positions.length / 3)
    for (let i = 0; i < count; i += 1) {
      const p = nodes.at(i).get_m_x()
      positions[i * 3] = p.x()
      positions[i * 3 + 1] = p.y()
      positions[i * 3 + 2] = p.z()
    }
    mesh.geometry.computeVertexNormals()
    mesh.geometry.attributes.position.needsUpdate = true
    mesh.geometry.attributes.normal.needsUpdate = true
  }

  private syncRope(soft: SoftRecord) {
    const mesh = soft.mesh as THREE.Mesh
    const points = this.ropePoints(soft.body)
    if (points.length < 2) return
    const curve = new THREE.CatmullRomCurve3(points)
    mesh.geometry.dispose()
    mesh.geometry = new THREE.TubeGeometry(curve, Math.max(12, points.length * 2), 0.07, 7, false)
  }

  private ropePoints(body: AmmoInstance) {
    const nodes = (body as { get_m_nodes: () => { size: () => number; at: (n: number) => { get_m_x: () => { x: () => number; y: () => number; z: () => number } } } }).get_m_nodes()
    const points: THREE.Vector3[] = []
    for (let i = 0; i < nodes.size(); i += 1) {
      const p = nodes.at(i).get_m_x()
      points.push(new THREE.Vector3(p.x(), p.y(), p.z()))
    }
    return points
  }

  private syncRigidBodies() {
    if (!this.transformAux) return
    for (const rigid of this.rigidBodies) {
      if (!rigid.dynamic) continue
      const motion = (rigid.body as { getMotionState: () => { getWorldTransform: (t: AmmoInstance) => void } | null }).getMotionState()
      if (!motion) continue
      motion.getWorldTransform(this.transformAux)
      const p = (this.transformAux as { getOrigin: () => { x: () => number; y: () => number; z: () => number } }).getOrigin()
      const q = (this.transformAux as { getRotation: () => { x: () => number; y: () => number; z: () => number; w: () => number } }).getRotation()
      rigid.mesh.position.set(p.x(), p.y(), p.z())
      rigid.mesh.quaternion.set(q.x(), q.y(), q.z(), q.w())
    }
  }

  private clearSceneObjects() {
    this.grab = null
    for (const soft of this.softBodies) {
      this.scene.remove(soft.mesh)
      this.disposeObject(soft.mesh)
      try {
        ;(this.world as { removeSoftBody?: (b: AmmoInstance) => void } | null)?.removeSoftBody?.(soft.body)
        this.ammo.destroy(soft.body)
      } catch {
        // Scene rebuild destroys the world next.
      }
    }
    for (const rigid of this.rigidBodies) {
      this.scene.remove(rigid.mesh)
      this.disposeObject(rigid.mesh)
      try {
        ;(this.world as { removeRigidBody?: (b: AmmoInstance) => void } | null)?.removeRigidBody?.(rigid.body)
      } catch {
        // Scene rebuild destroys the world next.
      }
    }
    const leftovers = [...this.scene.children]
    for (const child of leftovers) {
      if (child instanceof THREE.Light) continue
      this.scene.remove(child)
      this.disposeObject(child)
    }
    this.softBodies = []
    this.rigidBodies = []
  }

  private disposeObject(object: THREE.Object3D) {
    object.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const material = mesh.material
      if (Array.isArray(material)) material.forEach((item) => item.dispose())
      else if (material) material.dispose()
    })
  }

  private bindInput() {
    this.canvas.addEventListener("pointerdown", this.onPointerDown)
    this.canvas.addEventListener("pointermove", this.onPointerMove)
    this.canvas.addEventListener("pointerup", this.onPointerUp)
    this.canvas.addEventListener("pointerleave", this.onPointerUp)
    this.canvas.addEventListener("wheel", this.onWheel, { passive: false })
    this.canvas.addEventListener("contextmenu", this.onContextMenu)
    window.addEventListener("resize", this.onResize)
  }

  private unbindInput() {
    this.canvas.removeEventListener("pointerdown", this.onPointerDown)
    this.canvas.removeEventListener("pointermove", this.onPointerMove)
    this.canvas.removeEventListener("pointerup", this.onPointerUp)
    this.canvas.removeEventListener("pointerleave", this.onPointerUp)
    this.canvas.removeEventListener("wheel", this.onWheel)
    this.canvas.removeEventListener("contextmenu", this.onContextMenu)
    window.removeEventListener("resize", this.onResize)
  }

  private onResize = () => {
    this.resize()
  }

  private onContextMenu = (event: Event) => {
    event.preventDefault()
  }

  private onWheel = (event: WheelEvent) => {
    event.preventDefault()
    this.spherical.radius = THREE.MathUtils.clamp(this.spherical.radius + event.deltaY * 0.01, 6, 28)
    this.applyCamera()
  }

  private onPointerDown = (event: PointerEvent) => {
    this.canvas.setPointerCapture(event.pointerId)
    this.lastPointer = { x: event.clientX, y: event.clientY }
    this.pointerDownAt = { x: event.clientX, y: event.clientY, t: performance.now() }
    if (event.button === 2 || event.button === 1) {
      this.orbiting = true
      return
    }
    const hit = this.pickSoft(event.clientX, event.clientY)
    this.pointerHitSoft = Boolean(hit)
    if (hit) {
      this.grab = { ...hit, pointerId: event.pointerId }
      this.updateGrabTarget(event.clientX, event.clientY)
      this.poke(hit.soft, hit.nodeIndex, event.clientX, event.clientY)
    }
  }

  private onPointerMove = (event: PointerEvent) => {
    const dx = event.clientX - this.lastPointer.x
    const dy = event.clientY - this.lastPointer.y
    this.lastPointer = { x: event.clientX, y: event.clientY }
    if (this.orbiting) {
      this.spherical.theta -= dx * 0.005
      this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi + dy * 0.005, 0.18, 1.45)
      this.applyCamera()
      return
    }
    if (this.grab && this.grab.pointerId === event.pointerId) {
      this.updateGrabTarget(event.clientX, event.clientY)
      return
    }
    if (event.buttons === 1 && !this.pointerHitSoft) {
      this.spherical.theta -= dx * 0.005
      this.spherical.phi = THREE.MathUtils.clamp(this.spherical.phi + dy * 0.005, 0.18, 1.45)
      this.applyCamera()
    }
  }

  private onPointerUp = (event: PointerEvent) => {
    const moved = Math.hypot(event.clientX - this.pointerDownAt.x, event.clientY - this.pointerDownAt.y)
    const elapsed = performance.now() - this.pointerDownAt.t
    if (!this.orbiting && !this.pointerHitSoft && moved < 6 && elapsed < 350 && event.button === 0) {
      this.launchBall(event.clientX, event.clientY)
    }
    this.grab = null
    this.orbiting = false
    this.pointerHitSoft = false
  }

  private pickSoft(clientX: number, clientY: number) {
    this.setPointerFromClient(clientX, clientY)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const meshes = this.softBodies.map((soft) => soft.mesh)
    const hits = this.raycaster.intersectObjects(meshes, true)
    if (hits.length === 0) return null
    const hit = hits[0]
    const soft = this.softBodies.find((item) => item.mesh === hit.object || item.mesh === hit.object.parent)
    if (!soft) return null
    this.tmpHit.copy(hit.point)
    return { soft, nodeIndex: this.nearestNode(soft.body, hit.point) }
  }

  private poke(soft: SoftRecord, nodeIndex: number, clientX: number, clientY: number) {
    this.setPointerFromClient(clientX, clientY)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const impulse = this.raycaster.ray.direction.clone().multiplyScalar(soft.kind === "volume" ? 28 : 16)
    const force = this.vec(impulse.x, impulse.y, impulse.z)
    ;(soft.body as { addForce: (v: AmmoInstance, n: number) => void }).addForce(force, nodeIndex)
  }

  private updateGrabTarget(clientX: number, clientY: number) {
    this.setPointerFromClient(clientX, clientY)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    const plane = new THREE.Plane()
    const normal = this.camera.getWorldDirection(this.tmpDir)
    plane.setFromNormalAndCoplanarPoint(normal, this.tmpHit)
    this.raycaster.ray.intersectPlane(plane, this.tmpHit)
  }

  private nearestNode(body: AmmoInstance, point: THREE.Vector3) {
    const nodes = (body as { get_m_nodes: () => { size: () => number; at: (n: number) => { get_m_x: () => { x: () => number; y: () => number; z: () => number } } } }).get_m_nodes()
    let best = 0
    let bestDist = Infinity
    for (let i = 0; i < nodes.size(); i += 1) {
      const p = nodes.at(i).get_m_x()
      const dx = p.x() - point.x
      const dy = p.y() - point.y
      const dz = p.z() - point.z
      const dist = dx * dx + dy * dy + dz * dz
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    }
    return best
  }

  private nodePosition(body: AmmoInstance, index: number) {
    const p = (body as { get_m_nodes: () => { at: (n: number) => { get_m_x: () => { x: () => number; y: () => number; z: () => number } } } })
      .get_m_nodes()
      .at(index)
      .get_m_x()
    return new THREE.Vector3(p.x(), p.y(), p.z())
  }

  private setPointerFromClient(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect()
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1
  }

  private applyCamera() {
    this.camera.position.setFromSpherical(this.spherical).add(this.orbitTarget)
    this.camera.lookAt(this.orbitTarget)
  }

  private vec(x: number, y: number, z: number) {
    return this.track(new this.ammo.btVector3(x, y, z))
  }

  private track<T extends AmmoInstance>(obj: T) {
    this.ownedAmmo.push(obj)
    return obj
  }
}
