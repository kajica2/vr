/**
 * Loading Integration - Connects LoadingManager with LazyLoader
 * Provides comprehensive loading experience with real-time progress
 */

import { LoadingManager } from './LoadingManager.js';
import { lazyLoader } from './LazyLoader.js';

export class LoadingIntegration {
  constructor() {
    this.loadingManager = new LoadingManager();
    this.lazyLoader = lazyLoader;
    this.systemStatus = {
      dependencies: 'pending',
      three: 'pending',
      audio: 'pending',
      physics: 'pending',
      geometry: 'pending',
      particles: 'pending',
      vr: 'pending',
      complete: 'pending'
    };

    this.loadingPhases = [
      { key: 'dependencies', name: 'Core Dependencies', weight: 1 },
      { key: 'three', name: 'Three.js Graphics Engine', weight: 2 },
      { key: 'audio', name: 'Spatial Audio System', weight: 2 },
      { key: 'physics', name: 'Physics Engine', weight: 3 },
      { key: 'geometry', name: 'Sacred Geometry', weight: 2 },
      { key: 'particles', name: 'Particle Systems', weight: 1 },
      { key: 'vr', name: 'VR Interface', weight: 2 },
      { key: 'complete', name: 'Ready to Heal', weight: 1 }
    ];

    this.loadingMetrics = {
      startTime: null,
      phaseTimings: {},
      totalModules: 0,
      loadedModules: 0,
      failedModules: 0,
      cacheHits: 0
    };

    // Make loading manager globally available for LazyLoader
    window.loadingManager = this.loadingManager;

    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for loading progress events
    this.loadingManager.onProgress = (percentage, loaded, total) => {
      this.updateMetrics(loaded, total);
    };

    this.loadingManager.onComplete = () => {
      this.handleLoadingComplete();
    };

    this.loadingManager.onError = (error) => {
      this.handleLoadingError(error);
    };

    // Setup skip detection
    this.setupSkipDetection();
  }

  setupSkipDetection() {
    // Add skip capability to the loading manager
    this.isSkipped = false;

    // Override skipLoading to add integration awareness
    const originalSkipLoading = this.loadingManager.skipLoading?.bind(this.loadingManager);
    if (originalSkipLoading) {
      this.loadingManager.skipLoading = () => {
        this.isSkipped = true;
        console.log('⏭️ LoadingIntegration: Skip detected, fast-tracking...');
        originalSkipLoading();
      };
    }
  }

  /**
   * Start the comprehensive loading process
   */
  async startLoading(options = {}) {
    const {
      enablePhysics = true,
      enableVR = true,
      enableGameSystems = false,
      verbose = true
    } = options;

    console.log('🚀 Starting VR Healing Protocol loading sequence...');
    this.loadingMetrics.startTime = performance.now();

    try {
      // Start the loading manager UI
      this.loadingManager.startLoading(this.loadingPhases.length);

      // Phase 1: Core Dependencies
      await this.loadPhase('dependencies', 'Loading core dependencies...', async () => {
        // Load basic utilities and buffer management
        await this.lazyLoader.import('../buffer-pool.js', { step: 'dependencies' });
        await this.lazyLoader.import('../utils/PerformanceMonitor.js', { step: 'dependencies' });
      });

      // Phase 2: Three.js and Graphics
      await this.loadPhase('three', 'Loading Three.js graphics engine...', async () => {
        // Three.js is typically already available, but we can load additional modules
        await this.lazyLoader.import('../scenes/VRScene.js', { step: 'three' });
        if (enableVR) {
          await this.lazyLoader.loadWebXR();
        }
      });

      // Phase 3: Audio Systems
      await this.loadPhase('audio', 'Loading spatial audio systems...', async () => {
        const audioResult = await this.lazyLoader.loadAudioSystems();
        this.reportAudioCapabilities(audioResult);
      });

      // Phase 4: Physics (Optional)
      if (enablePhysics) {
        await this.loadPhase('physics', 'Loading physics engine...', async () => {
          await this.lazyLoader.loadPhysics();
        });
      } else {
        this.skipPhase('physics', 'Physics disabled');
      }

      // Phase 5: Sacred Geometry and Game Systems
      if (enableGameSystems) {
        await this.loadPhase('geometry', 'Loading sacred geometry systems...', async () => {
          const gameResult = await this.lazyLoader.loadGameSystems();
          this.reportGameCapabilities(gameResult);
        });
      } else {
        this.skipPhase('geometry', 'Game systems disabled');
      }

      // Phase 6: Particle Systems
      await this.loadPhase('particles', 'Loading particle systems...', async () => {
        await this.lazyLoader.import('../systems/ParticleSystem.js', { step: 'particles' });
      });

      // Phase 7: VR Interface
      if (enableVR) {
        await this.loadPhase('vr', 'Finalizing VR interface...', async () => {
          await this.lazyLoader.import('../systems/HealingProtocol.js', { step: 'vr' });
        });
      } else {
        this.skipPhase('vr', 'VR interface using fallback mode');
      }

      // Phase 8: Complete
      await this.loadPhase('complete', 'Finalizing healing experience...', async () => {
        await this.finalizeLoading();
      });

      console.log('🎉 VR Healing Protocol loaded successfully!');
      return this.generateLoadingReport();

    } catch (error) {
      console.error('❌ Loading failed:', error);
      this.loadingManager.showError(error.message);
      throw error;
    }
  }

