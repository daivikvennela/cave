import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export default class TestCatwalkScene {
    constructor() {
        this.container = document.getElementById('testcatwalk-scene');
        this.catwalkWidth = 2;
        this.catwalkLength = 20;
        this.catwalkStartZ = 0;
        this.catwalkEndZ = this.catwalkStartZ + this.catwalkLength;
        this.setup();
        this.setupMovement();
    }

    setup() {
        // Scene and renderer
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x0a0a1a, 0.035);
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        // Lighting: Batcave style
        const ambientLight = new THREE.AmbientLight(0x222233, 0.3);
        this.scene.add(ambientLight);
        const blueSpot = new THREE.SpotLight(0x33aaff, 3, 30, Math.PI / 5, 0.4, 2);
        blueSpot.position.set(0, 10, 0);
        blueSpot.castShadow = true;
        blueSpot.shadow.mapSize.width = 2048;
        blueSpot.shadow.mapSize.height = 2048;
        this.scene.add(blueSpot);
        const redAccent = new THREE.PointLight(0xff2222, 1.5, 20);
        redAccent.position.set(-10, 5, 0);
        this.scene.add(redAccent);
        const blueAccent = new THREE.PointLight(0x33aaff, 1.2, 20);
        blueAccent.position.set(10, 5, 0);
        this.scene.add(blueAccent);

        // Catwalk geometry (simple box)
        const catwalkGeometry = new THREE.BoxGeometry(this.catwalkWidth, 0.2, this.catwalkLength);
        const catwalkMaterial = new THREE.MeshStandardMaterial({
            color: 0x222a3a,
            metalness: 0.8,
            roughness: 0.2
        });
        this.catwalk = new THREE.Mesh(catwalkGeometry, catwalkMaterial);
        this.catwalk.position.set(0, 0, this.catwalkStartZ + this.catwalkLength / 2);
        this.catwalk.receiveShadow = true;
        this.scene.add(this.catwalk);

        // Large TV screen wall at the end of the catwalk
        this.addTVScreenWall();

        // Character (capsule)
        const bodyGeometry = new THREE.CapsuleGeometry(0.5, 1, 4, 8);
        const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.5, roughness: 0.5 });
        this.character = new THREE.Mesh(bodyGeometry, bodyMaterial);
        this.character.position.set(0, 1.5, 1); // Start at beginning of catwalk
        this.character.castShadow = true;
        this.scene.add(this.character);

        // Camera setup (first-person)
        this.character.add(this.camera);
        this.camera.position.set(0, 1.7, 0);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enableZoom = false;
        this.controls.enablePan = false;
        this.controls.maxPolarAngle = Math.PI / 2;
        this.controls.minPolarAngle = Math.PI / 2;

        // Resize handler
        window.addEventListener('resize', this.handleResize.bind(this));

        // Start animation
        this.animate();
    }

    // Add a large, curved TV screen wall at the end of the catwalk
    addTVScreenWall() {
        // Use a curved plane (segment of a cylinder)
        const radius = 5;
        const height = 4;
        const thetaLength = Math.PI / 1.2; // Wide curve
        const geometry = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true, Math.PI/2 - thetaLength/2, thetaLength);
        // Load the provided image as a texture
        const textureLoader = new THREE.TextureLoader();
        const screenTexture = textureLoader.load('../static/screens/batcomputer.jpg'); // Place your image in static/screens/
        const material = new THREE.MeshStandardMaterial({
            map: screenTexture,
            emissive: 0xffffff,
            emissiveIntensity: 1.5,
            metalness: 0.7,
            roughness: 0.3,
            side: THREE.DoubleSide
        });
        const screen = new THREE.Mesh(geometry, material);
        screen.position.set(0, 2.2, this.catwalkEndZ + 2.5); // Slightly past the end
        screen.rotation.y = Math.PI;
        screen.castShadow = false;
        screen.receiveShadow = false;
        this.scene.add(screen);
    }

    setupMovement() {
        this.direction = new THREE.Vector3();
        this.velocity = new THREE.Vector3();
        document.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = true; break;
                case 'KeyS': this.moveBackward = true; break;
                case 'KeyA': this.moveLeft = true; break;
                case 'KeyD': this.moveRight = true; break;
            }
        });
        document.addEventListener('keyup', (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = false; break;
                case 'KeyS': this.moveBackward = false; break;
                case 'KeyA': this.moveLeft = false; break;
                case 'KeyD': this.moveRight = false; break;
            }
        });
    }

    updateMovement() {
        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();
        this.velocity.x = -this.direction.x * 0.12;
        this.velocity.z = -this.direction.z * 0.12;
        // Predict next position
        const nextPos = this.character.position.clone();
        nextPos.x += this.velocity.x;
        nextPos.z += this.velocity.z;
        // Restrict movement to catwalk bounds
        nextPos.x = Math.max(-this.catwalkWidth/2 + 0.3, Math.min(this.catwalkWidth/2 - 0.3, nextPos.x));
        nextPos.z = Math.max(this.catwalkStartZ + 1, Math.min(this.catwalkEndZ, nextPos.z));
        // Move character
        this.character.position.x = nextPos.x;
        this.character.position.z = nextPos.z;
        // If at the end of the catwalk, focus on the TV screen
        if (this.character.position.z >= this.catwalkEndZ - 0.5) {
            this.focusOnTVScreen();
        }
    }

    // Focus camera on the TV screen wall
    focusOnTVScreen() {
        // Smoothly look at the TV screen
        const target = new THREE.Vector3(0, 2.2, this.catwalkEndZ + 2.5);
        this.camera.lookAt(target);
    }

    handleResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));
        this.controls.update();
        this.updateMovement();
        this.renderer.render(this.scene, this.camera);
    }
} 