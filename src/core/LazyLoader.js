/**
 * Lazy Loading System for VR Healing Protocol
 * Optimizes bundle loading by deferring non-critical modules
 */

export class LazyLoader {
  constructor() {
    this.loadedModules = new Map();
    this.loadingPromises = new Map();
    this.preloadQueue = [];
    this.performanceMetrics = {
      totalLoads: 0,
      cacheHits: 0,
      loadTimes: []
    };
  }

  /**
   * Dynamically import a module with caching and detailed progress reporting
   * @param {string} modulePath - Path to the module
   * @param {Object} options - Loading options
   */
  async import(modulePath, options = {}) {
    const startTime = performance.now();
    const displayName = this._getDisplayName(modulePath);

    // Notify loading manager if available
    if (window.loadingManager) {
      window.loadingManager.setCurrentFile(displayName, options.step);
    }

    console.log(`🔄 Loading: ${displayName}`);

    // Check cache first
    if (this.loadedModules.has(modulePath)) {
      this.performanceMetrics.cacheHits++;
      console.log(`⚡ Cache hit: ${displayName}`);

      // Still notify completion for UI consistency
      if (window.loadingManager && options.step) {
        window.loadingManager.updateStep(options.step, 'completed');
      }

      return this.loadedModules.get(modulePath);
    }

    // Check if already loading
    if (this.loadingPromises.has(modulePath)) {
      console.log(`⏳ Already loading: ${displayName}`);
      return this.loadingPromises.get(modulePath);
    }

    // Create loading promise
    const loadingPromise = this._loadModule(modulePath, options);
    this.loadingPromises.set(modulePath, loadingPromise);

    try {
      const module = await loadingPromise;

      // Cache the loaded module
      this.loadedModules.set(modulePath, module);
      this.loadingPromises.delete(modulePath);

      // Track performance
      const loadTime = performance.now() - startTime;
      this.performanceMetrics.totalLoads++;
      this.performanceMetrics.loadTimes.push(loadTime);

      console.log(`✅ Loaded: ${displayName} (${loadTime.toFixed(2)}ms)`);

      // Notify loading manager
      if (window.loadingManager && options.step) {
        window.loadingManager.updateStep(options.step, 'completed');
      }

      if (options.onLoad) {
        options.onLoad(module, loadTime);
      }

      return module;
    } catch (error) {
      this.loadingPromises.delete(modulePath);
      const errorMsg = `Failed to load module: ${displayName}`;
      console.error(`❌ ${errorMsg}`, error);

      // Notify loading manager of error
      if (window.loadingManager && options.step) {
        window.loadingManager.updateStep(options.step, 'error');
      }

      throw new Error(`${errorMsg}: ${error.message}`);
    }
  }

  /**
   * Get a user-friendly display name for a module path
   */
  _getDisplayName(modulePath) {
    const pathMap = {
      'three/addons/webxr/VRButton.js': 'VR Button Controls',
      'three/addons/webxr/XRControllerModelFactory.js': 'VR Controller Models',
      'cannon-es': 'Physics Engine (Cannon.js)',
      '../game/GameCore.js': 'Game Core Systems',
      '../game/GameIntegration.js': 'Game Integration Layer',
      '../game/ObstacleSystem.js': 'Obstacle System',
      '../game/GeometryPuzzles.js': 'Sacred Geometry Puzzles',
      '../game/SinglePlayerModes.js': 'Single Player Modes',
      '../audio/SpatialAudio.js': 'Spatial Audio Engine',
      '../audio/BinauralAudio.js': 'Binaural Audio Processor',
      '../audio/HealingFrequencies.js': 'Healing Frequency Generator',
      '../scenes/VRScene.js': 'VR Scene Manager',
      '../systems/HealingProtocol.js': 'Healing Protocol Core',
      '../systems/ParticleSystem.js': 'Particle System',
      '../utils/PerformanceMonitor.js': 'Performance Monitor'
    };

    return pathMap[modulePath] || modulePath.split('/').pop().replace('.js', '');
  }

