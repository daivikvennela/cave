// Import Three.js modules (for module environments)
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.156.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.156.0/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.156.0/examples/jsm/controls/OrbitControls.js';

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101820); // Batman dark blue/black

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 18);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x101820);
document.body.appendChild(renderer.domElement);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 3, 0);
controls.update();

// Lighting
const ambient = new THREE.AmbientLight(0x222244, 2.2);
scene.add(ambient);

const spot1 = new THREE.SpotLight(0xffff88, 2, 50, Math.PI / 8, 0.5, 1.2);
spot1.position.set(0, 20, 10);
scene.add(spot1);

const spot2 = new THREE.SpotLight(0x00aaff, 1.5, 40, Math.PI / 9, 0.5, 1.1);
spot2.position.set(-10, 15, -10);
scene.add(spot2);

// Optional Bat-Signal effect (yellow spotlight)
const batSignal = new THREE.SpotLight(0xffff00, 1.2, 60, Math.PI / 7, 0.4, 1.7);
batSignal.position.set(10, 22, 0);
scene.add(batSignal);

// Floor
const floorGeo = new THREE.PlaneGeometry(60, 60);
const floorMat = new THREE.MeshPhongMaterial({ color: 0x23272a, shininess: 12 });
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0;
floor.receiveShadow = true;
scene.add(floor);

// Fog for Batcave mood
scene.fog = new THREE.Fog(0x101820, 40, 90);

// Load Batcave/Batman Garage Model
const loader = new GLTFLoader();
loader.load(
  'batcave.glb', // <-- Replace with your model file name
  function (gltf) {
    gltf.scene.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    gltf.scene.scale.set(5, 5, 5); // Adjust scale as needed
    gltf.scene.position.set(0, 0, 0);
    scene.add(gltf.scene);
  },
  function (xhr) {
    // Optional: Progress feedback
    console.log(`Loading Batcave: ${(xhr.loaded / xhr.total * 100).toFixed(0)}%`);
  },
  function (error) {
    console.error('An error happened:', error);
  }
);

// Animate
function animate() {
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();

// Responsive resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
