import * as THREE from 'three';

const SPAWN_KEY = 'batcave.spawn';

export function loadSavedSpawn() {
  try {
    const raw = localStorage.getItem(SPAWN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.x === 'number' &&
      typeof parsed?.y === 'number' &&
      typeof parsed?.z === 'number'
    ) {
      return parsed;
    }
  } catch (_) {
    /* ignore */
  }
  return null;
}

export function saveSpawn(position) {
  const spawn = {
    x: Number(position.x.toFixed(3)),
    y: Number(position.y.toFixed(3)),
    z: Number(position.z.toFixed(3))
  };
  localStorage.setItem(SPAWN_KEY, JSON.stringify(spawn));
  return spawn;
}

export function clearSavedSpawn() {
  localStorage.removeItem(SPAWN_KEY);
}

function meshLabel(mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return `${mesh.name} ${materials.map((m) => m?.name || '').join(' ')}`.toLowerCase();
}

function createBatcomputerTexture(seed = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#031018');
  bg.addColorStop(1, '#01060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(80, 180, 255, 0.035)';
  for (let y = 0; y < canvas.height; y += 4) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  ctx.strokeStyle = 'rgba(60, 140, 200, 0.18)';
  ctx.lineWidth = 1;
  for (let x = 40; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 40; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#8ec8ef';
  ctx.font = '600 28px "IBM Plex Mono", monospace';
  ctx.fillText('BATCOMPUTER // SECURE CHANNEL', 36, 48);
  ctx.fillStyle = '#8ec8ef';
  ctx.font = '400 18px "IBM Plex Mono", monospace';
  ctx.fillText(`NODE ${String(seed + 1).padStart(2, '0')}  ·  ENCRYPTION ACTIVE`, 36, 78);

  const panels = [
    { title: 'PERIMETER', value: 'CLEAR' },
    { title: 'POWER CORE', value: `${92 + (seed % 7)}%` },
    { title: 'UPLINK', value: 'STABLE' },
    { title: 'THREAT INDEX', value: 'LOW' }
  ];
  panels.forEach((panel, i) => {
    const y = 120 + i * 70;
    ctx.fillStyle = 'rgba(20, 60, 90, 0.45)';
    ctx.fillRect(36, y, 260, 56);
    ctx.strokeStyle = 'rgba(90, 180, 230, 0.4)';
    ctx.strokeRect(36, y, 260, 56);
    ctx.fillStyle = '#8ec8ef';
    ctx.font = '400 14px "IBM Plex Mono", monospace';
    ctx.fillText(panel.title, 50, y + 22);
    ctx.fillStyle = '#b7dff8';
    ctx.font = '600 22px "IBM Plex Mono", monospace';
    ctx.fillText(panel.value, 50, y + 46);
  });

  const cx = 680;
  const cy = 320;
  ctx.strokeStyle = 'rgba(100, 200, 255, 0.55)';
  ctx.lineWidth = 2;
  for (let r = 40; r <= 160; r += 40) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 180, cy);
  ctx.lineTo(cx + 180, cy);
  ctx.moveTo(cx, cy - 180);
  ctx.lineTo(cx, cy + 180);
  ctx.stroke();

  const angle = (seed * 0.7) % (Math.PI * 2);
  ctx.strokeStyle = 'rgba(142, 200, 239, 0.7)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * 150, cy + Math.sin(angle) * 150);
  ctx.stroke();

  const feed = [
    '> City grid synchronized',
    '> Vehicle systems: standby',
    '> Facial recognition: idle',
    '> Satellite ping: 42ms',
    '> Archive search ready'
  ];
  ctx.fillStyle = '#8ec8ef';
  ctx.font = '400 16px "IBM Plex Mono", monospace';
  feed.forEach((line, i) => {
    ctx.fillText(line, 340, 470 + i * 24);
  });

  ctx.strokeStyle = '#8ec8ef';
  ctx.lineWidth = 3;
  const drawCorner = (x, y, dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * 24);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * 24, y);
    ctx.stroke();
  };
  drawCorner(16, 16, 1, 1);
  drawCorner(canvas.width - 16, 16, -1, 1);
  drawCorner(16, canvas.height - 16, 1, -1);
  drawCorner(canvas.width - 16, canvas.height - 16, -1, -1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function setupChairScreenOverlays(root, scene) {
  const overlays = new THREE.Group();
  overlays.name = 'chairScreenOverlays';
  scene.add(overlays);

  const screens = [];
  root.traverse((child) => {
    if (!child.isMesh) return;
    const label = meshLabel(child);
    const box = new THREE.Box3().setFromObject(child);
    const size = box.getSize(new THREE.Vector3());
    const dims = [size.x, size.y, size.z].sort((a, b) => a - b);
    const isFlat = dims[0] < 0.35 && dims[1] > 0.4 && dims[2] > 0.5;
    const looksLikeScreen =
      /screen|monitor|display|tv|panel|console|computer|lcd|crt|hud|ui/.test(label) ||
      (isFlat && /emiss|glow|glass|plane/.test(label));

    if (looksLikeScreen || (isFlat && size.y > 0.5 && size.x * size.z > 0.4)) {
      screens.push({ mesh: child, center: box.getCenter(new THREE.Vector3()), size, area: size.x * size.y * size.z });
    }
  });

  let chairCenter = null;
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (/chair|seat|throne|control.?chair|operator/.test(meshLabel(child))) {
      chairCenter = new THREE.Box3().setFromObject(child).getCenter(new THREE.Vector3());
    }
  });

  if (chairCenter) {
    screens.sort((a, b) => a.center.distanceTo(chairCenter) - b.center.distanceTo(chairCenter));
  } else {
    screens.sort((a, b) => b.area - a.area);
  }

  screens.slice(0, 5).forEach((entry, index) => {
    const { mesh, size } = entry;
    mesh.updateWorldMatrix(true, false);

    const dims = [size.x, size.y, size.z];
    const minIndex = dims.indexOf(Math.min(...dims));
    const localNormal = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)][minIndex];
    let normal = localNormal.clone().applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion())).normalize();

    const center = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());

    // Face overlays toward the chair / viewer, not into the model
    if (chairCenter) {
      const toChair = new THREE.Vector3().subVectors(chairCenter, center);
      if (toChair.lengthSq() > 1e-6) {
        toChair.normalize();
        if (normal.dot(toChair) < 0) normal.negate();
      }
    } else if (normal.y > 0.75) {
      // Avoid upward-facing panels using a horizontal default
      normal.set(0, 0, 1);
    }

    const planeAxes = [0, 1, 2].filter((i) => i !== minIndex);
    const width = Math.max(dims[planeAxes[0]], 0.4);
    const height = Math.max(dims[planeAxes[1]], 0.3);

    const texture = createBatcomputerTexture(index);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.88, height * 0.88), material);

    // Pull overlays well off the mesh so they no longer clip into it
    const standOff = Math.max(0.35, Math.min(Math.max(width, height) * 0.12, 0.85));
    plane.position.copy(center).addScaledVector(normal, standOff);
    // Face the viewer (+Z of plane aligned with outward normal)
    plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    plane.renderOrder = 3;
    overlays.add(plane);

    const glow = new THREE.PointLight(0x4f9fc8, 2.5, Math.max(width, height) * 2.2, 2);
    glow.position.copy(center).addScaledVector(normal, standOff + 0.2);
    overlays.add(glow);
  });

  return overlays;
}

