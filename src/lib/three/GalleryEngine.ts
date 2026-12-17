import * as THREE from "three";
import { Exhibit, ROOM_THEMES, RoomTheme, getRoomThemeMeta } from "../types";
import { computeHallLayout, ExhibitPlacement, HallDimensions } from "./layout";
import {
  createBannerTexture,
  createFloorSignalDecalTexture,
  createFloorTexture,
  createMascotTagTexture,
  createParticleTexture,
  createPlaqueTexture,
  createWallTexture,
  createWebPreviewTexture,
} from "./textures";

export interface VisitorPose {
  x: number;
  z: number;
  yaw: number;
}

export interface HoverExhibitInfo {
  exhibit: Exhibit;
  screenX: number;
  screenY: number;
}

export interface GalleryEngineCallbacks {
  onSelectExhibit: (exhibit: Exhibit) => void;
  onHoverExhibit?: (info: HoverExhibitInfo | null) => void;
  onPoseChange?: (pose: VisitorPose) => void;
  onPointerLockChange?: (locked: boolean) => void;
  onZoomChange?: (zoomPercent: number) => void;
}

const DEFAULT_FOV = 62;
const MIN_FOV = 26; // ~2.4x zoom in
const MAX_FOV = 88; // ~0.7x zoom out

interface ExhibitMeshEntry {
  exhibit: Exhibit;
  placement: ExhibitPlacement;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  glowMesh: THREE.Mesh;
}

interface MascotAnimEntry {
  sprite: THREE.Mesh;
  ring: THREE.Mesh;
  baseY: number;
  phase: number;
  x: number;
  z: number;
}

interface SeasonalParticleSystem {
  points: THREE.Points;
  speeds: Float32Array;
  drifts: Float32Array;
  phases: Float32Array;
  swayAmp: number;
  isFloatUp?: boolean;
}

const MASCOT_SPRITES: Record<string, string[]> = {
  "manabie-signal": [
    "/brand/mana-wave.png",
    "/brand/mana-explore.png",
    "/brand/mana-cheer.png",
    "/brand/mana-happy.png",
    "/brand/mana-walk.png",
  ],
  "manabie-spark": [
    "/brand/mana-cheer.png",
    "/brand/mana-happy.png",
    "/brand/mana-smile.png",
    "/brand/mana-wave.png",
    "/brand/mana-curious.png",
  ],
  "manabie-groves": [
    "/brand/mana-explore.png",
    "/brand/mana-walk.png",
    "/brand/mana-curious.png",
    "/brand/mana-wave.png",
    "/brand/mana-happy.png",
  ],
  "season-spring": [
    "/brand/mana-cheer.png",
    "/brand/mana-happy.png",
    "/brand/mana-wave.png",
    "/brand/mana-smile.png",
    "/brand/mana-walk.png",
  ],
  "season-summer": [
    "/brand/mana-wave.png",
    "/brand/mana-explore.png",
    "/brand/mana-happy.png",
    "/brand/mana-cheer.png",
    "/brand/mana-walk.png",
  ],
  "season-autumn": [
    "/brand/mana-explore.png",
    "/brand/mana-walk.png",
    "/brand/mana-curious.png",
    "/brand/mana-smile.png",
    "/brand/mana-wave.png",
  ],
  "season-winter": [
    "/brand/mana-happy.png",
    "/brand/mana-cheer.png",
    "/brand/mana-curious.png",
    "/brand/mana-wave.png",
    "/brand/mana-smile.png",
  ],
};

const SEASON_GREETINGS: Record<string, string[]> = {
  "season-spring": [
    "Chúc Mừng Năm Mới!",
    "An Khang Thịnh Vượng!",
    "Vạn Sự Như Ý!",
    "Du Xuân Triển Lãm!",
    "Tấn Tài Tấn Lộc!",
  ],
  "season-summer": [
    "Chào Hè Rực Rỡ!",
    "Nắng Vàng Biển Xanh!",
    "Cùng Khám Phá Nhé!",
    "Sáng Tạo Mùa Hè!",
    "Vui Chơi Hết Mình!",
  ],
  "season-autumn": [
    "Chào Mùa Thu Vàng!",
    "Gió Thu Dịu Mát!",
    "Ngắm Tranh Mùa Thu!",
    "Khoảnh Khắc Êm Đềm!",
    "Khám Phá Thêm Nhé!",
  ],
  "season-winter": [
    "Giáng Sinh An Lành!",
    "Merry Christmas!",
    "Tuyết Rơi Lung Linh!",
    "Mùa Đông Ấm Áp!",
    "Nhận Quà Bất Ngờ!",
  ],
};

export class GalleryEngine {
  private container: HTMLElement;
  private callbacks: GalleryEngineCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private raycaster = new THREE.Raycaster();
  private textureLoader = new THREE.TextureLoader();

  private roomGroup = new THREE.Group();
  private exhibitsGroup = new THREE.Group();
  private disposables: { dispose: () => void }[] = [];
  private exhibitEntries: ExhibitMeshEntry[] = [];
  private mascotAnimEntries: MascotAnimEntry[] = [];
  private seasonalParticles: SeasonalParticleSystem | null = null;
  private swayObjects: { obj: THREE.Object3D; phase: number; amp: number }[] = [];
  private hitMeshes: THREE.Object3D[] = [];
  private floorMesh: THREE.Mesh | null = null;
  private targetRing: THREE.Mesh | null = null;
  private targetRingTimer = 0;

  private roomTitle: string;
  private teacherName: string;
  private roomCode: string;
  private theme: RoomTheme;
  private exhibits: Exhibit[];
  private layout: HallDimensions;

  // Navigation state
  private yaw = 0;
  private pitch = 0;
  private keys = new Set<string>();
  private virtualMove = { forward: 0, strafe: 0 };
  private virtualTurn = 0;
  private velocity = new THREE.Vector3();
  private glideTarget: { x: number; z: number; yaw?: number; pitch?: number } | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;
  private dragPointerId: number | null = null;
  private isDragging = false;
  private dragMoved = false;
  private lastPointer = { x: 0, y: 0 };
  private hoveredId: string | null = null;
  private pointerNDC = new THREE.Vector2(-99, -99);
  private pointerClient = { x: 0, y: 0 };

  // Optical FOV zoom state
  private targetFov = DEFAULT_FOV;
  private lastZoomEmit = 100;
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;

  private animFrameId = 0;
  private clock = new THREE.Clock();
  private lastPoseEmit = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;

  constructor(
    container: HTMLElement,
    options: {
      roomCode: string;
      roomTitle: string;
      teacherName: string;
      theme: RoomTheme;
      exhibits: Exhibit[];
    },
    callbacks: GalleryEngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.roomCode = options.roomCode;
    this.roomTitle = options.roomTitle;
    this.teacherName = options.teacherName;
    this.theme = options.theme;
    this.exhibits = options.exhibits;
    this.layout = computeHallLayout(this.exhibits);

    this.textureLoader.setCrossOrigin("anonymous");

    this.scene = new THREE.Scene();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(DEFAULT_FOV, width / height, 0.1, 140);
    this.camera.rotation.order = "YXZ";
    this.resetCameraPosition();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.domElement.style.touchAction = "none";
    container.appendChild(this.renderer.domElement);

    this.scene.add(this.roomGroup);
    this.scene.add(this.exhibitsGroup);

    this.createTargetRing();
    this.rebuildScene();

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  private resetCameraPosition(): void {
    const startZ = this.layout.length / 2 - 2.6;
    this.camera.position.set(0, 1.68, startZ);
    this.yaw = 0;
    this.pitch = 0;
    this.camera.rotation.set(0, 0, 0);
    this.glideTarget = null;
  }

  public resetView(): void {
    this.resetCameraPosition();
    this.targetFov = DEFAULT_FOV;
  }

  public zoomIn(): void {
    this.targetFov = THREE.MathUtils.clamp(this.targetFov - 8, MIN_FOV, MAX_FOV);
  }

  public zoomOut(): void {
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + 8, MIN_FOV, MAX_FOV);
  }