  /**
   * Load a specific phase with progress tracking
   */
  async loadPhase(phaseKey, description, loadFunction) {
    const phaseStartTime = performance.now();

    console.log(`📦 ${description}`);
    this.loadingManager.setCurrentFile(description, phaseKey);
    this.systemStatus[phaseKey] = 'loading';

    try {
      await loadFunction();

      const phaseTime = performance.now() - phaseStartTime;
      this.loadingMetrics.phaseTimings[phaseKey] = phaseTime;
      this.systemStatus[phaseKey] = 'completed';

      console.log(`✅ ${description} (${phaseTime.toFixed(2)}ms)`);
      this.loadingManager.incrementProgress(description, phaseKey);

    } catch (error) {
      this.systemStatus[phaseKey] = 'error';
      this.loadingMetrics.failedModules++;
      console.error(`❌ Failed: ${description}`, error);

      // Mark as error but don't fail entire loading unless critical
      this.loadingManager.updateStep(phaseKey, 'error');

      if (this.isCriticalPhase(phaseKey)) {
        throw error;
      } else {
        console.warn(`⚠️ Non-critical phase failed, continuing...`);
        this.loadingManager.incrementProgress(`${description} (fallback)`);
      }
    }
  }

  /**
   * Skip a phase with explanation
   */
  skipPhase(phaseKey, reason) {
    console.log(`⏭️ Skipping ${phaseKey}: ${reason}`);
    this.systemStatus[phaseKey] = 'skipped';
    this.loadingManager.updateStep(phaseKey, 'completed');
    this.loadingManager.incrementProgress(`${reason}`);
  }

  /**
   * Check if a phase is critical for basic functionality
   */
  isCriticalPhase(phaseKey) {
    const criticalPhases = ['dependencies', 'three', 'audio'];
    return criticalPhases.includes(phaseKey);
  }

  /**
   * Report audio system capabilities
   */
  reportAudioCapabilities(audioResult) {
    if (audioResult.loadingStats) {
      const { audioCapabilities } = audioResult.loadingStats;
      console.log('🎵 Audio capabilities:', audioCapabilities);

      if (audioCapabilities.spatialAudio) console.log('  ✅ Spatial Audio: Available');
      if (audioCapabilities.binauralBeats) console.log('  ✅ Binaural Beats: Available');
      if (audioCapabilities.healingFrequencies) console.log('  ✅ Healing Frequencies: Available');
    }
  }

  /**
   * Report game system capabilities
   */
  reportGameCapabilities(gameResult) {
    if (gameResult.loadingStats) {
      const { successfulLoads, totalModules } = gameResult.loadingStats;
      console.log(`🎮 Game systems: ${successfulLoads}/${totalModules} modules loaded`);
    }
  }

  /**
   * Finalize the loading process
   */
  async finalizeLoading() {
    // Run final initialization
    const finalStartTime = performance.now();

    // Initialize systems that require all components
    console.log('🔧 Initializing integrated systems...');

    // Get performance metrics from lazy loader
    const lazyLoaderMetrics = this.lazyLoader.getMetrics();
    this.loadingMetrics.cacheHits = lazyLoaderMetrics.cacheHits;
    this.loadingMetrics.totalModules = lazyLoaderMetrics.totalLoads;

    // Verify critical systems
    console.log('🔍 Verifying critical systems...');
    await this.verifySystemIntegrity();

    const finalTime = performance.now() - finalStartTime;
    console.log(`✅ System initialization complete (${finalTime.toFixed(2)}ms)`);
  }

