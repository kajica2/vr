// Optimized Three.js imports
import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Vector3,
  Color,
  AmbientLight,
  DirectionalLight,
  Clock,
  Raycaster,
  SphereGeometry,
  MeshBasicMaterial,
  Mesh,
  BufferGeometry,
  PointsMaterial,
  Float32BufferAttribute,
  Points,
  PCFShadowMap,
  PCFSoftShadowMap,
  PointLight,
  Line,
  Matrix4
} from '../core/ThreeOptimized.js';

// Lazy load WebXR components
import { lazyLoader } from '../core/LazyLoader.js';
import { ParticleSystem } from '../systems/ParticleSystem.js';
import { SacredGeometry } from '../geometry/SacredGeometry.js';
import { SpatialAudio } from '../audio/SpatialAudio.js';
import { PhysicsWorld } from '../physics/PhysicsWorld.js';
import { MobileControls } from '../systems/MobileControls.js';
import hapticFeedback from '../systems/HapticFeedback.js';
import { FallbackControls } from '../systems/FallbackControls.js';
import { oculusVR } from '../utils/OculusVRDetection.js';
import { InteractiveElements } from '../systems/InteractiveElements.js';

/**
 * WebXR-compatible Three.js scene manager for 3D Spatial Healing Protocol
 * Handles VR session management, rendering, and device detection
 */
import { EventDispatcher } from '../three-unified.js';

export class VRScene extends EventDispatcher {
  constructor(container) {
    super();
    this.container = container;
    this.clock = new Clock();
    this.isVREnabled = false;
    this.isMobile = this.detectMobile();

    // Core Three.js components
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // VR Controllers
    this.controller1 = null;
    this.controller2 = null;
    this.controllerGrip1 = null;
    this.controllerGrip2 = null;

    // Systems
    this.particleSystem = null;
    this.sacredGeometry = null;
    this.spatialAudio = null;
    this.physicsWorld = null;
    this.mobileControls = null;
    this.fallbackControls = null;
    this.interactiveElements = null;

    // Performance settings
    this.performanceSettings = {
      targetFPS: this.isMobile ? 60 : 90,
      maxParticles: this.isMobile ? 5000 : 10000,
      shadowQuality: this.isMobile ? 'low' : 'high',
      antialiasing: !this.isMobile
    };

    // Don't call init() in constructor - it should be called explicitly
    // this.init();
  }

  detectMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  async init() {
    await this.initRenderer();
    this.initScene();
    this.initCamera();
    this.initLighting();
    await this.initVR();
    await this.initSystems();
    this.initEventListeners();
    this.animate();

    console.log('🌟 VR Scene initialized with WebXR support');
  }

  async initRenderer() {
    this.renderer = new WebGLRenderer({
      antialias: this.performanceSettings.antialiasing,
      alpha: true,
      powerPreference: this.isMobile ? 'low-power' : 'high-performance'
    });

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = 'srgb';
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.isMobile ? PCFShadowMap : PCFSoftShadowMap;
    this.renderer.xr.enabled = true;
    this.renderer.toneMappingExposure = 1.2;

    this.container.appendChild(this.renderer.domElement);

    // VR button will be added by the main app when ready
    this.vrButtonContainer = null;
  }

  initScene() {
    this.scene = new Scene();

    // Environment setup
    const envGeometry = new SphereGeometry(500, 60, 40);
    envGeometry.scale(-1, 1, 1);

    const envMaterial = new MeshBasicMaterial({
      color: 0x000511,
      transparent: true,
      opacity: 0.8
    });

    const envSphere = new Mesh(envGeometry, envMaterial);
    this.scene.add(envSphere);

    // Add subtle star field
    this.addStarField();
  }

  addStarField() {
    const starGeometry = new BufferGeometry();
    const starMaterial = new PointsMaterial({
      color: 0xffffff,
      size: 0.5,
      transparent: true,
      opacity: 0.8
    });

    const starVertices = [];
    for (let i = 0; i < 2000; i++) {
      const x = (Math.random() - 0.5) * 2000;
      const y = (Math.random() - 0.5) * 2000;
      const z = (Math.random() - 0.5) * 2000;
      starVertices.push(x, y, z);
    }

    starGeometry.setAttribute('position', new Float32BufferAttribute(starVertices, 3));
    const stars = new Points(starGeometry, starMaterial);
    this.scene.add(stars);
  }

