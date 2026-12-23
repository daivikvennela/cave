import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';

export default class CatwalkScene {
    constructor() {
        this.container = document.getElementById('catwalk-scene');
        this.catwalkLength = 40;
        this.catwalkWidth = 8;
        this.lastTime = performance.now();
        this.platformLids = []; // Store references to all platform lids
        this.platformTubes = []; // Store references to all platform tubes
        this.arrows = [];
        this.sideLines = [];
        this.bats = []; // Will store bat meshes
        this.smokeParticles = [];
        this.batGlow = null;
        this.setup();
        this.setupMovement();
    }

    setup() {
        console.log('Starting setup...');
        try {
            // Scene setup
            this.scene = new THREE.Scene();
            this.scene.background = new THREE.Color(0x050810);
            this.scene.fog = new THREE.FogExp2(0x050810, 0.006);
            this.camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
            this.renderer = new THREE.WebGLRenderer({ antialias: true });
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.renderer.shadowMap.enabled = true;
            this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            this.container.appendChild(this.renderer.domElement);

            // Player setup (invisible Object3D)
            this.player = new THREE.Object3D();
            this.player.position.set(0, 0.25, 2); // Stand on top of the catwalk
            this.player.rotation.y = Math.PI; // Face down the catwalk (+Z)
            this.scene.add(this.player);

            // Camera setup (first-person, slightly above ground)
            this.camera.position.set(0, 1.8, 0); // Eye height
            this.camera.rotation.x = -0.08;
            this.player.add(this.camera);

            // PointerLockControls for 360° mouse look
            this.controls = new PointerLockControls(this.camera, this.renderer.domElement);

            // FPS button and crosshair logic
            const crosshair = document.getElementById('crosshair');
            const fpsButton = document.getElementById('fps-button');
            fpsButton.addEventListener('click', () => {
                this.controls.lock();
            });
            this.controls.addEventListener('lock', () => {
                crosshair.style.display = 'block';
                fpsButton.style.display = 'none';
            });
            this.controls.addEventListener('unlock', () => {
                crosshair.style.display = 'none';
                fpsButton.style.display = 'block';
            });

            // Catwalk platform
            const catwalkGeometry = new THREE.BoxGeometry(this.catwalkWidth, 0.5, this.catwalkLength);
            const catwalkMaterial = new THREE.MeshStandardMaterial({ 
                color: 0x667788,
                metalness: 0.85,
                roughness: 0.25,
                emissive: 0x112233,
                emissiveIntensity: 0.15
            });
            this.catwalk = new THREE.Mesh(catwalkGeometry, catwalkMaterial);
            this.catwalk.receiveShadow = true;
            this.catwalk.castShadow = true;
            this.catwalk.position.set(0, 0, this.catwalkLength/2);
            this.scene.add(this.catwalk);

            // Walkway surface strip for clearer path
            const walkwayGeometry = new THREE.BoxGeometry(this.catwalkWidth * 0.7, 0.06, this.catwalkLength * 0.95);
            const walkwayMaterial = new THREE.MeshStandardMaterial({
                color: 0xbdd4ee,
                metalness: 0.75,
                roughness: 0.2,
                emissive: 0x4488cc,
                emissiveIntensity: 0.55
            });
            const walkway = new THREE.Mesh(walkwayGeometry, walkwayMaterial);
            walkway.position.set(0, 0.28, this.catwalkLength / 2);
            walkway.receiveShadow = true;
            this.scene.add(walkway);

            // Support columns and railings
            this.addWalkwayColumns();
            this.addWalkwayRailings();

            // Add cave environment (large inverted sphere)
            const caveRadius = 60;
            const caveGeometry = new THREE.SphereGeometry(caveRadius, 64, 48);
            const caveMaterial = new THREE.MeshStandardMaterial({
                color: 0x111111,
                side: THREE.BackSide,
                roughness: 0.9,
                metalness: 0.1
            });
            const caveMesh = new THREE.Mesh(caveGeometry, caveMaterial);
            caveMesh.position.set(0, -5, this.catwalkLength / 2);
            this.scene.add(caveMesh);

            // Lighting
            const ambientLight = new THREE.AmbientLight(0x8899aa, 0.85);
            this.scene.add(ambientLight);
            const mainLight = new THREE.DirectionalLight(0x88bbff, 1.1);
            mainLight.position.set(0, 20, 10);
            mainLight.castShadow = true;
            mainLight.shadow.mapSize.width = 2048;
            mainLight.shadow.mapSize.height = 2048;
            mainLight.shadow.camera.near = 0.5;
            mainLight.shadow.camera.far = 50;
            mainLight.shadow.camera.left = -15;
            mainLight.shadow.camera.right = 15;
            mainLight.shadow.camera.top = 15;
            mainLight.shadow.camera.bottom = -15;
            this.scene.add(mainLight);

            // Add a point light at the center of the cave
            const cavePointLight = new THREE.PointLight(0xffffff, 0.7, 200);
            cavePointLight.position.set(0, 10, this.catwalkLength / 2);
            this.scene.add(cavePointLight);

            // Add a second point light higher up
            const cavePointLight2 = new THREE.PointLight(0xffffff, 0.5, 200);
            cavePointLight2.position.set(0, 20, this.catwalkLength / 2);
            this.scene.add(cavePointLight2);

            // Add spotlight
            this.spotlight = new THREE.SpotLight(0x00ff00, 1);
            this.spotlight.position.set(0, 10, 0);
            this.spotlight.angle = Math.PI / 6;
            this.spotlight.penumbra = 0.1;
            this.spotlight.decay = 2;
            this.spotlight.distance = 50;
            this.spotlight.castShadow = true;
            this.scene.add(this.spotlight);
            this.spotlightTarget = new THREE.Object3D();
            this.spotlightTarget.position.set(0, 0, 0);
            this.scene.add(this.spotlightTarget);
            this.spotlight.target = this.spotlightTarget;

            // Add TV screen wall
            this.addTVScreenWall();

            // Lights along the walkway
            for (let z = 4; z < this.catwalkLength; z += 8) {
                const pathLight = new THREE.PointLight(0x66aaff, 1.2, 18);
                pathLight.position.set(0, 4, z);
                this.scene.add(pathLight);
            }

            // Add side platforms
            this.addSidePlatforms();

            // Add arrows and side lines after creating the catwalk
            this.addNeonArrows();
            this.addSideLines();

            // Add smoke and bats after creating the catwalk
            this.addSmokeEffect();
            this.addBats();

            // Add 3D interactive button to the screen wall
            this.addGarageButton3D();

            window.addEventListener('resize', this.handleResize.bind(this));
            this.initRaycaster();
            this.animate();
        } catch (error) {
            console.error('Error in setup:', error);
            throw error;
        }
    }

