import { VRHealingApp } from './VRHealingApp.js';
import { LoadingManager } from './core/LoadingManager.js';
import { LoadingIntegration } from './core/LoadingIntegration.js';

/**
 * Entry point for the 3D Spatial Healing Protocol VR Application
 * Initializes the application and provides global interface
 */

// Global application instance
let healingApp = null;

// Application configuration
const APP_CONFIG = {
  container: '#vr-container',
  autoStart: false,
  initialMode: 'balanced',
  enableDebug: false
};

/**
 * Initialize the VR Healing Application
 * @param {Object} config - Configuration overrides
 * @returns {Promise<VRHealingApp>} The initialized application
 */
export async function initializeVRHealing(config = {}) {
  try {
    const {
      useEnhancedLoading = true,
      loadingOptions = {},
      enableDebug = false
    } = config;

    let loadingReport = null;
    let loadingManager = null;

    if (useEnhancedLoading) {
      console.log('🚀 Using enhanced loading system...');

      // Detect device capabilities for optimized loading
      const capabilities = checkDeviceCapabilities();
      const webxrSupported = await checkWebXRSupport();

      const adaptiveLoadingOptions = {
        enablePhysics: !capabilities.isMobile && capabilities.webgl2,
        enableVR: webxrSupported,
        enableGameSystems: false, // Can be enabled for full experience
        verbose: enableDebug,
        ...loadingOptions
      };

      console.log('⚙️ Adaptive loading options:', adaptiveLoadingOptions);

      // Initialize enhanced loading
      const loadingIntegration = new LoadingIntegration();
      loadingReport = await loadingIntegration.startLoading(adaptiveLoadingOptions);

      console.log('✅ Enhanced loading completed!');
    } else {
      // Fallback to basic loading manager
      console.log('🔄 Using basic loading manager...');

      loadingManager = new LoadingManager();
      loadingManager.startLoading(8);

      // Step 1: Dependencies
      loadingManager.setCurrentFile('Initializing core dependencies...', 'dependencies');
      await new Promise(resolve => setTimeout(resolve, 300));
      loadingManager.incrementProgress('Core dependencies loaded', 'dependencies');
    }

    // Merge configuration
    const finalConfig = { ...APP_CONFIG, ...config };

    // Step 2: Container setup
    if (!useEnhancedLoading) {
      loadingManager.setCurrentFile('Setting up VR container...', 'three');
    }

    let container;
    if (typeof finalConfig.container === 'string') {
      container = document.querySelector(finalConfig.container);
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
    } else {
      container = finalConfig.container;
    }

    if (!useEnhancedLoading) {
      loadingManager.incrementProgress('Three.js graphics engine ready', 'three');
    }

    // Step 3: Initialize application with progress tracking
    if (!useEnhancedLoading) {
      loadingManager.setCurrentFile('Initializing VR Healing Application...', 'audio');
    }

    healingApp = new VRHealingApp(container);

    // Add progress tracking to the app
    if (!useEnhancedLoading) {
      healingApp.loadingManager = loadingManager;
    }

    await healingApp.init();

    // Don't show menu automatically - let user click the menu button
    // Menu button will be created when VR button is initialized

    if (!useEnhancedLoading) {
      loadingManager.incrementProgress('Spatial audio system initialized', 'audio');

      // Step 4: Physics
      loadingManager.setCurrentFile('Loading physics engine...', 'physics');
      await new Promise(resolve => setTimeout(resolve, 200));
      loadingManager.incrementProgress('Physics engine ready', 'physics');

      // Step 5: Sacred Geometry
      loadingManager.setCurrentFile('Generating sacred geometry patterns...', 'geometry');
      await new Promise(resolve => setTimeout(resolve, 400));
      loadingManager.incrementProgress('Sacred geometry loaded', 'geometry');

      // Step 6: Particle Systems
      loadingManager.setCurrentFile('Initializing healing particle systems...', 'particles');
      await new Promise(resolve => setTimeout(resolve, 300));
      loadingManager.incrementProgress('Particle systems ready', 'particles');

      // Step 7: VR Interface
      loadingManager.setCurrentFile('Setting up VR interface...', 'vr');
    }

    // Set initial mode
    healingApp.setMode(finalConfig.initialMode);

    // Auto-start if configured
    if (finalConfig.autoStart) {
      healingApp.start();
    }

    // Enable debug mode if requested
    if (finalConfig.enableDebug) {
      enableDebugMode();
    }

    if (!useEnhancedLoading) {
      loadingManager.incrementProgress('VR interface configured', 'vr');

      // Step 8: Complete
      loadingManager.setCurrentFile('Finalizing healing experience...', 'complete');
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    console.log('🌟 VR Healing Application ready');

    if (!useEnhancedLoading) {
      loadingManager.completeLoading();
    }

    // Initialize VR button after loading is complete (non-blocking)
    setTimeout(async () => {
      try {
        await healingApp.initializeVRButton();
      } catch (error) {
        console.warn('⚠️ VR button initialization failed:', error.message);
      }
    }, 100);

    // Add enhanced features if loaded
    if (loadingReport && window.loadingIntegration) {
      healingApp.loadingReport = loadingReport;
      healingApp.getLoadingStatus = () => window.loadingIntegration.getStatus();

      if (enableDebug) {
        console.log('📊 Loading Report:', loadingReport);
      }
    }

    return healingApp;

  } catch (error) {
    console.error('❌ Failed to initialize VR Healing Application:', error);

    // Show error in loading screen if available
    if (window.LoadingManager) {
      const errorManager = new LoadingManager();
      errorManager.showError(error.message);
    }

    throw error;
  }
}

/**
 * Quick start function for immediate use
 * @param {string} containerId - DOM element ID for the container
 * @returns {Promise<VRHealingApp>} The running application
 */
export async function quickStart(containerId = 'vr-container') {
  return initializeVRHealing({
    container: `#${containerId}`,
    autoStart: true,
    enableDebug: true
  });
}

/**
 * Enable debug mode with performance monitoring and controls
 */
function enableDebugMode() {
  if (!healingApp) return;

  // Create debug panel
  const debugPanel = createDebugPanel();
  document.body.appendChild(debugPanel);

  // Update debug info periodically
  setInterval(updateDebugInfo, 1000);

  console.log('🔧 Debug mode enabled');
}

/**
 * Create debug control panel
 */
function createDebugPanel() {
  const panel = document.createElement('div');
  panel.id = 'vr-debug-panel';
  panel.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    width: 300px;
    background: rgba(0, 0, 0, 0.8);
    color: white;
    font-family: monospace;
    font-size: 12px;
    padding: 15px;
    border-radius: 8px;
    z-index: 10000;
    max-height: 400px;
    overflow-y: auto;
    backdrop-filter: blur(5px);
  `;

  panel.innerHTML = `
    <h3 style="margin: 0 0 10px 0; color: #00ff88;">🔧 VR Healing Debug</h3>

    <div id="debug-performance">
      <strong>Performance:</strong><br>
      FPS: <span id="debug-fps">--</span><br>
      Memory: <span id="debug-memory">--</span><br>
      Score: <span id="debug-score">--</span><br>
    </div>

    <div id="debug-session" style="margin-top: 10px;">
      <strong>Session:</strong><br>
      Status: <span id="debug-status">--</span><br>
      Mode: <span id="debug-mode">--</span><br>
      Duration: <span id="debug-duration">--</span><br>
      Interactions: <span id="debug-interactions">--</span><br>
    </div>

    <div id="debug-controls" style="margin-top: 15px;">
      <button onclick="window.vrDebug.toggleSession()" style="margin: 2px; padding: 5px 10px; background: #333; color: white; border: 1px solid #666; border-radius: 4px; cursor: pointer;">
        Start/Stop
      </button>
      <button onclick="window.vrDebug.changeMode()" style="margin: 2px; padding: 5px 10px; background: #333; color: white; border: 1px solid #666; border-radius: 4px; cursor: pointer;">
        Mode
      </button>
      <button onclick="window.vrDebug.exportStats()" style="margin: 2px; padding: 5px 10px; background: #333; color: white; border: 1px solid #666; border-radius: 4px; cursor: pointer;">
        Export
      </button>
    </div>

    <div id="debug-capabilities" style="margin-top: 10px; font-size: 10px; opacity: 0.7;">
      <strong>Capabilities:</strong><br>
      <span id="debug-caps">Loading...</span>
    </div>
  `;

  return panel;
}

/**
 * Update debug information display
 */
function updateDebugInfo() {
  if (!healingApp || !document.getElementById('vr-debug-panel')) return;

  // Performance stats
  const perfStats = healingApp.getPerformanceStats();
  if (perfStats) {
    document.getElementById('debug-fps').textContent = perfStats.metrics.fps.current;
    document.getElementById('debug-memory').textContent =
      perfStats.hasMemoryAPI ? `${perfStats.metrics.memory.percentage}%` : 'N/A';
    document.getElementById('debug-score').textContent = perfStats.performanceScore || '--';
  }

  // Session stats
  const sessionStats = healingApp.getSessionStats();
  if (sessionStats) {
    document.getElementById('debug-status').textContent = sessionStats.isRunning ? 'Active' : 'Stopped';
    document.getElementById('debug-mode').textContent = sessionStats.currentMode;
    document.getElementById('debug-duration').textContent =
      sessionStats.duration ? `${Math.round(sessionStats.duration / 1000)}s` : '--';
    document.getElementById('debug-interactions').textContent = sessionStats.totalInteractions || 0;
  }

  // Capabilities (update once)
  const capsElement = document.getElementById('debug-caps');
  if (capsElement && capsElement.textContent === 'Loading...') {
    const caps = sessionStats.capabilities;
    if (caps) {
      capsElement.innerHTML = Object.entries(caps)
        .map(([key, value]) => `${key}: ${value ? '✅' : '❌'}`)
        .join('<br>');
    }
  }
}

/**
 * Global debug interface
 */
window.vrDebug = {
  toggleSession() {
    if (!healingApp) return;

    if (healingApp.getSessionStats().isRunning) {
      healingApp.stop();
    } else {
      healingApp.start();
    }
  },

  changeMode() {
    if (!healingApp) return;

    const modes = ['gentle', 'balanced', 'intense'];
    const currentMode = healingApp.getSessionStats().currentMode;
    const currentIndex = modes.indexOf(currentMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];

    healingApp.setMode(nextMode);
    console.log(`🎛️ Mode changed to: ${nextMode}`);
  },

  exportStats() {
    if (!healingApp) return;

    const perfStats = healingApp.getPerformanceStats();
    const sessionStats = healingApp.getSessionStats();

    const exportData = {
      timestamp: new Date().toISOString(),
      performance: perfStats,
      session: sessionStats
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `vr-healing-stats-${Date.now()}.json`;
    a.click();

    URL.revokeObjectURL(url);
    console.log('📊 Stats exported');
  },

  getApp() {
    return healingApp;
  }
};

/**
 * Utility function to check WebXR support
 * @returns {Promise<boolean>} True if WebXR is supported
 */
export async function checkWebXRSupport() {
  if ('xr' in navigator) {
    try {
      return await navigator.xr.isSessionSupported('immersive-vr');
    } catch (e) {
      return false;
    }
  }
  return false;
}

/**
 * Utility function to check device capabilities
 * @returns {Object} Device capabilities
 */
export function checkDeviceCapabilities() {
  return {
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
    isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  };
}

/**
 * Auto-initialization when loaded as module
 */
if (typeof window !== 'undefined') {
  // Make functions globally available
  window.initializeVRHealing = initializeVRHealing;
  window.quickStart = quickStart;
  window.checkWebXRSupport = checkWebXRSupport;
  window.checkDeviceCapabilities = checkDeviceCapabilities;

  // Auto-initialize if container exists
  document.addEventListener('DOMContentLoaded', async () => {
    const autoContainer = document.getElementById('vr-container');
    if (autoContainer && autoContainer.dataset.autoInit === 'true') {
      try {
        await quickStart('vr-container');
        console.log('🚀 Auto-initialized VR Healing Application');
      } catch (error) {
        console.error('❌ Auto-initialization failed:', error);
      }
    }
  });
}

// Export main application class for advanced usage
export { VRHealingApp };

// Export system components for custom implementations
export { VRScene } from './scenes/VRScene.js';
export { ParticleSystem } from './systems/ParticleSystem.js';
export { SacredGeometry } from './geometry/SacredGeometry.js';
export { SpatialAudio } from './audio/SpatialAudio.js';
export { PhysicsWorld } from './physics/PhysicsWorld.js';
export { MobileControls } from './systems/MobileControls.js';
export { PerformanceMonitor } from './utils/PerformanceMonitor.js';
export { HealingProtocol } from './systems/HealingProtocol.js';

// Export game system components
export { GameIntegration } from './game/GameIntegration.js';
export { GameCore } from './game/GameCore.js';
export { ObstacleSystem } from './game/ObstacleSystem.js';
export { GeometryPuzzles } from './game/GeometryPuzzles.js';
export { SinglePlayerModes } from './game/SinglePlayerModes.js';
export { GameInterface } from './components/GameInterface.js';