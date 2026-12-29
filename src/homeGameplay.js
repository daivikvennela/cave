import * as THREE from 'three';
import orbitronFontUrl from './fonts/Orbitron-Variable.ttf?url';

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
    if (!child.isMesh || child.name === 'Object_473') return;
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

let screenFontReady = null;

const SCREEN_FONT = 'Orbitron, sans-serif';

function ensureScreenFont() {
  if (!screenFontReady) {
    const font = new FontFace('Orbitron', `url(${orbitronFontUrl})`, { weight: '400 900' });
    screenFontReady = font.load().then((loaded) => {
      document.fonts.add(loaded);
    }).catch(() => {});
  }
  return screenFontReady;
}

const SCREEN_PAGES = {
  home: {
    header: 'HOME',
    items: [
      { id: 'experience', label: 'EXPERIENCE' },
      { id: 'projects', label: 'PROJECTS' },
      { id: 'skills', label: 'SKILLS' },
      { id: 'contact', label: 'CONTACT' }
    ]
  },
  experience: {
    header: 'EXPERIENCE',
    items: [{ id: 'home', label: 'HOME' }]
  },
  projects: {
    header: 'PROJECTS',
    items: [{ id: 'home', label: 'HOME' }]
  }
};

const EXPERIENCE_ENTRIES = [
  {
    id: 'cloudflare',
    title: 'CLOUDFLARE',
    role: 'Financial Modeling Engineering Intern',
    dates: '',
    bullets: [
      'Built a permission model for internal AI tools (MCP and LLM layer) that filters records from the R2 blob-storage data lake inside a container, so users see only the revenue, expense and headcount data for their own department and region.',
      'Built Echo, an AI workflow agent deployed to the Corporate Finance department, replacing Scribe, a $70k/year tool.',
      'Built an event-driven CI/CD review bot on Kubernetes: each opened or updated merge request triggers a Cloudflare Worker, and the bot recreates the change in isolation, runs the automated tests and compares the results against production.',
      'Ran Kubernetes deployments across internal environments, covering manifests, scaling, health checks and monitoring.',
      'Built Python revenue data pipelines with Kafka and Spark, and used Docker to containerize the Google Cloud Run service that runs the time-series models (AutoARIMA, Chronos-2, AutoGluon) for Corporate Finance’s monthly revenue forecasts.',
      'Shipped internal services in Go and Python, event-driven Cloudflare Workers, and data transfers from Oracle NetSuite.'
    ]
  },
  {
    id: 'miami-heat',
    title: 'MIAMI HEAT',
    role: 'Data Science Intern',
    dates: '',
    bullets: [
      'Consolidated large video-metadata databases into structured data with SQL ETL pipelines for performance analytics.',
      'Built logistic regression models for player evaluation, and wrote Swift code for the team’s iOS mobile applications.'
    ]
  },
  {
    id: 'linea-energy',
    title: 'LINEA ENERGY',
    role: 'AI/ML Implementation Intern',
    dates: '',
    bullets: [
      'Deployed containerized multi-agent LLM and RAG systems on Azure, and built evaluation sets to validate their output.',
      'Integrated the Microsoft Graph API through an MCP server; automated battery-arbitrage workflows for energy trading.',
      'Built a lease auto-population application that pulls proprietary geospatial and legal data, backed by its own database.',
      'Built Power BI dashboards on lease, deal and FP&A data, and Power Automate flows for legal document negotiation.'
    ]
  }
];

const PROJECT_ENTRIES = [
  {
    id: 'nori-robotics',
    title: 'NORI ROBOTICS',
    role: 'Robot Learning Project',
    dates: '',
    bullets: [
      'Worked on training a robot to perform tasks, applying machine learning to robots after years of competing in VEX and FIRST (FRC) robotics.'
    ],
    link: {
      id: 'link:nori',
      label: 'youtube.com/watch?v=mNsIrcV6JC8',
      href: 'https://www.youtube.com/watch?v=mNsIrcV6JC8'
    }
  },
  {
    id: 'galaxy-stardust',
    title: 'GALAXY STARDUST MAPPING CNN',
    role: 'UC Berkeley Astronomy',
    dates: '',
    bullets: [
      'Built a convolutional neural network that mapped stardust across an entire galaxy; prepared the data and ran GPU batch jobs on the astronomy department’s clusters, about a day per run.'
    ]
  },
  {
    id: 'agent-dashboard',
    title: 'AGENT TRAINING DASHBOARD',
    role: 'Research recreation',
    dates: 'Jul 2025 – Present',
    bullets: [
      'Recreated a research paper on agent training optimized for DFS, A* and Prim’s algorithms, and built an interactive Python dashboard for ML performance monitoring of the trained agents.'
    ]
  }
];

const SKILL_GROUPS = [
  { title: 'PLATFORM AND DEVOPS', detail: 'Kubernetes, Docker, Terraform, CI/CD, Git, Linux, monitoring, unit testing' },
  { title: 'DISTRIBUTED DATA', detail: 'Kafka, Spark, event-driven services, Hadoop, Hive, Dask, PostgreSQL, MySQL, MongoDB, ETL, data validation' },
  { title: 'CLOUD AND STORAGE', detail: 'GCP (Cloud Run, BigQuery), AWS (S3, Lambda, IAM), Azure, Cloudflare Workers, R2 blob storage' },
  { title: 'LANGUAGES AND APIS', detail: 'Python, Go, C++, Rust, Java, SQL, JavaScript, TypeScript, Swift, FastAPI, REST APIs, Node.js' },
  { title: 'MACHINE LEARNING', detail: 'PyTorch, TensorFlow, Keras, scikit-learn, Hugging Face, AutoGluon, LLMs, RAG, MCP, model evaluation' },
  { title: 'SECURITY AND RELIABILITY', detail: 'Access control, authentication, rate limiting, audit logging, health checks, alerts, dashboards' }
];

const CONTACT_EMAIL = 'dvennela@berkeley.edu';
const CONTACT_MAILTO = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`;

function canvasRegion(canvas, x, y, width, height) {
  return {
    u0: (x - width / 2) / canvas.width,
    u1: (x + width / 2) / canvas.width,
    v0: 1 - (y + height / 2) / canvas.height,
    v1: 1 - (y - height / 2) / canvas.height
  };
}

function drawNeonLabel(ctx, text, x, y, size, visibleCount = text.length) {
  ctx.font = `600 ${size}px ${SCREEN_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fullWidth = ctx.measureText(text).width;
  const shown = text.slice(0, Math.max(0, visibleCount));
  ctx.shadowColor = '#3db7ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#7ad4ff';
  if (shown) {
    const shownWidth = ctx.measureText(shown).width;
    ctx.fillText(shown, x - fullWidth / 2 + shownWidth / 2, y);
  }
  ctx.shadowBlur = 0;

  return { width: Math.max(fullWidth, size * 2), height: size * 1.35 };
}

let logoPulse = 0;

