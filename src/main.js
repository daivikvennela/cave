import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import CatwalkScene from './catwalk';
import TestCatwalkScene from './testcatwalk';

// Asset Configuration
export const ASSETS = {
    models: [
        {
            id: 'batcomputer',
            path: '/static/batcomputer.glb',
            position: new THREE.Vector3(0, 0, 0),
            scale: new THREE.Vector3(1, 1, 1),
            rotation: new THREE.Euler(0, 0, 0),
            category: 'equipment',
            description: 'Main computer system in the Batcave'
        },
        {
            id: 'batmobile',
            path: '/static/batmobile.glb',
            position: new THREE.Vector3(-10, 0, 0),
            scale: new THREE.Vector3(1.5, 1.5, 1.5),
            rotation: new THREE.Euler(0, Math.PI / 2, 0),
            category: 'vehicles',
            description: 'Batman\'s primary vehicle'
        },
        {
            id: 'batsuit',
            path: '/static/batsuit.glb',
            position: new THREE.Vector3(10, 0, 0),
            scale: new THREE.Vector3(1, 1, 1),
            rotation: new THREE.Euler(0, 0, 0),
            category: 'equipment',
            description: 'Batman\'s armored suit'
        },
        {
            id: 'scifi_crate',
            path: '/static/models/crate/sci-fi_crate.glb',
            position: new THREE.Vector3(0, 0, 0),
            scale: new THREE.Vector3(1, 1, 1),
            rotation: new THREE.Euler(0, 0, 0),
            category: 'props',
            description: 'Sci-Fi storage crate from Poly Haven',
            metadata: {
                source: 'Poly Haven',
                license: 'CC0',
                originalPath: 'https://cdn.polyhaven.com/asset_img/models/sci-fi_crate/sci-fi_crate.glb'
            }
        }
    ],
    textures: [
        {
            id: 'cave_wall',
            path: '/static/textures/cave/wall.jpg',
            category: 'environment',
            description: 'Cave wall texture'
        },
        {
            id: 'metal_floor',
            path: '/static/textures/cave/floor.jpg',
            category: 'environment',
            description: 'Metal floor texture'
        }
    ],
    // Add metadata about the asset collection
    metadata: {
        version: '1.0.0',
        lastUpdated: '2024-03-19',
        totalModels: 4,
        totalTextures: 2,
        categories: ['equipment', 'vehicles', 'environment', 'props']
    }
};

let scene, camera, renderer, controls;
let loadingScreen, enterButton, loadingProgress;
let currentScene = 'home';
let catwalkScene;
let testCatwalkScene;

// Initialize GLTFLoader
const loader = new GLTFLoader();

/**
 * Loads a 3D model by its ID and adds it to the scene
 * @param {string} modelId - The ID of the model to load
 * @param {THREE.Scene} scene - The scene to add the model to
 * @returns {Promise<THREE.Object3D>} The loaded model
 * @throws {Error} If the model is not found or fails to load
 */
export async function loadModelById(modelId, scene) {
    try {
        // Find the asset configuration
        const asset = ASSETS.models.find(m => m.id === modelId);
        if (!asset) {
            throw new Error(`Model with id "${modelId}" not found in ASSETS configuration`);
        }

        console.log(`Loading model: ${modelId}`);
        console.log(`Model path: ${asset.path}`);
        console.log(`Model configuration:`, asset);

        // Load the model
        const gltf = await loader.loadAsync(asset.path);
        
        // Apply transformations
        gltf.scene.position.copy(asset.position);
        gltf.scene.scale.copy(asset.scale);
        gltf.scene.rotation.copy(asset.rotation);

        // Add metadata to the model
        gltf.scene.userData = {
            id: modelId,
            category: asset.category,
            description: asset.description,
            metadata: asset.metadata || {}
        };

        // Add to scene
        scene.add(gltf.scene);
        
        console.log(`Successfully loaded model: ${modelId}`);
        console.log(`Model added to scene at position:`, gltf.scene.position);
        return gltf.scene;
    } catch (error) {
        console.error(`Failed to load model ${modelId}:`, error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack
        });
        throw error;
    }
}

