/**
 * Optimized Entry Point for VR Healing Protocol
 * Uses lazy loading and performance monitoring for better mobile VR performance
 */

import { lazyLoader } from './core/LazyLoader.js';
import { performanceBundleMonitor, trackDynamicImport } from './core/PerformanceBundleMonitor.js';

/**
 * Initialize the VR Healing Application with optimized loading
 */
class OptimizedVRApp {
  constructor() {
    this.isInitialized = false;
    this.loadingProgress = 0;
    this.capabilities = null;
    this.coreModules = new Map();
  }

  /**
   * Initialize with progressive loading
   */
  async init(config = {}) {
    try {
      console.log('🚀 Starting optimized VR Healing Protocol...');

      // Check device capabilities first
      this.capabilities = await this.checkCapabilities();
      console.log('📱 Device capabilities:', this.capabilities);

      // Show loading indicator
      this.showLoadingIndicator();

      // Load core modules progressively
      await this.loadCoreModules();

      // Initialize based on capabilities
      await this.initializeByCapabilities();

      // Start performance monitoring
      this.startPerformanceMonitoring();

      this.isInitialized = true;
      this.hideLoadingIndicator();

      console.log('✅ VR Healing Protocol ready!');
      performanceBundleMonitor.logSummary();

      return this;

    } catch (error) {
      console.error('❌ Failed to initialize VR Healing Protocol:', error);
      this.showErrorMessage(error);
      throw error;
    }
  }

  /**
   * Check device capabilities
   */
  async checkCapabilities() {
    const capabilities = {
      webxr: 'xr' in navigator,
      webgl2: !!document.createElement('canvas').getContext('webgl2'),
      webAudio: !!(window.AudioContext || window.webkitAudioContext),
      deviceOrientation: 'DeviceOrientationEvent' in window,
      vibration: 'vibrate' in navigator,
      fullscreen: !!(
        document.fullscreenEnabled ||
        document.webkitFullscreenEnabled ||
        document.mozFullScreenEnabled ||
        document.msFullscreenEnabled
      ),
      isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
      memoryAPI: 'memory' in performance,
      connectionAPI: 'connection' in navigator
    };

    // Check WebXR session support
    if (capabilities.webxr) {
      try {
        capabilities.vrSupported = await navigator.xr.isSessionSupported('immersive-vr');
        capabilities.arSupported = await navigator.xr.isSessionSupported('immersive-ar');
      } catch (e) {
        capabilities.vrSupported = false;
        capabilities.arSupported = false;
      }
    }

    // Check network conditions
    if (capabilities.connectionAPI) {
      const connection = navigator.connection;
      capabilities.networkQuality = {
        effectiveType: connection.effectiveType,
        downlink: connection.downlink,
        rtt: connection.rtt,
        saveData: connection.saveData
      };
    }

    return capabilities;
  }

  /**
   * Load core modules progressively
   */
  async loadCoreModules() {
    const coreModules = [
      { name: 'VRScene', path: './scenes/VRScene.js', essential: true },
      { name: 'PerformanceMonitor', path: './utils/PerformanceMonitor.js', essential: true },
      { name: 'HealingProtocol', path: './systems/HealingProtocol.js', essential: true }
    ];

    console.log('📦 Loading core modules...');

    for (const module of coreModules) {
      try {
        this.updateLoadingProgress(`Loading ${module.name}...`);

        const loadedModule = await trackDynamicImport(
          module.name,
          lazyLoader.import(module.path, {
            timeout: 10000,
            onLoad: (m, time) => console.log(`✅ ${module.name} loaded in ${time.toFixed(2)}ms`)
          })
        );

        this.coreModules.set(module.name, loadedModule);
        this.loadingProgress += 20;

      } catch (error) {
        if (module.essential) {
          throw new Error(`Failed to load essential module ${module.name}: ${error.message}`);
        } else {
          console.warn(`⚠️ Non-essential module ${module.name} failed to load:`, error);
        }
      }
    }
  }

  /**
   * Initialize based on device capabilities
   */
  async initializeByCapabilities() {
    this.updateLoadingProgress('Initializing VR systems...');

    // Get the VRScene class
    const VRSceneModule = this.coreModules.get('VRScene');
    if (!VRSceneModule || !VRSceneModule.VRScene) {
      throw new Error('VRScene module not loaded properly');
    }

    // Create container
    const container = this.getOrCreateContainer();

    // Initialize VR scene
    this.vrScene = new VRSceneModule.VRScene(container);
    await this.vrScene.init();

    // Load additional modules based on capabilities
    await this.loadConditionalModules();

    this.loadingProgress = 100;
  }

