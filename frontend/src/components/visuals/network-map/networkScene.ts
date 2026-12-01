import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  QuadraticBezierCurve3,
  Raycaster,
  RingGeometry,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export type MapHost = { hostname: string; ip: string; subnet: string; criticality: number };

export type MapResult = {
  is_valid: boolean;
  status: string;
  source_ip?: string;
  destination_ip?: string;
  shortest_path_hops?: string[];
};

export type NetworkSceneOptions = {
  hosts: MapHost[];
  links: [string, string][];
  reducedMotion: boolean;
  hostLabels: Map<string, HTMLElement>;
  zoneLabels: Map<string, HTMLElement>;
  statusLabel: HTMLElement | null;
  onPick?: (ip: string) => void;
};

export type NetworkScene = {
  showResult: (result: MapResult | null) => void;
  setSelected: (source?: string, destination?: string) => void;
  dispose: () => void;
};

const ZONE_RADIUS = 5.3;
const PLATFORM_RADIUS = 2.1;
const HOST_HEIGHT = 0.5;
const ARC_POINTS = 40;
const WHITE = new Color(0xffffff);
const CRITICAL = new Color(0xe5636a);

function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

function circlePoints(radius: number, segments = 96): number[] {
  const points: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  }
  return points;
}

function arc(from: Vector3, to: Vector3): QuadraticBezierCurve3 {
  const middle = from.clone().lerp(to, 0.5);
  middle.y += 0.9 + from.distanceTo(to) * 0.18;
  return new QuadraticBezierCurve3(from, middle, to);
}

/**
 * The asset map: subnets as platforms, hosts sized by criticality, known routes as arcs. A checked path sends a
 * packet along its hops; a blocked one stops at the boundary with a red ripple.
 */