  /**
   * Internal module loading with error handling
   */
  async _loadModule(modulePath, options) {
    const { timeout = 10000, retries = 2 } = options;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const loadPromise = import(/* @vite-ignore */ modulePath);

        if (timeout) {
          return await Promise.race([
            loadPromise,
            this._timeoutPromise(timeout, modulePath)
          ]);
        }

        return await loadPromise;
      } catch (error) {
        if (attempt === retries) {
          throw new Error(`Failed to load ${modulePath} after ${retries + 1} attempts: ${error.message}`);
        }

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
      }
    }
  }

  /**
   * Create timeout promise
   */
  _timeoutPromise(timeout, modulePath) {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Module loading timeout: ${modulePath} (${timeout}ms)`));
      }, timeout);
    });
  }

  /**
   * Preload modules for better UX with detailed progress tracking
   * @param {Array} modulePaths - Modules to preload
   * @param {Object} options - Preload options
   */
  async preload(modulePaths, options = {}) {
    const {
      concurrency = 3,
      timeout = 8000,
      onModuleLoaded = null,
      progressCallback = null
    } = options;

    console.log(`🔄 Preloading ${modulePaths.length} modules with concurrency ${concurrency}...`);

    let completed = 0;
    const results = [];
    const startTime = performance.now();

    // Process modules in batches for better control
    for (let i = 0; i < modulePaths.length; i += concurrency) {
      const batch = modulePaths.slice(i, i + concurrency);

      const batchPromises = batch.map(async (modulePath, index) => {
        const actualIndex = i + index;
        const displayName = this._getDisplayName(modulePath);

        try {
          console.log(`📦 [${actualIndex + 1}/${modulePaths.length}] Loading ${displayName}...`);

          const module = await this.import(modulePath, {
            timeout,
            step: this._getStepFromPath(modulePath),
            onLoad: (module, loadTime) => {
              console.log(`✅ [${actualIndex + 1}/${modulePaths.length}] Loaded ${displayName} (${loadTime.toFixed(2)}ms)`);
              if (onModuleLoaded) {
                onModuleLoaded(modulePath, module, loadTime, actualIndex + 1, modulePaths.length);
              }
            }
          });

          completed++;

          if (progressCallback) {
            progressCallback(completed, modulePaths.length, displayName);
          }

          return { success: true, module, path: modulePath };
        } catch (error) {
          console.warn(`⚠️ [${actualIndex + 1}/${modulePaths.length}] Failed to preload ${displayName}:`, error.message);
          completed++;

          if (progressCallback) {
            progressCallback(completed, modulePaths.length, displayName, error);
          }

          return { success: false, error, path: modulePath };
        }
      });

      const batchResults = await Promise.allSettled(batchPromises);
      results.push(...batchResults.map(r => r.value || { success: false, error: r.reason }));
    }

    const totalTime = performance.now() - startTime;
    const successful = results.filter(r => r.success).length;
    const failed = results.length - successful;

    console.log(`🎉 Preload complete: ${successful}/${modulePaths.length} modules loaded in ${totalTime.toFixed(2)}ms`);

    if (failed > 0) {
      console.warn(`⚠️ ${failed} modules failed to load (non-critical)`);
    }

    return {
      successful,
      failed,
      totalTime,
      results,
      successRate: (successful / modulePaths.length * 100).toFixed(1)
    };
  }

  /**
   * Get loading step name from module path for UI integration
   */
  _getStepFromPath(modulePath) {
    if (modulePath.includes('three') || modulePath.includes('webxr')) return 'three';
    if (modulePath.includes('audio')) return 'audio';
    if (modulePath.includes('cannon') || modulePath.includes('physics')) return 'physics';
    if (modulePath.includes('game') || modulePath.includes('geometry')) return 'geometry';
    if (modulePath.includes('particle')) return 'particles';
    if (modulePath.includes('vr') || modulePath.includes('scene')) return 'vr';
    return 'dependencies';
  }

  /**
   * Load WebXR modules on demand with detailed progress
   */
  async loadWebXR() {
    console.log('🥽 Loading WebXR modules...');
    const startTime = performance.now();

    try {
      const [vrButton, controllerFactory] = await Promise.all([
        this.import('three/addons/webxr/VRButton.js', {
          step: 'vr',
          timeout: 10000
        }),
        this.import('three/addons/webxr/XRControllerModelFactory.js', {
          step: 'vr',
          timeout: 10000
        })
      ]);

      const loadTime = performance.now() - startTime;
      console.log(`✅ WebXR modules loaded successfully (${loadTime.toFixed(2)}ms)`);

      return {
        VRButton: vrButton.VRButton,
        XRControllerModelFactory: controllerFactory.XRControllerModelFactory,
        loadTime
      };
    } catch (error) {
      console.error('❌ Failed to load WebXR modules:', error);
      throw new Error(`WebXR loading failed: ${error.message}`);
    }
  }

  /**
   * Load physics engine on demand with progress tracking
   */
  async loadPhysics() {
    console.log('⚽ Loading physics engine...');
    const startTime = performance.now();

    try {
      const cannon = await this.import('cannon-es', {
        step: 'physics',
        timeout: 12000, // Physics is a large module
        onLoad: (module, loadTime) => {
          console.log(`⚡ Physics engine loaded in ${loadTime.toFixed(2)}ms`);
          console.log(`📊 Physics module size: ~${(loadTime > 1000 ? 'Large' : 'Optimized')} bundle`);
        }
      });

      const totalTime = performance.now() - startTime;
      console.log(`✅ Physics system ready (${totalTime.toFixed(2)}ms total)`);

      return {
        ...cannon,
        loadTime: totalTime,
        status: 'ready'
      };
    } catch (error) {
      console.error('❌ Failed to load physics engine:', error);
      throw new Error(`Physics loading failed: ${error.message}`);
    }
  }

  /**
   * Load game systems progressively with detailed tracking
   */
  async loadGameSystems() {
    console.log('🎮 Loading game systems...');
    const startTime = performance.now();

    const gameModules = [
      { path: '../game/GameCore.js', name: 'GameCore' },
      { path: '../game/GameIntegration.js', name: 'GameIntegration' },
      { path: '../game/ObstacleSystem.js', name: 'ObstacleSystem' },
      { path: '../game/GeometryPuzzles.js', name: 'GeometryPuzzles' },
      { path: '../game/SinglePlayerModes.js', name: 'SinglePlayerModes' }
    ];

    const loadedModules = {};
    const loadTimes = {};

    try {
      // Load core systems first, then enhanced features
      console.log('📦 Loading core game systems...');

      for (const { path, name } of gameModules) {
        const moduleStartTime = performance.now();

        try {
          const module = await this.import(path, {
            step: 'geometry',
            timeout: 8000,
            onLoad: (mod, time) => {
              console.log(`✅ ${name} loaded (${time.toFixed(2)}ms)`);
            }
          });

          loadedModules[name] = module[name];
          loadTimes[name] = performance.now() - moduleStartTime;

        } catch (error) {
          console.warn(`⚠️ Failed to load ${name}:`, error.message);
          loadedModules[name] = null; // Graceful degradation
          loadTimes[name] = -1;
        }
      }

      const totalTime = performance.now() - startTime;
      const successfulLoads = Object.values(loadedModules).filter(m => m !== null).length;

      console.log(`🎉 Game systems loaded: ${successfulLoads}/${gameModules.length} (${totalTime.toFixed(2)}ms)`);

      return {
        ...loadedModules,
        loadingStats: {
          totalTime,
          successfulLoads,
          totalModules: gameModules.length,
          loadTimes,
          averageLoadTime: Object.values(loadTimes)
            .filter(t => t > 0)
            .reduce((a, b) => a + b, 0) / successfulLoads
        }
      };
    } catch (error) {
      console.error('❌ Critical error loading game systems:', error);
      throw new Error(`Game systems loading failed: ${error.message}`);
    }
  }

  /**
   * Load audio systems with progressive enhancement and detailed feedback
   */
  async loadAudioSystems() {
    console.log('🔊 Loading audio systems...');
    const startTime = performance.now();

    const audioModules = {};
    const loadResults = {};

    try {
      // Load core spatial audio first (critical)
      console.log('🎵 Loading core spatial audio engine...');
      try {
        const spatialAudio = await this.import('../audio/SpatialAudio.js', {
          step: 'audio',
          timeout: 8000,
          onLoad: (module, time) => {
            console.log(`✅ Spatial Audio Engine loaded (${time.toFixed(2)}ms)`);
          }
        });
        audioModules.SpatialAudio = spatialAudio.SpatialAudio;
        loadResults.spatialAudio = { success: true, time: performance.now() - startTime };
      } catch (error) {
        console.error('❌ Critical: Failed to load Spatial Audio:', error);
        throw error; // This is critical, don't continue without it
      }

      // Load enhanced audio features (non-critical, progressive enhancement)
      console.log('🎧 Loading enhanced audio features...');

      const enhancedFeatures = await Promise.allSettled([
        this.import('../audio/BinauralAudio.js', {
          step: 'audio',
          timeout: 6000,
          onLoad: (module, time) => {
            console.log(`✅ Binaural Audio Processor loaded (${time.toFixed(2)}ms)`);
          }
        }),
        this.import('../audio/HealingFrequencies.js', {
          step: 'audio',
          timeout: 6000,
          onLoad: (module, time) => {
            console.log(`✅ Healing Frequency Generator loaded (${time.toFixed(2)}ms)`);
          }
        })
      ]);

      // Process enhanced features with graceful degradation
      const [binauralResult, healingResult] = enhancedFeatures;

      if (binauralResult.status === 'fulfilled') {
        audioModules.BinauralAudio = binauralResult.value.BinauralAudio;
        loadResults.binauralAudio = { success: true };
        console.log('🎧 Binaural audio features available');
      } else {
        console.warn('⚠️ Binaural audio unavailable:', binauralResult.reason?.message);
        audioModules.BinauralAudio = null;
        loadResults.binauralAudio = { success: false, error: binauralResult.reason };
      }

      if (healingResult.status === 'fulfilled') {
        audioModules.HealingFrequencies = healingResult.value.HealingFrequencies;
        loadResults.healingFrequencies = { success: true };
        console.log('🌀 Healing frequency generation available');
      } else {
        console.warn('⚠️ Healing frequencies unavailable:', healingResult.reason?.message);
        audioModules.HealingFrequencies = null;
        loadResults.healingFrequencies = { success: false, error: healingResult.reason };
      }

      const totalTime = performance.now() - startTime;
      const featuresLoaded = Object.values(loadResults).filter(r => r.success).length;

      console.log(`🎉 Audio systems ready: ${featuresLoaded}/3 features (${totalTime.toFixed(2)}ms)`);

      return {
        ...audioModules,
        loadingStats: {
          totalTime,
          featuresLoaded,
          totalFeatures: 3,
          loadResults,
          audioCapabilities: {
            spatialAudio: !!audioModules.SpatialAudio,
            binauralBeats: !!audioModules.BinauralAudio,
            healingFrequencies: !!audioModules.HealingFrequencies
          }
        }
      };
    } catch (error) {
      console.error('❌ Audio system loading failed:', error);
      throw new Error(`Audio systems critical failure: ${error.message}`);
    }
  }

  /**
   * Progressive loading strategy based on device capabilities
   */
  async loadByCapabilities(capabilities) {
    const loadingStrategy = this._determineLoadingStrategy(capabilities);

    console.log(`📱 Loading strategy: ${loadingStrategy.name}`);

    // Load core modules first
    await this.preload(loadingStrategy.core);

    // Load enhanced features if supported
    if (loadingStrategy.enhanced.length > 0) {
      setTimeout(() => {
        this.preload(loadingStrategy.enhanced);
      }, 2000); // Delay enhanced features
    }

    // Load advanced features last
    if (loadingStrategy.advanced.length > 0) {
      setTimeout(() => {
        this.preload(loadingStrategy.advanced);
      }, 5000);
    }
  }

  /**
   * Determine loading strategy based on device capabilities
   */
  _determineLoadingStrategy(capabilities) {
    if (capabilities.isMobile && !capabilities.webxr) {
      // Mobile without VR - minimal loading
      return {
        name: 'mobile-minimal',
        core: [
          '../scenes/VRScene.js',
          '../systems/HealingProtocol.js',
          '../utils/PerformanceMonitor.js'
        ],
        enhanced: [
          '../audio/SpatialAudio.js',
          '../systems/ParticleSystem.js'
        ],
        advanced: []
      };
    } else if (capabilities.webxr) {
      // VR capable - full loading
      return {
        name: 'vr-full',
        core: [
          '../scenes/VRScene.js',
          '../systems/HealingProtocol.js',
          '../utils/PerformanceMonitor.js'
        ],
        enhanced: [
          '../audio/SpatialAudio.js',
          '../systems/ParticleSystem.js',
          '../game/GameIntegration.js'
        ],
        advanced: [
          '../game/GameCore.js',
          '../game/ObstacleSystem.js',
          '../audio/BinauralAudio.js'
        ]
      };
    } else {
      // Desktop - balanced loading
      return {
        name: 'desktop-balanced',
        core: [
          '../scenes/VRScene.js',
          '../systems/HealingProtocol.js',
          '../systems/ParticleSystem.js'
        ],
        enhanced: [
          '../audio/SpatialAudio.js',
          '../game/GameIntegration.js',
          '../utils/PerformanceMonitor.js'
        ],
        advanced: [
          '../game/GameCore.js',
          '../audio/BinauralAudio.js'
        ]
      };
    }
  }

  /**
   * Get performance metrics
   */
  getMetrics() {
    const avgLoadTime = this.performanceMetrics.loadTimes.length > 0
      ? this.performanceMetrics.loadTimes.reduce((a, b) => a + b, 0) / this.performanceMetrics.loadTimes.length
      : 0;

    return {
      totalLoads: this.performanceMetrics.totalLoads,
      cacheHits: this.performanceMetrics.cacheHits,
      cacheHitRate: this.performanceMetrics.totalLoads > 0
        ? (this.performanceMetrics.cacheHits / this.performanceMetrics.totalLoads * 100).toFixed(1) + '%'
        : '0%',
      averageLoadTime: avgLoadTime.toFixed(2) + 'ms',
      loadedModules: this.loadedModules.size,
      activeLoading: this.loadingPromises.size
    };
  }

  /**
   * Clear cache (for memory management)
   */
  clearCache() {
    this.loadedModules.clear();
    this.performanceMetrics = {
      totalLoads: 0,
      cacheHits: 0,
      loadTimes: []
    };
    console.log('🧹 Module cache cleared');
  }
}

// Global lazy loader instance
export const lazyLoader = new LazyLoader();

// Convenience functions for common loading patterns
export const loadWebXR = () => lazyLoader.loadWebXR();
export const loadPhysics = () => lazyLoader.loadPhysics();
export const loadGameSystems = () => lazyLoader.loadGameSystems();
export const loadAudioSystems = () => lazyLoader.loadAudioSystems();