  public resetZoom(): void {
    this.targetFov = DEFAULT_FOV;
  }

  public setZoomPercent(percent: number): void {
    const clampedPct = THREE.MathUtils.clamp(percent, 70, 240);
    this.targetFov = THREE.MathUtils.clamp(
      (DEFAULT_FOV * 100) / clampedPct,
      MIN_FOV,
      MAX_FOV
    );
  }

  public setTheme(theme: RoomTheme): void {
    if (this.theme === theme) return;
    this.theme = theme;
    this.rebuildScene();
  }

  public setRoomMeta(title: string, teacherName: string): void {
    this.roomTitle = title;
    this.teacherName = teacherName;
    this.rebuildScene();
  }

  public setExhibits(exhibits: Exhibit[]): void {
    this.exhibits = exhibits;
    this.layout = computeHallLayout(this.exhibits);
    this.rebuildScene();
  }

  public setVirtualMove(forward: number, strafe: number): void {
    this.virtualMove.forward = forward;
    this.virtualMove.strafe = strafe;
    if (forward !== 0 || strafe !== 0) {
      this.glideTarget = null;
    }
  }

  public setVirtualTurn(turn: number): void {
    this.virtualTurn = turn;
    if (turn !== 0) {
      this.glideTarget = null;
    }
  }

  public focusExhibit(exhibitId: string): void {
    const entry = this.exhibitEntries.find((e) => e.exhibit.id === exhibitId);
    if (!entry) return;
    this.glideTarget = {
      x: entry.placement.viewX,
      z: entry.placement.viewZ,
      yaw: entry.placement.viewYaw,
      pitch: 0.04,
    };
  }

