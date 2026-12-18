import React, { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { disposeObject, setupStudio } from "./materials";
import "./three-stage.css";

// Orbit around the torso, including when travelling from front to back.
function cameraMove(THREE, camera, controls, position, target) {
  const start = controls.target.clone();
  const end = new THREE.Vector3(...target);
  const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(start));
  const to = new THREE.Spherical().setFromVector3(new THREE.Vector3(...position).sub(end));
  const delta = to.theta - from.theta;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const started = performance.now();
  return (now, reducedMotion) => {
    const progress = reducedMotion ? 1 : THREE.MathUtils.clamp((now - started) / 500, 0, 1);
    const t = THREE.MathUtils.smoothstep(progress, 0, 1);
    controls.target.lerpVectors(start, end, t);
    camera.position.setFromSphericalCoords(
      THREE.MathUtils.lerp(from.radius, to.radius, t),
      THREE.MathUtils.lerp(from.phi, to.phi, t),
      from.theta + turn * t,
    ).add(controls.target);
    return progress < 1;
  };
}

export default function ThreeStage({
  ariaLabel,
  attribution,
  cameraPosition,
  cameraTarget,
  fov = 36,
  buildScene,
  organ,
  focus,
  onPick,
}) {
  const mountRef = useRef(null);
  const pinRef = useRef(null);
  const directionRef = useRef(null);
  const stageRef = useRef(null);
  const pickRef = useRef(onPick);
  const [status, setStatus] = useState("loading");
  pickRef.current = onPick;

  useEffect(() => {
    if (status === "ready") stageRef.current?.select(organ, focus);
  }, [organ, focus, status]);

  const unavailable = status === "unavailable";
  useEffect(() => {
    const container = mountRef.current;
    if (unavailable || !container) return;
    let cancelled = false;
    let renderer;
    let studio;
    let controls;
    let scene;
    let camera;
    let rafId = 0;
    let resizeObserver;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      if (controls) controls.enableDamping = !mediaQuery.matches;
    };
    mediaQuery.addEventListener("change", syncMotion);

    async function init() {
      try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
        if (!context) {
          setStatus("unavailable");
          return;
        }
        const [THREE, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
          import("three"),
          import("three/examples/jsm/controls/OrbitControls.js"),
          import("three/examples/jsm/environments/RoomEnvironment.js"),
        ]);
        if (cancelled || !mountRef.current) return;

        const width = Math.max(240, container.clientWidth || 560);
        const height = Math.max(240, container.clientHeight || 360);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 100);
        camera.position.set(...cameraPosition);

        renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
        canvas.className = "three-stage-canvas";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", ariaLabel);
        container.replaceChildren(canvas);

        studio = setupStudio(THREE, RoomEnvironment, scene, renderer);

        controls = new OrbitControls(camera, canvas);
        syncMotion();
        controls.dampingFactor = 0.08;
        controls.enablePan = false;
        controls.minDistance = 2.4;
        controls.maxDistance = 11.5;
        controls.maxPolarAngle = Math.PI * 0.88;
        controls.minPolarAngle = Math.PI * 0.12;
        controls.target.set(...cameraTarget);
        controls.update();

        const highlight = await buildScene({ THREE, scene, studio });
        if (cancelled) {
          disposeObject(scene);
          return;
        }

        // Use the camera direction for left/right even after a manual rotation.
        const directions = ["正面", "左前方", "左侧", "左后方", "背面", "右后方", "右侧", "右前方"];
        const projVec = new THREE.Vector3();
        let selected;
        const updateOverlay = () => {
          const pin = pinRef.current;
          if (!pin) return;
          const angle = controls.getAzimuthalAngle();
          const direction = directions[(Math.round(angle * 4 / Math.PI) + 8) % 8];
          if (directionRef.current && directionRef.current.textContent !== direction) directionRef.current.textContent = direction;

          projVec.set(...selected.pos).project(camera);
          const { x, y, z } = projVec;
          pin.hidden = z > 1 || Math.abs(x) > 0.96 || Math.abs(y) > 0.87;
          pin.dataset.side = x > 0 ? "left" : "right";
          pin.style.left = `${(x + 1) * 50}%`;
          pin.style.top = `${(1 - y) * 50}%`;
        };

        // A static map needs no render loop once the camera comes to rest.
        let move;
        function invalidate() {
          if (!rafId && !cancelled) rafId = requestAnimationFrame(draw);
        }
        function draw(now) {
          rafId = 0;
          if (!selected || cancelled) return;
          if (move && !move(now, mediaQuery.matches)) move = null;
          controls.update();
          renderer.render(scene, camera);
          updateOverlay();
          if (move) invalidate();
        }
        function glideTo(position, target) {
          move = cameraMove(THREE, camera, controls, position, target);
          invalidate();
        }
        controls.addEventListener("change", invalidate);
        controls.addEventListener("start", () => { move = null; });
        stageRef.current = {
          select(item, focus) {
            selected = item;
            highlight(item);
            if (focus) glideTo(item.cam, item.target || item.pos);
            else invalidate();
          },
          reset: () => glideTo(cameraPosition, cameraTarget),
        };

        // Pointer click picking vs orbit drag
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        let downX = 0;
        let downY = 0;

        const onPointerDown = (event) => {
          downX = event.clientX;
          downY = event.clientY;
        };

        const pick = event => {
          const rect = canvas.getBoundingClientRect();
          pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
          const hit = raycaster.intersectObjects(scene.children, true)
            .find(item => item.object.userData.partId);
          return hit?.object.userData.partId;
        };
        const onPointerUp = event => {
          if (Math.hypot(event.clientX - downX, event.clientY - downY) > 7) return;
          const id = pick(event);
          if (id) pickRef.current(id);
        };
        const onPointerMove = event => {
          if (!event.buttons) canvas.style.cursor = pick(event) ? "pointer" : "grab";
        };

        const onContextLost = (event) => {
          event.preventDefault();
          setStatus("unavailable");
        };

        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("webglcontextlost", onContextLost);

        resizeObserver = new ResizeObserver(() => {
          if (!container || !renderer || !camera) return;
          const w = Math.max(240, container.clientWidth);
          const h = Math.max(240, container.clientHeight);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          invalidate();
        });
        resizeObserver.observe(container);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("unavailable");
      }
    }

    init();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      mediaQuery.removeEventListener("change", syncMotion);
      controls?.dispose();
      studio?.dispose();
      disposeObject(scene);
      if (renderer) {
        renderer.dispose();
        renderer.domElement?.remove();
      }
      stageRef.current = null;
    };
  }, [buildScene, ariaLabel, fov, unavailable]);

  if (unavailable) {
    return (
      <div className="three-stage-fallback" role="status">
        暂时无法显示立体模型，仍可选择器官查看位置说明。
      </div>
    );
  }

  return (
    <div className="three-stage">
      <div className="three-stage-viewport">
        <div className="three-stage-host" ref={mountRef} />
        <div className="three-stage-pins" aria-hidden="true">
          <div className="three-pin" ref={pinRef} data-tone={organ.tone}>
            <span className="three-pin-dot" />
            <b className="three-pin-card">{organ.name}</b>
          </div>
        </div>
        {status === "loading" && (
          <div className="three-stage-loading" role="status">
            <span className="three-stage-spinner" aria-hidden="true" />
            <span>正在加载人体位置图…</span>
          </div>
        )}
      </div>
      <div className="three-stage-tools">
        <span className="three-stage-badge" ref={directionRef}>正面</span>
        <span className="three-stage-hint">拖动旋转 · 点选器官</span>
        <button
          type="button"
          className="three-stage-reset"
          onClick={() => stageRef.current?.reset()}
          disabled={status !== "ready"}
          aria-label="重置 3D 视角"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>重置</span>
        </button>
      </div>
      <p className="three-stage-attribution">
        <a href={attribution.url} target="_blank" rel="noreferrer">{attribution.name}</a>
        {" · "}
        <a href={attribution.licenseUrl} target="_blank" rel="noreferrer">{attribution.license}</a>
      </p>
    </div>
  );
}