  /**
   * Load modules conditionally based on capabilities
   */
  async loadConditionalModules() {
    const loadPromises = [];

    // Load WebXR if supported
    if (this.capabilities.vrSupported) {
      loadPromises.push(
        trackDynamicImport('WebXR', lazyLoader.loadWebXR())
          .then(() => console.log('🥽 WebXR modules loaded'))
      );
    }

    // Load physics for games if not on low-end mobile
    if (!this.capabilities.isMobile || this.capabilities.networkQuality?.effectiveType !== '2g') {
      loadPromises.push(
        trackDynamicImport('Physics', lazyLoader.loadPhysics())
          .then(() => console.log('⚽ Physics engine loaded'))
      );
    }

    // Load audio systems if Web Audio is supported
    if (this.capabilities.webAudio) {
      loadPromises.push(
        trackDynamicImport('Audio', lazyLoader.loadAudioSystems())
          .then(() => console.log('🔊 Audio systems loaded'))
      );
    }

    // Load game systems for full-featured devices
    if (!this.capabilities.isMobile || this.capabilities.memoryAPI) {
      loadPromises.push(
        trackDynamicImport('GameSystems', lazyLoader.loadGameSystems())
          .then(() => console.log('🎮 Game systems loaded'))
      );
    }

    // Load all conditional modules
    await Promise.allSettled(loadPromises);
  }

  /**
   * Get or create the VR container
   */
  getOrCreateContainer() {
    let container = document.getElementById('vr-container');

    if (!container) {
      container = document.createElement('div');
      container.id = 'vr-container';
      container.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: #000;
        overflow: hidden;
        z-index: 1000;
      `;
      document.body.appendChild(container);
    }

    return container;
  }

  /**
   * Show loading indicator
   */
  showLoadingIndicator() {
    const loader = document.createElement('div');
    loader.id = 'vr-loader';
    loader.innerHTML = `
      <div style="
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: 'Arial', sans-serif;
        z-index: 10000;
      ">
        <div style="
          width: 80px;
          height: 80px;
          border: 3px solid rgba(255,255,255,0.3);
          border-top: 3px solid #00ff88;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 20px;
        "></div>
        <h2 style="margin: 0; font-weight: 300; font-size: 24px;">VR Healing Protocol</h2>
        <p id="loading-text" style="margin: 10px 0; opacity: 0.7;">Initializing...</p>
        <div style="
          width: 200px;
          height: 4px;
          background: rgba(255,255,255,0.2);
          border-radius: 2px;
          overflow: hidden;
        ">
          <div id="loading-bar" style="
            width: 0%;
            height: 100%;
            background: linear-gradient(90deg, #00ff88, #00d4ff);
            transition: width 0.3s ease;
          "></div>
        </div>
      </div>
      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    `;

    document.body.appendChild(loader);
  }

  /**
   * Update loading progress
   */
  updateLoadingProgress(text) {
    const loadingText = document.getElementById('loading-text');
    const loadingBar = document.getElementById('loading-bar');

    if (loadingText) loadingText.textContent = text;
    if (loadingBar) loadingBar.style.width = `${this.loadingProgress}%`;
  }

  /**
   * Hide loading indicator
   */
  hideLoadingIndicator() {
    const loader = document.getElementById('vr-loader');
    if (loader) {
      loader.style.opacity = '0';
      loader.style.transition = 'opacity 0.5s ease';
      setTimeout(() => loader.remove(), 500);
    }
  }

  /**
   * Show error message
   */
  showErrorMessage(error) {
    const errorDiv = document.createElement('div');
    errorDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(255, 0, 0, 0.9);
        color: white;
        padding: 20px;
        border-radius: 8px;
        max-width: 400px;
        text-align: center;
        z-index: 10001;
      ">
        <h3>⚠️ Loading Error</h3>
        <p>${error.message}</p>
        <button onclick="location.reload()" style="
          background: white;
          color: red;
          border: none;
          padding: 10px 20px;
          border-radius: 4px;
          cursor: pointer;
          margin-top: 10px;
        ">Reload Page</button>
      </div>
    `;

    document.body.appendChild(errorDiv);
  }

  /**
   * Start performance monitoring
   */
  startPerformanceMonitoring() {
    // Log performance summary every 30 seconds
    setInterval(() => {
      const metrics = performanceBundleMonitor.getRealTimeMetrics();
      console.log('📊 Real-time metrics:', metrics);
    }, 30000);

    // Monitor memory usage if available
    if (this.capabilities.memoryAPI) {
      setInterval(() => {
        const memory = performanceBundleMonitor.getMemoryUsage();
        if (memory && parseFloat(memory.used) > 50) { // > 50MB
          console.warn('⚠️ High memory usage:', memory);
        }
      }, 10000);
    }
  }

  /**
   * Get the VR scene instance
   */
  getScene() {
    return this.vrScene;
  }

  /**
   * Get application capabilities
   */
  getCapabilities() {
    return this.capabilities;
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics() {
    return performanceBundleMonitor.getPerformanceReport();
  }
}

// Initialize the optimized VR app
const vrApp = new OptimizedVRApp();

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => vrApp.init());
} else {
  vrApp.init();
}

// Export for external access
window.vrApp = vrApp;

// Export main classes for advanced usage
export { OptimizedVRApp, lazyLoader, performanceBundleMonitor };