  /**
   * Verify that all critical systems are working
   */
  async verifySystemIntegrity() {
    const checks = [
      { name: 'Audio Context', check: () => window.AudioContext || window.webkitAudioContext },
      { name: 'WebGL Support', check: () => !!document.createElement('canvas').getContext('webgl') },
      { name: 'Performance API', check: () => !!window.performance },
      { name: 'Module Cache', check: () => this.lazyLoader.loadedModules.size > 0 }
    ];

    for (const { name, check } of checks) {
      try {
        const result = check();
        if (result) {
          console.log(`  ✅ ${name}: OK`);
        } else {
          console.warn(`  ⚠️ ${name}: Not available`);
        }
      } catch (error) {
        console.error(`  ❌ ${name}: Failed -`, error.message);
      }
    }
  }

  /**
   * Update loading metrics
   */
  updateMetrics(loaded, total) {
    this.loadingMetrics.loadedModules = loaded;
    this.loadingMetrics.totalModules = Math.max(this.loadingMetrics.totalModules, total);
  }

  /**
   * Handle loading completion
   */
  handleLoadingComplete() {
    const totalTime = performance.now() - this.loadingMetrics.startTime;
    console.log(`🎉 Loading completed in ${totalTime.toFixed(2)}ms`);
  }

  /**
   * Handle loading errors
   */
  handleLoadingError(error) {
    console.error('❌ Loading error:', error);
    this.loadingMetrics.failedModules++;
  }

  /**
   * Generate comprehensive loading report
   */
  generateLoadingReport() {
    const totalTime = performance.now() - this.loadingMetrics.startTime;
    const lazyLoaderMetrics = this.lazyLoader.getMetrics();

    return {
      summary: {
        success: true,
        totalTime: totalTime.toFixed(2) + 'ms',
        phases: Object.keys(this.systemStatus).length,
        completedPhases: Object.values(this.systemStatus).filter(s => s === 'completed').length,
        errorPhases: Object.values(this.systemStatus).filter(s => s === 'error').length,
        skippedPhases: Object.values(this.systemStatus).filter(s => s === 'skipped').length
      },
      modules: {
        total: lazyLoaderMetrics.totalLoads,
        cacheHits: lazyLoaderMetrics.cacheHits,
        cacheHitRate: lazyLoaderMetrics.cacheHitRate,
        averageLoadTime: lazyLoaderMetrics.averageLoadTime,
        loadedModules: lazyLoaderMetrics.loadedModules
      },
      phases: this.loadingMetrics.phaseTimings,
      systemStatus: this.systemStatus,
      performance: {
        totalTime,
        fastestPhase: this.getFastestPhase(),
        slowestPhase: this.getSlowestPhase()
      }
    };
  }

  getFastestPhase() {
    const timings = this.loadingMetrics.phaseTimings;
    const fastest = Object.entries(timings).reduce((min, [phase, time]) =>
      time < min.time ? { phase, time } : min,
      { phase: null, time: Infinity }
    );
    return fastest.phase ? `${fastest.phase} (${fastest.time.toFixed(2)}ms)` : 'None';
  }

  getSlowestPhase() {
    const timings = this.loadingMetrics.phaseTimings;
    const slowest = Object.entries(timings).reduce((max, [phase, time]) =>
      time > max.time ? { phase, time } : max,
      { phase: null, time: 0 }
    );
    return slowest.phase ? `${slowest.phase} (${slowest.time.toFixed(2)}ms)` : 'None';
  }

  /**
   * Quick start method for immediate loading
   */
  static async quickStart(options = {}) {
    const integration = new LoadingIntegration();
    return await integration.startLoading(options);
  }

  /**
   * Get current loading status
   */
  getStatus() {
    return {
      systemStatus: this.systemStatus,
      isLoading: this.loadingManager.isLoading,
      metrics: this.loadingMetrics,
      progress: this.loadingManager.loadedAssets / this.loadingManager.totalAssets * 100
    };
  }
}

// Export for global use
export const loadingIntegration = new LoadingIntegration();

// Make available globally for easy access
window.loadingIntegration = loadingIntegration;

console.log('🔗 Loading Integration system ready');