export function createNetworkScene(canvas: HTMLCanvasElement, options: NetworkSceneOptions): NetworkScene {
  const { hosts, links, reducedMotion } = options;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 7.75, 14.6);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  // The page scrolls with the wheel; zooming would trap it.
  controls.enableZoom = false;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 1.32;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.45;
  // On touch screens a drag over the map should still scroll the page; taps keep picking hosts.
  if (window.matchMedia('(pointer: coarse)').matches) {
    controls.enabled = false;
    canvas.style.touchAction = 'pan-y';
  }

  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };
  const glow = keep(glowTexture());
  const world = new Group();
  scene.add(world);

  // Subnet platforms, laid out on a circle: the first one front-left, then clockwise.
  const subnets = [...new Set(hosts.map((host) => host.subnet))].sort();
  const zoneCenters = new Map<string, Vector3>();
  const platformGeometry = keep(new CircleGeometry(PLATFORM_RADIUS, 64));
  const platformMaterial = keep(
    new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.035, side: DoubleSide, depthWrite: false }),
  );
  const outlineGeometry = keep(new BufferGeometry());
  outlineGeometry.setAttribute('position', new Float32BufferAttribute(circlePoints(PLATFORM_RADIUS), 3));
  const innerGeometry = keep(new BufferGeometry());
  innerGeometry.setAttribute('position', new Float32BufferAttribute(circlePoints(PLATFORM_RADIUS * 0.62), 3));
  const outlineMaterial = keep(new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 }));
  const innerMaterial = keep(new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07 }));
  subnets.forEach((subnet, index) => {
    const angle = Math.PI * 0.75 - (index / Math.max(1, subnets.length)) * Math.PI * 2;
    const radius = subnets.length > 1 ? ZONE_RADIUS : 0;
    const center = new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    zoneCenters.set(subnet, center);
    const platform = new Mesh(platformGeometry, platformMaterial);
    platform.rotation.x = -Math.PI / 2;
    platform.position.copy(center);
    const outline = new LineLoop(outlineGeometry, outlineMaterial);
    outline.position.copy(center);
    const inner = new LineLoop(innerGeometry, innerMaterial);
    inner.position.copy(center);
    world.add(platform, outline, inner);
  });

  // Hosts: a ring per subnet, raised on a thin stem, bigger and brighter the more critical they are.
  const hostPositions = new Map<string, Vector3>();
  const hostMeshes: Mesh[] = [];
  const nodeMaterial = keep(new MeshBasicMaterial({ color: 0xffffff }));
  const stemMaterial = keep(new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 }));
  for (const subnet of subnets) {
    const members = hosts.filter((host) => host.subnet === subnet);
    const center = zoneCenters.get(subnet)!;
    members.forEach((host, index) => {
      const angle = (index / members.length) * Math.PI * 2 + 0.4;
      const spread = members.length > 1 ? 1.15 : 0;
      const position = new Vector3(
        center.x + Math.cos(angle) * spread,
        HOST_HEIGHT,
        center.z + Math.sin(angle) * spread,
      );
      hostPositions.set(host.ip, position);
      const criticality = Math.min(1, Math.max(0, Number(host.criticality) || 0));
      const node = new Mesh(keep(new SphereGeometry(0.11 + criticality * 0.1, 20, 20)), nodeMaterial);
      node.position.copy(position);
      node.userData.ip = host.ip;
      hostMeshes.push(node);
      const halo = new Sprite(
        keep(
          new SpriteMaterial({
            map: glow,
            color: 0xffffff,
            transparent: true,
            opacity: 0.25 + criticality * 0.35,
            depthWrite: false,
            blending: AdditiveBlending,
          }),
        ),
      );
      halo.scale.setScalar(0.8 + criticality * 0.9);
      halo.position.copy(position);
      const stemGeometry = keep(new BufferGeometry());
      stemGeometry.setAttribute(
        'position',
        new Float32BufferAttribute([position.x, 0, position.z, position.x, position.y, position.z], 3),
      );
      world.add(node, halo, new Line(stemGeometry, stemMaterial));
    });
  }

  // Known routes between hosts.
  const linkMaterial = keep(new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 }));
  for (const [from, to] of links) {
    const a = hostPositions.get(from);
    const b = hostPositions.get(to);
    if (!a || !b) continue;
    const geometry = keep(new BufferGeometry().setFromPoints(arc(a, b).getPoints(ARC_POINTS)));
    world.add(new Line(geometry, linkMaterial));
  }

  // Selected source and destination: flat rings under the hosts.
  const selectionGeometry = keep(new RingGeometry(0.42, 0.47, 48));
  const makeRing = (opacity: number) => {
    const material = keep(
      new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, side: DoubleSide, depthWrite: false }),
    );
    const ring = new Mesh(selectionGeometry, material);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    world.add(ring);
    return ring;
  };
  const sourceRing = makeRing(0.85);
  const destinationRing = makeRing(0.45);

  // The checked path, the packet travelling it and the burst where it ends.
  const maxPoints = ARC_POINTS * 4;
  const pathPositions = new Float32BufferAttribute(new Float32Array(maxPoints * 3), 3);
  pathPositions.setUsage(DynamicDrawUsage);
  const pathGeometry = keep(new BufferGeometry());
  pathGeometry.setAttribute('position', pathPositions);
  pathGeometry.setDrawRange(0, 0);
  const pathMaterial = keep(new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
  const path = new Line(pathGeometry, pathMaterial);
  path.frustumCulled = false;
  world.add(path);
  const packetMaterial = keep(
    new SpriteMaterial({
      map: glow,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  const packet = new Sprite(packetMaterial);
  packet.scale.setScalar(0.75);
  packet.visible = false;
  world.add(packet);
  const burstMaterial = keep(
    new MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: DoubleSide,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  const burst = new Mesh(keep(new RingGeometry(0.3, 0.36, 48)), burstMaterial);
  burst.rotation.x = -Math.PI / 2;
  burst.visible = false;
  world.add(burst);

  type Run = { points: Vector3[]; stop: number; blocked: boolean; t: number; duration: number; done: boolean };
  let run: Run | null = null;
  let burstT = 1;
  const statusPoint = new Vector3();
  let statusVisible = false;

  function finish(current: Run) {
    current.done = true;
    pathGeometry.setDrawRange(0, current.stop + 1);
    packet.visible = false;
    burst.position.copy(current.points[current.stop]);
    burst.visible = true;
    burstMaterial.color.copy(current.blocked ? CRITICAL : WHITE);
    burstT = 0;
    statusPoint.copy(current.points[current.stop]);
    statusVisible = true;
    const label = options.statusLabel;
    if (label) {
      label.dataset.state = current.blocked ? 'blocked' : 'verified';
      label.dataset.visible = '';
    }
  }

  function showResult(result: MapResult | null) {
    run = null;
    pathGeometry.setDrawRange(0, 0);
    packet.visible = false;
    statusVisible = false;
    const label = options.statusLabel;
    if (label) delete label.dataset.visible;
    if (!result) return;
    const hops =
      result.is_valid && result.shortest_path_hops && result.shortest_path_hops.length > 1
        ? result.shortest_path_hops
        : [result.source_ip, result.destination_ip];
    const points: Vector3[] = [];
    for (let i = 0; i < hops.length - 1; i += 1) {
      const a = hostPositions.get(hops[i] ?? '');
      const b = hostPositions.get(hops[i + 1] ?? '');
      if (!a || !b) continue;
      const segment = arc(a, b).getPoints(ARC_POINTS);
      if (points.length) segment.shift();
      points.push(...segment);
    }
    if (points.length < 2 || points.length > maxPoints) return;
    const blocked = !result.is_valid;
    // A blocked path is drawn up to the boundary between the two zones and no further.
    const stop = blocked ? Math.floor((points.length - 1) * 0.52) : points.length - 1;
    points.forEach((point, index) => pathPositions.setXYZ(index, point.x, point.y, point.z));
    pathPositions.needsUpdate = true;
    pathMaterial.color.copy(blocked ? CRITICAL : WHITE);
    packetMaterial.color.copy(blocked ? CRITICAL : WHITE);
    if (label) {
      label.textContent = blocked
        ? 'Blocked · no route'
        : `Verified · ${hops.length - 1} hop${hops.length > 2 ? 's' : ''}`;
    }
    run = { points, stop, blocked, t: 0, duration: 0.9 + stop / 60, done: false };
    if (reducedMotion) finish(run);
    else packet.visible = true;
  }

  function setSelected(source?: string, destination?: string) {
    const place = (ring: Mesh, ip?: string) => {
      const position = ip ? hostPositions.get(ip) : undefined;
      ring.visible = Boolean(position);
      if (position) ring.position.set(position.x, 0.02, position.z);
    };
    place(sourceRing, source);
    place(destinationRing, destination);
    options.hostLabels.forEach((label, ip) => {
      if (ip === source) label.dataset.selected = 'source';
      else if (ip === destination) label.dataset.selected = 'destination';
      else delete label.dataset.selected;
    });
  }

  // Sizing, labels and picking.
  let width = 1;
  let height = 1;
  const project = new Vector3();
  function placeLabel(label: HTMLElement, point: Vector3, lift: string) {
    project.copy(point).project(camera);
    const x = (project.x * 0.5 + 0.5) * width;
    const y = (-project.y * 0.5 + 0.5) * height;
    label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${lift}`;
    label.style.visibility = project.z > 1 ? 'hidden' : 'visible';
  }
  const labelPoint = new Vector3();
  const toCamera = new Vector3();
  function placeLabels() {
    const centre = camera.position.length();
    options.hostLabels.forEach((label, ip) => {
      const position = hostPositions.get(ip);
      if (!position) return;
      placeLabel(label, labelPoint.copy(position).setY(position.y + 0.32), 'translate(-50%, -100%)');
      // Hosts on the far side of the map fade back.
      label.style.opacity = position.distanceTo(camera.position) > centre + 1.5 ? '0.45' : '1';
    });
    options.zoneLabels.forEach((label, subnet) => {
      const center = zoneCenters.get(subnet);
      if (!center) return;
      // Each zone's label sits on the edge of its platform nearest the camera.
      toCamera.set(camera.position.x - center.x, 0, camera.position.z - center.z).normalize();
      labelPoint.copy(center).addScaledVector(toCamera, PLATFORM_RADIUS + 0.3);
      placeLabel(label, labelPoint, 'translate(-50%, 0)');
    });
    if (options.statusLabel && statusVisible) {
      placeLabel(options.statusLabel, labelPoint.copy(statusPoint).setY(statusPoint.y + 0.5), 'translate(-50%, -100%)');
    }
  }

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  let hovered: string | null = null;
  let downAt: { x: number; y: number } | null = null;
  function hostAt(event: PointerEvent): string | null {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hostMeshes, false)[0];
    return hit ? (hit.object.userData.ip as string) : null;
  }
  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const ip = hostAt(event);
    if (ip === hovered) return;
    if (hovered) delete options.hostLabels.get(hovered)?.dataset.hover;
    hovered = ip;
    if (ip) {
      const label = options.hostLabels.get(ip);
      if (label) label.dataset.hover = '';
    }
    canvas.style.cursor = ip ? 'pointer' : '';
  };
  const onPointerDown = (event: PointerEvent) => {
    downAt = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!downAt) return;
    const moved = Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y);
    downAt = null;
    if (moved > 6) return;
    const ip = hostAt(event);
    if (ip) options.onPick?.(ip);
  };
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);

  // Auto-rotation pauses while someone handles the map and resumes when they let go for a while.
  let resumeTimer = 0;
  const onStart = () => {
    window.clearTimeout(resumeTimer);
    controls.autoRotate = false;
  };
  const onEnd = () => {
    window.clearTimeout(resumeTimer);
    resumeTimer = window.setTimeout(() => {
      controls.autoRotate = !reducedMotion;
    }, 6000);
  };
  controls.addEventListener('start', onStart);
  controls.addEventListener('end', onEnd);

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Narrow screens need the camera further back to keep all four zones in view.
    camera.fov = camera.aspect < 1 ? 52 : 36;
    // Perspective draws the near zones bigger than the far ones; lift the image so the map sits centred.
    camera.setViewOffset(width, height, 0, height * (camera.aspect < 1 ? 0.1 : 0.15), width, height);
    camera.updateProjectionMatrix();
  }

  let frame = 0;
  let last = 0;
  let running = false;
  let onScreen = false;
  function tick(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    controls.update(dt);
    if (run && !run.done) {
      run.t += dt / run.duration;
      const progress = Math.min(1, run.t);
      const exact = progress * run.stop;
      const index = Math.floor(exact);
      pathGeometry.setDrawRange(0, index + 2);
      const from = run.points[index];
      const to = run.points[Math.min(run.stop, index + 1)];
      packet.position.copy(from).lerp(to, exact - index);
      if (progress >= 1) finish(run);
    }
    if (burstT < 1) {
      burstT = Math.min(1, burstT + dt / 1.1);
      burst.scale.setScalar(1 + burstT * 3.5);
      burstMaterial.opacity = 0.9 * (1 - burstT);
      if (burstT >= 1) burst.visible = false;
    }
    const pulse = 1 + Math.sin(now / 420) * 0.08;
    sourceRing.scale.setScalar(pulse);
    placeLabels();
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }

  function update() {
    const shouldRun = onScreen && !document.hidden;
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
    resize();
    if (!running) {
      controls.update();
      placeLabels();
      renderer.render(scene, camera);
    }
  });
  resizeObserver.observe(canvas);
  const intersectionObserver = new IntersectionObserver((entries) => {
    onScreen = entries.some((entry) => entry.isIntersecting);
    update();
  });
  intersectionObserver.observe(canvas);
  document.addEventListener('visibilitychange', update);

  return {
    showResult,
    setSelected,
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(resumeTimer);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', update);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      for (const item of disposables) item.dispose();
      renderer.dispose();
    },
  };
}
