import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Fog,
  Group,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { AGENTS, type AlertKind, type CoreEvent } from './agents';

export type CoreSceneOptions = {
  compact: boolean;
  reducedMotion: boolean;
  /** Keep a simulated stream of alerts going (the dashboard feeds real events instead). */
  autoSpawn: boolean;
  labels?: (HTMLElement | null)[];
  onEvent?: (event: CoreEvent) => void;
  onLost?: () => void;
};

export type CoreScene = {
  spawn: (kind: AlertKind) => void;
  setPaused: (paused: boolean) => void;
  setPointer: (x: number, y: number) => void;
  dispose: () => void;
};

const SHIELD_RADIUS = 4.2;
// The shield plus room for its ripples and the camera's parallax drift.
const FIT_RADIUS = SHIELD_RADIUS + 0.6;
const SPAWN_RADIUS = 9.5;
const TRAIL = 18;
const TAINT_SHARE = 0.32;
const CRITICAL = new Color(0xe5636a);
const WHITE = new Color(0xffffff);
const GREY = new Color(0x9a9a9a);
const WORLD_UP = new Vector3(0, 1, 0);

// Tilts keep each orbit's projected minor axis wider than the core, so agents never pass in front of it.
const RINGS = [
  { radius: 2.05, tiltX: 0.72, tiltZ: 0.38, speed: 0.34, agents: [0, 4] },
  { radius: 2.75, tiltX: 0.96, tiltZ: -0.58, speed: -0.24, agents: [1, 2] },
  { radius: 3.45, tiltX: 1.1, tiltZ: 0.92, speed: 0.16, agents: [3] },
];

function dotTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

function ringTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  context.strokeStyle = 'rgba(255,255,255,1)';
  context.lineWidth = 3;
  context.beginPath();
  context.arc(64, 64, 58, 0, Math.PI * 2);
  context.stroke();
  return new CanvasTexture(canvas);
}

function fibonacciSphere(count: number, radius: number): Float32Array {
  const points = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points[i * 3] = Math.cos(theta) * r * radius;
    points[i * 3 + 1] = y * radius;
    points[i * 3 + 2] = Math.sin(theta) * r * radius;
  }
  return points;
}

function randomDirection(target: Vector3): Vector3 {
  // Mostly from the front half, so alerts are seen arriving rather than hidden behind the core.
  const theta = Math.random() * Math.PI * 2;
  const y = Math.random() * 1.5 - 0.75;
  const r = Math.sqrt(1 - y * y);
  return target.set(Math.cos(theta) * r, y, Math.abs(Math.sin(theta) * r) * 0.9 + 0.1).normalize();
}

function bezier(out: Vector3, p0: Vector3, p1: Vector3, p2: Vector3, t: number): Vector3 {
  const u = 1 - t;
  return out.set(
    u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
    u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z,
  );
}

const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type Phase = 'approach' | 'deflect' | 'route' | 'commit' | 'fade';

type Particle = {
  active: boolean;
  phase: Phase;
  kind: AlertKind;
  t: number;
  duration: number;
  agent: number;
  p0: Vector3;
  p1: Vector3;
  p2: Vector3;
  head: Vector3;
  color: Color;
  fade: number;
  trail: Float32Array;
  trailCount: number;
  line: Line;
  positions: Float32BufferAttribute;
  colors: Float32BufferAttribute;
};

type Agent = {
  mesh: Mesh;
  halo: Sprite;
  haloMaterial: SpriteMaterial;
  spokeMaterial: LineBasicMaterial;
  spokePositions: Float32BufferAttribute;
  angle: number;
  speed: number;
  radius: number;
  pulse: number;
  world: Vector3;
};

type Burst<T extends Object3D, M> = { object: T; material: M; t: number; active: boolean };

