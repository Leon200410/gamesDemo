import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Creates a full-bleed Three.js PBR + Studio IBL + selective UnrealBloom pipeline.
 */
export function createThreeStudio(
  container,
  {
    background = 0x090c14,
    fogColor = 0x090c14,
    fogDensity = 0.018,
    fov = 45,
    near = 0.1,
    far = 160,
    cameraPos = [0, 5, 12],
    bloomStrength = 0.45,
    bloomThreshold = 0.82,
    bloomRadius = 0.35,
    envIntensity = 0.7,
    enableShadows = true,
  } = {},
) {
  const width = Math.max(container.clientWidth || window.innerWidth, 1);
  const height = Math.max(container.clientHeight || window.innerHeight, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  if (fogDensity > 0) {
    scene.fog = new THREE.FogExp2(fogColor, fogDensity);
  }

  const camera = new THREE.PerspectiveCamera(fov, width / height, near, far);
  camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (enableShadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  // Studio Environment IBL for crisp PBR reflections on brass, crystal, marble
  let pmrem = null;
  let envRT = null;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = envIntensity;
  } catch {
    // Fallback gracefully if PMREM fails in restricted context
  }

  // Post-processing Composer with selective UnrealBloomPass
  let composer = null;
  let bloomPass = null;
  let useComposer = false;
  try {
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);
    const renderPass = new RenderPass(scene, camera);
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloomStrength,
      bloomRadius,
      bloomThreshold,
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    useComposer = true;
  } catch {
    useComposer = false;
  }

  function resize() {
    const w = Math.max(container.clientWidth || window.innerWidth, 1);
    const h = Math.max(container.clientHeight || window.innerHeight, 1);
    const curDpr = Math.min(window.devicePixelRatio || 1, 1.75);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(curDpr);
    renderer.setSize(w, h);
    if (composer) {
      composer.setPixelRatio(curDpr);
      composer.setSize(w, h);
    }
    if (bloomPass) {
      bloomPass.resolution.set(w, h);
    }
  }

  window.addEventListener('resize', resize);

  function render() {
    if (useComposer && composer) {
      try {
        composer.render();
        return;
      } catch {
        useComposer = false;
      }
    }
    renderer.render(scene, camera);
  }

  function projectToScreen(worldVec3) {
    const v = worldVec3.clone().project(camera);
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1,
    };
  }

  function dispose() {
    window.removeEventListener('resize', resize);
    if (envRT) envRT.dispose();
    if (pmrem) pmrem.dispose();
    if (composer) composer.dispose();
    renderer.dispose();
  }

  return {
    scene,
    camera,
    renderer,
    composer,
    bloomPass,
    render,
    resize,
    projectToScreen,
    dispose,
  };
}