  initCamera() {
    this.camera = new PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 1.6, 3);
    this.camera.lookAt(0, 0, 0);
  }

  initLighting() {
    // Ambient light for general illumination
    const ambientLight = new AmbientLight(0x404080, 0.4);
    this.scene.add(ambientLight);

    // Directional light for shadows
    const directionalLight = new DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = this.isMobile ? 1024 : 2048;
    directionalLight.shadow.mapSize.height = this.isMobile ? 1024 : 2048;
    directionalLight.shadow.camera.near = 0.1;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -10;
    directionalLight.shadow.camera.right = 10;
    directionalLight.shadow.camera.top = 10;
    directionalLight.shadow.camera.bottom = -10;
    this.scene.add(directionalLight);

    // Point lights for healing energy
    const healingLight = new PointLight(0x00ff88, 0.6, 20);
    healingLight.position.set(0, 2, 0);
    this.scene.add(healingLight);
  }

  async initVR() {
    // Use enhanced Oculus VR detection
    const vrSupported = await oculusVR.checkVRSupport();
    this.isVREnabled = vrSupported;

    if (vrSupported) {
      console.log('✅ WebXR VR supported');

      // Show debug info if on Oculus
      if (oculusVR.isOculusBrowser) {
        console.log('🥽 Oculus device detected - enabling optimizations');
        // Uncomment to show debug panel:
        // oculusVR.showDebugInfo();
      }

      // Initialize VR controllers
      await this.initVRControllers();
    } else {
      console.log('⚠️ WebXR VR not supported, initializing fallback controls');

      // Log debug info for troubleshooting
      const debugInfo = oculusVR.getDebugInfo();
      console.log('VR Debug Info:', debugInfo);

      this.initFallbackControls();
    }
  }

  initFallbackControls() {
    // Initialize fallback controls for non-VR devices
    this.fallbackControls = new FallbackControls(this.camera, this.renderer, this.scene);

    // Display fallback mode indicator
    this.showFallbackModeIndicator();

    console.log('🎮 Fallback controls initialized');
  }

  showFallbackModeIndicator() {
    const indicator = document.createElement('div');
    indicator.id = 'fallback-mode-indicator';
    indicator.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: #00ff88;
        padding: 10px 20px;
        border-radius: 20px;
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 1000;
        backdrop-filter: blur(5px);
        border: 1px solid rgba(0, 255, 136, 0.3);
      ">
        🖥️ Desktop Mode Active - Use Mouse & Keyboard
      </div>
    `;

    document.body.appendChild(indicator);

    // Remove indicator after 5 seconds
    setTimeout(() => {
      indicator.style.transition = 'opacity 1s ease';
      indicator.style.opacity = '0';
      setTimeout(() => indicator.remove(), 1000);
    }, 5000);
  }

  async createVRButton() {
    try {
      // Use enhanced Oculus VR button for better compatibility
      if (this.isVREnabled && oculusVR.vrSupported) {
        console.log('🥽 Creating Oculus-optimized VR button');
        const vrButton = oculusVR.createVRButton(this.renderer);
        this.vrButtonContainer = vrButton;
        return vrButton;
      }

      // Fallback to standard Three.js VR button
      const vrModules = await Promise.race([
        lazyLoader.loadVRModules(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('VR module loading timeout')), 5000)
        )
      ]);
      const { VRButton } = vrModules;

      if (VRButton && this.isVREnabled) {
        const vrButton = VRButton.createButton(this.renderer);
        vrButton.id = 'vr-enter-button';
        vrButton.style.cssText = `
          position: fixed;
          bottom: 20px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 999;
          background: linear-gradient(45deg, #00ff88, #0088ff);
          border: none;
          color: white;
          padding: 12px 24px;
          font-size: 16px;
          border-radius: 25px;
          cursor: pointer;
          font-family: Arial, sans-serif;
          box-shadow: 0 4px 15px rgba(0, 255, 136, 0.3);
          transition: all 0.3s ease;
        `;

        // Add hover effects
        vrButton.onmouseover = () => {
          vrButton.style.transform = 'translateX(-50%) scale(1.05)';
          vrButton.style.boxShadow = '0 6px 20px rgba(0, 255, 136, 0.4)';
        };

        vrButton.onmouseout = () => {
          vrButton.style.transform = 'translateX(-50%) scale(1)';
          vrButton.style.boxShadow = '0 4px 15px rgba(0, 255, 136, 0.3)';
        };

        return vrButton;
      }
    } catch (error) {
      console.error('❌ Failed to create VR button:', error);

      // Show debug info if available
      if (oculusVR) {
        console.log('Debug info:', oculusVR.getDebugInfo());
      }
    }
    return null;
  }

  async initVRControllers() {
    try {
      // Initialize haptic feedback
      if (this.renderer.xr && this.renderer.xr.getSession()) {
        hapticFeedback.init(this.renderer.xr.getSession());
        console.log('✅ Haptic feedback initialized');
      }

      // Load VR modules from LazyLoader
      const vrModules = await lazyLoader.loadVRModules();
      const { XRControllerModelFactory } = vrModules;

      if (!XRControllerModelFactory) {
        console.warn('⚠️ XRControllerModelFactory not available');
        return;
      }

      const controllerModelFactory = new XRControllerModelFactory();

    // Controller 1
    this.controller1 = this.renderer.xr.getController(0);
    this.controller1.addEventListener('selectstart', this.onSelectStart.bind(this));
    this.controller1.addEventListener('selectend', this.onSelectEnd.bind(this));
    this.scene.add(this.controller1);

    this.controllerGrip1 = this.renderer.xr.getControllerGrip(0);
    this.controllerGrip1.add(controllerModelFactory.createControllerModel(this.controllerGrip1));
    this.scene.add(this.controllerGrip1);

    // Controller 2
    this.controller2 = this.renderer.xr.getController(1);
    this.controller2.addEventListener('selectstart', this.onSelectStart.bind(this));
    this.controller2.addEventListener('selectend', this.onSelectEnd.bind(this));
    this.scene.add(this.controller2);

    this.controllerGrip2 = this.renderer.xr.getControllerGrip(1);
    this.controllerGrip2.add(controllerModelFactory.createControllerModel(this.controllerGrip2));
    this.scene.add(this.controllerGrip2);

    // Add controller ray visualization
    const geometry = new BufferGeometry().setFromPoints([
      new Vector3(0, 0, 0),
      new Vector3(0, 0, -1)
    ]);

    const line = new Line(geometry);
    line.name = 'line';
    line.scale.z = 5;

    this.controller1.add(line.clone());
    this.controller2.add(line.clone());

    } catch (error) {
      console.error('❌ Failed to initialize VR controllers:', error);
    }
  }

  async initSystems() {
    try {
      // Initialize particle system
      this.particleSystem = new ParticleSystem(this.scene, {
        maxParticles: this.performanceSettings.maxParticles,
        isMobile: this.isMobile
      });
      console.log('✨ Particle system initialized successfully');

      // Initialize sacred geometry
      this.sacredGeometry = new SacredGeometry(this.scene);
      await this.sacredGeometry.init();

      // Initialize spatial audio
      this.spatialAudio = new SpatialAudio(this.camera);
      await this.spatialAudio.init();

      // Initialize physics world
      this.physicsWorld = new PhysicsWorld();

      // Initialize interactive elements
      this.interactiveElements = new InteractiveElements(this.scene, this.physicsWorld);

      // Initialize mobile controls if on mobile device
      if (this.isMobile) {
        this.mobileControls = new MobileControls(this.camera, this.renderer.domElement);
      }
    } catch (error) {
      console.error('❌ Error initializing systems:', error);
      // Initialize with null to prevent undefined errors
      if (!this.particleSystem) this.particleSystem = null;
      if (!this.sacredGeometry) this.sacredGeometry = null;
      if (!this.spatialAudio) this.spatialAudio = null;
      if (!this.physicsWorld) this.physicsWorld = null;
    }

    console.log('🎮 All systems initialized');
  }

  initEventListeners() {
    window.addEventListener('resize', this.onWindowResize.bind(this));

    // VR session events
    this.renderer.xr.addEventListener('sessionstart', () => {
      console.log('🥽 VR session started');
      this.onVRSessionStart();
    });

    this.renderer.xr.addEventListener('sessionend', () => {
      console.log('🥽 VR session ended');
      this.onVRSessionEnd();
    });
  }

  onSelectStart(event) {
    const controller = event.target;
    const intersections = this.getIntersections(controller);

    if (intersections.length > 0) {
      const intersection = intersections[0];
      const object = intersection.object;

      // Handle object interaction
      this.onObjectInteraction(object, controller);
    }

    // Trigger healing effects
    if (this.particleSystem && typeof this.particleSystem.createHealingBurst === 'function') {
      this.particleSystem.createHealingBurst(controller.position);
    }
    if (this.spatialAudio && typeof this.spatialAudio.playHealingSound === 'function') {
      this.spatialAudio.playHealingSound(controller.position);
    }
  }

  onSelectEnd(event) {
    // Handle select end
  }

  onObjectInteraction(object, controller) {
    // Handle specific object interactions
    if (object.userData.type === 'sacredGeometry') {
      object.material.emissive.setHex(0x440044);
      setTimeout(() => {
        object.material.emissive.setHex(0x000000);
      }, 200);

      // Trigger geometry-specific healing protocol
      this.sacredGeometry.activateGeometry(object.userData.geometryType);
    }
  }

  getIntersections(controller) {
    const tempMatrix = new Matrix4();
    tempMatrix.identity().extractRotation(controller.matrixWorld);

    const raycaster = new Raycaster();
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    return raycaster.intersectObjects(this.scene.children, true);
  }

  onVRSessionStart() {
    // Optimize for VR
    this.renderer.setAnimationLoop(this.render.bind(this));

    // Haptic feedback will be enabled when controllers are connected through XR session
    this.hapticFeedbackEnabled = false;
  }

  onVRSessionEnd() {
    // Return to normal rendering
    this.renderer.setAnimationLoop(null);
    this.hapticFeedbackEnabled = false;
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    this.renderer.setAnimationLoop(this.render.bind(this));
  }

  render() {
    const deltaTime = this.clock.getDelta();

    // Update systems
    if (this.particleSystem) {
      this.particleSystem.update(deltaTime);
    }

    if (this.sacredGeometry) {
      this.sacredGeometry.update(deltaTime);
    }

    if (this.spatialAudio) {
      this.spatialAudio.update();
    }

    if (this.physicsWorld) {
      this.physicsWorld.step(deltaTime);
    }

    if (this.interactiveElements) {
      this.interactiveElements.update(deltaTime);
    }

    if (this.mobileControls && this.isMobile) {
      this.mobileControls.update();
    }

    if (this.fallbackControls) {
      this.fallbackControls.update(deltaTime);
    }

    // Render the scene
    this.renderer.render(this.scene, this.camera);
  }

  // Public API methods
  addObject(object) {
    this.scene.add(object);
    if (object.body) {
      this.physicsWorld.addBody(object.body);
    }
  }

  removeObject(object) {
    this.scene.remove(object);
    if (object.body) {
      this.physicsWorld.removeBody(object.body);
    }
  }

  setHealingMode(mode) {
    if (this.particleSystem && typeof this.particleSystem.setMode === 'function') {
      this.particleSystem.setMode(mode);
    }
    if (this.sacredGeometry && typeof this.sacredGeometry.setMode === 'function') {
      this.sacredGeometry.setMode(mode);
    }
    if (this.spatialAudio && typeof this.spatialAudio.setMode === 'function') {
      this.spatialAudio.setMode(mode);
    }
  }

  dispose() {
    this.renderer.dispose();
    if (this.particleSystem) this.particleSystem.dispose();
    if (this.sacredGeometry) this.sacredGeometry.dispose();
    if (this.spatialAudio) this.spatialAudio.dispose();
    if (this.physicsWorld) this.physicsWorld.dispose();
    if (this.mobileControls) this.mobileControls.dispose();
    if (this.fallbackControls) this.fallbackControls.dispose();
    if (this.interactiveElements) this.interactiveElements.dispose();
  }
}