    setupMovement() {
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.moveUp = false;
        this.moveDown = false;
        document.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = true; break;
                case 'KeyS': this.moveBackward = true; break;
                case 'KeyA': this.moveLeft = true; break;
                case 'KeyD': this.moveRight = true; break;
                case 'KeyE': this.moveUp = true; break;
                case 'KeyX': this.moveDown = true; break;
            }
        });
        document.addEventListener('keyup', (event) => {
            switch (event.code) {
                case 'KeyW': this.moveForward = false; break;
                case 'KeyS': this.moveBackward = false; break;
                case 'KeyA': this.moveLeft = false; break;
                case 'KeyD': this.moveRight = false; break;
                case 'KeyE': this.moveUp = false; break;
                case 'KeyX': this.moveDown = false; break;
            }
        });
    }

    updateMovement(delta) {
        const speed = 4;
        let moveX = 0, moveZ = 0, moveY = 0;
        if (this.moveForward) moveZ += speed * delta;
        if (this.moveBackward) moveZ -= speed * delta;
        if (this.moveLeft) moveX += speed * delta;
        if (this.moveRight) moveX -= speed * delta;
        if (this.moveUp) moveY += speed * delta;
        if (this.moveDown) moveY -= speed * delta;

        const margin = 0.3;
        const nextX = THREE.MathUtils.clamp(this.player.position.x + moveX, -this.catwalkWidth/2 + margin, this.catwalkWidth/2 - margin);
        const nextZ = THREE.MathUtils.clamp(this.player.position.z + moveZ, 1, this.catwalkLength - margin);
        const nextY = THREE.MathUtils.clamp(this.player.position.y + moveY, 0.5, 8);
        this.player.position.x = nextX;
        this.player.position.z = nextZ;
        this.player.position.y = nextY;

        // Update lid positions based on player proximity
        this.updateLidPositions();

        this.spotlight.position.x = this.player.position.x;
        this.spotlight.position.z = this.player.position.z + 5;
        this.spotlightTarget.position.copy(this.player.position);

        // Update arrow animations
        this.arrows.forEach(arrow => {
            const time = Date.now() * 0.001; // Convert to seconds
            const phase = arrow.userData.phase;
            const intensity = Math.sin(time * 2 + phase) * 0.5 + 0.5; // Oscillate between 0 and 1
            arrow.material.emissiveIntensity = intensity * arrow.userData.baseIntensity;
            arrow.material.opacity = 0.4 + intensity * 0.4; // Fade between 0.4 and 0.8
        });

        // Update side lines
        this.sideLines.forEach(line => {
            const time = Date.now() * 0.001;
            const intensity = Math.sin(time) * 0.25 + 0.25; // Subtle pulsing
            line.material.emissiveIntensity = intensity;
            line.material.opacity = 0.3 + intensity * 0.3;
        });

        // --- BATS: Smooth, natural, fast movement ---
        if (this.bats.length > 0) {
            const time = performance.now() * 0.0005;
            this.bats.forEach((bat, i) => {
                const v = bat.velocity;
                // Smoothly change direction using sine/cosine (pseudo-noise)
                v.angle += (Math.sin(time + i) * 0.04 + Math.cos(time * 0.7 + i * 1.3) * 0.03) * delta * 3.2;
                const speed = v.speed * 2.4;
                // Move forward in the current direction
                bat.model.position.x += Math.cos(v.angle) * speed * delta;
                bat.model.position.z += Math.sin(v.angle) * speed * delta;
                // Smooth vertical flutter
                bat.model.position.y = bat.baseY + Math.sin(time * 2 + i) * v.verticalAmp + Math.cos(time + i * 0.5) * 0.3;
                // Clamp to bounds
                bat.model.position.x = THREE.MathUtils.clamp(bat.model.position.x, -this.catwalkWidth * 2, this.catwalkWidth * 2);
                bat.model.position.y = THREE.MathUtils.clamp(bat.model.position.y, 5, 20);
                bat.model.position.z = THREE.MathUtils.clamp(bat.model.position.z, -this.catwalkLength, this.catwalkLength);
                // Bank the bat as it turns
                bat.model.rotation.z = Math.sin(v.angle) * 0.3;
                bat.model.rotation.y = v.angle + Math.PI / 2;
                // Animate wings
                v.wingAngle += v.wingSpeed;
                const wingOffset = Math.sin(v.wingAngle) * 0.2;
                bat.model.rotation.x = wingOffset * 0.2;
                // Update glow
                bat.glow.position.copy(bat.model.position);
                bat.glow.rotation.copy(bat.model.rotation);
            });
        }

        // --- SMOKE: More particles, more dynamic ---
        if (this.smokeParticles) {
            const positions = this.smokeParticles.geometry.attributes.position.array;
            const sizes = this.smokeParticles.geometry.attributes.size.array;
            const opacities = this.smokeParticles.geometry.attributes.opacity.array;
            const velocities = this.smokeParticles.userData.velocities;
            for (let i = 0; i < positions.length; i += 3) {
                positions[i] += velocities[i/3].x * 1.2; // Slightly faster
                positions[i + 1] += velocities[i/3].y * 1.2;
                positions[i + 2] += velocities[i/3].z * 1.2;
                // Add a little horizontal drift
                positions[i] += Math.sin(performance.now() * 0.0003 + i) * 0.01;
                positions[i + 2] += Math.cos(performance.now() * 0.0002 + i) * 0.01;
                // Update size and opacity based on height
                const height = positions[i + 1];
                const heightFactor = Math.min(height / 20, 1);
                sizes[i/3] = velocities[i/3].size * (1 + heightFactor);
                opacities[i/3] = velocities[i/3].opacity * (1 - heightFactor * 0.5);
                if (positions[i + 1] > 20) {
                    positions[i] = (Math.random() - 0.5) * this.catwalkWidth * 2;
                    positions[i + 1] = 5;
                    positions[i + 2] = (Math.random() - 0.5) * this.catwalkLength;
                    sizes[i/3] = velocities[i/3].size;
                    opacities[i/3] = velocities[i/3].opacity;
                }
            }
            this.smokeParticles.geometry.attributes.position.needsUpdate = true;
            this.smokeParticles.geometry.attributes.size.needsUpdate = true;
            this.smokeParticles.geometry.attributes.opacity.needsUpdate = true;
        }

        // --- DOOR INTERACTION ---
        if (this.blueDoor && this.redDoor && this.player) {
            const playerZ = this.player.position.z;
            const z = this.catwalkLength + 6;
            // Blue door opens left, red door opens right
            if (Math.abs(this.player.position.x + 2) < 2.5 && Math.abs(playerZ - z) < 4) {
                // Open blue door
                if (this.doorState.blue !== 'open') {
                    this.doorState.blue = 'opening';
                }
            } else if (this.doorState.blue === 'open') {
                this.doorState.blue = 'closing';
            }
            if (Math.abs(this.player.position.x - 2) < 2.5 && Math.abs(playerZ - z) < 4) {
                // Open red door
                if (this.doorState.red !== 'open') {
                    this.doorState.red = 'opening';
                }
            } else if (this.doorState.red === 'open') {
                this.doorState.red = 'closing';
            }
            // Animate blue door
            if (this.doorState.blue === 'opening') {
                this.blueDoor.position.x = THREE.MathUtils.lerp(this.blueDoor.position.x, -this.doorWidth/2 - this.doorGap/2 - 2.2, 0.08);
                if (Math.abs(this.blueDoor.position.x - (-this.doorWidth/2 - this.doorGap/2 - 2.2)) < 0.05) {
                    this.doorState.blue = 'open';
                }
            } else if (this.doorState.blue === 'closing') {
                this.blueDoor.position.x = THREE.MathUtils.lerp(this.blueDoor.position.x, -this.doorWidth/2 - this.doorGap/2, 0.08);
                if (Math.abs(this.blueDoor.position.x - (-this.doorWidth/2 - this.doorGap/2)) < 0.05) {
                    this.doorState.blue = 'closed';
                }
            }
            // Animate red door
            if (this.doorState.red === 'opening') {
                this.redDoor.position.x = THREE.MathUtils.lerp(this.redDoor.position.x, this.doorWidth/2 + this.doorGap/2 + 2.2, 0.08);
                if (Math.abs(this.redDoor.position.x - (this.doorWidth/2 + this.doorGap/2 + 2.2)) < 0.05) {
                    this.doorState.red = 'open';
                }
            } else if (this.doorState.red === 'closing') {
                this.redDoor.position.x = THREE.MathUtils.lerp(this.redDoor.position.x, this.doorWidth/2 + this.doorGap/2, 0.08);
                if (Math.abs(this.redDoor.position.x - (this.doorWidth/2 + this.doorGap/2)) < 0.05) {
                    this.doorState.red = 'closed';
                }
            }
        }
    }

    updateLidPositions() {
        const playerPos = this.player.position;
        const proximityThreshold = 10; // Horizontal range to detect nearby containers
        const maxProximity = 4; // Distance at which lids are fully open

        this.platformLids.forEach((lidObj, index) => {
            const tube = this.platformTubes[index];
            const dx = playerPos.x - tube.position.x;
            const dz = playerPos.z - tube.position.z;
            const horizontalDistance = Math.sqrt(dx * dx + dz * dz);

            let targetY = lidObj.baseY;
            if (horizontalDistance < proximityThreshold) {
                const openAmount = THREE.MathUtils.clamp(
                    (proximityThreshold - horizontalDistance) / (proximityThreshold - maxProximity),
                    0,
                    1
                );
                targetY = THREE.MathUtils.lerp(lidObj.baseY, lidObj.maxY, openAmount);

                // Brighten lid when opening
                lidObj.lid.material.emissiveIntensity = THREE.MathUtils.lerp(1.5, 3, openAmount);
            } else {
                lidObj.lid.material.emissiveIntensity = 2;
            }

            lidObj.lid.position.y = THREE.MathUtils.lerp(
                lidObj.lid.position.y,
                targetY,
                0.2
            );
        });
    }

    handleResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));
        const now = performance.now();
        const delta = (now - this.lastTime) / 1000;
        this.lastTime = now;
        this.updateMovement(delta);
        this.renderer.render(this.scene, this.camera);
        this.updateGarageButtonInteraction();
    }

    addTVScreenWall() {
        // Remove old screen if present
        if (this.screenGroup) {
            this.scene.remove(this.screenGroup);
        }
        this.screenGroup = new THREE.Group();
        // Door parameters
        const doorWidth = 3.2, doorHeight = 7, doorDepth = 0.25;
        const gap = 0.2;
        const z = this.catwalkLength + 6;
        this.doorWidth = doorWidth;
        this.doorGap = gap;
        // Blue Door (left)
        const blueMat = new THREE.MeshPhysicalMaterial({
            color: 0x111a2a,
            metalness: 0.8,
            roughness: 0.18,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            emissive: 0x1a4cff,
            emissiveIntensity: 0.7
        });
        const blueDoor = new THREE.Mesh(
            new THREE.BoxGeometry(doorWidth, doorHeight, doorDepth),
            blueMat
        );
        blueDoor.position.set(-doorWidth/2 - gap/2, doorHeight/2, z);
        // Red Door (right)
        const redMat = new THREE.MeshPhysicalMaterial({
            color: 0x2a1111,
            metalness: 0.8,
            roughness: 0.18,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            emissive: 0xff2a1a,
            emissiveIntensity: 0.7
        });
        const redDoor = new THREE.Mesh(
            new THREE.BoxGeometry(doorWidth, doorHeight, doorDepth),
            redMat
        );
        redDoor.position.set(doorWidth/2 + gap/2, doorHeight/2, z);
        // Circuit pattern (procedural, simple lines)
        const addCircuits = (door, color) => {
            const circuitGroup = new THREE.Group();
            for (let i = 0; i < 12; i++) {
                const geo = new THREE.CylinderGeometry(0.04, 0.04, Math.random() * 3 + 2, 16);
                const mat = new THREE.MeshBasicMaterial({ color, emissive: color, emissiveIntensity: 1 });
                const line = new THREE.Mesh(geo, mat);
                line.position.set(
                    (Math.random() - 0.5) * (doorWidth * 0.8),
                    Math.random() * (doorHeight * 0.8) - doorHeight/2 + 1,
                    doorDepth/2 + 0.08
                );
                line.rotation.z = Math.random() * Math.PI * 2;
                circuitGroup.add(line);
            }
            // Add glowing circles
            for (let i = 0; i < 4; i++) {
                const geo = new THREE.TorusGeometry(0.25 + Math.random()*0.2, 0.06, 16, 32);
                const mat = new THREE.MeshBasicMaterial({ color, emissive: color, emissiveIntensity: 2 });
                const torus = new THREE.Mesh(geo, mat);
                torus.position.set(
                    (Math.random() - 0.5) * (doorWidth * 0.7),
                    Math.random() * (doorHeight * 0.7) - doorHeight/2 + 1,
                    doorDepth/2 + 0.12
                );
                circuitGroup.add(torus);
            }
            door.add(circuitGroup);
        };
        addCircuits(blueDoor, 0x3a8cff);
        addCircuits(redDoor, 0xff3a2a);
        // Glowing border
        const borderMatBlue = new THREE.MeshBasicMaterial({ color: 0x3a8cff, emissive: 0x3a8cff, emissiveIntensity: 2 });
        const borderMatRed = new THREE.MeshBasicMaterial({ color: 0xff3a2a, emissive: 0xff3a2a, emissiveIntensity: 2 });
        const borderGeo = new THREE.BoxGeometry(doorWidth+0.3, doorHeight+0.3, 0.05);
        const blueBorder = new THREE.Mesh(borderGeo, borderMatBlue);
        blueBorder.position.copy(blueDoor.position);
        blueBorder.position.z += 0.18;
        const redBorder = new THREE.Mesh(borderGeo, borderMatRed);
        redBorder.position.copy(redDoor.position);
        redBorder.position.z += 0.18;
        this.screenGroup.add(blueBorder);
        this.screenGroup.add(redBorder);
        this.screenGroup.add(blueDoor);
        this.screenGroup.add(redDoor);
        // Add to scene
        this.scene.add(this.screenGroup);
        // Store for interaction
        this.blueDoor = blueDoor;
        this.redDoor = redDoor;
        this.doorState = { blue: 'closed', red: 'closed' };
    }

    addWalkwayColumns() {
        const columnMaterial = new THREE.MeshStandardMaterial({
            color: 0x557799,
            metalness: 0.85,
            roughness: 0.25,
            emissive: 0x2266aa,
            emissiveIntensity: 0.65
        });
        const columnRadius = 0.35;
        const columnHeight = 8;
        const columnSpacing = 5;
        const columnOffsetX = this.catwalkWidth / 2 + 0.8;
        const columnCount = Math.floor(this.catwalkLength / columnSpacing);

        for (let i = 0; i <= columnCount; i++) {
            const z = i * columnSpacing + 1;
            [-columnOffsetX, columnOffsetX].forEach((x) => {
                const column = new THREE.Mesh(
                    new THREE.CylinderGeometry(columnRadius, columnRadius * 1.15, columnHeight, 16),
                    columnMaterial
                );
                column.position.set(x, -columnHeight / 2 + 0.25, z);
                column.castShadow = true;
                column.receiveShadow = true;
                this.scene.add(column);

                const cap = new THREE.Mesh(
                    new THREE.CylinderGeometry(columnRadius * 1.3, columnRadius * 1.3, 0.2, 16),
                    new THREE.MeshStandardMaterial({
                        color: 0x33aaff,
                        emissive: 0x33aaff,
                        emissiveIntensity: 0.8,
                        metalness: 0.8,
                        roughness: 0.2
                    })
                );
                cap.position.set(x, 0.35, z);
                this.scene.add(cap);
            });
        }
    }

    addWalkwayRailings() {
        const railMaterial = new THREE.MeshStandardMaterial({
            color: 0x445566,
            metalness: 0.85,
            roughness: 0.25,
            emissive: 0x224466,
            emissiveIntensity: 0.15
        });
        const railHeight = 1.1;
        const railOffsetX = this.catwalkWidth / 2 - 0.15;

        [-railOffsetX, railOffsetX].forEach((x) => {
            const postSpacing = 4;
            const postCount = Math.floor(this.catwalkLength / postSpacing);
            for (let i = 0; i <= postCount; i++) {
                const z = i * postSpacing + 1;
                const post = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.08, 0.08, railHeight, 8),
                    railMaterial
                );
                post.position.set(x, 0.25 + railHeight / 2, z);
                post.castShadow = true;
                this.scene.add(post);
            }

            const rail = new THREE.Mesh(
                new THREE.BoxGeometry(0.08, 0.08, this.catwalkLength * 0.95),
                railMaterial
            );
            rail.position.set(x, 0.25 + railHeight, this.catwalkLength / 2);
            this.scene.add(rail);
        });
    }

    addSidePlatforms() {
        const numPlatforms = 3;
        const platformRadius = 3;
        const platformHeight = 0.3;
        const tubeRadius = 1.5;
        const tubeHeight = 6.0;
        const lidHeight = 0.2;
        const offsetX = this.catwalkWidth/2 + platformRadius + 1;
        const y = -0.4;
        const zSpacing = this.catwalkLength / (numPlatforms + 1);

        // Platform material
        const platformMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x222a3a,
            metalness: 1.0,
            roughness: 0.15,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1
        });

        // Neon ring material
        const neonMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x111122, 
            emissive: 0x33aaff, 
            emissiveIntensity: 2, 
            metalness: 0.8, 
            roughness: 0.2 
        });

        // Glass tube material
        const glassMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x99ccff,
            metalness: 0.25,
            roughness: 0.05,
            transmission: 0.85,
            transparent: true,
            opacity: 0.7,
            thickness: 0.5,
            ior: 1.4,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1
        });

        // Add platforms on both sides
        for (let i = 1; i <= numPlatforms; i++) {
            const z = i * zSpacing;
            
            // Left platform
            this.addPlatform(-offsetX, z, platformRadius, platformHeight, y, platformMaterial, neonMaterial, tubeRadius, tubeHeight, lidHeight, glassMaterial);
            
            // Right platform
            this.addPlatform(offsetX, z, platformRadius, platformHeight, y, platformMaterial, neonMaterial, tubeRadius, tubeHeight, lidHeight, glassMaterial);
        }
    }

    addPlatform(x, z, platformRadius, platformHeight, y, platformMaterial, neonMaterial, tubeRadius, tubeHeight, lidHeight, glassMaterial) {
        // Platform
        const platform = new THREE.Mesh(
            new THREE.CylinderGeometry(platformRadius, platformRadius, platformHeight, 48),
            platformMaterial.clone()
        );
        platform.position.set(x, y, z);
        platform.receiveShadow = true;
        platform.castShadow = true;
        this.scene.add(platform);

        // Neon ring
        const neonRing = new THREE.Mesh(
            new THREE.TorusGeometry(platformRadius + 0.1, 0.08, 16, 64),
            neonMaterial.clone()
        );
        neonRing.position.set(x, y + platformHeight/2 + 0.15, z);
        neonRing.rotation.x = Math.PI / 2;
        this.scene.add(neonRing);

        // Spotlight
        const spot = new THREE.SpotLight(0xffffff, 2, 20, Math.PI/3, 0.3, 1);
        spot.position.set(x, y + platformHeight + 2.5, z);
        const target = new THREE.Object3D();
        target.position.set(x, y + platformHeight/2 + 1.2, z);
        this.scene.add(target);
        spot.target = target;
        spot.castShadow = true;
        this.scene.add(spot);

        // Glass tube
        const tube = new THREE.Mesh(
            new THREE.CylinderGeometry(tubeRadius, tubeRadius, tubeHeight, 48, 1, true),
            glassMaterial
        );
        tube.position.set(x, y + platformHeight/2 + tubeHeight/2, z);
        tube.castShadow = false;
        tube.receiveShadow = false;
        this.scene.add(tube);

        // Blue outline
        const outlineMaterial = new THREE.MeshStandardMaterial({
            color: 0x33aaff,
            emissive: 0x33aaff,
            emissiveIntensity: 2,
            transparent: true,
            opacity: 0.35,
            metalness: 0.7,
            roughness: 0.2
        });
        const outline = new THREE.Mesh(
            new THREE.CylinderGeometry(tubeRadius + 0.08, tubeRadius + 0.08, tubeHeight + 0.1, 48, 1, true),
            outlineMaterial
        );
        outline.position.copy(tube.position);
        outline.castShadow = false;
        outline.receiveShadow = false;
        this.scene.add(outline);

        // Store tube and lid references for animation
        this.platformTubes.push({
            tube,
            position: new THREE.Vector3(x, y + platformHeight/2 + tubeHeight/2, z),
            radius: tubeRadius
        });

        // Neon lid
        const lidMaterial = new THREE.MeshStandardMaterial({
            color: 0x33aaff,
            emissive: 0x33aaff,
            emissiveIntensity: 2,
            metalness: 0.7,
            roughness: 0.25
        });
        const lid = new THREE.Mesh(
            new THREE.CylinderGeometry(tubeRadius + 0.15, tubeRadius + 0.15, lidHeight, 48),
            lidMaterial
        );
        lid.position.set(x, tube.position.y + tubeHeight/2 + lidHeight/2, z);
        lid.castShadow = true;
        lid.receiveShadow = true;
        this.scene.add(lid);

        // Store lid reference for animation
        this.platformLids.push({
            lid,
            baseY: tube.position.y + tubeHeight/2 + lidHeight/2,
            maxY: tube.position.y + tubeHeight/2 + tubeHeight,
            height: lidHeight
        });

        // Base
        const baseMaterial = new THREE.MeshPhysicalMaterial({
            color: 0x222a3a,
            metalness: 0.8,
            roughness: 0.2,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1
        });
        const base = new THREE.Mesh(
            new THREE.CylinderGeometry(tubeRadius + 0.15, tubeRadius + 0.15, 0.25, 48),
            baseMaterial
        );
        base.position.set(x, y + platformHeight/2 + 0.13, z);
        base.castShadow = true;
        base.receiveShadow = true;
        this.scene.add(base);

        // Placeholder suit (capsule)
        const suitMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x888888, 
            metalness: 0.5, 
            roughness: 0.4 
        });
        const suit = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.45 * 1.3, 1.2 * 1.3, 8, 16),
            suitMaterial
        );
        suit.position.set(x, y + platformHeight/2 + tubeHeight/2, z);
        suit.castShadow = true;
        suit.receiveShadow = true;
        this.scene.add(suit);
    }

    addNeonArrows() {
        // Remove old arrows if any
        this.arrows.forEach(arrow => this.scene.remove(arrow));
        this.arrows = [];
        // Create wider arrow geometry
        const arrowGeometry = new THREE.ConeGeometry(0.4, 0.8, 4); // Increased width and height
        const arrowMaterial = new THREE.MeshStandardMaterial({
            color: 0x0066ff,
            emissive: 0x0066ff,
            emissiveIntensity: 1,
            transparent: true,
            opacity: 0.8
        });
        // Create 5 arrows evenly spaced along the catwalk
        const numArrows = 5;
        const spacing = this.catwalkLength / (numArrows + 1);
        // TV screen wall position (centered at end of catwalk)
        const screenPosition = new THREE.Vector3(0, 0.1, this.catwalkLength + 6);
        for (let i = 0; i < numArrows; i++) {
            const arrow = new THREE.Mesh(arrowGeometry, arrowMaterial);
            // Place arrows along the catwalk, starting from near the start
            const z = spacing * (i + 1);
            arrow.position.set(0, 0.1, z);
            // Point the arrow toward the screen
            arrow.lookAt(screenPosition);
            arrow.userData = {
                baseIntensity: 1,
                phase: (i / numArrows) * Math.PI * 2 // Offset phase for each arrow
            };
            this.scene.add(arrow);
            this.arrows.push(arrow);
        }
    }

    addSideLines() {
        const lineGeometry = new THREE.BoxGeometry(0.05, 0.05, this.catwalkLength);
        const lineMaterial = new THREE.MeshStandardMaterial({
            color: 0x0066ff,
            emissive: 0x0066ff,
            emissiveIntensity: 0.5,
            transparent: true,
            opacity: 0.6
        });

        // Create lines on both sides
        const leftLine = new THREE.Mesh(lineGeometry, lineMaterial);
        leftLine.position.set(-this.catwalkWidth/2 - 0.1, 0.3, this.catwalkLength/2);
        this.scene.add(leftLine);
        this.sideLines.push(leftLine);

        const rightLine = new THREE.Mesh(lineGeometry, lineMaterial);
        rightLine.position.set(this.catwalkWidth/2 + 0.1, 0.3, this.catwalkLength/2);
        this.scene.add(rightLine);
        this.sideLines.push(rightLine);
    }

    addSmokeEffect() {
        const smokeGeometry = new THREE.BufferGeometry();
        const smokeCount = 700; // EVEN MORE PARTICLES
        const positions = new Float32Array(smokeCount * 3);
        const velocities = [];
        const sizes = new Float32Array(smokeCount);
        const opacities = new Float32Array(smokeCount);
        const textureLoader = new THREE.TextureLoader();
        const smokeTexture = textureLoader.load('/static/textures/effects/smoke.png');
        for (let i = 0; i < smokeCount; i++) {
            const x = (Math.random() - 0.5) * this.catwalkWidth * 2;
            const y = Math.random() * 10 + 5;
            const z = (Math.random() - 0.5) * this.catwalkLength;
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            velocities.push({
                x: (Math.random() - 0.5) * 0.02,
                y: Math.random() * 0.03 + 0.01,
                z: (Math.random() - 0.5) * 0.02,
                rotationSpeed: (Math.random() - 0.5) * 0.02,
                size: Math.random() * 2 + 1,
                opacity: Math.random() * 0.5 + 0.3
            });
            sizes[i] = velocities[i].size;
            opacities[i] = velocities[i].opacity;
        }
        smokeGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        smokeGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        smokeGeometry.setAttribute('opacity', new THREE.BufferAttribute(opacities, 1));
        const smokeMaterial = new THREE.PointsMaterial({
            map: smokeTexture,
            color: 0x888888,
            size: 2,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            vertexColors: true
        });
        this.smokeParticles = new THREE.Points(smokeGeometry, smokeMaterial);
        this.smokeParticles.userData.velocities = velocities;
        this.scene.add(this.smokeParticles);
        // Add volumetric fog
        const fogGeometry = new THREE.BoxGeometry(this.catwalkWidth * 3, 20, this.catwalkLength * 2);
        const fogMaterial = new THREE.MeshBasicMaterial({
            color: 0x222222,
            transparent: true,
            opacity: 0.1,
            side: THREE.BackSide
        });
        const fog = new THREE.Mesh(fogGeometry, fogMaterial);
        fog.position.set(0, 10, this.catwalkLength / 2);
        this.scene.add(fog);
    }

    // Helper: Create a 3D bat geometry from a sharper, more menacing silhouette
    create3DBatGeometry() {
        // Sharper, more jagged bat outline points
        const points = [
            [-2.5, 0], [-2.3, 0.7], [-2.0, 1.5], [-1.7, 1.1], [-1.4, 1.7], [-1.1, 1.1], [-0.8, 1.5],
            [-0.5, 0.7], [-0.2, 1.2], [0, 2.2], [0.2, 1.2], [0.5, 0.7], [0.8, 1.5], [1.1, 1.1], [1.4, 1.7],
            [1.7, 1.1], [2.0, 1.5], [2.3, 0.7], [2.5, 0], [2.2, -0.8], [1.8, -1.5], [1.2, -1.3], [0.7, -1.1],
            [0.3, -0.7], [0, -1.7], [-0.3, -0.7], [-0.7, -1.1], [-1.2, -1.3], [-1.8, -1.5], [-2.2, -0.8], [-2.5, 0]
        ];
        const shape = new THREE.Shape();
        shape.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) {
            shape.lineTo(points[i][0], points[i][1]);
        }

        // Extrude settings
        const extrudeSettings = {
            steps: 1,
            depth: 0.3,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.08,
            bevelSegments: 2
        };
        let geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);

        // Curve modifier: less upward bend for a more aggressive look
        const pos = geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            let x = pos.getX(i);
            let y = pos.getY(i);
            let z = pos.getZ(i);
            // Less curve, more flat
            let curve = Math.pow(Math.abs(x) / 2.5, 2) * 0.3;
            pos.setY(i, y + curve);
        }
        geometry.computeVertexNormals();
        return geometry;
    }

    async addBats() {
        console.log('Creating custom 3D bats...');
        const batCount = 32;
        const batPositions = [];
        const batVelocities = [];
        this.bats = [];

        // Create positions and velocities first
        for (let i = 0; i < batCount; i++) {
            const x = (Math.random() - 0.5) * this.catwalkWidth * 3;
            const y = Math.random() * 15 + 5;
            const z = (Math.random() - 0.5) * this.catwalkLength * 1.5;
            batPositions.push(new THREE.Vector3(x, y, z));
            batVelocities.push({
                angle: Math.random() * Math.PI * 2,
                speed: Math.random() * 5 + 7,
                verticalPhase: Math.random() * Math.PI * 2,
                verticalAmp: Math.random() * 0.9 + 0.6,
                wingAngle: Math.random() * Math.PI * 2,
                wingSpeed: Math.random() * 0.35 + 0.2,
                scale: Math.random() * 0.5 + 0.7,
                targetY: y + (Math.random() - 0.5) * 5
            });
        }

        const batGeometry = this.create3DBatGeometry();
        const batMaterial = new THREE.MeshStandardMaterial({
            color: 0x4b2e19,
            metalness: 0.7,
            roughness: 0.3,
            emissive: 0x1a0d05,
            flatShading: false
        });
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0x8b3e1c,
            transparent: true,
            opacity: 0.13,
            blending: THREE.AdditiveBlending
        });

        for (let i = 0; i < batCount; i++) {
            const bat = new THREE.Mesh(batGeometry, batMaterial.clone());
            const scale = batVelocities[i].scale;
            bat.scale.set(scale, scale, scale);
            bat.position.copy(batPositions[i]);
            bat.castShadow = true;
            bat.receiveShadow = false;
            const glow = new THREE.Mesh(batGeometry, glowMaterial.clone());
            glow.scale.set(scale * 1.15, scale * 1.15, scale * 1.15);
            glow.position.copy(bat.position);
            this.scene.add(bat);
            this.scene.add(glow);
            this.bats.push({ model: bat, glow: glow, velocity: batVelocities[i], baseY: bat.position.y });
        }
        console.log('Custom 3D bats created!');
    }

    addGarageButton3D() {
        const fontLoader = new FontLoader();
        fontLoader.load('/static/fonts/Deluxe_Regular.json', (font) => {
            const textGeometry = new TextGeometry('ENTER THE GARAGE', {
                font: font,
                size: 1.1,
                height: 0.22,
                curveSegments: 8,
                bevelEnabled: true,
                bevelThickness: 0.06,
                bevelSize: 0.04,
                bevelSegments: 2
            });
            textGeometry.center();
            const textMaterial = new THREE.MeshPhysicalMaterial({
                color: 0x33aaff, // Neon blue
                metalness: 0.7,
                roughness: 0.2,
                clearcoat: 1.0,
                clearcoatRoughness: 0.1,
                emissive: 0x000000,
                emissiveIntensity: 0.0
            });
            const textMesh = new THREE.Mesh(textGeometry, textMaterial);
            // Position: closer to the catwalk and viewer
            textMesh.position.set(0, 2.2, this.catwalkLength - 6); // 6 units before the end
            textMesh.castShadow = true;
            textMesh.receiveShadow = false;
            textMesh.name = 'garageButton3D';
            textMesh.rotation.y = Math.PI; // Flip 180 degrees
            this.scene.add(textMesh);
            this.garageButton3D = textMesh;
            if (!this.interactiveObjects) this.interactiveObjects = [];
            this.interactiveObjects.push(textMesh);
        });
    }

    initRaycaster() {
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.isGarageButtonHovered = false;
        window.addEventListener('mousemove', (event) => {
            this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        });
        window.addEventListener('contextmenu', (event) => {
            event.preventDefault();
            if (this.isGarageButtonHovered) {
                console.log('Right-click: Navigating to /garage.html');
                window.location.href = '/garage.html';
            } else {
                console.log('Right-click: Not hovering garage button');
            }
        });
        window.addEventListener('keydown', (event) => {
            if (event.key === 'r' || event.key === 'R') {
                if (this.isGarageButtonHovered) {
                    console.log('R key: Navigating to /garage.html');
                    window.location.href = '/garage.html';
                } else {
                    console.log('R key: Not hovering garage button');
                }
            }
        });
    }

    updateGarageButtonInteraction() {
        if (!this.garageButton3D || !this.raycaster) return;
        this.raycaster.setFromCamera(this.mouse, this.camera);
        // Use bounding sphere for proximity
        const buttonPos = this.garageButton3D.position.clone();
        const cameraDir = new THREE.Vector3();
        this.camera.getWorldDirection(cameraDir);
        const ray = this.raycaster.ray;
        const toButton = new THREE.Vector3().subVectors(buttonPos, ray.origin);
        const t = toButton.dot(ray.direction);
        const closestPoint = ray.origin.clone().add(ray.direction.clone().multiplyScalar(t));
        const distance = closestPoint.distanceTo(buttonPos);
        const proximityRadius = 2.2;
        const mat = this.garageButton3D.material;
        const canSetEmissiveIntensity = mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial;
        if (distance < proximityRadius) {
            if (!this.isGarageButtonHovered) {
                this.isGarageButtonHovered = true;
                console.log('Garage button hovered');
                mat.emissive.set(0x33aaff);
            }
        } else {
            if (this.isGarageButtonHovered) {
                this.isGarageButtonHovered = false;
                console.log('Garage button unhovered');
                mat.emissive.set(0x000000);
                if (canSetEmissiveIntensity) mat.emissiveIntensity = 0.0;
            }
        }
        if (this.isGarageButtonHovered && canSetEmissiveIntensity) {
            mat.emissiveIntensity = 1.5 + Math.sin(performance.now() * 0.01) * 0.5;
        }
    }
} 