export function collectWalkMeshes(root, floorMesh) {
  const candidates = [];
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.updateWorldMatrix(true, false);
    const size = new THREE.Box3().setFromObject(child).getSize(new THREE.Vector3());
    const area = size.x * size.z;
    if (area < 1.5) return;
    candidates.push({ mesh: child, area });
  });
  candidates.sort((a, b) => b.area - a.area);
  const meshes = candidates.slice(0, 8).map((c) => c.mesh);
  if (floorMesh) meshes.push(floorMesh);
  return meshes;
}

export function createPlayerController({ camera, controls, scene, walkMeshes }) {
  const velocity = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  const right = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const camWorldPos = new THREE.Vector3();
  const groundRay = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);

  // Keep flashlight in the scene (not parented to camera) so PointerLock stays stable
  const flashlight = new THREE.SpotLight(0x66b7ff, 0, 48, Math.PI / 7, 0.32, 1.25);
  flashlight.castShadow = false;
  const flashlightTarget = new THREE.Object3D();
  scene.add(flashlight);
  scene.add(flashlightTarget);
  flashlight.target = flashlightTarget;

  const state = {
    keys: {
      w: false,
      a: false,
      s: false,
      d: false,
      space: false,
      shift: false,
      arrowup: false,
      arrowdown: false
    },
    onGround: false,
    flying: false,
    eyeHeight: 1.7,
    walkSpeed: 8,
    flySpeed: 12,
    friction: 12,
    gravity: 24,
    jumpForce: 8.5,
    bobTime: 0,
    baseEyeY: null,
    lastTime: performance.now(),
    lastSpaceTap: 0,
    spaceConsumed: false,
    walkMeshes
  };

  const onKeyDown = (e) => {
    if (e.repeat) return;
    const code = e.code;
    if (code === 'KeyW') state.keys.w = true;
    if (code === 'KeyA') state.keys.a = true;
    if (code === 'KeyS') state.keys.s = true;
    if (code === 'KeyD') state.keys.d = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') state.keys.shift = true;
    if (code === 'ArrowUp') state.keys.arrowup = true;
    if (code === 'ArrowDown') state.keys.arrowdown = true;
    if (code === 'Space') {
      e.preventDefault();
      const now = performance.now();
      if (now - state.lastSpaceTap < 350) {
        state.flying = !state.flying;
        velocity.set(0, 0, 0);
        state.lastSpaceTap = 0;
        state.spaceConsumed = true;
        state.keys.space = false;
      } else {
        state.lastSpaceTap = now;
        state.spaceConsumed = false;
        state.keys.space = true;
      }
    }
  };

  const onKeyUp = (e) => {
    const code = e.code;
    if (code === 'KeyW') state.keys.w = false;
    if (code === 'KeyA') state.keys.a = false;
    if (code === 'KeyS') state.keys.s = false;
    if (code === 'KeyD') state.keys.d = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') state.keys.shift = false;
    if (code === 'Space') state.keys.space = false;
    if (code === 'ArrowUp') state.keys.arrowup = false;
    if (code === 'ArrowDown') state.keys.arrowdown = false;
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);

  function updateFlashlight() {
    camera.getWorldPosition(camWorldPos);
    camera.getWorldDirection(lookDir);
    flashlight.position.copy(camWorldPos).addScaledVector(lookDir, 0.35);
    flashlightTarget.position.copy(camWorldPos).addScaledVector(lookDir, 20);
    flashlight.intensity = state.keys.shift && controls.isLocked ? 24 : 0;
    flashlight.target.updateMatrixWorld();
  }

  function update(now = performance.now()) {
    const dt = Math.min((now - state.lastTime) / 1000, 0.05);
    state.lastTime = now;
    updateFlashlight();

    if (!controls.isLocked) {
      velocity.set(0, 0, 0);
      return {
        velocity,
        onGround: state.onGround,
        flying: state.flying,
        flashlight: false,
        bobOffset: 0
      };
    }

    camera.getWorldDirection(forward);
    if (!state.flying) {
      forward.y = 0;
    }
    if (forward.lengthSq() > 1e-6) forward.normalize();
    else forward.set(0, 0, -1);

    right.crossVectors(forward, worldUp);
    if (right.lengthSq() < 1e-6) {
      right.set(1, 0, 0);
    } else {
      right.normalize();
    }

    direction.set(0, 0, 0);
    if (state.keys.w) direction.add(forward);
    if (state.keys.s) direction.sub(forward);
    if (state.keys.d) direction.add(right);
    if (state.keys.a) direction.sub(right);
    if (direction.lengthSq() > 0) direction.normalize();

    if (state.flying) {
      const speed = state.flySpeed;
      velocity.copy(direction).multiplyScalar(speed);
      if (state.keys.space || state.keys.arrowup) velocity.y = speed;
      else if (state.keys.arrowdown) velocity.y = -speed;
      else if (Math.abs(direction.y) < 0.01) velocity.y = 0;
    } else {
      const speed = state.walkSpeed;
      const wishX = direction.x * speed;
      const wishZ = direction.z * speed;
      const accel = state.onGround ? 20 : 8;
      velocity.x += (wishX - velocity.x) * Math.min(1, accel * dt);
      velocity.z += (wishZ - velocity.z) * Math.min(1, accel * dt);

      if (direction.lengthSq() === 0 && state.onGround) {
        const damp = Math.max(0, 1 - state.friction * dt);
        velocity.x *= damp;
        velocity.z *= damp;
      }

      if (!state.keys.arrowup && !state.keys.arrowdown) {
        velocity.y -= state.gravity * dt;
      } else {
        if (state.keys.arrowup) velocity.y = 5;
        if (state.keys.arrowdown) velocity.y = -5;
      }

      if (state.keys.space && !state.spaceConsumed && state.onGround) {
        velocity.y = state.jumpForce;
        state.onGround = false;
        state.keys.space = false;
        state.spaceConsumed = true;
      }
    }

    camera.position.x += velocity.x * dt;
    camera.position.y += velocity.y * dt;
    camera.position.z += velocity.z * dt;

    state.onGround = false;
    if (!state.flying && state.walkMeshes?.length) {
      groundRay.set(
        new THREE.Vector3(camera.position.x, camera.position.y + 0.6, camera.position.z),
        down
      );
      groundRay.far = state.eyeHeight + 2.2;
      const hits = groundRay.intersectObjects(state.walkMeshes, false);
      if (hits.length > 0) {
        const groundY = hits[0].point.y + state.eyeHeight;
        if (velocity.y <= 0 && camera.position.y <= groundY + 0.4) {
          camera.position.y = groundY;
          velocity.y = 0;
          state.onGround = true;
        }
      }
    }

    // Head bob via position only — never touch camera.rotation (breaks pointer lock look)
    const horizontalSpeed = Math.hypot(velocity.x, velocity.z);
    let bobOffset = 0;
    if (!state.flying && state.onGround && horizontalSpeed > 0.5) {
      state.bobTime += dt * horizontalSpeed * 1.6;
      bobOffset = Math.sin(state.bobTime) * 0.035;
      camera.position.y += bobOffset;
    } else {
      state.bobTime = 0;
    }

    return {
      velocity,
      onGround: state.onGround,
      flying: state.flying,
      flashlight: state.keys.shift,
      bobOffset,
      horizontalSpeed
    };
  }

  function setWalkMeshes(meshes) {
    state.walkMeshes = meshes;
  }

  return { update, setWalkMeshes, state, flashlight };
}