function drawHomeLogoButton(ctx, x, y, size, pulse = logoPulse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 120, size / 120);
  ctx.strokeStyle = '#7ad4ff';
  ctx.fillStyle = '#7ad4ff';
  ctx.shadowColor = pulse > 0 ? '#6ad8ff' : '#3db7ff';
  ctx.shadowBlur = 14 + pulse * 28;
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pulse > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(106, 216, 255, ${0.28 + pulse * 0.55})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = '#7ad4ff';
    ctx.lineWidth = 1.7;
  }

  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 50.5, 0, Math.PI * 2);
  ctx.stroke();

  const vine = (sx, sy) => {
    ctx.save();
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.bezierCurveTo(10, -28, 24, -26, 28, -14);
    ctx.bezierCurveTo(32, -4, 22, 2, 16, -4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.bezierCurveTo(30, -10, 40, -2, 36, 10);
    ctx.bezierCurveTo(32, 20, 20, 22, 16, 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.bezierCurveTo(18, 16, 16, 30, 4, 34);
    ctx.bezierCurveTo(-4, 36, -8, 26, -2, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(26, 16);
    ctx.bezierCurveTo(38, 18, 42, 30, 32, 38);
    ctx.bezierCurveTo(24, 44, 14, 38, 18, 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(34, -18);
    ctx.bezierCurveTo(42, -22, 46, -14, 40, -8);
    ctx.bezierCurveTo(36, -4, 30, -8, 32, -14);
    ctx.stroke();
    ctx.restore();
  };
  vine(1, 1);
  vine(-1, 1);
  vine(1, -1);
  vine(-1, -1);

  // Central bud, stem, and side leaves
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(7, -20, 8, -12, 0, -8);
  ctx.bezierCurveTo(-8, -12, -7, -20, 0, -24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(12, -6, 18, 4, 10, 12);
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-12, -6, -18, 4, -10, 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-10, -30);
  ctx.quadraticCurveTo(0, -40, 10, -30);
  ctx.quadraticCurveTo(0, -34, -10, -30);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, 28);
  ctx.quadraticCurveTo(0, 40, 9, 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(0, 44);
  ctx.stroke();

  ctx.restore();
  return { width: size * 1.08, height: size * 1.08 };
}

function fitNeonLabel(ctx, text, x, y, size, maxWidth) {
  let fitted = size;
  ctx.font = `600 ${fitted}px ${SCREEN_FONT}`;
  while (fitted > 16 && ctx.measureText(text).width > maxWidth) {
    fitted -= 2;
    ctx.font = `600 ${fitted}px ${SCREEN_FONT}`;
  }
  return drawNeonLabel(ctx, text, x, y, fitted);
}

function fitCenterLine(ctx, text, x, y, size, maxWidth, weight = 500) {
  let fitted = size;
  ctx.font = `${weight} ${fitted}px ${SCREEN_FONT}`;
  while (fitted > 14 && ctx.measureText(text).width > maxWidth) {
    fitted -= 1;
    ctx.font = `${weight} ${fitted}px ${SCREEN_FONT}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  return fitted;
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = '';
  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
      return;
    }
    if (current) lines.push(current);
    current = word;
  });
  if (current) lines.push(current);
  return lines;
}

function makePanelCanvas(aspect = 1) {
  const canvas = document.createElement('canvas');
  const safeAspect = Math.max(aspect, 0.4);
  canvas.width = 1024;
  canvas.height = Math.max(280, Math.round(1024 / safeAspect));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, ctx };
}

function finishPanelTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function drawPanelLogo(ctx, canvas, regions, logoId) {
  const logoSize = Math.round(canvas.height * 0.14);
  const buttonX = canvas.width / 2;
  const buttonY = canvas.height * 0.12;
  const buttonBox = drawHomeLogoButton(ctx, buttonX, buttonY, logoSize);
  regions.push({
    id: logoId,
    ...canvasRegion(canvas, buttonX, buttonY, buttonBox.width * 1.35, buttonBox.height * 1.35)
  });
  return buttonY + logoSize * 0.7;
}

function createListPanelTexture(aspect, entries, idPrefix) {
  const { canvas, ctx } = makePanelCanvas(aspect);
  const regions = [];
  const contentTop = drawPanelLogo(ctx, canvas, regions, 'home');
  const startY = Math.max(contentTop + canvas.height * 0.08, canvas.height * 0.32);
  const step = (canvas.height * 0.62) / Math.max(entries.length, 1);

  entries.forEach((entry, index) => {
    const y = startY + index * step;
    const titleBox = fitNeonLabel(ctx, entry.title, canvas.width / 2, y, Math.round(canvas.height * 0.07), canvas.width * 0.86);
    ctx.fillStyle = '#8ec8ef';
    ctx.shadowColor = '#3db7ff';
    ctx.shadowBlur = 10;
    const subtitle = [entry.role, entry.dates].filter(Boolean).join('  ·  ');
    fitCenterLine(ctx, subtitle, canvas.width / 2, y + canvas.height * 0.055, Math.round(canvas.height * 0.034), canvas.width * 0.86);
    ctx.shadowBlur = 0;
    regions.push({
      id: `${idPrefix}:${entry.id}`,
      ...canvasRegion(canvas, canvas.width / 2, y + canvas.height * 0.02, Math.max(titleBox.width, canvas.width * 0.8), step * 0.82)
    });
  });

  return { texture: finishPanelTexture(canvas), regions, maxScroll: 0 };
}

function createDetailPanelTexture(aspect, entry, scrollY = 0, logoId = 'back') {
  const { canvas, ctx } = makePanelCanvas(aspect);
  const regions = [];
  const headerBottom = drawPanelLogo(ctx, canvas, regions, logoId);
  const padX = canvas.width * 0.08;
  const maxWidth = canvas.width - padX * 2;
  const titleSize = Math.round(canvas.height * 0.062);
  const metaSize = Math.round(canvas.height * 0.032);
  const bodySize = Math.round(canvas.height * 0.034);
  const lineGap = bodySize * 1.38;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, headerBottom, canvas.width, canvas.height - headerBottom);
  ctx.clip();

  let y = headerBottom + canvas.height * 0.06 - scrollY;
  fitNeonLabel(ctx, entry.title, canvas.width / 2, y, titleSize, maxWidth);
  y += titleSize * 0.95;
  ctx.font = `500 ${metaSize}px ${SCREEN_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8ec8ef';
  ctx.shadowColor = '#3db7ff';
  ctx.shadowBlur = 8;
  if (entry.role) {
    fitCenterLine(ctx, entry.role, canvas.width / 2, y, metaSize, maxWidth);
    y += metaSize * 1.35;
  }
  if (entry.dates) {
    fitCenterLine(ctx, entry.dates, canvas.width / 2, y, metaSize, maxWidth);
    y += metaSize * 1.5;
  } else {
    y += metaSize * 0.6;
  }
  ctx.shadowBlur = 0;

  ctx.textAlign = 'left';
  ctx.font = `500 ${bodySize}px ${SCREEN_FONT}`;
  (entry.bullets || []).forEach((bullet) => {
    const lines = wrapCanvasText(ctx, bullet, maxWidth - bodySize * 1.3);
    ctx.fillStyle = '#7ad4ff';
    ctx.shadowColor = '#3db7ff';
    ctx.shadowBlur = 8;
    ctx.fillText('•', padX, y);
    lines.forEach((line) => {
      ctx.fillText(line, padX + bodySize * 1.15, y);
      y += lineGap;
    });
    ctx.shadowBlur = 0;
    y += bodySize * 0.45;
  });

  if (entry.link) {
    y += bodySize * 0.3;
    ctx.font = `600 ${bodySize}px ${SCREEN_FONT}`;
    ctx.fillStyle = '#9be0ff';
    ctx.shadowColor = '#3db7ff';
    ctx.shadowBlur = 10;
    ctx.fillText(entry.link.label, padX, y);
    const linkWidth = ctx.measureText(entry.link.label).width;
    ctx.shadowBlur = 0;
    if (y > headerBottom && y < canvas.height) {
      regions.push({
        id: entry.link.id,
        ...canvasRegion(canvas, padX + linkWidth / 2, y, linkWidth + 16, bodySize * 1.6)
      });
    }
    y += lineGap;
  }

  ctx.restore();

  const contentHeight = y + scrollY + canvas.height * 0.08;
  const maxScroll = Math.max(0, contentHeight - canvas.height);
  if (maxScroll > 0) {
    const trackH = canvas.height - headerBottom - 24;
    const thumbH = Math.max(36, trackH * (canvas.height / contentHeight));
    const thumbY = headerBottom + 12 + (trackH - thumbH) * (scrollY / maxScroll);
    ctx.fillStyle = 'rgba(61, 183, 255, 0.18)';
    ctx.fillRect(canvas.width - 18, headerBottom + 12, 6, trackH);
    ctx.fillStyle = '#7ad4ff';
    ctx.fillRect(canvas.width - 18, thumbY, 6, thumbH);
  }

  return { texture: finishPanelTexture(canvas), regions, maxScroll };
}

function drawSkillsLogo(ctx, canvas, regions) {
  const logoSize = Math.round(canvas.height * 0.16);
  const buttonX = canvas.width - logoSize * 0.85;
  const buttonY = logoSize * 0.72;
  const buttonBox = drawHomeLogoButton(ctx, buttonX, buttonY, logoSize);
  regions.push({
    id: 'home',
    ...canvasRegion(canvas, buttonX, buttonY, buttonBox.width * 1.25, buttonBox.height * 1.25)
  });
  return buttonY + logoSize * 0.55;
}

function skillsCharCount() {
  return SKILL_GROUPS.reduce((total, group) => total + group.title.length + group.detail.length, 0);
}

function createSkillsPanelTexture(aspect = 1, scrollY = 0, typedCount = Infinity) {
  const { canvas, ctx } = makePanelCanvas(aspect);
  const regions = [];
  const headerBottom = drawSkillsLogo(ctx, canvas, regions);
  const padX = canvas.width * 0.06;
  const maxWidth = canvas.width - padX * 2 - canvas.height * 0.16;
  const titleSize = Math.round(canvas.height * 0.082);
  const bodySize = Math.round(canvas.height * 0.06);
  const lineGap = bodySize * 1.45;
  let remaining = typedCount;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, headerBottom, canvas.width, canvas.height - headerBottom);
  ctx.clip();

  let y = headerBottom + canvas.height * 0.08 - scrollY;

  SKILL_GROUPS.forEach((group) => {
    if (remaining <= 0) return;
    const titleShown = group.title.slice(0, remaining);
    remaining -= group.title.length;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${titleSize}px ${SCREEN_FONT}`;
    ctx.fillStyle = '#7ad4ff';
    ctx.shadowColor = '#3db7ff';
    ctx.shadowBlur = 8;
    ctx.fillText(titleShown, padX, y);
    ctx.shadowBlur = 0;
    y += titleSize * 1.3;
    if (remaining <= 0) return;
    const detailShown = group.detail.slice(0, remaining);
    remaining -= group.detail.length;
    ctx.font = `500 ${bodySize}px ${SCREEN_FONT}`;
    ctx.fillStyle = '#8ec8ef';
    wrapCanvasText(ctx, detailShown, maxWidth).forEach((line) => {
      ctx.fillText(line, padX, y);
      y += lineGap;
    });
    y += bodySize * 0.75;
  });
  ctx.restore();

  const contentHeight = y + scrollY + canvas.height * 0.06;
  const maxScroll = Math.max(0, contentHeight - canvas.height);
  if (maxScroll > 0) {
    const trackTop = headerBottom + 12;
    const trackH = canvas.height - trackTop - 12;
    const thumbH = Math.max(36, trackH * (canvas.height / contentHeight));
    const thumbY = trackTop + (trackH - thumbH) * (scrollY / maxScroll);
    const barX = canvas.width - 22;
    ctx.fillStyle = 'rgba(61, 183, 255, 0.32)';
    ctx.fillRect(barX, trackTop, 8, trackH);
    ctx.shadowColor = '#3db7ff';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#9be7ff';
    ctx.fillRect(barX, thumbY, 8, thumbH);
    ctx.shadowBlur = 0;
  }
  return { texture: finishPanelTexture(canvas), regions, maxScroll };
}

function createContactPanelTexture(aspect = 1) {
  const { canvas, ctx } = makePanelCanvas(aspect);
  const regions = [];
  drawPanelLogo(ctx, canvas, regions, 'home');
  const size = Math.round(canvas.height * 0.16);
  const pulse = logoPulse;
  ctx.font = `600 ${size}px ${SCREEN_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#6ad8ff';
  ctx.shadowBlur = 14 + pulse * 30;
  ctx.fillStyle = pulse > 0.55 ? '#b7f0ff' : '#7ad4ff';
  ctx.fillText('CONTACT ME', canvas.width / 2, canvas.height * 0.58);
  ctx.shadowBlur = 0;
  const box = {
    width: Math.max(ctx.measureText('CONTACT ME').width, size * 2),
    height: size * 1.35
  };
  regions.push({
    id: 'contact-me',
    ...canvasRegion(canvas, canvas.width / 2, canvas.height * 0.58, Math.max(box.width, canvas.width * 0.7), canvas.height * 0.32)
  });
  return { texture: finishPanelTexture(canvas), regions, maxScroll: 0 };
}

function createExperiencePanelTexture(aspect = 1) {
  return createListPanelTexture(aspect, EXPERIENCE_ENTRIES, 'exp');
}

function createProjectsPanelTexture(aspect = 1) {
  return createListPanelTexture(aspect, PROJECT_ENTRIES, 'proj');
}

function createCouchScreenTexture(aspect = 1024 / 524, page = 'home', withText = false, typed = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.max(256, Math.round(1024 / Math.max(aspect, 0.4)));
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const regions = [];
  if (withText) {
    const content = SCREEN_PAGES[page] || SCREEN_PAGES.home;
    const itemSize = Math.round(canvas.height * (page === 'home' ? 0.092 : 0.121));
    if (page === 'home') {
      const logoSize = Math.round(canvas.height * 0.16);
      const logoY = canvas.height * 0.24;
      const box = drawHomeLogoButton(ctx, canvas.width / 2, logoY, logoSize, 0);
      regions.push({ id: 'home', ...canvasRegion(canvas, canvas.width / 2, logoY, box.width, box.height) });
    } else {
      const logoSize = Math.round(canvas.height * 0.18);
      const logoY = canvas.height * 0.22;
      const box = drawHomeLogoButton(ctx, canvas.width / 2, logoY, logoSize);
      regions.push({ id: 'home', ...canvasRegion(canvas, canvas.width / 2, logoY, box.width, box.height) });
    }
    content.items.forEach((item, index) => {
      const y = canvas.height * (page === 'home' ? (0.40 + index * 0.13) : (0.5 + index * 0.2));
      if (item.id === 'home') {
        return;
      }
      const visible = typed && page === 'home' ? (typed[item.id] ?? item.label.length) : item.label.length;
      const box = drawNeonLabel(ctx, item.label, canvas.width / 2, y, itemSize, visible);
      regions.push({ id: item.id, ...canvasRegion(canvas, canvas.width / 2, y, box.width, box.height) });
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, regions };
}

let homeTypewriter = null;

function findHomeScreen(scene) {
  let found = null;
  scene.traverse((object) => {
    if (object.isMesh && object.name === 'couchCenterScreen') found = object;
  });
  return found;
}

function paintHomeTypewriter(plane, typed) {
  const { texture, regions } = createCouchScreenTexture(plane.userData.aspect, 'home', true, typed);
  plane.material.map?.dispose();
  plane.material.map = texture;
  plane.material.needsUpdate = true;
  plane.userData.menuRegions = regions;
  plane.userData.page = 'home';
}

export function startHomeTypewriter(scene) {
  const plane = findHomeScreen(scene);
  if (!plane) return;
  homeTypewriter = {
    plane,
    start: performance.now(),
    lastKey: ''
  };
  paintHomeTypewriter(plane, { experience: 0, projects: 0, skills: 0, contact: 0 });
}

export function updateHomeTypewriter(now = performance.now()) {
  if (!homeTypewriter?.plane) return;
  const elapsed = (now - homeTypewriter.start) / 1000;
  const experience = Math.min(10, Math.floor(Math.min(elapsed, 1) * 10));
  const projects = elapsed < 1 ? 0 : Math.min(8, Math.floor(Math.min(elapsed - 1, 1) * 8));
  const skills = elapsed < 2 ? 0 : Math.min(6, Math.floor(Math.min(elapsed - 2, 1) * 6));
  const contact = elapsed < 3 ? 0 : Math.min(7, Math.floor(Math.min(elapsed - 3, 1) * 7));
  const key = `${experience}:${projects}:${skills}:${contact}`;
  if (key !== homeTypewriter.lastKey) {
    homeTypewriter.lastKey = key;
    paintHomeTypewriter(homeTypewriter.plane, { experience, projects, skills, contact });
  }
  if (elapsed >= 4) homeTypewriter = null;
}

function measureFaceRegion(mesh, predicate) {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const normalAttr = geometry.attributes.normal;
  const index = geometry.index;
  if (!position || !normalAttr) return null;

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const points = [];
  const normalSum = new THREE.Vector3();
  const triCount = index ? index.count / 3 : position.count / 3;

  for (let t = 0; t < triCount; t += 1) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(position, i0).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(position, i1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(position, i2).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(normalAttr, i0).transformDirection(mesh.matrixWorld).normalize();
    const centroid = new THREE.Vector3(
      (a.x + b.x + c.x) / 3,
      (a.y + b.y + c.y) / 3,
      (a.z + b.z + c.z) / 3
    );
    if (!predicate(n, centroid, a, b, c)) continue;
    points.push(a.clone(), b.clone(), c.clone());
    normalSum.add(n);
  }

  if (!points.length) return null;

  const normal = normalSum.normalize();
  const room = new THREE.Vector3(0, -0.35, 0.45);
  const centroid = new THREE.Vector3();
  points.forEach((point) => centroid.add(point));
  centroid.multiplyScalar(1 / points.length);
  if (normal.dot(room.clone().sub(centroid)) < 0) normal.negate();

  const upHint = Math.abs(normal.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const right = new THREE.Vector3().crossVectors(upHint, normal).normalize();
  const up = new THREE.Vector3().crossVectors(normal, right).normalize();

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  points.forEach((point) => {
    const delta = point.clone().sub(centroid);
    const u = delta.dot(right);
    const v = delta.dot(up);
    minU = Math.min(minU, u);
    maxU = Math.max(maxU, u);
    minV = Math.min(minV, v);
    maxV = Math.max(maxV, v);
  });

  const width = maxU - minU;
  const height = maxV - minV;
  if (width < 0.06 || height < 0.04) return null;

  const center = centroid
    .clone()
    .addScaledVector(right, (minU + maxU) / 2)
    .addScaledVector(up, (minV + maxV) / 2);

  // Sit the overlay on the front of the measured face so uneven console screens stay covered
  let maxN = -Infinity;
  points.forEach((point) => {
    maxN = Math.max(maxN, point.dot(normal));
  });
  center.addScaledVector(normal, maxN - center.dot(normal));

  return { center, width, height, normal, right, up };
}

function measureDisplayFaces(mesh) {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const normalAttr = geometry.attributes.normal;
  const index = geometry.index;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const buckets = new Map();
  const triCount = index ? index.count / 3 : position.count / 3;

  for (let t = 0; t < triCount; t += 1) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(position, i0).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(position, i1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(position, i2).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(normalAttr, i0).transformDirection(mesh.matrixWorld);

    const ax = Math.abs(n.x);
    const ay = Math.abs(n.y);
    const az = Math.abs(n.z);
    if (Math.max(ax, ay, az) < 0.92 || ay > 0.75) continue;

    let axis = 'x';
    let sign = Math.sign(n.x) || 1;
    let coord = a.x;
    if (az >= ax && az >= ay) {
      axis = 'z';
      sign = Math.sign(n.z) || 1;
      coord = a.z;
    }
    if (axis === 'x' && (Math.abs(a.x - b.x) > 0.03 || Math.abs(a.x - c.x) > 0.03)) continue;
    if (axis === 'z' && (Math.abs(a.z - b.z) > 0.03 || Math.abs(a.z - c.z) > 0.03)) continue;

    const key = `${axis}${sign}:${coord.toFixed(3)}`;
    if (!buckets.has(key)) buckets.set(key, { axis, sign, coord, box: new THREE.Box3() });
    const bucket = buckets.get(key);
    bucket.box.expandByPoint(a);
    bucket.box.expandByPoint(b);
    bucket.box.expandByPoint(c);
  }

  const faces = [];
  for (const bucket of buckets.values()) {
    const size = bucket.box.getSize(new THREE.Vector3());
    const width = bucket.axis === 'x' ? size.z : size.x;
    const height = size.y;
    const area = width * height;
    if (height < 0.07 || width < 0.1 || area < 0.02) continue;
    const normal = new THREE.Vector3();
    normal[bucket.axis] = bucket.sign;
    faces.push({
      axis: bucket.axis,
      sign: bucket.sign,
      coord: bucket.coord,
      center: bucket.box.getCenter(new THREE.Vector3()),
      width,
      height,
      area,
      normal
    });
  }

  if (!faces.length) return [];

  const groups = new Map();
  faces.forEach((face) => {
    const key = `${face.axis}${face.sign}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(face);
  });

  const chosen = [];
  for (const group of groups.values()) {
    group.sort((left, right) => right.area - left.area);
    const outer = group[0];
    const inset = group
      .filter((face) => face !== outer && Math.abs(face.coord - outer.coord) > 0.008 && Math.abs(face.coord - outer.coord) < 0.14)
      .sort((left, right) => right.area - left.area)[0];
    chosen.push(inset && inset.area > outer.area * 0.7 ? inset : outer);
  }

  const room = new THREE.Vector3(0, -0.35, 0.45);
  chosen.forEach((face) => {
    const toRoom = room.clone().sub(face.center);
    if (face.normal.dot(toRoom) < 0) face.normal.negate();
  });
  chosen.sort((left, right) => right.area - left.area);
  return chosen.slice(0, 1);
}

function fallbackDisplayFace(mesh) {
  const box = new THREE.Box3().setFromObject(mesh);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const room = new THREE.Vector3(0, center.y, 0.45);
  const axis = size.x <= size.z ? 'x' : 'z';
  const normal = new THREE.Vector3();
  normal[axis] = room[axis] >= center[axis] ? 1 : -1;
  const width = axis === 'x' ? size.z : size.x;
  const height = size.y;
  if (height < 0.07 || width < 0.1) return null;
  const faceCenter = center.clone();
  faceCenter[axis] = normal[axis] > 0 ? box.max[axis] : box.min[axis];
  return { center: faceCenter, width: width * 0.82, height: height * 0.82, normal };
}

function addScreenPlane(scene, face, name, withText = false) {
  const aspect = face.width / face.height;
  const typed = withText ? { experience: 0, projects: 0 } : null;
  const { texture, regions } = createCouchScreenTexture(aspect, 'home', withText, typed);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: true
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(face.width, face.height), material);
  plane.name = name;
  plane.userData.aspect = aspect;
  plane.userData.menuRegions = regions;
  plane.userData.page = 'home';
  plane.userData.withText = withText;
  plane.position.copy(face.center).addScaledVector(face.normal, name === 'couchCenterScreen' ? 0.012 : 0.006);
  if (face.right && face.up) {
    plane.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(face.right, face.up, face.normal));
  } else {
    plane.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), face.normal);
  }
  plane.renderOrder = 4;
  scene.add(plane);
  return plane;
}

export function setCaveScreenPage(scene, page) {
  if (page === 'home') {
    startHomeTypewriter(scene);
    return;
  }
  homeTypewriter = null;
  scene.traverse((object) => {
    if (!object.isMesh || !object.userData?.withText || object.userData.panelRole) return;
    const { texture, regions } = createCouchScreenTexture(object.userData.aspect, page, true);
    object.material.map?.dispose();
    object.material.map = texture;
    object.material.needsUpdate = true;
    object.userData.menuRegions = regions;
    object.userData.page = page;
  });
}

let cachedMenuPlanes = [];
let experiencePanel = null;
let projectsPanel = null;
let skillsPanel = null;
let contactPanel = null;
let focusedScrollPanel = null;

function panelForRole(role) {
  if (role === 'projects') return projectsPanel;
  if (role === 'skills') return skillsPanel;
  if (role === 'contact') return contactPanel;
  return experiencePanel;
}

function paintPanel(panel, painted) {
  if (!panel || !painted) return;
  panel.material.map?.dispose();
  panel.material.map = painted.texture;
  panel.userData.menuRegions = painted.regions;
  panel.userData.maxScroll = painted.maxScroll || 0;
  panel.material.needsUpdate = true;
}

function currentDetailEntry(panel) {
  if (!panel?.userData.detailId) return null;
  const list = panel.userData.panelRole === 'projects' ? PROJECT_ENTRIES : EXPERIENCE_ENTRIES;
  return list.find((entry) => entry.id === panel.userData.detailId) || null;
}

function refreshOpenPanel(panel) {
  if (!panel) return;
  const role = panel.userData.panelRole;
  const scrollY = panel.userData.scrollY || 0;
  if (role === 'skills') {
    if (panel.userData.page !== 'skills') {
      panel.material.map = panel.userData.blankTexture;
      panel.userData.menuRegions = [];
      panel.userData.maxScroll = 0;
      panel.material.needsUpdate = true;
      return;
    }
    paintPanel(panel, createSkillsPanelTexture(panel.userData.aspect, scrollY, skillsTyped));
    return;
  }
  if (role === 'contact') {
    if (panel.userData.page !== 'contact') {
      panel.material.map = panel.userData.blankTexture;
      panel.userData.menuRegions = [];
      panel.userData.maxScroll = 0;
      panel.material.needsUpdate = true;
      return;
    }
    paintPanel(panel, createContactPanelTexture(panel.userData.aspect));
    return;
  }
  if (role === 'experience' || role === 'projects') {
    if (panel.userData.page !== role) {
      panel.material.map = panel.userData.blankTexture;
      panel.userData.menuRegions = [];
      panel.userData.maxScroll = 0;
      panel.material.needsUpdate = true;
      return;
    }
    const detail = currentDetailEntry(panel);
    paintPanel(panel, detail
      ? createDetailPanelTexture(panel.userData.aspect, detail, scrollY, 'back')
      : (role === 'projects'
        ? createProjectsPanelTexture(panel.userData.aspect)
        : createExperiencePanelTexture(panel.userData.aspect)));
  }
}

function prepareSidePanel(panel, role) {
  if (!panel) return;
  if (role === 'experience') experiencePanel = panel;
  if (role === 'projects') projectsPanel = panel;
  if (role === 'skills') skillsPanel = panel;
  if (role === 'contact') contactPanel = panel;
  panel.userData.scrollY = 0;
  panel.userData.detailId = null;
  if (!panel.userData.blankTexture) {
    panel.userData.blankTexture = createCouchScreenTexture(panel.userData.aspect, 'home', false).texture;
  }
  if (role === 'skills' || role === 'contact') {
    panel.userData.page = 'home';
    refreshOpenPanel(panel);
  }
}

export function cacheCaveMenuPlanes(scene) {
  cachedMenuPlanes = [];
  scene.traverse((object) => {
    if (object.isMesh && object.userData?.panelRole) prepareSidePanel(object, object.userData.panelRole);
    if (object.isMesh && object.userData?.menuRegions) cachedMenuPlanes.push(object);
  });
}

function setSidePanel(scene, role, open) {
  const fallbackName = role === 'projects'
    ? 'caveScreen-Object_473-lower-left'
    : 'caveScreen-Object_473-lower-right';
  const panel = panelForRole(role) || findCaveScreen(scene, fallbackName);
  if (!panel) return;
  prepareSidePanel(panel, role);
  panel.userData.scrollY = 0;
  panel.userData.detailId = null;
  panel.userData.page = open ? role : 'home';
  focusedScrollPanel = open ? panel : (focusedScrollPanel === panel ? null : focusedScrollPanel);
  refreshOpenPanel(panel);
}

export function setExperiencePanel(scene, open) {
  setSidePanel(scene, 'experience', open);
}

export function setProjectsPanel(scene, open) {
  setSidePanel(scene, 'projects', open);
}

let skillsTeleprompter = null;
let skillsTyped = Infinity;

export function setSkillsPanel(scene, open) {
  const panel = skillsPanel || findCaveScreen(scene, 'caveScreen-Object_473-upper-left');
  if (!panel) return;
  prepareSidePanel(panel, 'skills');
  panel.userData.scrollY = 0;
  panel.userData.page = open ? 'skills' : 'home';
  panel.userData.userScrollAt = 0;
  focusedScrollPanel = open ? panel : (focusedScrollPanel === panel ? null : focusedScrollPanel);
  if (open) {
    skillsTyped = 0;
    skillsTeleprompter = { start: performance.now() };
  } else {
    skillsTyped = Infinity;
    skillsTeleprompter = null;
  }
  refreshOpenPanel(panel);
}

export function updateSkillsTeleprompter(now = performance.now()) {
  if (!skillsTeleprompter || skillsPanel?.userData.page !== 'skills') return;
  const total = skillsCharCount();
  const typed = Math.min(total, Math.floor(((now - skillsTeleprompter.start) / 1000) * 38));
  if (typed === skillsTyped && typed < total) return;
  skillsTyped = typed;
  const follow = !skillsPanel.userData.userScrollAt || (now - skillsPanel.userData.userScrollAt > 1800);
  const preview = createSkillsPanelTexture(skillsPanel.userData.aspect, 0, skillsTyped);
  if (follow) skillsPanel.userData.scrollY = preview.maxScroll;
  preview.texture.dispose();
  refreshOpenPanel(skillsPanel);
  if (typed >= total) skillsTeleprompter = null;
}

export function setContactPanel(scene, open) {
  const panel = contactPanel || findCaveScreen(scene, 'caveScreen-Object_473-upper-center');
  if (!panel) return;
  prepareSidePanel(panel, 'contact');
  panel.userData.page = open ? 'contact' : 'home';
  focusedScrollPanel = null;
  refreshOpenPanel(panel);
}

export function openPanelDetail(scene, kind, id) {
  const role = kind === 'proj' ? 'projects' : 'experience';
  const panel = panelForRole(role);
  if (!panel) return;
  panel.userData.detailId = id;
  panel.userData.scrollY = 0;
  panel.userData.page = role;
  focusedScrollPanel = panel;
  refreshOpenPanel(panel);
}

export function closePanelDetail(scene) {
  const panel = focusedScrollPanel;
  if (!panel || !panel.userData.detailId) return false;
  panel.userData.detailId = null;
  panel.userData.scrollY = 0;
  refreshOpenPanel(panel);
  return true;
}

export function scrollFocusedPanel(deltaY) {
  const panel = focusedScrollPanel;
  if (!panel || !(panel.userData.maxScroll > 0)) return false;
  const next = THREE.MathUtils.clamp((panel.userData.scrollY || 0) + deltaY, 0, panel.userData.maxScroll);
  if (next === panel.userData.scrollY) return true;
  panel.userData.scrollY = next;
  panel.userData.userScrollAt = performance.now();
  refreshOpenPanel(panel);
  return true;
}

let lastPulsePaint = 0;

function activePulsePanel() {
  if (skillsPanel?.userData.page === 'skills') return skillsPanel;
  if (contactPanel?.userData.page === 'contact') return contactPanel;
  if (experiencePanel?.userData.page === 'experience') return experiencePanel;
  if (projectsPanel?.userData.page === 'projects') return projectsPanel;
  return null;
}

export function updateLogoPulse(now = performance.now()) {
  const panel = activePulsePanel();
  if (!panel) {
    logoPulse = 0;
    return;
  }
  if (now - lastPulsePaint < 50) return;
  lastPulsePaint = now;
  logoPulse = 0.5 + 0.5 * Math.sin(now / 260);
  refreshOpenPanel(panel);
}

export function openContactMail() {
  window.open(CONTACT_MAILTO, '_blank', 'noopener,noreferrer');
}

export function openPanelLink(id) {
  const project = PROJECT_ENTRIES.find((entry) => entry.link?.id === id);
  if (!project?.link?.href) return false;
  window.open(project.link.href, '_blank', 'noopener,noreferrer');
  return true;
}

export function getScreenFocusPose(camera, panel, padding = 1.06) {
  if (!panel) return null;
  panel.updateWorldMatrix(true, false);
  const center = new THREE.Vector3();
  panel.getWorldPosition(center);
  const normal = new THREE.Vector3(0, 0, 1)
    .applyQuaternion(panel.getWorldQuaternion(new THREE.Quaternion()))
    .normalize();
  if (normal.dot(camera.position.clone().sub(center)) < 0) normal.negate();

  panel.geometry.computeBoundingBox();
  const size = panel.geometry.boundingBox.getSize(new THREE.Vector3());
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const distV = (size.y * padding * 0.5) / Math.tan(vFov / 2);
  const distH = (size.x * padding * 0.5) / Math.tan(hFov / 2);
  const distance = Math.max(distV, distH, 0.4);
  const position = center.clone().addScaledVector(normal, distance);
  const lookMatrix = new THREE.Matrix4().lookAt(position, center, new THREE.Vector3(0, 1, 0));
  return {
    position,
    quaternion: new THREE.Quaternion().setFromRotationMatrix(lookMatrix),
    center
  };
}

export function findCaveScreen(scene, name) {
  if (experiencePanel && experiencePanel.name === name) return experiencePanel;
  if (projectsPanel && projectsPanel.name === name) return projectsPanel;
  if (skillsPanel && skillsPanel.name === name) return skillsPanel;
  if (contactPanel && contactPanel.name === name) return contactPanel;
  let found = null;
  scene.traverse((object) => {
    if (object.isMesh && object.name === name) found = object;
  });
  return found;
}

export function hitCaveScreenMenu(scene, raycaster) {
  const planes = cachedMenuPlanes.length
    ? cachedMenuPlanes
    : [];
  if (!planes.length) {
    scene.traverse((object) => {
      if (object.isMesh && object.userData?.menuRegions) planes.push(object);
    });
  }
  const hit = raycaster.intersectObjects(planes, false)[0];
  if (!hit?.uv) return null;
  const region = hit.object.userData.menuRegions.find((entry) => (
    hit.uv.x >= entry.u0 && hit.uv.x <= entry.u1 && hit.uv.y >= entry.v0 && hit.uv.y <= entry.v1
  ));
  return region ? region.id : null;
}

function measureScreenFace(mesh) {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const index = geometry.index;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const triangles = [];
  const triCount = index ? index.count / 3 : position.count / 3;

  for (let t = 0; t < triCount; t += 1) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(position, i0).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(position, i1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(position, i2).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(normal, i0).transformDirection(mesh.matrixWorld);
    if (n.z < 0.95) continue;
    if (Math.abs(a.z - b.z) > 0.002 || Math.abs(a.z - c.z) > 0.002) continue;
    triangles.push({
      z: a.z,
      minY: Math.min(a.y, b.y, c.y),
      maxY: Math.max(a.y, b.y, c.y),
      points: [a.clone(), b.clone(), c.clone()]
    });
  }

  const bands = [];
  triangles
    .slice()
    .sort((left, right) => left.minY - right.minY)
    .forEach((tri) => {
      const band = bands.find((entry) => Math.abs(entry.z - tri.z) < 0.004 && tri.minY <= entry.maxY + 0.02);
      if (!band) {
        bands.push({ z: tri.z, minY: tri.minY, maxY: tri.maxY, box: new THREE.Box3(), points: [] });
      }
      const target = band || bands[bands.length - 1];
      target.minY = Math.min(target.minY, tri.minY);
      target.maxY = Math.max(target.maxY, tri.maxY);
      tri.points.forEach((point) => target.box.expandByPoint(point));
    });

  let best = null;
  for (const band of bands) {
    const size = band.box.getSize(new THREE.Vector3());
    const area = size.x * size.y;
    if (!best || area > best.area) best = { band, size, area };
  }

  if (!best) {
    const box = new THREE.Box3().setFromObject(mesh);
    return {
      center: box.getCenter(new THREE.Vector3()),
      width: Math.max(box.max.x - box.min.x, 0.4),
      height: Math.max(box.max.y - box.min.y, 0.3),
      frontZ: box.max.z
    };
  }

  return {
    center: best.band.box.getCenter(new THREE.Vector3()),
    width: best.size.x,
    height: best.size.y,
    frontZ: best.band.z
  };
}

function addMeasuredScreen(scene, planes, mesh, predicate, name, pad = 0, extraBottom = 0, withText = false, panelRole = null) {
  const face = measureFaceRegion(mesh, predicate);
  if (!face) return;
  face.width += pad * 2;
  face.height += pad * 2 + extraBottom;
  face.center.addScaledVector(face.up, -extraBottom / 2);
  const plane = addScreenPlane(scene, face, name, withText);
  if (panelRole) {
    plane.userData.panelRole = panelRole;
    plane.userData.menuRegions = [];
    plane.material.map?.dispose();
    const { texture } = createCouchScreenTexture(plane.userData.aspect, 'home', false);
    plane.material.map = texture;
    plane.material.needsUpdate = true;
  }
  planes.push(plane);
}

function convexHull2D(points) {
  const pts = points.slice().sort((left, right) => left.u - right.u || left.v - right.v);
  if (pts.length <= 2) return pts;
  const cross = (origin, a, b) => (a.u - origin.u) * (b.v - origin.v) - (a.v - origin.v) * (b.u - origin.u);
  const lower = [];
  pts.forEach((point) => {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop();
    lower.push(point);
  });
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i -= 1) {
    const point = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop();
    upper.push(point);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function uniquePoints(points, tolerance = 0.004) {
  const unique = [];
  points.forEach((point) => {
    if (!unique.some((entry) => entry.distanceTo(point) < tolerance)) unique.push(point.clone());
  });
  return unique;
}

function orderQuadCorners(corners, normal) {
  const center = new THREE.Vector3();
  corners.forEach((corner) => center.add(corner));
  center.multiplyScalar(0.25);
  const upHint = Math.abs(normal.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const right = new THREE.Vector3().crossVectors(upHint, normal).normalize();
  const up = new THREE.Vector3().crossVectors(normal, right).normalize();
  return corners
    .slice()
    .sort((left, rightCorner) => {
      const leftDelta = left.clone().sub(center);
      const rightDelta = rightCorner.clone().sub(center);
      const leftAngle = Math.atan2(leftDelta.dot(up), leftDelta.dot(right));
      const rightAngle = Math.atan2(rightDelta.dot(up), rightDelta.dot(right));
      return leftAngle - rightAngle;
    });
}

function measureScreenQuad(mesh, predicate, offset = 0.006) {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry;
  const position = geometry.attributes.position;
  const normalAttr = geometry.attributes.normal;
  const index = geometry.index;
  if (!position || !normalAttr) return null;

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const seedPoints = [];
  const seedNormal = new THREE.Vector3();
  const candidates = [];
  const triCount = index ? index.count / 3 : position.count / 3;

  for (let t = 0; t < triCount; t += 1) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(position, i0).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(position, i1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(position, i2).applyMatrix4(mesh.matrixWorld);
    n.fromBufferAttribute(normalAttr, i0).transformDirection(mesh.matrixWorld).normalize();
    const centroid = new THREE.Vector3(
      (a.x + b.x + c.x) / 3,
      (a.y + b.y + c.y) / 3,
      (a.z + b.z + c.z) / 3
    );
    if (!predicate(n, centroid, a, b, c)) continue;
    const area = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).length() * 0.5;
    const tri = { a: a.clone(), b: b.clone(), c: c.clone(), n: n.clone(), centroid, area };
    candidates.push(tri);
    if (area < 0.01) continue;
    seedPoints.push(tri.a, tri.b, tri.c);
    seedNormal.add(n);
  }

  if (seedPoints.length < 3) return null;

  const normal = seedNormal.normalize();
  const room = new THREE.Vector3(0, -0.35, 0.45);
  const seedCenter = new THREE.Vector3();
  seedPoints.forEach((point) => seedCenter.add(point));
  seedCenter.multiplyScalar(1 / seedPoints.length);
  if (normal.dot(room.clone().sub(seedCenter)) < 0) normal.negate();

  const upHint = Math.abs(normal.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const right = new THREE.Vector3().crossVectors(upHint, normal).normalize();
  const up = new THREE.Vector3().crossVectors(normal, right).normalize();

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  seedPoints.forEach((point) => {
    const delta = point.clone().sub(seedCenter);
    minU = Math.min(minU, delta.dot(right));
    maxU = Math.max(maxU, delta.dot(right));
    minV = Math.min(minV, delta.dot(up));
    maxV = Math.max(maxV, delta.dot(up));
  });

  const points = [];
  candidates.forEach((tri) => {
    if (Math.abs(tri.n.dot(normal)) < 0.82) return;
    const delta = tri.centroid.clone().sub(seedCenter);
    const u = delta.dot(right);
    const v = delta.dot(up);
    if (u < minU - 0.03 || u > maxU + 0.03 || v < minV - 0.03 || v > maxV + 0.03) return;
    if (Math.abs(delta.dot(normal)) > 0.03) return;
    points.push(tri.a, tri.b, tri.c);
  });

  const corners = uniquePoints(points);
  if (corners.length < 3) return null;

  const projected = corners.map((corner) => {
    const delta = corner.clone().sub(seedCenter);
    return { corner, u: delta.dot(right), v: delta.dot(up) };
  });
  const hull = convexHull2D(projected);
  if (hull.length < 3) return null;

  const hullCenter = new THREE.Vector3();
  hull.forEach((entry) => hullCenter.add(entry.corner));
  hullCenter.multiplyScalar(1 / hull.length);

  return {
    corners: hull.map((entry) => (
      hullCenter.clone()
        .add(entry.corner.clone().sub(hullCenter).multiplyScalar(1.02))
        .addScaledVector(normal, offset)
    )),
    normal
  };
}

function addScreenQuad(scene, quad, name) {
  const corners = quad.corners;
  let width = 0.08;
  let height = 0.06;
  for (let i = 0; i < corners.length; i += 1) {
    for (let j = i + 1; j < corners.length; j += 1) {
      width = Math.max(width, corners[i].distanceTo(corners[j]));
      height = Math.max(height, Math.abs(corners[i].y - corners[j].y));
    }
  }
  const { texture } = createCouchScreenTexture(width / height, 'home', false);
  const positions = [];
  const uvs = [];
  for (let i = 1; i < corners.length - 1; i += 1) {
    const tri = [corners[0], corners[i], corners[i + 1]];
    tri.forEach((corner, index) => {
      positions.push(corner.x, corner.y, corner.z);
      uvs.push(index === 0 ? 0 : 1, index === 2 ? 1 : 0);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
    side: THREE.DoubleSide,
    toneMapped: false,
    depthWrite: true
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.renderOrder = 4;
  scene.add(mesh);
  return mesh;
}

function addMeasuredQuad(scene, planes, mesh, predicate, name, offset = 0.006) {
  const quad = measureScreenQuad(mesh, predicate, offset);
  if (!quad) return;
  planes.push(addScreenQuad(scene, quad, name));
}

export async function setupCouchCenterScreen(root, scene) {
  await ensureScreenFont();
  const planes = [];
  const meshes = {};
  root.traverse((child) => {
    if (child.isMesh) meshes[child.name] = child;
  });

  const centerMesh = meshes.Object_473;
  if (centerMesh) {
    const face = measureScreenFace(centerMesh);
    planes.push(addScreenPlane(scene, {
      center: new THREE.Vector3(face.center.x, face.center.y, face.frontZ),
      width: face.width,
      height: face.height,
      normal: new THREE.Vector3(0, 0, 1)
    }, 'couchCenterScreen', true));

    addMeasuredScreen(scene, planes, centerMesh, (n, p) => (
      n.z > 0.85 && n.x > 0.3 && p.y < -0.1
    ), 'caveScreen-Object_473-lower-left', 0.004, 0, false, 'projects');
    addMeasuredScreen(scene, planes, centerMesh, (n, p) => (
      n.z > 0.85 && n.x < -0.3 && p.y < -0.1
    ), 'caveScreen-Object_473-lower-right', 0.004, 0, false, 'experience');
    addMeasuredScreen(scene, planes, centerMesh, (n, p) => (
      n.z > 0.95 && Math.abs(n.x) < 0.05 && p.y > -0.09
    ), 'caveScreen-Object_473-upper-center', 0.002, 0.01, false, 'contact');
    addMeasuredScreen(scene, planes, centerMesh, (n, p) => (
      n.z > 0.85 && n.x > 0.15 && n.x < 0.35 && p.y > -0.09
    ), 'caveScreen-Object_473-upper-left', 0.003, 0.01, false, 'skills');
    addMeasuredScreen(scene, planes, centerMesh, (n, p) => (
      n.z > 0.85 && n.x < -0.3 && p.y > -0.09
    ), 'caveScreen-Object_473-upper-right', 0.003, 0.01);
  }

  const consoleScreens = meshes.Object_247;
  if (consoleScreens) {
    addMeasuredQuad(scene, planes, consoleScreens, (n, p) => (
      n.z > 0.65 && n.y > 0.5 && n.y < 0.8 && p.x < -0.02 && p.x > -0.34
    ), 'caveScreen-Object_247-left');
    addMeasuredQuad(scene, planes, consoleScreens, (n, p) => (
      n.z > 0.65 && n.y > 0.5 && n.y < 0.8 && p.x > 0.02 && p.x < 0.34
    ), 'caveScreen-Object_247-right');
    addMeasuredQuad(scene, planes, consoleScreens, (n, p) => (
      n.y > 0.78 && n.z > 0.4 && p.x < -0.28
    ), 'caveScreen-Object_247-outer-left');
    addMeasuredQuad(scene, planes, consoleScreens, (n, p) => (
      n.y > 0.78 && n.z > 0.4 && p.x > 0.28
    ), 'caveScreen-Object_247-outer-right');
  }

  cacheCaveMenuPlanes(scene);
  startHomeTypewriter(scene);
  return planes;
}

function materialNames(mesh) {
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  return materials.map((material) => material?.name || '').join(' ');
}

export function addCaveUnderglow(scene, root) {
  const existing = scene.getObjectByName('caveUnderglow');
  if (existing) scene.remove(existing);

  root.updateMatrixWorld(true);

  const carBox = new THREE.Box3();
  root.traverse((child) => {
    if (!child.isMesh) return;
    if (/RubberTyres/.test(materialNames(child))) carBox.expandByObject(child);
  });

  const group = new THREE.Group();
  group.name = 'caveUnderglow';

  const center = carBox.isEmpty()
    ? new THREE.Vector3(3.81, -1.5, -1.08)
    : carBox.getCenter(new THREE.Vector3());
  const glowY = carBox.isEmpty() ? -1.64 : carBox.min.y + 0.18;

  [-0.62, 0, 0.62].forEach((offset) => {
    const light = new THREE.PointLight(0x4ec8ff, 4.2, 2.6, 2);
    light.position.set(center.x, glowY, center.z + offset);
    group.add(light);
  });

  scene.add(group);
  return group;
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
