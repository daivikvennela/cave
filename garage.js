import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const container = document.getElementById('garage-root');
if (!container) {
  throw new Error('garage-root container not found!');
}

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x222222);

// Camera
const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
camera.position.set(0, 6, 18);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
container.appendChild(renderer.domElement);

// Orbit Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 4, 0);
controls.update();

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);
const spotLight = new THREE.SpotLight(0xffffff, 1.2);
spotLight.position.set(10, 20, 10);
scene.add(spotLight);

// Floor
const floorGeometry = new THREE.PlaneGeometry(30, 30);
const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.3, roughness: 0.7 });
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

// Walls
const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.2, roughness: 0.8 });
const wallThickness = 0.5, wallHeight = 8, wallWidth = 30, wallDepth = 20;
// Back wall
const backWall = new THREE.Mesh(new THREE.BoxGeometry(wallWidth, wallHeight, wallThickness), wallMaterial);
backWall.position.set(0, wallHeight/2, -wallDepth/2);
scene.add(backWall);
// Left wall
const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, wallDepth), wallMaterial);
leftWall.position.set(-wallWidth/2, wallHeight/2, 0);
scene.add(leftWall);
// Right wall
const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, wallDepth), wallMaterial);
rightWall.position.set(wallWidth/2, wallHeight/2, 0);
scene.add(rightWall);
// Ceiling
const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(wallWidth, wallDepth), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.1, roughness: 0.9 }));
ceiling.position.set(0, wallHeight, 0);
ceiling.rotation.x = Math.PI / 2;
scene.add(ceiling);

// Garage Door (front wall with opening)
const doorWidth = 8, doorHeight = 6;
const frontWallShape = new THREE.Shape();
frontWallShape.moveTo(-wallWidth/2, -wallHeight/2);
frontWallShape.lineTo(-wallWidth/2, wallHeight/2);
frontWallShape.lineTo(wallWidth/2, wallHeight/2);
frontWallShape.lineTo(wallWidth/2, -wallHeight/2);
frontWallShape.lineTo(-wallWidth/2, -wallHeight/2);
const doorRect = new THREE.Path();
doorRect.moveTo(-doorWidth/2, -wallHeight/2);
doorRect.lineTo(-doorWidth/2, doorHeight - wallHeight/2);
doorRect.lineTo(doorWidth/2, doorHeight - wallHeight/2);
doorRect.lineTo(doorWidth/2, -wallHeight/2);
doorRect.lineTo(-doorWidth/2, -wallHeight/2);
frontWallShape.holes.push(doorRect);
const extrudeSettings = { depth: wallThickness, bevelEnabled: false };
const frontWallGeometry = new THREE.ExtrudeGeometry(frontWallShape, extrudeSettings);
const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial);
frontWall.position.set(0, wallHeight/2, wallDepth/2);
scene.add(frontWall);
// Garage Door Panel
const garageDoor = new THREE.Mesh(new THREE.BoxGeometry(doorWidth, doorHeight, 0.3), new THREE.MeshStandardMaterial({ color: 0x1976d2, metalness: 0.5, roughness: 0.4, emissive: 0x222244 }));
garageDoor.position.set(0, doorHeight/2, wallDepth/2 + 0.2);
scene.add(garageDoor);

// Workbench
const bench = new THREE.Mesh(new THREE.BoxGeometry(4, 0.5, 1.2), new THREE.MeshStandardMaterial({ color: 0x8d5524, metalness: 0.3, roughness: 0.7 }));
bench.position.set(-6, 1, -6);
scene.add(bench);
// Toolbox
const toolbox = new THREE.Mesh(new THREE.BoxGeometry(1, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0xff3333, metalness: 0.6, roughness: 0.4 }));
toolbox.position.set(-6, 1.6, -6);
scene.add(toolbox);
// Shelves
for (let i = 0; i < 3; i++) {
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 0.7), new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.2, roughness: 0.8 }));
  shelf.position.set(6, 2 + i * 1.2, -7);
  scene.add(shelf);
}
// Neon Strip Light
const neonMat = new THREE.MeshBasicMaterial({ color: 0x33aaff });
const neonStrip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 16, 32), neonMat);
neonStrip.position.set(0, wallHeight - 0.5, 0);
neonStrip.rotation.z = Math.PI / 2;
scene.add(neonStrip);

// Load and display the car model
const gltfLoader = new GLTFLoader();
gltfLoader.load('static/models/car/car.glb', (gltf) => {
  const car = gltf.scene;
  car.position.set(0, 0.7, 2);
  car.scale.set(2.2, 2.2, 2.2);
  scene.add(car);
}, undefined, (error) => {
  console.error('Error loading car model:', error);
});

// Animate
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();

// Handle resizing
window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}); 