// Function to load GLB models
async function loadModel(filePath, position, scale) {
    return new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.load(
            filePath,
            (gltf) => {
                const model = gltf.scene;
                model.position.copy(position);
                model.scale.copy(scale);
                scene.add(model);
                resolve(model);
            },
            (xhr) => {
                console.log((xhr.loaded / xhr.total * 100) + '% loaded');
            },
            (error) => {
                console.error('Error loading model:', error);
                reject(error);
            }
        );
    });
}

// Create bat symbol texture
function createBatSymbolTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Fill with black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw bat symbol
    ctx.fillStyle = '#0066ff';
    ctx.beginPath();
    
    // Draw the bat wings
    ctx.moveTo(256, 100);
    ctx.lineTo(200, 200);
    ctx.lineTo(150, 180);
    ctx.lineTo(100, 300);
    ctx.lineTo(256, 400);
    ctx.lineTo(412, 300);
    ctx.lineTo(362, 180);
    ctx.lineTo(312, 200);
    ctx.closePath();
    
    // Draw the bat head
    ctx.moveTo(256, 100);
    ctx.lineTo(300, 150);
    ctx.lineTo(350, 140);
    ctx.lineTo(360, 180);
    ctx.lineTo(312, 200);
    ctx.lineTo(256, 400);
    ctx.lineTo(200, 200);
    ctx.lineTo(150, 180);
    ctx.lineTo(160, 140);
    ctx.lineTo(212, 150);
    ctx.closePath();
    
    ctx.fill();

    // Add glow effect
    ctx.shadowColor = '#0066ff';
    ctx.shadowBlur = 20;
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

// Initialize loading screen
function initLoadingScreen() {
    console.log('Initializing loading screen...');
    
    // Get DOM elements
    const loadingScreen = document.getElementById('loading-screen');
    const enterButton = document.getElementById('enter-button');
    const catwalkButton = document.getElementById('catwalk-button');
    const loadingProgress = document.querySelector('.loading-progress');
    
    if (!loadingScreen || !enterButton || !catwalkButton || !loadingProgress) {
        console.error('Required elements not found:', {
            loadingScreen: !!loadingScreen,
            enterButton: !!enterButton,
            catwalkButton: !!catwalkButton,
            loadingProgress: !!loadingProgress
        });
        return;
    }
    
    // Hide all scene containers
    document.querySelectorAll('.scene-container').forEach(container => {
        container.style.display = 'none';
    });
    
    // Hide navigation and FPS button
    document.querySelector('.nav-bar').style.display = 'none';
    document.getElementById('fps-button').style.display = 'none';
    
    // Reset loading progress
    loadingProgress.style.width = '0%';
    
    // Simple loading animation
    let width = 0;
    const loadingBar = setInterval(() => {
        if (width >= 100) {
            clearInterval(loadingBar);
            console.log('Loading complete');
            // Show buttons
            enterButton.style.opacity = '1';
            catwalkButton.style.opacity = '1';
        } else {
            width++;
            loadingProgress.style.width = width + '%';
            console.log('Loading progress:', width + '%');
        }
    }, 30);
    
    // Handle enter button click
    enterButton.addEventListener('click', async () => {
        console.log('Enter button clicked');
        try {
            // Hide loading screen
            loadingScreen.style.display = 'none';
            
            // Show navigation and FPS button
            document.querySelector('.nav-bar').style.display = 'block';
            document.getElementById('fps-button').style.display = 'block';
            
            // Show home scene
            const homeContainer = document.getElementById('home-container');
            homeContainer.style.display = 'block';
            
            // Initialize the scene
            await init();
        } catch (error) {
            console.error('Error during initialization:', error);
            showError('Error Loading Scene', 'Please refresh the page and try again.');
        }
    });

    // Handle catwalk button click
    catwalkButton.addEventListener('click', async () => {
        console.log('Catwalk button clicked');
        try {
            // Hide loading screen
            loadingScreen.style.display = 'none';
            
            // Show navigation and FPS button
            document.querySelector('.nav-bar').style.display = 'block';
            document.getElementById('fps-button').style.display = 'block';
            
            // Show catwalk scene
            const catwalkContainer = document.getElementById('catwalk-container');
            catwalkContainer.style.display = 'block';
            
            // Initialize catwalk scene
            if (!catwalkScene) {
                catwalkScene = new CatwalkScene();
            }
            currentScene = 'catwalk';
        } catch (error) {
            console.error('Error loading catwalk scene:', error);
            showError('Error Loading Catwalk', 'Please refresh the page and try again.');
        }
    });
}