  public togglePointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    } else {
      this.renderer.domElement.requestPointerLock?.();
    }
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
  }

  private disposeTracked(): void {
    for (const d of this.disposables) {
      try {
        d.dispose();
      } catch {
        // ignore
      }
    }
    this.disposables = [];
  }

  private createTargetRing(): void {
    const geo = new THREE.RingGeometry(0.22, 0.34, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.targetRing = new THREE.Mesh(geo, mat);
    this.targetRing.position.y = 0.02;
    this.scene.add(this.targetRing);
  }

  private rebuildScene(): void {
    this.clearGroup(this.roomGroup);
    this.clearGroup(this.exhibitsGroup);
    this.disposeTracked();
    this.exhibitEntries = [];
    this.mascotAnimEntries = [];
    this.seasonalParticles = null;
    this.swayObjects = [];
    this.hitMeshes = [];
    this.floorMesh = null;

    const { width, length, height, placements, benches } = this.layout;
    const halfW = width / 2;
    const halfL = length / 2;
    const themeMeta = getRoomThemeMeta(this.theme);
    const isBrand = themeMeta.isBrandTheme;
    const isSeason = themeMeta.category === "season";
    const isLightEnv = isBrand || isSeason;

    // Background & atmospheric fog
    const bgHex =
      this.theme === "manabie-signal"
        ? 0xdefeff
        : this.theme === "manabie-spark"
          ? 0xfffee6
          : this.theme === "manabie-groves"
            ? 0xe6fff8
            : this.theme === "season-spring"
              ? 0xfff3e0
              : this.theme === "season-summer"
                ? 0xe0f2fe
                : this.theme === "season-autumn"
                  ? 0xfef3c7
                  : this.theme === "season-winter"
                    ? 0xdbeafe
                    : this.theme === "cyberpunk"
                      ? 0x060913
                      : this.theme === "classic"
                        ? 0x0e1d19
                        : 0x161922;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, isLightEnv ? 0.0085 : 0.014);

    // Lighting setup
    const ambientColor =
      this.theme === "cyberpunk"
        ? 0x7dd3fc
        : this.theme === "classic" || this.theme === "season-spring" || this.theme === "season-autumn"
          ? 0xfff3d6
          : 0xffffff;
    const ambientIntensity =
      this.theme === "cyberpunk" ? 0.65 : isLightEnv ? 1.05 : 0.85;
    const ambient = new THREE.AmbientLight(ambientColor, ambientIntensity);
    this.roomGroup.add(ambient);

    const hemi = new THREE.HemisphereLight(
      this.theme === "cyberpunk" ? 0x38bdf8 : 0xffffff,
      this.theme === "cyberpunk"
        ? 0x312e81
        : this.theme === "season-spring"
          ? 0x991b1b
          : this.theme === "season-summer"
            ? 0xbae6fd
            : this.theme === "season-autumn"
              ? 0xb45309
              : this.theme === "season-winter"
                ? 0x93c5fd
                : isBrand
                  ? 0xc2f5ff
                  : 0x475569,
      isLightEnv ? 0.72 : 0.55
    );
    this.roomGroup.add(hemi);

    // Overhead area ceiling lights along the aisle
    const numCeilingLights = Math.max(2, Math.round(length / 7));
    for (let i = 0; i < numCeilingLights; i++) {
      const lz = -halfL + 4 + (i * (length - 8)) / Math.max(1, numCeilingLights - 1);
      const pLight = new THREE.PointLight(
        this.theme === "cyberpunk"
          ? i % 2 === 0
            ? 0x227cff
            : 0x08deaa
          : this.theme === "manabie-spark" || this.theme === "season-spring" || this.theme === "season-autumn"
            ? 0xfff0c2
            : 0xffffff,
        this.theme === "cyberpunk" ? 18 : isLightEnv ? 26 : 22,
        26,
        1.5
      );
      pLight.position.set(0, height - 0.55, lz);
      this.roomGroup.add(pLight);

      // Visual ceiling luminaire bar
      const barGeo = this.track(new THREE.BoxGeometry(3.8, 0.08, 0.45));
      const barMat = this.track(
        new THREE.MeshBasicMaterial({
          color:
            this.theme === "cyberpunk"
              ? i % 2 === 0
                ? 0x227cff
                : 0x08deaa
              : this.theme === "manabie-signal"
                ? i % 2 === 0
                  ? 0xc2f5ff
                  : 0xffffff
                : this.theme === "season-spring"
                  ? 0xfef08a
                  : this.theme === "season-summer"
                    ? 0xffffff
                    : this.theme === "season-autumn"
                      ? 0xfde68a
                      : this.theme === "season-winter"
                        ? 0xe0f2fe
                        : this.theme === "manabie-spark"
                          ? 0xfffee6
                          : this.theme === "manabie-groves"
                            ? 0xe6fff8
                            : 0xfff8e7,
        })
      );
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(0, height - 0.06, lz);
      this.roomGroup.add(bar);
    }

    // Floor
    const floorTex = this.track(createFloorTexture(this.theme));
    floorTex.repeat.set(Math.round(width / 2), Math.round(length / 2));
    const floorGeo = this.track(new THREE.PlaneGeometry(width, length));
    const floorMat = this.track(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: this.theme === "cyberpunk" ? 0.28 : isLightEnv ? 0.48 : 0.62,
        metalness: this.theme === "cyberpunk" ? 0.35 : 0.04,
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.roomGroup.add(floor);
    this.floorMesh = floor;

    // Central Signal Ring floor emblem for Manabie Brand rooms
    if (isBrand) {
      const decalTex = this.track(createFloorSignalDecalTexture(this.theme));
      const decalGeo = this.track(new THREE.PlaneGeometry(6.8, 6.8));
      const decalMat = this.track(
        new THREE.MeshBasicMaterial({
          map: decalTex,
          transparent: true,
          depthWrite: false,
        })
      );
      const decal = new THREE.Mesh(decalGeo, decalMat);
      decal.rotation.x = -Math.PI / 2;
      decal.position.set(0, 0.012, 0);
      this.roomGroup.add(decal);
    }

    // Ceiling
    const ceilingGeo = this.track(new THREE.PlaneGeometry(width, length));
    const ceilingMat = this.track(
      new THREE.MeshStandardMaterial({
        color:
          this.theme === "manabie-signal"
            ? 0xffffff
            : this.theme === "manabie-spark"
              ? 0xfffee6
              : this.theme === "manabie-groves"
                ? 0xf9f9f9
                : this.theme === "season-spring"
                  ? 0xfff7e6
                  : this.theme === "season-summer"
                    ? 0x7dd3fc
                    : this.theme === "season-autumn"
                      ? 0xeadbc8
                      : this.theme === "season-winter"
                        ? 0x0f2544
                        : this.theme === "cyberpunk"
                          ? 0x070a14
                          : this.theme === "classic"
                            ? 0x10211d
                            : 0xd6d3cb,
        roughness: 0.9,
      })
    );
    const ceiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = height;
    this.roomGroup.add(ceiling);

    // Walls
    const wallTex = this.track(createWallTexture(this.theme));
    const sideWallMat = this.track(
      new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: this.theme === "cyberpunk" ? 0.5 : 0.85,
        metalness: this.theme === "cyberpunk" ? 0.25 : 0.02,
      })
    );
    const endWallMat = this.track(
      new THREE.MeshStandardMaterial({
        color:
          this.theme === "manabie-signal"
            ? 0xdefeff
            : this.theme === "manabie-spark"
              ? 0xfffee6
              : this.theme === "manabie-groves"
                ? 0xe6fff8
                : this.theme === "season-spring"
                  ? 0xfff5e4
                  : this.theme === "season-summer"
                    ? 0xf0f9ff
                    : this.theme === "season-autumn"
                      ? 0xfbf2e3
                      : this.theme === "season-winter"
                        ? 0xe8f4fd
                        : this.theme === "cyberpunk"
                          ? 0x0d1326
                          : this.theme === "classic"
                            ? 0x142b26
                            : 0xe3dfd6,
        roughness: 0.85,
      })
    );

    // Left Wall
    const sideGeo = this.track(new THREE.PlaneGeometry(length, height));
    const leftWall = new THREE.Mesh(sideGeo, sideWallMat);
    leftWall.position.set(-halfW, height / 2, 0);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    this.roomGroup.add(leftWall);

    // Right Wall
    const rightWall = new THREE.Mesh(sideGeo, sideWallMat);
    rightWall.position.set(halfW, height / 2, 0);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    this.roomGroup.add(rightWall);

    // Back Wall & Front Entrance Wall
    const endGeo = this.track(new THREE.PlaneGeometry(width, height));
    const backWall = new THREE.Mesh(endGeo, endWallMat);
    backWall.position.set(0, height / 2, -halfL);
    backWall.receiveShadow = true;
    this.roomGroup.add(backWall);

    const frontWall = new THREE.Mesh(endGeo, endWallMat);
    frontWall.position.set(0, height / 2, halfL);
    frontWall.rotation.y = Math.PI;
    this.roomGroup.add(frontWall);

    // Trim / Accent strips along walls
    const trimColor =
      this.theme === "manabie-signal"
        ? 0x227cff
        : this.theme === "manabie-spark"
          ? 0x0a2777
          : this.theme === "manabie-groves"
            ? 0x04422f
            : this.theme === "season-spring"
              ? 0xb91c1c
              : this.theme === "season-summer"
                ? 0x0ea5e9
                : this.theme === "season-autumn"
                  ? 0xc2410c
                  : this.theme === "season-winter"
                    ? 0x166534
                    : this.theme === "cyberpunk"
                      ? 0x227cff
                      : this.theme === "classic"
                        ? 0xb8933c
                        : 0x334155;
    const trimMat = this.track(
      this.theme === "cyberpunk"
        ? new THREE.MeshBasicMaterial({ color: trimColor })
        : new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.4, metalness: 0.25 })
    );
    const sideBaseGeo = this.track(new THREE.BoxGeometry(0.08, 0.14, length));
    const leftBase = new THREE.Mesh(sideBaseGeo, trimMat);
    leftBase.position.set(-halfW + 0.04, 0.07, 0);
    const rightBase = new THREE.Mesh(sideBaseGeo, trimMat);
    rightBase.position.set(halfW - 0.04, 0.07, 0);
    this.roomGroup.add(leftBase, rightBase);

    // Room Title Banner on Back Wall & Front Entrance Wall
    const bannerTex = this.track(
      createBannerTexture(this.roomTitle, this.teacherName, this.roomCode, this.theme)
    );
    const bannerGeo = this.track(new THREE.PlaneGeometry(5.6, 1.4));
    const bannerMat = this.track(
      new THREE.MeshBasicMaterial({ map: bannerTex })
    );
    const backBanner = new THREE.Mesh(bannerGeo, bannerMat);
    backBanner.position.set(0, height - 1.1, -halfL + 0.04);
    this.roomGroup.add(backBanner);

    const frontBanner = new THREE.Mesh(bannerGeo, bannerMat);
    frontBanner.position.set(0, 2.75, halfL - 0.04);
    frontBanner.rotation.y = Math.PI;
    this.roomGroup.add(frontBanner);

    // Central Museum Benches
    const benchTopMat = this.track(
      new THREE.MeshStandardMaterial({
        color:
          this.theme === "manabie-signal"
            ? 0xffffff
            : this.theme === "manabie-spark"
              ? 0xfffac2
              : this.theme === "manabie-groves"
                ? 0xc6f7e8
                : this.theme === "season-spring"
                  ? 0xfef08a
                  : this.theme === "season-summer"
                    ? 0xf5e6c8
                    : this.theme === "season-autumn"
                      ? 0xd97706
                      : this.theme === "season-winter"
                        ? 0xf8fafc
                        : this.theme === "cyberpunk"
                          ? 0x1e293b
                          : this.theme === "classic"
                            ? 0x3e2214
                            : 0xd6cfc2,
        roughness: 0.45,
      })
    );
    const benchLegMat = this.track(
      new THREE.MeshStandardMaterial({
        color:
          this.theme === "season-spring"
            ? 0x991b1b
            : this.theme === "season-summer"
              ? 0x0284c7
              : this.theme === "season-autumn"
                ? 0x7c2d12
                : this.theme === "season-winter"
                  ? 0x14532d
                  : isBrand
                    ? this.theme === "manabie-groves"
                      ? 0x04422f
                      : 0x0a2777
                    : 0x1e293b,
        metalness: 0.45,
        roughness: 0.38,
      })
    );
    const benchTopGeo = this.track(new THREE.BoxGeometry(1.1, 0.1, 2.5));
    const benchLegGeo = this.track(new THREE.BoxGeometry(0.85, 0.42, 0.18));

    for (const b of benches) {
      const benchGroup = new THREE.Group();
      benchGroup.position.set(b.x, 0, b.z);
      const top = new THREE.Mesh(benchTopGeo, benchTopMat);
      top.position.y = 0.47;
      top.castShadow = true;
      top.receiveShadow = true;
      const leg1 = new THREE.Mesh(benchLegGeo, benchLegMat);
      leg1.position.set(0, 0.21, -0.9);
      const leg2 = new THREE.Mesh(benchLegGeo, benchLegMat);
      leg2.position.set(0, 0.21, 0.9);
      benchGroup.add(top, leg1, leg2);
      this.roomGroup.add(benchGroup);
    }

    // Build Animated Mana Mascots for Manabie Brand & Seasonal rooms
    if (themeMeta.hasMascots) {
      this.buildMascotKiosks();
    }

    // Build Seasonal 3D Trees, Hanging Lanterns, Beach Props, Snowman & Particles
    if (isSeason) {
      this.buildSeasonalDecor();
    }

    // Build Exhibits
    for (const placement of placements) {
      this.buildExhibitMesh(placement);
    }
  }

  private buildMascotKiosks(): void {
    const sprites = MASCOT_SPRITES[this.theme] ?? MASCOT_SPRITES["manabie-signal"];
    const customGreetings = SEASON_GREETINGS[this.theme];

    const pedestalColor =
      this.theme === "season-spring"
        ? 0xfff8ec
        : this.theme === "season-summer"
          ? 0xf0f9ff
          : this.theme === "season-autumn"
            ? 0xfff7ed
            : this.theme === "season-winter"
              ? 0xf8fafc
              : this.theme === "manabie-spark"
                ? 0xfffee6
                : this.theme === "manabie-groves"
                  ? 0xe6fff8
                  : 0xffffff;
    const capColor =
      this.theme === "season-spring"
        ? 0xdc2626
        : this.theme === "season-summer"
          ? 0x0ea5e9
          : this.theme === "season-autumn"
            ? 0xea580c
            : this.theme === "season-winter"
              ? 0x16a34a
              : this.theme === "manabie-spark"
                ? 0xffe565
                : this.theme === "manabie-groves"
                  ? 0x04422f
                  : 0x227cff;
    const ringColor =
      this.theme === "season-spring"
        ? 0xfacc15
        : this.theme === "season-summer"
          ? 0x14b8a6
          : this.theme === "season-autumn"
            ? 0xf59e0b
            : this.theme === "season-winter"
              ? 0x38bdf8
              : this.theme === "manabie-spark"
                ? 0x227cff
                : 0x08deaa;

    const pedGeo = this.track(new THREE.CylinderGeometry(0.46, 0.52, 0.44, 32));
    const capGeo = this.track(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 32));
    const ringGeo = this.track(new THREE.TorusGeometry(0.56, 0.025, 12, 48));
    ringGeo.rotateX(Math.PI / 2);
    const groundRingGeo = this.track(new THREE.RingGeometry(0.56, 0.64, 36));
    groundRingGeo.rotateX(-Math.PI / 2);

    const pedMat = this.track(
      new THREE.MeshStandardMaterial({ color: pedestalColor, roughness: 0.35 })
    );
    const capMat = this.track(
      new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.3, metalness: 0.15 })
    );
    const groundRingMat = this.track(
      new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.55,
      })
    );
    const spriteGeo = this.track(new THREE.PlaneGeometry(1.36, 1.36));
    const tagGeo = this.track(new THREE.PlaneGeometry(0.96, 0.24));

    this.layout.mascots.forEach((m, idx) => {
      const kiosk = new THREE.Group();
      kiosk.position.set(m.x, 0, m.z);

      const pedestal = new THREE.Mesh(pedGeo, pedMat);
      pedestal.position.y = 0.22;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      kiosk.add(pedestal);

      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.46;
      kiosk.add(cap);

      const groundRing = new THREE.Mesh(groundRingGeo, groundRingMat);
      groundRing.position.y = 0.015;
      kiosk.add(groundRing);

      const haloMat = this.track(
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.88,
        })
      );
      const haloRing = new THREE.Mesh(ringGeo, haloMat);
      haloRing.position.y = 0.52;
      kiosk.add(haloRing);

      // Greeting plaque facing the central aisle
      const greetingText = customGreetings
        ? customGreetings[idx % customGreetings.length]
        : m.greeting;
      const tagTex = this.track(createMascotTagTexture(greetingText, this.theme));
      const tagMat = this.track(
        new THREE.MeshBasicMaterial({ map: tagTex, transparent: true })
      );
      const tag = new THREE.Mesh(tagGeo, tagMat);
      tag.position.set(0, 0.26, m.z > 0 ? -0.54 : 0.54);
      tag.rotation.y = Math.atan2(-m.x, m.z > 0 ? -2 : 2);
      kiosk.add(tag);

      // Mana Mascot Sprite Plane
      const spriteMat = this.track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          alphaTest: 0.08,
          side: THREE.DoubleSide,
          opacity: 0,
        })
      );
      const sprite = new THREE.Mesh(spriteGeo, spriteMat);
      sprite.position.y = 1.22;
      kiosk.add(sprite);

      const url = sprites[m.spriteIndex % sprites.length];
      this.textureLoader.load(
        url,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          this.track(tex);
          spriteMat.map = tex;
          spriteMat.opacity = 1;
          spriteMat.needsUpdate = true;
        },
        undefined,
        () => {
          // ignore load error
        }
      );

      this.roomGroup.add(kiosk);
      this.mascotAnimEntries.push({
        sprite,
        ring: haloRing,
        baseY: 1.22,
        phase: idx * 1.45,
        x: m.x,
        z: m.z,
      });
    });
  }

  private buildSeasonalDecor(): void {
    const { width, length, height, corners } = this.layout;
    const halfL = length / 2;

    if (this.theme === "season-spring") {
      // 1. Hanging Red & Gold Tết Lanterns along the aisle ceiling
      const cordGeo = this.track(new THREE.CylinderGeometry(0.012, 0.012, 0.85, 8));
      const bodyGeo = this.track(new THREE.SphereGeometry(0.32, 18, 14));
      bodyGeo.scale(1, 0.82, 1);
      const capGeo = this.track(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 16));
      const tasselGeo = this.track(new THREE.CylinderGeometry(0.015, 0.05, 0.35, 10));

      const cordMat = this.track(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      const redMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          emissive: 0x991b1b,
          emissiveIntensity: 0.45,
          roughness: 0.35,
        })
      );
      const goldMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          metalness: 0.55,
          roughness: 0.3,
        })
      );

      const lanternPositions = [-halfL + 4.5, 0, halfL - 4.5];
      lanternPositions.forEach((lz, i) => {
        for (const lx of [-2.3, 2.3]) {
          const lantern = new THREE.Group();
          lantern.position.set(lx, height, lz);

          const cord = new THREE.Mesh(cordGeo, cordMat);
          cord.position.y = -0.42;
          const body = new THREE.Mesh(bodyGeo, redMat);
          body.position.y = -0.95;
          const topCap = new THREE.Mesh(capGeo, goldMat);
          topCap.position.y = -0.7;
          const botCap = new THREE.Mesh(capGeo, goldMat);
          botCap.position.y = -1.2;
          const tassel = new THREE.Mesh(tasselGeo, goldMat);
          tassel.position.y = -1.4;

          lantern.add(cord, body, topCap, botCap, tassel);
          this.roomGroup.add(lantern);
          this.swayObjects.push({
            obj: lantern,
            phase: i * 1.1 + lx * 0.4,
            amp: 0.05,
          });
        }
      });

      // 2. Corner Hoa Mai (gold) & Hoa Đào (pink) Blossom Trees in red pots + lì xì envelopes
      const potGeo = this.track(new THREE.CylinderGeometry(0.45, 0.34, 0.55, 20));
      const trunkGeo = this.track(new THREE.CylinderGeometry(0.08, 0.13, 1.55, 12));
      const branchGeo = this.track(new THREE.CylinderGeometry(0.035, 0.06, 0.9, 10));
      const puffGeo = this.track(new THREE.SphereGeometry(0.36, 12, 10));
      const lixiGeo = this.track(new THREE.BoxGeometry(0.09, 0.14, 0.02));

      const potMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 })
      );
      const trunkMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 })
      );
      const maiMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.18,
          roughness: 0.55,
        })
      );
      const daoMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xf472b6,
          emissive: 0xdb2777,
          emissiveIntensity: 0.16,
          roughness: 0.55,
        })
      );
      const lixiMat = this.track(
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );

      corners.forEach((c, idx) => {
        const tree = new THREE.Group();
        tree.position.set(c.x, 0, c.z);

        const pot = new THREE.Mesh(potGeo, potMat);
        pot.position.y = 0.27;
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.25;
        tree.add(pot, trunk);

        const blossomMat = idx % 2 === 0 ? maiMat : daoMat;
        const puffs: [number, number, number, number][] = [
          [0, 2.25, 0, 1.25],
          [-0.45, 2.05, 0.28, 0.95],
          [0.45, 2.1, -0.25, 0.95],
          [0.2, 2.45, 0.32, 0.85],
          [-0.22, 2.4, -0.3, 0.85],
        ];
        for (const [px, py, pz, s] of puffs) {
          const b = new THREE.Mesh(puffGeo, blossomMat);
          b.position.set(px, py, pz);
          b.scale.setScalar(s);
          tree.add(b);
        }

        for (let bIdx = 0; bIdx < 3; bIdx++) {
          const br = new THREE.Mesh(branchGeo, trunkMat);
          const ang = (bIdx * Math.PI * 2) / 3 + idx;
          br.position.set(Math.cos(ang) * 0.28, 1.82, Math.sin(ang) * 0.28);
          br.rotation.z = -Math.cos(ang) * 0.55;
          br.rotation.x = Math.sin(ang) * 0.55;
          tree.add(br);

          const lx = new THREE.Mesh(lixiGeo, lixiMat);
          lx.position.set(Math.cos(ang) * 0.55, 1.86, Math.sin(ang) * 0.55);
          tree.add(lx);
        }

        this.roomGroup.add(tree);
      });

      this.createSeasonalParticles(220, height, width, length, [0xfde047, 0xf9a8d4], 0.14, 0.55, 0.35);
    } else if (this.theme === "season-summer") {
      // 1. 4 Corner Tropical Palm Trees on Sand Mounds
      const sandGeo = this.track(new THREE.CylinderGeometry(0.65, 0.95, 0.24, 24));
      const segGeo = this.track(new THREE.CylinderGeometry(0.11, 0.14, 0.62, 10));
      const frondGeo = this.track(new THREE.ConeGeometry(0.28, 1.45, 5));
      frondGeo.scale(1, 1, 0.18);
      const coconutGeo = this.track(new THREE.SphereGeometry(0.1, 10, 8));

      const sandMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 })
      );
      const barkMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85 })
      );
      const leafMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55, side: THREE.DoubleSide })
      );
      const cocoMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })
      );

      corners.forEach((c, idx) => {
        const palm = new THREE.Group();
        palm.position.set(c.x, 0, c.z);

        const mound = new THREE.Mesh(sandGeo, sandMat);
        mound.position.y = 0.12;
        palm.add(mound);

        // Gently curved trunk toward center
        const leanX = c.x < 0 ? 0.1 : -0.1;
        let topX = 0;
        let topY = 0.25;
        for (let s = 0; s < 5; s++) {
          const seg = new THREE.Mesh(segGeo, barkMat);
          topX += leanX * (s * 0.25);
          topY += 0.52;
          seg.position.set(topX, topY - 0.22, 0);
          seg.rotation.z = -leanX * (0.14 * s);
          palm.add(seg);
        }

        const crownY = topY + 0.05;
        for (let f = 0; f < 6; f++) {
          const ang = (f * Math.PI * 2) / 6 + idx * 0.35;
          const frondHolder = new THREE.Group();
          frondHolder.position.set(topX, crownY, 0);
          frondHolder.rotation.y = ang;

          const frond = new THREE.Mesh(frondGeo, leafMat);
          frond.rotation.z = -Math.PI / 2.65;
          frond.position.set(0.68, -0.1, 0);
          frondHolder.add(frond);
          palm.add(frondHolder);
        }

        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3;
          const coco = new THREE.Mesh(coconutGeo, cocoMat);
          coco.position.set(topX + Math.cos(ang) * 0.16, crownY - 0.12, Math.sin(ang) * 0.16);
          palm.add(coco);
        }

        this.roomGroup.add(palm);
      });

      // 2. Colorful Beach Umbrellas & Beach Balls near front corners
      const poleGeo = this.track(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 10));
      const canopyGeo = this.track(new THREE.ConeGeometry(1.15, 0.45, 8));
      const ballGeo = this.track(new THREE.SphereGeometry(0.24, 16, 14));
      const poleMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
      );
      const umbMats = [
        this.track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 })),
      ];
      const ballMats = [
        this.track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.25 })),
      ];

      [-1, 1].forEach((side, idx) => {
        const umb = new THREE.Group();
        umb.position.set(side * 4.55, 0, halfL - 1.55);
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.y = 1.18;
        const canopy = new THREE.Mesh(canopyGeo, umbMats[idx]);
        canopy.position.y = 2.35;
        umb.rotation.z = side * 0.08;
        umb.add(pole, canopy);
        this.roomGroup.add(umb);

        const ball = new THREE.Mesh(ballGeo, ballMats[idx]);
        ball.position.set(side * 3.85, 0.24, halfL - 1.2);
        this.roomGroup.add(ball);
      });

      this.createSeasonalParticles(160, height, width, length, [0xfde047, 0x7dd3fc], 0.13, 0.2, 0.28, true);
    } else if (this.theme === "season-autumn") {
      // 1. 4 Corner Autumn Maple Trees
      const potGeo = this.track(new THREE.CylinderGeometry(0.45, 0.35, 0.52, 20));
      const trunkGeo = this.track(new THREE.CylinderGeometry(0.11, 0.16, 1.75, 12));
      const canopyGeo = this.track(new THREE.SphereGeometry(0.56, 14, 12));
      const leafCarpetGeo = this.track(new THREE.CircleGeometry(0.95, 16));
      leafCarpetGeo.rotateX(-Math.PI / 2);

      const potMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 })
      );
      const trunkMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
      );
      const foliageMats = [
        this.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 })),
      ];
      const carpetMat = this.track(
        new THREE.MeshBasicMaterial({
          color: 0xea580c,
          transparent: true,
          opacity: 0.32,
        })
      );

      corners.forEach((c, idx) => {
        const tree = new THREE.Group();
        tree.position.set(c.x, 0, c.z);

        const carpet = new THREE.Mesh(leafCarpetGeo, carpetMat);
        carpet.position.y = 0.014;
        const pot = new THREE.Mesh(potGeo, potMat);
        pot.position.y = 0.26;
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.y = 1.32;
        tree.add(carpet, pot, trunk);

        const puffs: [number, number, number, number][] = [
          [0, 2.55, 0, 1.2],
          [-0.45, 2.28, 0.25, 0.92],
          [0.45, 2.32, -0.22, 0.92],
          [0.18, 2.78, 0.28, 0.85],
          [-0.2, 2.72, -0.26, 0.85],
        ];
        puffs.forEach(([px, py, pz, s], pIdx) => {
          const leaf = new THREE.Mesh(
            canopyGeo,
            foliageMats[(idx + pIdx) % foliageMats.length]
          );
          leaf.position.set(px, py, pz);
          leaf.scale.setScalar(s);
          tree.add(leaf);
        });

        this.roomGroup.add(tree);
      });

      this.createSeasonalParticles(230, height, width, length, [0xf59e0b, 0xea580c, 0xdc2626], 0.16, 0.65, 0.42);
    } else if (this.theme === "season-winter") {
      // 1. 4 Corner Decorated Christmas Trees + Wrapped Gift Boxes
      const potGeo = this.track(new THREE.CylinderGeometry(0.32, 0.28, 0.4, 16));
      const cone1Geo = this.track(new THREE.ConeGeometry(0.92, 1.25, 18));
      const cone2Geo = this.track(new THREE.ConeGeometry(0.72, 1.05, 18));
      const cone3Geo = this.track(new THREE.ConeGeometry(0.48, 0.85, 18));
      const starGeo = this.track(new THREE.OctahedronGeometry(0.16, 0));
      const baubleGeo = this.track(new THREE.SphereGeometry(0.065, 10, 8));
      const giftGeo = this.track(new THREE.BoxGeometry(0.34, 0.28, 0.34));

      const trunkMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 })
      );
      const pineMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 })
      );
      const starMat = this.track(
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xeab308,
          emissiveIntensity: 0.65,
          roughness: 0.2,
        })
      );
      const baubleMats = [
        this.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.2 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.2 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4, roughness: 0.2 })),
      ];
      const giftMats = [
        this.track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0x227cff, roughness: 0.4 })),
        this.track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })),
      ];

      corners.forEach((c, idx) => {
        const xmas = new THREE.Group();
        xmas.position.set(c.x, 0, c.z);

        const base = new THREE.Mesh(potGeo, trunkMat);
        base.position.y = 0.2;
        const t1 = new THREE.Mesh(cone1Geo, pineMat);
        t1.position.y = 1.02;
        const t2 = new THREE.Mesh(cone2Geo, pineMat);
        t2.position.y = 1.72;
        const t3 = new THREE.Mesh(cone3Geo, pineMat);
        t3.position.y = 2.34;
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.y = 2.86;
        xmas.add(base, t1, t2, t3, star);

        // Ornaments on tiers
        for (let b = 0; b < 9; b++) {
          const ang = (b * Math.PI * 2) / 4.5 + idx;
          const tier = b < 5 ? 0 : 1;
          const r = tier === 0 ? 0.62 : 0.44;
          const y = tier === 0 ? 0.96 : 1.68;
          const orb = new THREE.Mesh(baubleGeo, baubleMats[b % baubleMats.length]);
          orb.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
          xmas.add(orb);
        }

        // Gift boxes around base
        const gDir = c.x < 0 ? 1 : -1;
        for (let g = 0; g < 2; g++) {
          const gift = new THREE.Mesh(giftGeo, giftMats[(idx + g) % giftMats.length]);
          gift.position.set(gDir * (0.45 + g * 0.3), 0.14, g === 0 ? 0.45 : -0.35);
          gift.rotation.y = g * 0.5;
          xmas.add(gift);
        }

        this.roomGroup.add(xmas);
      });

      // 2. Cute 3D Snowman near front-right entrance corner
      const snowman = new THREE.Group();
      snowman.position.set(4.5, 0, halfL - 1.5);
      snowman.rotation.y = -0.6;

      const snowMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 })
      );
      const coalMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      const carrotMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
      );
      const scarfMat = this.track(
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 })
      );

      const sBot = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.45, 18, 16)), snowMat);
      sBot.position.y = 0.42;
      const sMid = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.33, 18, 16)), snowMat);
      sMid.position.y = 1.04;
      const sHead = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.24, 18, 16)), snowMat);
      sHead.position.y = 1.52;

      const scarf = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.23, 0.055, 10, 24)), scarfMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.32;

      const nose = new THREE.Mesh(this.track(new THREE.ConeGeometry(0.04, 0.22, 10)), carrotMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 1.52, 0.28);

      const eyeGeo = this.track(new THREE.SphereGeometry(0.028, 8, 8));
      const eyeL = new THREE.Mesh(eyeGeo, coalMat);
      eyeL.position.set(-0.08, 1.58, 0.21);
      const eyeR = new THREE.Mesh(eyeGeo, coalMat);
      eyeR.position.set(0.08, 1.58, 0.21);

      const brim = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 16)), coalMat);
      brim.position.y = 1.72;
      const crown = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 16)), coalMat);
      crown.position.y = 1.86;

      snowman.add(sBot, sMid, sHead, scarf, nose, eyeL, eyeR, brim, crown);
      this.roomGroup.add(snowman);

      // 3. Warm fairy-light orbs along upper wall trim
      const fairyGeo = this.track(new THREE.SphereGeometry(0.06, 8, 8));
      const fairyMat = this.track(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      for (let fz = -halfL + 2; fz <= halfL - 2; fz += 2.8) {
        for (const fx of [-width / 2 + 0.18, width / 2 - 0.18]) {
          const orb = new THREE.Mesh(fairyGeo, fairyMat);
          orb.position.set(fx, height - 0.22, fz);
          this.roomGroup.add(orb);
        }
      }

      this.createSeasonalParticles(340, height, width, length, [0xffffff, 0xe0f2fe], 0.13, 0.85, 0.22);
    }
  }

  private createSeasonalParticles(
    count: number,
    height: number,
    width: number,
    length: number,
    palette: number[],
    size: number,
    fallSpeed: number,
    swayAmp: number,
    isFloatUp = false
  ): void {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);
    const phases = new Float32Array(count);

    const colorObj = new THREE.Color();
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * (width - 1.2);
      positions[i * 3 + 1] = Math.random() * (height - 0.4) + 0.15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * (length - 1.2);

      colorObj.setHex(palette[i % palette.length]);
      colors[i * 3] = colorObj.r;
      colors[i * 3 + 1] = colorObj.g;
      colors[i * 3 + 2] = colorObj.b;

      speeds[i] = fallSpeed * (0.65 + Math.random() * 0.7);
      drifts[i] = 0.6 + Math.random() * 0.9;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = this.track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const tex = this.track(createParticleTexture());
    const mat = this.track(
      new THREE.PointsMaterial({
        size,
        map: tex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );

    const points = new THREE.Points(geo, mat);
    this.roomGroup.add(points);
    this.seasonalParticles = {
      points,
      speeds,
      drifts,
      phases,
      swayAmp,
      isFloatUp,
    };
  }

  private buildExhibitMesh(placement: ExhibitPlacement): void {
    const { exhibit, x, y, z, rotY } = placement;
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    const frameW = 2.76;
    const frameH = 1.84;

    const frameColor =
      this.theme === "season-spring"
        ? 0x7f1d1d
        : this.theme === "season-summer"
          ? 0x0369a1
          : this.theme === "season-autumn"
            ? 0x7c2d12
            : this.theme === "season-winter"
              ? 0x14532d
              : this.theme === "manabie-signal" || this.theme === "manabie-spark"
                ? 0x0a2777
                : this.theme === "manabie-groves"
                  ? 0x04422f
                  : this.theme === "classic"
                    ? 0xc49b3d
                    : this.theme === "cyberpunk"
                      ? 0x1e293b
                      : 0x1f2937;

    // Outer beveled-look frame
    const frameGeo = this.track(new THREE.BoxGeometry(frameW, frameH, 0.1));
    const frameMat = this.track(
      new THREE.MeshStandardMaterial({
        color: frameColor,
        roughness: this.theme === "classic" ? 0.32 : 0.45,
        metalness: this.theme === "classic" ? 0.72 : 0.3,
      })
    );
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.castShadow = true;
    group.add(frame);

    // Inner matte board
    const matGeo = this.track(new THREE.PlaneGeometry(2.54, 1.62));
    const matMat = this.track(
      new THREE.MeshStandardMaterial({
        color: this.theme === "cyberpunk" ? 0x090d1a : 0xffffff,
        roughness: 0.9,
      })
    );
    const matBoard = new THREE.Mesh(matGeo, matMat);
    matBoard.position.z = 0.052;
    group.add(matBoard);

    // Glow border (shown on hover)
    const glowGeo = this.track(new THREE.BoxGeometry(frameW + 0.14, frameH + 0.14, 0.04));
    const glowColor =
      this.theme === "season-spring"
        ? 0xfacc15
        : this.theme === "season-summer"
          ? 0xfde047
          : this.theme === "season-autumn"
            ? 0xf59e0b
            : this.theme === "season-winter"
              ? 0x7dd3fc
              : this.theme === "manabie-signal" || this.theme === "manabie-groves"
                ? 0x08deaa
                : this.theme === "manabie-spark"
                  ? 0xffe565
                  : this.theme === "cyberpunk"
                    ? 0x227cff
                    : this.theme === "classic"
                      ? 0xffe565
                      : 0x227cff;
    const glowMat = this.track(
      new THREE.MeshBasicMaterial({
        color: glowColor,
        transparent: true,
        opacity: 0,
      })
    );
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.position.z = -0.02;
    group.add(glowMesh);

    // Artwork Canvas Plane
    const artW = 2.36;
    const artH = 1.44;
    const artGeo = this.track(new THREE.PlaneGeometry(artW, artH));
    const fallbackTex = this.track(createWebPreviewTexture(exhibit, this.theme));
    const artMat = this.track(
      new THREE.MeshStandardMaterial({
        map: fallbackTex,
        roughness: 0.4,
        metalness: 0.02,
      })
    );
    const artPlane = new THREE.Mesh(artGeo, artMat);
    artPlane.position.z = 0.058;
    artPlane.userData = { exhibitId: exhibit.id };
    group.add(artPlane);

    // Load real image texture for Digital Art or custom Thumbnail
    const imgSrc =
      exhibit.type === "digital-art" ? exhibit.imageUrl : exhibit.thumbnailUrl;
    if (imgSrc) {
      this.textureLoader.load(
        imgSrc,
        (loadedTex) => {
          if (this.disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          this.track(loadedTex);
          artMat.map = loadedTex;
          artMat.needsUpdate = true;

          // Preserve natural image aspect ratio inside matte area
          const img = loadedTex.image as { width?: number; height?: number } | undefined;
          if (img?.width && img?.height) {
            const imgAspect = img.width / img.height;
            const maxAspect = artW / artH;
            if (imgAspect > maxAspect) {
              artPlane.scale.set(1, maxAspect / imgAspect, 1);
            } else {
              artPlane.scale.set(imgAspect / maxAspect, 1, 1);
            }
          }
        },
        undefined,
        () => {
          // Keep procedural fallback preview texture on error
        }
      );
    }

    // Museum Wall Plaque below the frame
    const plaqueTex = this.track(createPlaqueTexture(exhibit, this.theme));
    const plaqueGeo = this.track(new THREE.PlaneGeometry(1.05, 0.37));
    const plaqueMat = this.track(
      new THREE.MeshBasicMaterial({ map: plaqueTex })
    );
    const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaque.position.set(0, -1.22, 0.03);
    group.add(plaque);

    // Dedicated gallery spotlight bar above each frame
    const sconceGeo = this.track(new THREE.BoxGeometry(0.7, 0.05, 0.16));
    const sconceMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 })
    );
    const sconce = new THREE.Mesh(sconceGeo, sconceMat);
    sconce.position.set(0, frameH / 2 + 0.25, 0.25);
    group.add(sconce);

    const bulbGeo = this.track(new THREE.PlaneGeometry(0.56, 0.06));
    const bulbMat = this.track(
      new THREE.MeshBasicMaterial({
        color: this.theme === "cyberpunk" ? 0x67e8f9 : 0xfff3c4,
      })
    );
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(0, frameH / 2 + 0.22, 0.25);
    group.add(bulb);

    this.exhibitsGroup.add(group);
    this.hitMeshes.push(artPlane);
    this.exhibitEntries.push({
      exhibit,
      placement,
      group,
      hitMesh: artPlane,
      glowMesh,
    });
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener("pointerdown", this.onPointerDown);
    dom.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("pointerlockchange", this.onPointerLockChange);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.onPointerDown);
    dom.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerUp);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("pointerlockchange", this.onPointerLockChange);
  }

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.04, 6);
    this.targetFov = THREE.MathUtils.clamp(this.targetFov + delta, MIN_FOV, MAX_FOV);
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.callbacks.onPointerLockChange?.(locked);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const active = document.activeElement;
    if (
      active &&
      (active.tagName === "INPUT" ||
        active.tagName === "TEXTAREA" ||
        active.tagName === "SELECT")
    ) {
      return;
    }
    if (e.code === "Equal" || e.code === "NumpadAdd") {
      this.zoomIn();
      return;
    }
    if (e.code === "Minus" || e.code === "NumpadSubtract") {
      this.zoomOut();
      return;
    }
    if (e.code === "Digit0" || e.code === "Numpad0") {
      this.resetZoom();
      return;
    }
    this.keys.add(e.code);
    if (
      [
        "KeyW",
        "KeyA",
        "KeyS",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
      ].includes(e.code)
    ) {
      this.glideTarget = null;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.dragPointerId = null;
      this.isDragging = false;
      this.dragMoved = true;
      return;
    }
    if (this.activePointers.size === 1) {
      this.dragPointerId = e.pointerId;
      this.isDragging = true;
      this.dragMoved = false;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointer = { x: e.clientX, y: e.clientY };
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerClient = { x: e.clientX, y: e.clientY };
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.lastPinchDist !== null) {
          const delta = (this.lastPinchDist - dist) * 0.14;
          this.targetFov = THREE.MathUtils.clamp(
            this.targetFov + delta,
            MIN_FOV,
            MAX_FOV
          );
        }
        this.lastPinchDist = dist;
        return;
      }
    }

    if (document.pointerLockElement === this.renderer.domElement) {
      this.yaw -= e.movementX * 0.0022;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * 0.0022,
        -1.05,
        1.05
      );
      return;
    }

    if (this.isDragging && e.pointerId === this.dragPointerId) {
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };

      if (
        this.pointerDownPos &&
        Math.hypot(
          e.clientX - this.pointerDownPos.x,
          e.clientY - this.pointerDownPos.y
        ) > 6
      ) {
        this.dragMoved = true;
      }

      this.yaw += dx * 0.0032;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0028, -1.05, 1.05);
      this.glideTarget = null;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = null;
    }
    if (!this.isDragging || e.pointerId !== this.dragPointerId) return;
    this.dragPointerId = null;
    this.isDragging = false;

    const wasClick = !this.dragMoved;
    this.pointerDownPos = null;
    if (!wasClick) return;

    // Ignore clicks outside canvas
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      return;
    }

    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    const artHits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (artHits.length > 0) {
      const id = artHits[0].object.userData?.exhibitId as string | undefined;
      if (id) {
        const entry = this.exhibitEntries.find((en) => en.exhibit.id === id);
        if (entry) {
          this.focusExhibit(id);
          this.callbacks.onSelectExhibit(entry.exhibit);
          return;
        }
      }
    }

    // Floor click-to-walk
    if (this.floorMesh) {
      const floorHits = this.raycaster.intersectObject(this.floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const clamped = this.clampToRoom(pt.x, pt.z);
        this.glideTarget = { x: clamped.x, z: clamped.z };
        if (this.targetRing) {
          this.targetRing.position.set(clamped.x, 0.025, clamped.z);
          this.targetRingTimer = 1.0;
        }
      }
    }
  };

  private clampToRoom(x: number, z: number): { x: number; z: number } {
    const marginX = this.layout.width / 2 - 1.05;
    const marginZ = this.layout.length / 2 - 1.05;
    let cx = THREE.MathUtils.clamp(x, -marginX, marginX);
    let cz = THREE.MathUtils.clamp(z, -marginZ, marginZ);

    // Gentle bench push-out collision
    for (const b of this.layout.benches) {
      const dx = cx - b.x;
      const dz = cz - b.z;
      const halfBX = 0.85;
      const halfBZ = 1.55;
      if (Math.abs(dx) < halfBX && Math.abs(dz) < halfBZ) {
        if (halfBX - Math.abs(dx) < halfBZ - Math.abs(dz)) {
          cx = b.x + (dx >= 0 ? halfBX : -halfBX);
        } else {
          cz = b.z + (dz >= 0 ? halfBZ : -halfBZ);
        }
      }
    }

    // Mascot pedestal push-out collision
    if (ROOM_THEMES[this.theme]?.hasMascots) {
      const minDist = 0.88;
      for (const m of this.layout.mascots) {
        const dx = cx - m.x;
        const dz = cz - m.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.0001 && dist < minDist) {
          cx = m.x + (dx / dist) * minDist;
          cz = m.z + (dz / dist) * minDist;
        } else if (dist <= 0.0001) {
          cx = m.x + minDist;
        }
      }
    }

    // Seasonal corner trees / props push-out collision
    if (ROOM_THEMES[this.theme]?.category === "season") {
      const obstacles = [...this.layout.corners];
      if (this.theme === "season-winter") {
        obstacles.push({ x: 4.5, z: this.layout.length / 2 - 1.5 });
      }
      const minDist = 1.15;
      for (const obs of obstacles) {
        const dx = cx - obs.x;
        const dz = cz - obs.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.0001 && dist < minDist) {
          cx = obs.x + (dx / dist) * minDist;
          cz = obs.z + (dz / dist) * minDist;
        } else if (dist <= 0.0001) {
          cx = obs.x + minDist;
        }
      }
    }

    return { x: cx, z: cz };
  }

  private updateHover(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    } else {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    }

    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    const hitId =
      hits.length > 0
        ? (hits[0].object.userData?.exhibitId as string | undefined) ?? null
        : null;

    if (hitId !== this.hoveredId) {
      this.hoveredId = hitId;
      this.renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
    }

    for (const entry of this.exhibitEntries) {
      const mat = entry.glowMesh.material as THREE.MeshBasicMaterial;
      const targetOpacity = entry.exhibit.id === this.hoveredId ? 0.65 : 0;
      mat.opacity += (targetOpacity - mat.opacity) * 0.2;
    }

    if (this.hoveredId) {
      const entry = this.exhibitEntries.find(
        (e) => e.exhibit.id === this.hoveredId
      );
      if (entry) {
        this.callbacks.onHoverExhibit?.({
          exhibit: entry.exhibit,
          screenX: this.pointerClient.x,
          screenY: this.pointerClient.y,
        });
        return;
      }
    }
    this.callbacks.onHoverExhibit?.(null);
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.animFrameId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);

    // Keyboard & virtual joystick movement
    let forward = this.virtualMove.forward;
    let strafe = this.virtualMove.strafe;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) forward += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) forward -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) strafe += 1;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) strafe -= 1;

    const speed = 5.4;
    if (forward !== 0 || strafe !== 0) {
      const dirF = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const dirR = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const move = new THREE.Vector3()
        .addScaledVector(dirF, forward)
        .addScaledVector(dirR, strafe);
      if (move.lengthSq() > 1) move.normalize();
      this.velocity.lerp(move.multiplyScalar(speed), 1 - Math.exp(-10 * dt));
    } else {
      this.velocity.lerp(new THREE.Vector3(0, 0, 0), 1 - Math.exp(-12 * dt));
    }

    if (this.velocity.lengthSq() > 0.0005) {
      const next = this.clampToRoom(
        this.camera.position.x + this.velocity.x * dt,
        this.camera.position.z + this.velocity.z * dt
      );
      this.camera.position.x = next.x;
      this.camera.position.z = next.z;
    }

    // Smooth glide to clicked floor or focused artwork
    if (this.glideTarget) {
      const lerpFactor = 1 - Math.exp(-5.5 * dt);
      this.camera.position.x = THREE.MathUtils.lerp(
        this.camera.position.x,
        this.glideTarget.x,
        lerpFactor
      );
      this.camera.position.z = THREE.MathUtils.lerp(
        this.camera.position.z,
        this.glideTarget.z,
        lerpFactor
      );

      if (this.glideTarget.yaw !== undefined) {
        // Shortest angular interpolation
        let diff = this.glideTarget.yaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * lerpFactor;
      }
      if (this.glideTarget.pitch !== undefined) {
        this.pitch = THREE.MathUtils.lerp(
          this.pitch,
          this.glideTarget.pitch,
          lerpFactor
        );
      }

      const distLeft = Math.hypot(
        this.camera.position.x - this.glideTarget.x,
        this.camera.position.z - this.glideTarget.z
      );
      if (distLeft < 0.04) {
        this.glideTarget = null;
      }
    }

    if (this.virtualTurn !== 0) {
      this.yaw += this.virtualTurn * 1.9 * dt;
    }

    this.camera.rotation.set(this.pitch, this.yaw, 0);

    // Smooth optical FOV zoom interpolation
    if (Math.abs(this.camera.fov - this.targetFov) > 0.04) {
      this.camera.fov = THREE.MathUtils.lerp(
        this.camera.fov,
        this.targetFov,
        1 - Math.exp(-10 * dt)
      );
      this.camera.updateProjectionMatrix();
      const pct = Math.round((DEFAULT_FOV / this.camera.fov) * 100);
      if (pct !== this.lastZoomEmit) {
        this.lastZoomEmit = pct;
        this.callbacks.onZoomChange?.(pct);
      }
    }

    // Target ring animation
    if (this.targetRing && this.targetRingTimer > 0) {
      this.targetRingTimer = Math.max(0, this.targetRingTimer - dt * 1.4);
      const mat = this.targetRing.material as THREE.MeshBasicMaterial;
      mat.opacity = this.targetRingTimer * 0.85;
      const scale = 1 + (1 - this.targetRingTimer) * 0.7;
      this.targetRing.scale.set(scale, scale, scale);
    }

    // Animate 3D Mana Mascots (gentle float, subtle halo pulse, face camera)
    const elapsed = this.clock.elapsedTime;
    if (this.mascotAnimEntries.length > 0) {
      for (const entry of this.mascotAnimEntries) {
        entry.sprite.position.y =
          entry.baseY + Math.sin(elapsed * 2.2 + entry.phase) * 0.065;
        entry.sprite.rotation.y = Math.atan2(
          this.camera.position.x - entry.x,
          this.camera.position.z - entry.z
        );
        const haloPulse = 1 + Math.sin(elapsed * 2.8 + entry.phase) * 0.05;
        entry.ring.scale.set(haloPulse, 1, haloPulse);
      }
    }

    // Sway hanging seasonal lanterns
    if (this.swayObjects.length > 0) {
      for (const s of this.swayObjects) {
        s.obj.rotation.z = Math.sin(elapsed * 1.4 + s.phase) * s.amp;
      }
    }

    // Animate seasonal falling petals / leaves / snow / summer sparkles
    if (this.seasonalParticles) {
      const { points, speeds, drifts, phases, swayAmp, isFloatUp } =
        this.seasonalParticles;
      const posAttr = points.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const topY = this.layout.height - 0.25;
      const halfW = this.layout.width / 2 - 0.5;
      const halfL = this.layout.length / 2 - 0.5;

      for (let i = 0; i < speeds.length; i++) {
        const ix = i * 3;
        if (isFloatUp) {
          arr[ix + 1] += Math.sin(elapsed * drifts[i] + phases[i]) * speeds[i] * dt * 1.2;
          if (arr[ix + 1] < 0.2) arr[ix + 1] = topY - 0.4;
          if (arr[ix + 1] > topY) arr[ix + 1] = 0.25;
        } else {
          arr[ix + 1] -= speeds[i] * dt;
          if (arr[ix + 1] < 0.08) {
            arr[ix + 1] = topY;
          }
        }
        arr[ix] += Math.sin(elapsed * drifts[i] + phases[i]) * swayAmp * dt;
        arr[ix + 2] += Math.cos(elapsed * drifts[i] * 0.8 + phases[i]) * swayAmp * dt;
        if (arr[ix] > halfW) arr[ix] = -halfW;
        if (arr[ix] < -halfW) arr[ix] = halfW;
        if (arr[ix + 2] > halfL) arr[ix + 2] = -halfL;
        if (arr[ix + 2] < -halfL) arr[ix + 2] = halfL;
      }
      posAttr.needsUpdate = true;
    }

    this.updateHover();

    // Emit pose at ~15 Hz for 2D minimap
    const now = performance.now();
    if (now - this.lastPoseEmit > 65) {
      this.lastPoseEmit = now;
      this.callbacks.onPoseChange?.({
        x: this.camera.position.x,
        z: this.camera.position.z,
        yaw: this.yaw,
      });
    }

    this.renderer.render(this.scene, this.camera);
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animFrameId);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.disposeTracked();
    if (this.targetRing) {
      this.targetRing.geometry.dispose();
      (this.targetRing.material as THREE.Material).dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
