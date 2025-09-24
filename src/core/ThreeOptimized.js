/**
 * Optimized Three.js Imports for VR Healing Protocol
 * Tree-shakable imports to reduce bundle size
 */

// Core Three.js components (always needed)
export {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Object3D,
  Group,
  EventDispatcher
} from 'three';

// Math utilities
export {
  Vector3,
  Vector2,
  Euler,
  Matrix4,
  Quaternion,
  Color,
  MathUtils
} from 'three';

// Essential geometries
export {
  BufferGeometry,
  BoxGeometry,
  SphereGeometry,
  PlaneGeometry,
  CylinderGeometry,
  Float32BufferAttribute
} from 'three';

// Materials (commonly used)
export {
  Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshPhongMaterial,
  PointsMaterial,
  LineBasicMaterial
} from 'three';

// Lights
export {
  Light,
  AmbientLight,
  DirectionalLight,
  PointLight,
  HemisphereLight
} from 'three';

// Textures
export {
  Texture,
  TextureLoader,
  CubeTextureLoader
} from 'three';

// Animation
export {
  Clock,
  AnimationMixer,
  AnimationAction
} from 'three';

// Raycasting and interaction
export {
  Raycaster,
  Mesh,
  Points,
  Line,
  PCFShadowMap,
  PCFSoftShadowMap
} from 'three';

/**
 * Lazy load specialized Three.js modules
 */
export class ThreeModules {

  /**
   * Load advanced geometries
   */
  static async loadAdvancedGeometry() {
    // Import from main three.js module
    const THREE = await import('three');

    return {
      IcosahedronGeometry: THREE.IcosahedronGeometry,
      TorusGeometry: THREE.TorusGeometry,
      RingGeometry: THREE.RingGeometry,
      OctahedronGeometry: THREE.OctahedronGeometry,
      DodecahedronGeometry: THREE.DodecahedronGeometry,
      TetrahedronGeometry: THREE.TetrahedronGeometry
    };
  }

  /**
   * Load particle systems
   */
  static async loadParticleSystems() {
    // Import from main three.js module
    const THREE = await import('three');

    return {
      Points: THREE.Points,
      PointsMaterial: THREE.PointsMaterial,
      BufferAttribute: THREE.BufferAttribute,
      Float32BufferAttribute: THREE.Float32BufferAttribute,
      Uint16BufferAttribute: THREE.Uint16BufferAttribute
    };
  }

  /**
   * Load post-processing effects
   */
  static async loadPostProcessing() {
    const modules = await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/UnrealBloomPass.js'),
      import('three/addons/postprocessing/OutputPass.js')
    ]);

    return {
      EffectComposer: modules[0].EffectComposer,
      RenderPass: modules[1].RenderPass,
      UnrealBloomPass: modules[2].UnrealBloomPass,
      OutputPass: modules[3].OutputPass
    };
  }

  /**
   * Load controls
   */
  static async loadControls() {
    const modules = await Promise.all([
      import('three/addons/controls/OrbitControls.js'),
      import('three/addons/controls/FlyControls.js')
    ]);

    return {
      OrbitControls: modules[0].OrbitControls,
      FlyControls: modules[1].FlyControls
    };
  }

  /**
   * Load shaders and materials
   */
  static async loadAdvancedMaterials() {
    const modules = await Promise.all([
      import('three/src/materials/ShaderMaterial.js'),
      import('three/src/materials/RawShaderMaterial.js'),
      import('three/src/renderers/shaders/ShaderLib.js')
    ]);

    return {
      ShaderMaterial: modules[0].ShaderMaterial,
      RawShaderMaterial: modules[1].RawShaderMaterial,
      ShaderLib: modules[2].ShaderLib
    };
  }

  /**
   * Load loaders
   */
  static async loadLoaders() {
    const modules = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/loaders/OBJLoader.js'),
      import('three/addons/loaders/FontLoader.js')
    ]);

    return {
      GLTFLoader: modules[0].GLTFLoader,
      OBJLoader: modules[1].OBJLoader,
      FontLoader: modules[2].FontLoader
    };
  }
}

/**
 * Mobile-optimized Three.js setup
 */
export class MobileThreeOptimizer {

  /**
   * Create mobile-optimized renderer
   */
  static createMobileRenderer(canvas, options = {}) {
    const defaultOptions = {
      alpha: true,
      antialias: false, // Disable for mobile performance
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
      logarithmicDepthBuffer: false, // Can cause issues on mobile
      preserveDrawingBuffer: false
    };

    const renderer = new WebGLRenderer({
      canvas,
      ...defaultOptions,
      ...options
    });

    // Mobile optimizations
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap at 2x
    renderer.shadowMap.enabled = false; // Disable shadows on mobile
    renderer.outputColorSpace = 'srgb';

    return renderer;
  }

  /**
   * Create performance-optimized camera
   */
  static createOptimizedCamera(aspect, options = {}) {
    const camera = new PerspectiveCamera(
      options.fov || 75,
      aspect,
      options.near || 0.1,
      options.far || 100 // Reduce far plane for mobile
    );

    return camera;
  }

  /**
   * Create mobile-optimized materials
   */
  static createMobileMaterial(type = 'standard', options = {}) {
    const mobileOptions = {
      flatShading: true, // Better performance
      transparent: false, // Avoid when possible
      alphaTest: 0.5, // Better than transparency
      ...options
    };

    switch (type) {
      case 'basic':
        return new MeshBasicMaterial(mobileOptions);
      case 'phong':
        return new MeshPhongMaterial(mobileOptions);
      case 'standard':
      default:
        // Use Phong instead of Standard for mobile
        return new MeshPhongMaterial(mobileOptions);
    }
  }
}

/**
 * Performance monitoring for Three.js
 */
export class ThreePerformanceMonitor {
  constructor(renderer) {
    this.renderer = renderer;
    this.info = renderer.info;
    this.startTime = performance.now();
    this.frameCount = 0;
    this.lastFPS = 0;
  }

  /**
   * Get current performance stats
   */
  getStats() {
    this.frameCount++;
    const currentTime = performance.now();
    const deltaTime = currentTime - this.startTime;

    if (deltaTime >= 1000) { // Update every second
      this.lastFPS = Math.round((this.frameCount * 1000) / deltaTime);
      this.frameCount = 0;
      this.startTime = currentTime;
    }

    return {
      fps: this.lastFPS,
      drawCalls: this.info.render.calls,
      triangles: this.info.render.triangles,
      geometries: this.info.memory.geometries,
      textures: this.info.memory.textures,
      programs: this.info.programs?.length || 0
    };
  }

  /**
   * Check if performance is degraded
   */
  isPerformanceDegraded() {
    const stats = this.getStats();
    return stats.fps < 30 || stats.drawCalls > 500 || stats.triangles > 100000;
  }

  /**
   * Reset renderer info
   */
  reset() {
    this.info.reset();
  }
}