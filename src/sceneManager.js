import CatwalkScene from './catwalk.js';
import TestCatwalkScene from './testcatwalk.js';

let catwalkScene = null;
let testCatwalkScene = null;

const SCENE_IDS = ['home', 'catwalk', 'testcatwalk'];

function hideAllScenes() {
  SCENE_IDS.forEach((name) => {
    const container = document.getElementById(`${name}-container`);
    if (container) container.style.display = 'none';
  });
}

function showChrome() {
  const fpsButton = document.getElementById('fps-button');
  if (fpsButton) fpsButton.style.display = 'block';
}

export function showScene(sceneName) {
  const loadingScreen = document.getElementById('loading-screen');
  if (loadingScreen) loadingScreen.style.display = 'none';

  hideAllScenes();
  showChrome();

  const hud = document.getElementById('batcave-hud');
  if (hud) hud.hidden = sceneName !== 'home';

  const container = document.getElementById(`${sceneName}-container`);
  if (!container) return;

  container.style.display = 'block';

  if (sceneName === 'catwalk' && !catwalkScene) {
    catwalkScene = new CatwalkScene();
  }

  if (sceneName === 'testcatwalk' && !testCatwalkScene) {
    testCatwalkScene = new TestCatwalkScene();
  }
}

export function initSceneNavigation() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const target = link.getAttribute('href')?.replace('#', '');
      if (target && SCENE_IDS.includes(target)) {
        showScene(target);
      }
    });
  });
}