// Initialize the main scene
async function init() {
    try {
        // Create scene
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        document.getElementById('scene-container').appendChild(renderer.domElement);

        // Add a cube with bat symbol
        const geometry = new THREE.BoxGeometry();
        const material = new THREE.MeshStandardMaterial({ 
            color: 0x000000,
            metalness: 0.8,
            roughness: 0.2,
            map: createBatSymbolTexture(),
            emissive: 0x0066ff,
            emissiveIntensity: 0.5
        });
        const cube = new THREE.Mesh(geometry, material);
        cube.castShadow = true;
        scene.add(cube);

        // Add rotation animation
        function animateCube() {
            cube.rotation.x += 0.01;
            cube.rotation.y += 0.01;
            requestAnimationFrame(animateCube);
        }
        animateCube();

        // Lighting
        const ambientLight = new THREE.AmbientLight(0x404040, 1);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0x0066ff, 1);
        directionalLight.position.set(5, 5, 5);
        directionalLight.castShadow = true;
        scene.add(directionalLight);

        // Camera position
        camera.position.z = 5;

        // Controls
        controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;

        // Load the Sci-Fi Crate model
        try {
            console.log('Loading Sci-Fi Crate model...');
            const crate = await loadModelById('scifi_crate', scene);
            console.log('Sci-Fi Crate loaded successfully:', crate);
            
            // Adjust crate position to be visible
            crate.position.set(2, 0, 2);
            
            // Add shadow casting
            crate.traverse((child) => {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
        } catch (error) {
            console.error('Failed to load Sci-Fi Crate:', error);
            // Show error message but don't break the scene
            const errorDiv = document.createElement('div');
            errorDiv.style.position = 'fixed';
            errorDiv.style.top = '10px';
            errorDiv.style.left = '50%';
            errorDiv.style.transform = 'translateX(-50%)';
            errorDiv.style.color = '#ff3333';
            errorDiv.style.fontSize = '16px';
            errorDiv.style.zIndex = '10000';
            errorDiv.innerHTML = 'Failed to load Sci-Fi Crate model. Check console for details.';
            document.body.appendChild(errorDiv);
            setTimeout(() => errorDiv.remove(), 5000);
        }

        // Animation
        animate();
    } catch (error) {
        console.error('Error in init:', error);
        throw error;
    }
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Handle navigation
function handleNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = e.target.getAttribute('href').substring(1);
            if (target === currentScene) return;
            
            // Hide current scene
            document.getElementById(`${currentScene}-container`).classList.remove('visible');
            
            // Show target scene
            const targetContainer = document.getElementById(`${target}-container`);
            targetContainer.classList.add('visible');
            
            if (target === 'catwalk' && !catwalkScene) {
                catwalkScene = new CatwalkScene();
            }
            if (target === 'testcatwalk' && !testCatwalkScene) {
                testCatwalkScene = new TestCatwalkScene();
            }
            currentScene = target;
        });
    });
}

// Function to validate asset configuration
function validateAssetConfig() {
    const errors = [];
    
    // Check for duplicate IDs
    const modelIds = new Set();
    const textureIds = new Set();
    
    ASSETS.models.forEach(model => {
        if (modelIds.has(model.id)) {
            errors.push(`Duplicate model ID found: ${model.id}`);
        }
        modelIds.add(model.id);
        
        // Validate required properties
        if (!model.path || !model.position || !model.scale || !model.rotation) {
            errors.push(`Missing required properties for model: ${model.id}`);
        }
    });
    
    ASSETS.textures.forEach(texture => {
        if (textureIds.has(texture.id)) {
            errors.push(`Duplicate texture ID found: ${texture.id}`);
        }
        textureIds.add(texture.id);
        
        // Validate required properties
        if (!texture.path) {
            errors.push(`Missing path for texture: ${texture.id}`);
        }
    });
    
    if (errors.length > 0) {
        console.error('Asset configuration validation errors:', errors);
        return false;
    }
    
    return true;
}

