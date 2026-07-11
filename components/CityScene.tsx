"use client";

// Procedural Three.js night city for the Aldervale concept. Everything is
// generated at runtime (no model assets): instanced buildings with canvas
// window textures, street trees, lamps, moving traffic and a sky dome. The
// camera rides a Catmull-Rom path scrubbed by GSAP ScrollTrigger across the
// hero + chapter sections (`#estate-sky`), then the renderer pauses once the
// solid content (`#estate-ground`) fully covers the canvas.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const CELL = 10; // one lot; streets run where a grid index is a multiple of 5
const HALF = 13; // city extends HALF cells in each direction from the center
const TOWER = new THREE.Vector3(20, 0, -20); // the Meridian Tower lot

function facadeTexture(litChance: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0a0d14";
  g.fillRect(0, 0, c.width, c.height);
  const cols = 6;
  const rows = 14;
  const cw = c.width / cols;
  const ch = c.height / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (Math.random() < litChance) {
        // Mostly warm interior light, occasionally a cool TV-blue room.
        g.fillStyle =
          Math.random() < 0.82
            ? `rgba(255, ${175 + ((Math.random() * 55) | 0)}, 118, ${(0.65 + Math.random() * 0.35).toFixed(2)})`
            : `rgba(168, 198, 255, ${(0.3 + Math.random() * 0.3).toFixed(2)})`;
      } else {
        g.fillStyle = "rgba(28, 36, 52, 0.55)";
      }
      g.fillRect(x * cw + cw * 0.24, y * ch + ch * 0.28, cw * 0.52, ch * 0.42);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Street when the (offset) grid index sits on the 5-cell period. */
const isStreet = (n: number) => ((n % 5) + 5) % 5 === 0;

export default function CityScene({ onSnapshots }: { onSnapshots?: (urls: string[]) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const snapshotsRef = useRef(onSnapshots);
  useEffect(() => {
    snapshotsRef.current = onSnapshots;
  }, [onSnapshots]);

  useEffect(() => {
    const host = holder.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      return; // No WebGL: the page's dark background stands in for the scene.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0e18, 0.0062);
    const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 600);

    const disposables: { dispose(): void }[] = [renderer];
    const track = <T extends { dispose(): void }>(d: T): T => (disposables.push(d), d);

    // ---- Sky dome + stars -------------------------------------------------
    const sky = new THREE.Mesh(
      track(new THREE.SphereGeometry(380, 24, 16)),
      track(
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
          fragmentShader: `varying vec3 vP; void main(){
            float h = normalize(vP).y;
            vec3 col = mix(vec3(0.055, 0.075, 0.125), vec3(0.012, 0.02, 0.05), smoothstep(0.0, 0.55, h));
            col += vec3(0.32, 0.20, 0.11) * pow(max(0.0, 1.0 - abs(h)), 6.0) * 0.85; // city glow at the horizon
            gl_FragColor = vec4(col, 1.0);
          }`,
        }),
      ),
    );
    scene.add(sky);

    const starPos = new Float32Array(700 * 3);
    for (let i = 0; i < 700; i++) {
      const a = Math.random() * Math.PI * 2;
      const y = 0.12 + Math.random() * 0.88;
      const r = 300 + Math.random() * 40;
      const xz = Math.sqrt(1 - y * y) * r;
      starPos.set([Math.cos(a) * xz, y * r, Math.sin(a) * xz], i * 3);
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = track(
      new THREE.PointsMaterial({ color: 0x9fb2d8, size: 1.1, transparent: true, opacity: 0.75, fog: false }),
    );
    scene.add(new THREE.Points(starGeo, starMat));

    // ---- Lights -----------------------------------------------------------
    scene.add(new THREE.HemisphereLight(0x3d4c6e, 0x0a0c10, 1.0));
    const moon = new THREE.DirectionalLight(0x93a7d8, 0.9);
    moon.position.set(70, 90, -50);
    scene.add(moon);
    // Warm pools along the main avenue so the street-level pass has depth.
    for (const z of [-90, -50, -10, 30, 70]) {
      const p = new THREE.PointLight(0xffb46a, 90, 30, 2);
      p.position.set(0, 4.5, z);
      scene.add(p);
    }

    // ---- Ground + street strips -------------------------------------------
    const ground = new THREE.Mesh(
      track(new THREE.PlaneGeometry(900, 900)),
      track(new THREE.MeshStandardMaterial({ color: 0x0a0d13, roughness: 0.95 })),
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const stripGeo = track(new THREE.PlaneGeometry(1, 1));
    const stripMat = track(new THREE.MeshStandardMaterial({ color: 0x10141d, roughness: 0.85 }));
    for (let k = -2; k <= 2; k++) {
      const a = new THREE.Mesh(stripGeo, stripMat);
      a.rotation.x = -Math.PI / 2;
      a.scale.set(9, 280, 1);
      a.position.set(k * 5 * CELL, 0.02, 0);
      scene.add(a);
      const b = new THREE.Mesh(stripGeo, stripMat);
      b.rotation.x = -Math.PI / 2;
      b.scale.set(280, 9, 1);
      b.position.set(0, 0.02, k * 5 * CELL);
      scene.add(b);
    }

    // ---- Buildings ----------------------------------------------------------
    const lots: { x: number; z: number; h: number; w: number; d: number }[] = [];
    for (let i = -HALF; i <= HALF; i++) {
      for (let j = -HALF; j <= HALF; j++) {
        if (isStreet(i) || isStreet(j)) continue;
        const x = i * CELL;
        const z = j * CELL;
        const dist = Math.hypot(x, z);
        if (dist > 128 || Math.random() < 0.14) continue;
        if (Math.abs(x - TOWER.x) < CELL && Math.abs(z - TOWER.z) < CELL) continue; // keep the tower lot clear
        const centerBoost = Math.max(0, 1 - dist / 95);
        const h = 5 + Math.random() * Math.random() * 15 + centerBoost * centerBoost * Math.random() * 28;
        lots.push({
          x: x + (Math.random() - 0.5) * 1.6,
          z: z + (Math.random() - 0.5) * 1.6,
          h,
          w: CELL * (0.55 + Math.random() * 0.24),
          d: CELL * (0.55 + Math.random() * 0.24),
        });
      }
    }

    const box = track(new THREE.BoxGeometry(1, 1, 1));
    const roofMat = track(new THREE.MeshLambertMaterial({ color: 0x11141c }));
    const dummy = new THREE.Object3D();
    const buckets = [0.55, 0.4, 0.24].map((lit) => {
      const tex = track(facadeTexture(lit));
      const side = track(
        new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.8 }),
      );
      return { side, list: [] as typeof lots };
    });
    lots.forEach((lot, n) => buckets[n % 3].list.push(lot));
    for (const { side, list } of buckets) {
      const mesh = new THREE.InstancedMesh(box, [side, side, roofMat, roofMat, side, side], list.length);
      list.forEach((lot, n) => {
        dummy.position.set(lot.x, lot.h / 2, lot.z);
        dummy.scale.set(lot.w, lot.h, lot.d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
      });
      scene.add(mesh);
    }

    // The Meridian Tower: tallest silhouette in the skyline, plus a beacon.
    const towerTex = track(facadeTexture(0.62));
    const towerSide = track(
      new THREE.MeshLambertMaterial({ map: towerTex, emissive: 0xffffff, emissiveMap: towerTex, emissiveIntensity: 1.9 }),
    );
    const tower = new THREE.Mesh(box, [towerSide, towerSide, roofMat, roofMat, towerSide, towerSide]);
    tower.position.set(TOWER.x, 24, TOWER.z);
    tower.scale.set(9, 48, 9);
    scene.add(tower);
    const beaconMat = track(new THREE.MeshBasicMaterial({ color: 0xff4a3d }));
    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.35, 8, 8)), beaconMat);
    beacon.position.set(TOWER.x, 48.8, TOWER.z);
    scene.add(beacon);

    // ---- Trees + lamps along the streets ------------------------------------
    const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.2, 1.3, 5));
    const trunkMat = track(new THREE.MeshLambertMaterial({ color: 0x554233 }));
    const leafGeo = track(new THREE.IcosahedronGeometry(1, 0));
    const leafMat = track(new THREE.MeshLambertMaterial({ color: 0x39573f, flatShading: true }));
    const treeSpots: { x: number; z: number; s: number }[] = [];
    for (let i = -HALF; i <= HALF; i++) {
      for (let j = -HALF; j <= HALF; j++) {
        const street = isStreet(i) !== isStreet(j); // street edge, not an intersection
        if (!street || Math.random() < 0.45) continue;
        const x = i * CELL;
        const z = j * CELL;
        if (Math.hypot(x, z) > 120) continue;
        const off = 4.1;
        treeSpots.push(
          isStreet(i)
            ? { x: x + (Math.random() < 0.5 ? -off : off), z: z + (Math.random() - 0.5) * 4, s: 0.8 + Math.random() * 0.8 }
            : { x: x + (Math.random() - 0.5) * 4, z: z + (Math.random() < 0.5 ? -off : off), s: 0.8 + Math.random() * 0.8 },
        );
      }
    }
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeSpots.length);
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, treeSpots.length);
    treeSpots.forEach((t, n) => {
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(t.x, 0.65 * t.s, t.z);
      dummy.scale.set(t.s, t.s, t.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(n, dummy.matrix);
      dummy.position.set(t.x, (1.3 + 0.75) * t.s, t.z);
      dummy.scale.setScalar(t.s * (1 + Math.random() * 0.5));
      dummy.rotation.set(Math.random(), Math.random() * Math.PI, 0);
      dummy.updateMatrix();
      leaves.setMatrixAt(n, dummy.matrix);
    });
    scene.add(trunks, leaves);

    const poleGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 5));
    const poleMat = track(new THREE.MeshLambertMaterial({ color: 0x1c2028 }));
    const headGeo = track(new THREE.SphereGeometry(0.2, 8, 8));
    const headMat = track(new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
    const lampSpots: THREE.Vector3[] = [];
    for (let z = -130; z <= 130; z += 20) lampSpots.push(new THREE.Vector3(z % 40 === 0 ? -4.4 : 4.4, 0, z));
    for (let x = -130; x <= 130; x += 20) lampSpots.push(new THREE.Vector3(x, 0, x % 40 === 0 ? 4.4 : -4.4));
    const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampSpots.length);
    const heads = new THREE.InstancedMesh(headGeo, headMat, lampSpots.length);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    lampSpots.forEach((p, n) => {
      dummy.position.set(p.x, 1.7, p.z);
      dummy.updateMatrix();
      poles.setMatrixAt(n, dummy.matrix);
      dummy.position.set(p.x, 3.5, p.z);
      dummy.updateMatrix();
      heads.setMatrixAt(n, dummy.matrix);
    });
    scene.add(poles, heads);

    // ---- Traffic -------------------------------------------------------------
    const carGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const carMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const routes = [0, 50, -50];
    const cars = Array.from({ length: 30 }, () => {
      const axis = Math.random() < 0.5 ? "x" : ("z" as "x" | "z");
      const dir = Math.random() < 0.5 ? 1 : -1;
      return {
        axis,
        at: routes[(Math.random() * routes.length) | 0],
        dir,
        lane: 1.7 * dir,
        pos: -140 + Math.random() * 280,
        speed: 7 + Math.random() * 9,
      };
    });
    const carMesh = new THREE.InstancedMesh(carGeo, carMat, cars.length);
    cars.forEach((_, n) =>
      carMesh.setColorAt(n, new THREE.Color(Math.random() < 0.5 ? 0xd8e2ff : 0xff6a4a)),
    );
    scene.add(carMesh);
    const placeCars = () => {
      cars.forEach((c, n) => {
        dummy.rotation.set(0, 0, 0);
        if (c.axis === "z") {
          dummy.position.set(c.at + c.lane, 0.35, c.pos);
          dummy.scale.set(0.8, 0.45, 2.1);
        } else {
          dummy.position.set(c.pos, 0.35, c.at + c.lane);
          dummy.scale.set(2.1, 0.45, 0.8);
        }
        dummy.updateMatrix();
        carMesh.setMatrixAt(n, dummy.matrix);
      });
      carMesh.instanceMatrix.needsUpdate = true;
    };
    placeCars();

    // ---- Camera choreography ---------------------------------------------
    // Aerial arrival, dive to a street-level glide up the main avenue, spiral
    // around the Meridian Tower, then pull back to the wide skyline.
    const camPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(48, 42, 80),
      new THREE.Vector3(20, 22, 48),
      new THREE.Vector3(1.6, 3.2, 26),
      new THREE.Vector3(1.6, 3.4, -10),
      new THREE.Vector3(7, 9, -36),
      new THREE.Vector3(36, 30, -34),
      new THREE.Vector3(46, 54, 24),
      new THREE.Vector3(-34, 64, 96),
    ]);
    const lookPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 12, 0),
      new THREE.Vector3(0, 8, -8),
      new THREE.Vector3(1, 4, -30),
      new THREE.Vector3(3, 6, -52),
      new THREE.Vector3(TOWER.x, 18, TOWER.z),
      new THREE.Vector3(TOWER.x, 36, TOWER.z),
      new THREE.Vector3(TOWER.x, 30, TOWER.z),
      new THREE.Vector3(0, 18, 4),
    ]);
    // "Photography" for the developments grid: three renders of this same city,
    // captured once before the loop starts. No stock images anywhere.
    if (snapshotsRef.current) {
      const shots: { pos: [number, number, number]; look: [number, number, number]; w: number; h: number }[] = [
        { pos: [-64, 16, 4], look: [-30, 2, -34], w: 1200, h: 800 }, // Northgate: elevated district view
        { pos: [44, 2.6, 1.7], look: [0, 4, 1.7], w: 900, h: 560 }, // Cypress Row: tree-lined street
        { pos: [4, 3, -2], look: [TOWER.x, 42, TOWER.z], w: 900, h: 560 }, // Meridian: looking up at the tower
      ];
      const urls = shots.map((s) => {
        renderer.setSize(s.w, s.h);
        camera.aspect = s.w / s.h;
        camera.updateProjectionMatrix();
        camera.position.set(...s.pos);
        camera.lookAt(...s.look);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL("image/jpeg", 0.85);
      });
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      snapshotsRef.current(urls);
    }

    const prog = { t: 0 };
    const camPos = new THREE.Vector3();
    const lookAt = new THREE.Vector3();
    const setCamera = (elapsed: number, px: number, py: number) => {
      camPath.getPointAt(prog.t, camPos);
      lookPath.getPointAt(prog.t, lookAt);
      const drift = 1 - prog.t * 0.6;
      camPos.x += Math.sin(elapsed * 0.21) * 0.7 * drift;
      camPos.y += Math.sin(elapsed * 0.16) * 0.35 * drift;
      lookAt.x += px * 4;
      lookAt.y += py * 2;
      camera.position.copy(camPos);
      camera.lookAt(lookAt);
    };
    setCamera(0, 0, 0);
    renderer.render(scene, camera);

    // ---- Loop, scroll binding, reduced motion ------------------------------
    let raf = 0;
    let paused = false;
    let elapsed = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    // One simulation + render step; the rAF loop and the dev hook both use it.
    const step = (dt: number) => {
      elapsed += dt;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      cars.forEach((c) => {
        c.pos += c.speed * c.dir * dt;
        if (c.pos > 142) c.pos = -142;
        if (c.pos < -142) c.pos = 142;
      });
      placeCars();
      const pulse = 0.6 + Math.sin(elapsed * 2.4) * 0.4;
      beaconMat.color.setRGB(pulse, pulse * 0.29, pulse * 0.24);
      setCamera(elapsed, pointer.x, pointer.y);
      renderer.render(scene, camera);
    };
    if (process.env.NODE_ENV === "development") {
      // Headless previews throttle rAF to zero; these let tooling pump frames
      // and jump the camera along its path for visual checks.
      const w = window as unknown as { __estateFrame?: (dt?: number) => void; __estateT?: (t: number) => void };
      w.__estateFrame = (dt = 1 / 60) => step(dt);
      w.__estateT = (t: number) => {
        prog.t = Math.min(Math.max(t, 0), 1);
        step(0.016);
      };
    }

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(prog, {
        t: 1,
        ease: "none",
        scrollTrigger: { trigger: "#estate-sky", start: "top top", end: "bottom bottom", scrub: 0.8 },
      });
      // Once the solid content fully covers the viewport, stop drawing frames.
      ScrollTrigger.create({
        trigger: "#estate-ground",
        start: "top top",
        onEnter: () => (paused = true),
        onLeaveBack: () => (paused = false),
      });
      gsap.fromTo(renderer.domElement, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power2.out" });

      window.addEventListener("pointermove", onPointer);
      let last = performance.now();
      const loop = () => {
        raf = requestAnimationFrame(loop);
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        if (!paused) step(dt);
      };
      loop();
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onPointer);
      };
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      prog.t = 0;
      setCamera(0, 0, 0);
      renderer.render(scene, camera);
    });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.render(scene, camera);
    };
    window.addEventListener("resize", onResize);

    return () => {
      mm.revert();
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      host.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={holder} aria-hidden className="fixed inset-0 z-0 [&_canvas]:h-full [&_canvas]:w-full" />;
}
