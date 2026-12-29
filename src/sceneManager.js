export function showScene(sceneName = 'home') {
  const loadingScreen = document.getElementById('loading-screen');
  if (loadingScreen) loadingScreen.style.display = 'none';

  const userOnly = document.body.dataset.userOnly === 'true';
  if (!userOnly) {
    const fpsButton = document.getElementById('fps-button');
    if (fpsButton) fpsButton.style.display = 'block';

    const settingsWrapper = document.getElementById('settings-wrapper');
    if (settingsWrapper) settingsWrapper.hidden = false;
  }

  const container = document.getElementById(`${sceneName}-container`);
  if (container) container.style.display = 'block';
}

export function initSceneNavigation() {
  // Single-scene cave/garage mode
}