// Function to load all models from a specific category
async function loadModelsByCategory(category) {
    if (!validateAssetConfig()) {
        throw new Error('Asset configuration validation failed');
    }
    
    const models = ASSETS.models.filter(model => model.category === category);
    const loadedModels = [];
    
    for (const model of models) {
        try {
            const loadedModel = await loadModel(model.path, model.position, model.scale);
            loadedModel.rotation.copy(model.rotation);
            loadedModel.userData = {
                id: model.id,
                category: model.category,
                description: model.description
            };
            loadedModels.push(loadedModel);
        } catch (error) {
            console.error(`Failed to load model ${model.id}:`, error);
        }
    }
    
    return loadedModels;
}

// Function to load all models
async function loadAllModels() {
    const loadedModels = [];
    
    for (const model of ASSETS.models) {
        try {
            const loadedModel = await loadModel(model.path, model.position, model.scale);
            loadedModel.rotation.copy(model.rotation);
            loadedModels.push(loadedModel);
        } catch (error) {
            console.error(`Failed to load model ${model.id}:`, error);
        }
    }
    
    return loadedModels;
}

// Initialize everything
window.addEventListener('load', async () => {
    try {
        // Hide loading screen
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.style.display = 'none';
        }
        
        // Show navigation and FPS button
        document.querySelector('.nav-bar').style.display = 'block';
        document.getElementById('fps-button').style.display = 'block';
        
        // Show catwalk scene
        const catwalkContainer = document.getElementById('catwalk-container');
        catwalkContainer.style.display = 'block';
        
        // Initialize catwalk scene with error handling
        try {
            catwalkScene = new CatwalkScene();
            currentScene = 'catwalk';

            // Load models after scene initialization
            try {
                // Example: Load all equipment models
                const equipmentModels = await loadModelsByCategory('equipment');
                console.log('Loaded equipment models:', equipmentModels);

                // Example: Load all vehicle models
                const vehicleModels = await loadModelsByCategory('vehicles');
                console.log('Loaded vehicle models:', vehicleModels);

                // Example: Load a specific model by ID
                const batcomputer = await loadModelById('batcomputer', scene);
                console.log('Loaded batcomputer:', batcomputer);

                // Or load all models at once
                // const allModels = await loadAllModels();
                // console.log('Loaded all models:', allModels);

            } catch (error) {
                console.error('Error loading models:', error);
                // Show error message but don't break the scene
                const errorDiv = document.createElement('div');
                errorDiv.style.position = 'fixed';
                errorDiv.style.top = '10px';
                errorDiv.style.left = '50%';
                errorDiv.style.transform = 'translateX(-50%)';
                errorDiv.style.color = '#ff3333';
                errorDiv.style.fontSize = '16px';
                errorDiv.style.zIndex = '10000';
                errorDiv.innerHTML = 'Some models failed to load. Check console for details.';
                document.body.appendChild(errorDiv);
                setTimeout(() => errorDiv.remove(), 5000);
            }

        } catch (error) {
            console.error('Error initializing catwalk scene:', error);
            // Show error message
            const errorDiv = document.createElement('div');
            errorDiv.style.position = 'fixed';
            errorDiv.style.top = '50%';
            errorDiv.style.left = '50%';
            errorDiv.style.transform = 'translate(-50%, -50%)';
            errorDiv.style.color = '#ff3333';
            errorDiv.style.fontSize = '24px';
            errorDiv.style.textAlign = 'center';
            errorDiv.style.zIndex = '10000';
            errorDiv.innerHTML = 'Error loading catwalk scene.<br>Please refresh the page and try again.';
            document.body.appendChild(errorDiv);
        }
        
    } catch (error) {
        console.error('Error in initialization:', error);
        showError('Error Loading Scene', 'Please refresh the page and try again.');
    }
}); 