export function createAgentCoreScene(canvas: HTMLCanvasElement, options: CoreSceneOptions): CoreScene {
  const { compact, reducedMotion } = options;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const fog = new Fog(0x000000, 16, 24);
  scene.fog = fog;
  const camera = new PerspectiveCamera(35, 1, 0.1, 80);
  const origin = new Vector3(0, 0, 0);

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };
  const dot = keep(dotTexture());
  const ring = keep(ringTexture());

  const world = new Group();
  scene.add(world);

  // The core: the orchestrator every verdict passes through.
  const core = new Mesh(
    keep(new IcosahedronGeometry(1.1, 1)),
    keep(new MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.32 })),
  );
  world.add(core);
  const heart = new Mesh(
    keep(new SphereGeometry(0.2, 24, 24)),
    keep(new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })),
  );
  world.add(heart);
  const glowMaterial = keep(
    new ShaderMaterial({
      uniforms: { uIntensity: { value: 0.6 } },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vView;
        void main() {
          float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.2);
          gl_FragColor = vec4(vec3(1.0) * rim * uIntensity, rim * uIntensity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: BackSide,
    }),
  );
  world.add(new Mesh(keep(new SphereGeometry(1.45, 48, 48)), glowMaterial));

  // Shield: the input sanitizer (SC1) every alert crosses first.
  const shieldGeometry = keep(new BufferGeometry());
  shieldGeometry.setAttribute(
    'position',
    new Float32BufferAttribute(fibonacciSphere(compact ? 520 : 1100, SHIELD_RADIUS), 3),
  );
  const shield = new Points(
    shieldGeometry,
    keep(
      new PointsMaterial({
        size: compact ? 0.06 : 0.055,
        map: dot,
        color: 0xffffff,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    ),
  );
  world.add(shield);

  // A little depth: faint dust beyond the shield.
  const dustCount = compact ? 60 : 160;
  const dustPositions = new Float32Array(dustCount * 3);
  const dust = new Vector3();
  for (let i = 0; i < dustCount; i += 1) {
    randomDirection(dust);
    dust.z = Math.random() * 2 - 1;
    dust.normalize().multiplyScalar(5.5 + Math.random() * 6);
    dustPositions.set([dust.x, dust.y, dust.z], i * 3);
  }
  const dustGeometry = keep(new BufferGeometry());
  dustGeometry.setAttribute('position', new Float32BufferAttribute(dustPositions, 3));
  world.add(
    new Points(
      dustGeometry,
      keep(
        new PointsMaterial({
          size: 0.05,
          map: dot,
          color: 0xffffff,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        }),
      ),
    ),
  );

  // Orbits with the specialist agents, and a spoke from each agent to the core.
  const orbitMaterial = keep(new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13 }));
  const agentGeometry = keep(new SphereGeometry(0.085, 16, 16));
  const agentMaterial = keep(new MeshBasicMaterial({ color: 0xffffff }));
  const agents: Agent[] = [];
  for (const config of RINGS) {
    const orbit = new Group();
    orbit.rotation.set(config.tiltX, 0, config.tiltZ);
    world.add(orbit);
    const circle: number[] = [];
    for (let i = 0; i < 160; i += 1) {
      const angle = (i / 160) * Math.PI * 2;
      circle.push(Math.cos(angle) * config.radius, Math.sin(angle) * config.radius, 0);
    }
    const orbitGeometry = keep(new BufferGeometry());
    orbitGeometry.setAttribute('position', new Float32BufferAttribute(circle, 3));
    orbit.add(new LineLoop(orbitGeometry, orbitMaterial));

    config.agents.forEach((index, slot) => {
      const mesh = new Mesh(agentGeometry, agentMaterial);
      const haloMaterial = keep(
        new SpriteMaterial({
          map: dot,
          color: 0xffffff,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      );
      const halo = new Sprite(haloMaterial);
      halo.scale.setScalar(0.55);
      orbit.add(mesh, halo);

      const spokeGeometry = keep(new BufferGeometry());
      const spokePositions = new Float32BufferAttribute(new Float32Array(6), 3);
      spokePositions.setUsage(DynamicDrawUsage);
      spokeGeometry.setAttribute('position', spokePositions);
      const spokeMaterial = keep(
        new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, depthWrite: false }),
      );
      const spoke = new Line(spokeGeometry, spokeMaterial);
      spoke.frustumCulled = false;
      scene.add(spoke);

      agents[index] = {
        mesh,
        halo,
        haloMaterial,
        spokeMaterial,
        spokePositions,
        angle: slot * Math.PI + index * 0.7,
        speed: config.speed,
        radius: config.radius,
        pulse: 0,
        world: new Vector3(),
      };
    });
  }

  // Alerts: comet trails that either reach an agent and the core, or stop at the shield.
  const particleCount = compact ? 26 : 44;
  const lineMaterial = keep(
    new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }),
  );
  const particles: Particle[] = [];
  for (let i = 0; i < particleCount; i += 1) {
    const geometry = keep(new BufferGeometry());
    const positions = new Float32BufferAttribute(new Float32Array(TRAIL * 3), 3);
    const colors = new Float32BufferAttribute(new Float32Array(TRAIL * 3), 3);
    positions.setUsage(DynamicDrawUsage);
    colors.setUsage(DynamicDrawUsage);
    geometry.setAttribute('position', positions);
    geometry.setAttribute('color', colors);
    const line = new Line(geometry, lineMaterial);
    line.visible = false;
    line.frustumCulled = false;
    scene.add(line);
    particles.push({
      active: false,
      phase: 'approach',
      kind: 'clean',
      t: 0,
      duration: 1,
      agent: 0,
      p0: new Vector3(),
      p1: new Vector3(),
      p2: new Vector3(),
      head: new Vector3(),
      color: new Color(),
      fade: 1,
      trail: new Float32Array(TRAIL * 3),
      trailCount: 0,
      line,
      positions,
      colors,
    });
  }

  const headGeometry = keep(new BufferGeometry());
  const headPositions = new Float32BufferAttribute(new Float32Array(particleCount * 3), 3);
  const headColors = new Float32BufferAttribute(new Float32Array(particleCount * 3), 3);
  headPositions.setUsage(DynamicDrawUsage);
  headColors.setUsage(DynamicDrawUsage);
  headGeometry.setAttribute('position', headPositions);
  headGeometry.setAttribute('color', headColors);
  const heads = new Points(
    headGeometry,
    keep(
      new PointsMaterial({
        size: compact ? 0.2 : 0.17,
        map: dot,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  );
  heads.frustumCulled = false;
  scene.add(heads);

  // Bursts: red ripples where the shield stops an alert, white rings when the core signs a verdict.
  const rippleGeometry = keep(new RingGeometry(0.55, 0.62, 48));
  const ripples: Burst<Mesh, MeshBasicMaterial>[] = [];
  for (let i = 0; i < 10; i += 1) {
    const material = keep(
      new MeshBasicMaterial({
        color: CRITICAL,
        transparent: true,
        opacity: 0,
        side: DoubleSide,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    const mesh = new Mesh(rippleGeometry, material);
    mesh.visible = false;
    scene.add(mesh);
    ripples.push({ object: mesh, material, t: 0, active: false });
  }
  const pulses: Burst<Sprite, SpriteMaterial>[] = [];
  for (let i = 0; i < 5; i += 1) {
    const material = keep(
      new SpriteMaterial({
        map: ring,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    const sprite = new Sprite(material);
    sprite.visible = false;
    scene.add(sprite);
    pulses.push({ object: sprite, material, t: 0, active: false });
  }

  const scratch = new Vector3();
  const scratch2 = new Vector3();
  let corePulse = 0;

  function startBurst<T extends Object3D, M>(pool: Burst<T, M>[], at?: Vector3) {
    const burst = pool.find((item) => !item.active) ?? pool[0];
    burst.active = true;
    burst.t = 0;
    burst.object.visible = true;
    if (at) {
      burst.object.position.copy(at);
      burst.object.lookAt(scratch2.copy(at).multiplyScalar(2));
    }
  }

  function randomOffset(scale: number) {
    return scratch2.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(scale);
  }

  function spawn(kind: AlertKind) {
    if (reducedMotion) return;
    const particle = particles.find((item) => !item.active);
    if (!particle) return;
    const direction = randomDirection(scratch);
    particle.active = true;
    particle.kind = kind;
    particle.phase = 'approach';
    particle.t = 0;
    particle.duration = (compact ? 1.2 : 1.6) + Math.random() * 0.6;
    particle.fade = 1;
    particle.agent = Math.floor(Math.random() * AGENTS.length);
    particle.p0.copy(direction).multiplyScalar(SPAWN_RADIUS);
    particle.p2
      .copy(direction)
      .applyAxisAngle(WORLD_UP, (Math.random() - 0.5) * 0.5)
      .multiplyScalar(SHIELD_RADIUS);
    particle.p1.copy(particle.p0).add(particle.p2).multiplyScalar(0.5).add(randomOffset(2.4));
    particle.color.copy(GREY);
    particle.head.copy(particle.p0);
    particle.trailCount = 0;
    particle.line.visible = true;
  }

  function advance(particle: Particle) {
    particle.t = 0;
    switch (particle.phase) {
      case 'approach': {
        particle.p0.copy(particle.p2);
        const outward = scratch.copy(particle.p0).normalize();
        if (particle.kind === 'tainted') {
          startBurst(ripples, particle.p0);
          particle.phase = 'deflect';
          particle.duration = 0.9;
          particle.color.copy(CRITICAL);
          particle.p1.copy(particle.p0).addScaledVector(outward, 0.9);
          particle.p2.copy(particle.p0).addScaledVector(outward, 2.2).add(randomOffset(2));
          options.onEvent?.({ type: 'blocked' });
        } else {
          const agent = agents[particle.agent];
          particle.phase = 'route';
          particle.duration = 0.9;
          particle.color.copy(WHITE);
          particle.p1.copy(particle.p0).lerp(agent.world, 0.5).addScaledVector(outward, 0.8);
          particle.p2.copy(agent.world);
        }
        break;
      }
      case 'route': {
        const agent = agents[particle.agent];
        agent.pulse = 1;
        particle.phase = 'commit';
        particle.duration = 0.6;
        particle.p0.copy(agent.world);
        particle.p1
          .copy(agent.world)
          .multiplyScalar(0.45)
          .add(scratch.set(0, 0.35, 0));
        particle.p2.copy(origin);
        break;
      }
      case 'commit':
        corePulse = 1;
        startBurst(pulses);
        particle.phase = 'fade';
        particle.duration = 0.4;
        options.onEvent?.({ type: 'verdict', agent: particle.agent });
        break;
      default:
        particle.active = false;
        particle.line.visible = false;
    }
  }

  function updateParticle(particle: Particle, index: number, dt: number) {
    if (!particle.active) {
      headColors.setXYZ(index, 0, 0, 0);
      return;
    }
    particle.t += dt / particle.duration;
    if (particle.phase === 'route') particle.p2.copy(agents[particle.agent].world);
    if (particle.phase === 'fade' || particle.phase === 'deflect') particle.fade = Math.max(0, 1 - particle.t);
    if (particle.phase !== 'fade') {
      const t = Math.min(1, particle.t);
      bezier(particle.head, particle.p0, particle.p1, particle.p2, particle.phase === 'approach' ? t : easeInOut(t));
    }
    if (particle.t >= 1) advance(particle);

    // Shift the trail and push the head in front.
    const trail = particle.trail;
    trail.copyWithin(3, 0, (TRAIL - 1) * 3);
    trail[0] = particle.head.x;
    trail[1] = particle.head.y;
    trail[2] = particle.head.z;
    particle.trailCount = Math.min(TRAIL, particle.trailCount + 1);
    const positions = particle.positions.array;
    const colors = particle.colors.array;
    for (let i = 0; i < TRAIL; i += 1) {
      const source = Math.min(i, particle.trailCount - 1) * 3;
      positions[i * 3] = trail[source];
      positions[i * 3 + 1] = trail[source + 1];
      positions[i * 3 + 2] = trail[source + 2];
      const strength = (1 - i / TRAIL) ** 1.6 * particle.fade;
      colors[i * 3] = particle.color.r * strength;
      colors[i * 3 + 1] = particle.color.g * strength;
      colors[i * 3 + 2] = particle.color.b * strength;
    }
    particle.positions.needsUpdate = true;
    particle.colors.needsUpdate = true;

    const visible = particle.active && particle.phase !== 'fade' ? particle.fade : 0;
    headPositions.setXYZ(index, particle.head.x, particle.head.y, particle.head.z);
    headColors.setXYZ(index, particle.color.r * visible, particle.color.g * visible, particle.color.b * visible);
  }

  function updateBursts(dt: number) {
    for (const ripple of ripples) {
      if (!ripple.active) continue;
      ripple.t += dt / 0.9;
      ripple.object.scale.setScalar(0.2 + ripple.t * 1.6);
      ripple.material.opacity = Math.max(0, 0.9 * (1 - ripple.t));
      if (ripple.t >= 1) {
        ripple.active = false;
        ripple.object.visible = false;
      }
    }
    for (const pulse of pulses) {
      if (!pulse.active) continue;
      pulse.t += dt / 1.1;
      pulse.object.scale.setScalar(1.5 + pulse.t * 3.2);
      pulse.material.opacity = Math.max(0, 0.55 * (1 - pulse.t) ** 1.5);
      if (pulse.t >= 1) {
        pulse.active = false;
        pulse.object.visible = false;
      }
    }
  }

  // Pointer parallax and sizing.
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let width = 1;
  let height = 1;
  let dprScale = 1;
  let distance = 18;
  const maxDpr = compact ? 1.5 : 1.75;

  function applySize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr) * dprScale);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    // Back off until the whole shield fits the narrower side of the canvas, whatever its shape.
    const halfVertical = (camera.fov * Math.PI) / 360;
    const halfHorizontal = Math.atan(Math.tan(halfVertical) * camera.aspect);
    distance = FIT_RADIUS / Math.sin(Math.min(halfVertical, halfHorizontal));
    // Fog only dims the far side of the shield, wherever the camera ends up.
    fog.near = distance - 1;
    fog.far = distance + 6;
  }

  function placeCamera() {
    camera.position.set(pointer.x * 1.1, 0.7 + pointer.y * 0.7, distance);
    camera.lookAt(origin);
  }

  function updateAgents(dt: number) {
    for (const agent of agents) {
      agent.angle += agent.speed * dt;
      agent.mesh.position.set(Math.cos(agent.angle) * agent.radius, Math.sin(agent.angle) * agent.radius, 0);
      agent.halo.position.copy(agent.mesh.position);
      agent.pulse = Math.max(0, agent.pulse - dt * 1.6);
      agent.halo.scale.setScalar(0.55 + agent.pulse * 0.9);
      agent.haloMaterial.opacity = 0.45 + agent.pulse * 0.5;
    }
  }

  function syncWorld() {
    scene.updateMatrixWorld();
    for (const agent of agents) {
      agent.mesh.getWorldPosition(agent.world);
      agent.spokePositions.setXYZ(1, agent.world.x, agent.world.y, agent.world.z);
      agent.spokePositions.needsUpdate = true;
      agent.spokeMaterial.opacity = 0.06 + agent.pulse * 0.45;
    }
  }

  // Screen positions of the agent labels, reused every frame.
  const labelSpots = agents.map(() => ({ x: 0, y: 0, left: false, depth: 0 }));

  function placeLabels() {
    const labels = options.labels;
    if (!labels) return;
    const coreDepth = camera.position.length();
    scratch2.copy(origin).project(camera);
    const centerX = (scratch2.x * 0.5 + 0.5) * width;
    agents.forEach((agent, index) => {
      const spot = labelSpots[index];
      scratch.copy(agent.world).project(camera);
      spot.x = (scratch.x * 0.5 + 0.5) * width;
      spot.y = (-scratch.y * 0.5 + 0.5) * height;
      // Labels point away from the core: to the left of agents on the left half.
      spot.left = spot.x < centerX;
      spot.depth = agent.world.distanceTo(camera.position);
    });
    labelSpots.forEach((spot, index) => {
      const label = labels[index];
      if (!label) return;
      // When two labels would overlap, only the nearer one shows.
      const covered = labelSpots.some(
        (other) =>
          other !== spot &&
          other.left === spot.left &&
          other.depth < spot.depth &&
          Math.abs(other.y - spot.y) < 18 &&
          Math.abs(other.x - spot.x) < 96,
      );
      label.dataset.side = spot.left ? 'left' : 'right';
      label.style.transform = `translate3d(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px, 0)${spot.left ? ' translateX(-100%)' : ''}`;
      label.style.opacity = covered ? '0' : spot.depth > coreDepth ? '0.3' : '1';
      label.style.pointerEvents = covered ? 'none' : '';
    });
  }

  function render() {
    placeCamera();
    syncWorld();
    placeLabels();
    renderer.render(scene, camera);
  }

  // Animation loop: runs only while visible, on screen and not paused.
  let frame = 0;
  let last = 0;
  let running = false;
  let paused = false;
  let onScreen = false;
  let spawnTimer = 0.2;
  const spawnEvery = compact ? 1.8 : 0.6;
  let slowWindows = 0;
  let windowTime = 0;
  let windowFrames = 0;

  function tick(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;

    world.rotation.y += dt * 0.07;
    core.rotation.x += dt * 0.16;
    core.rotation.y += dt * 0.22;
    shield.rotation.y -= dt * 0.035;
    pointer.x += (pointer.targetX - pointer.x) * Math.min(1, dt * 3);
    pointer.y += (pointer.targetY - pointer.y) * Math.min(1, dt * 3);
    corePulse = Math.max(0, corePulse - dt * 1.4);
    glowMaterial.uniforms.uIntensity.value = 0.55 + corePulse * 0.7;
    heart.scale.setScalar(1 + corePulse * 0.6);

    if (options.autoSpawn) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = spawnEvery * (0.6 + Math.random() * 0.8);
        spawn(Math.random() < TAINT_SHARE ? 'tainted' : 'clean');
      }
    }

    updateAgents(dt);
    syncWorld();
    particles.forEach((particle, index) => updateParticle(particle, index, dt));
    headPositions.needsUpdate = true;
    headColors.needsUpdate = true;
    updateBursts(dt);
    placeCamera();
    placeLabels();
    renderer.render(scene, camera);

    // Quality tiers: drop the resolution when the device cannot keep up.
    windowTime += dt;
    windowFrames += 1;
    if (windowTime >= 1) {
      slowWindows = windowFrames / windowTime < 40 ? slowWindows + 1 : 0;
      if (slowWindows >= 2 && dprScale > 0.6) {
        dprScale *= 0.75;
        slowWindows = 0;
        applySize();
      }
      windowTime = 0;
      windowFrames = 0;
    }

    frame = requestAnimationFrame(tick);
  }

  function update() {
    const shouldRun = !reducedMotion && !paused && onScreen && !document.hidden;
    if (shouldRun === running) return;
    running = shouldRun;
    if (running) {
      last = 0;
      frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
    }
  }

  const resizeObserver = new ResizeObserver(([entry]) => {
    width = Math.max(1, entry.contentRect.width);
    height = Math.max(1, entry.contentRect.height);
    applySize();
    if (!running) render();
  });
  resizeObserver.observe(canvas);
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      update();
    },
    { rootMargin: '80px' },
  );
  intersectionObserver.observe(canvas);
  document.addEventListener('visibilitychange', update);

  const onLost = (event: Event) => {
    event.preventDefault();
    paused = true;
    update();
    options.onLost?.();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  updateAgents(0);
  render();

  return {
    spawn,
    setPaused(value) {
      paused = value;
      update();
    },
    setPointer(x, y) {
      pointer.targetX = x;
      pointer.targetY = y;
    },
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', update);
      canvas.removeEventListener('webglcontextlost', onLost);
      for (const item of disposables) item.dispose();
      renderer.dispose();
    },
  };
}
