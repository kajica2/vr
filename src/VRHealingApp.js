import { VRScene } from './scenes/VRScene.js';
import { PerformanceMonitor } from './utils/PerformanceMonitor.js';
import { HealingProtocol } from './systems/HealingProtocol.js';
import { GameIntegration } from './game/GameIntegration.js';
import { GameInterface } from './components/GameInterface.js';
import { MainMenu } from './components/MainMenu.js';

/**
 * Main VR Healing Application
 * Coordinates all systems and provides the primary interface
 * @class VRHealingApp
 */
export class VRHealingApp {
  /**
   * @param {HTMLElement} containerElement - DOM container element for the app
   */
  constructor(containerElement) {
    this.container = containerElement || document.body;
    this.isInitialized = false;
    this.isRunning = false;

    // Core systems
    this.vrScene = null;
    this.performanceMonitor = null;
    this.healingProtocol = null;
    this.gameIntegration = null;
    this.gameInterface = null;
    this.mainMenu = null;

    // Application state
    this.currentMode = 'balanced'; // gentle, balanced, intense
    this.healingSession = {
      startTime: null,
      duration: 0,
      totalInteractions: 0,
      healingPoints: 0
    };

    // Configuration
    this.config = {
      graphics: {
        quality: 'auto', // low, medium, high, auto
        targetFPS: 60,
        maxParticles: 10000
      },
      audio: {
        masterVolume: 0.7,
        spatialAudio: true,
        binauralBeats: true
      },
      interaction: {
        hapticFeedback: true,
        gestureRecognition: true,
        voiceCommands: false
      },
      healing: {
        autoMode: true,
        sessionDuration: 600, // 10 minutes default
        intensityProgression: true
      }
    };

    this.init();
  }

  async init() {
    try {
      console.log('🌟 Initializing VR Healing Application...');

      // Detect device capabilities
      await this.detectCapabilities();

      // Initialize performance monitor
      this.performanceMonitor = new PerformanceMonitor(this.config.graphics.targetFPS);

      // Initialize VR scene
      this.vrScene = new VRScene(this.container);
      await this.vrScene.init();

      // Initialize healing protocol system
      this.healingProtocol = new HealingProtocol(this.vrScene);
      await this.healingProtocol.init();

      // Initialize game integration system
      this.gameIntegration = new GameIntegration(this.vrScene, this.healingProtocol, {
        enableObstacles: true,
        enablePuzzles: true,
        enableSinglePlayer: true,
        difficultyProgression: true
      });

      // Complete physics-dependent initialization if physics is ready
      if (this.vrScene && this.vrScene.physicsWorld) {
        this.gameIntegration.completePhysicsInitialization();
      }

      // Initialize game interface
      this.gameInterface = new GameInterface(this);

      // Initialize main menu
      this.mainMenu = new MainMenu();
      this.setupMenuCallbacks();

      // Setup event listeners
      this.setupEventListeners();

      // Configure mobile-specific optimizations
      if (this.isMobile()) {
        this.applyMobileOptimizations();
      }

      this.isInitialized = true;
      console.log('✅ VR Healing Application initialized successfully');

    } catch (error) {
      console.error('❌ Failed to initialize VR Healing Application:', error);
      this.handleInitializationError(error);
    }
  }

  async detectCapabilities() {
    const capabilities = {
      webxr: false,
      webgl2: false,
      webAudio: false,
      deviceOrientation: false,
      vibration: false,
      fullscreen: false
    };

    // WebXR support
    if ('xr' in navigator) {
      try {
        capabilities.webxr = await navigator.xr.isSessionSupported('immersive-vr');
      } catch (e) {
        capabilities.webxr = false;
      }
    }

    // WebGL2 support
    const canvas = document.createElement('canvas');
    capabilities.webgl2 = !!canvas.getContext('webgl2');

    // Web Audio support
    capabilities.webAudio = !!(window.AudioContext || window.webkitAudioContext);

    // Device orientation support
    capabilities.deviceOrientation = 'DeviceOrientationEvent' in window;

    // Vibration support
    capabilities.vibration = 'vibrate' in navigator;

    // Fullscreen support
    capabilities.fullscreen = !!(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      document.mozFullScreenEnabled ||
      document.msFullscreenEnabled
    );

    this.capabilities = capabilities;
    console.log('📋 Device capabilities:', capabilities);

    // Adjust configuration based on capabilities
    this.adjustConfigForCapabilities();
  }

  adjustConfigForCapabilities() {
    // Disable features not supported by device
    if (!this.capabilities.webAudio) {
      this.config.audio.spatialAudio = false;
      this.config.audio.binauralBeats = false;
    }

    if (!this.capabilities.vibration) {
      this.config.interaction.hapticFeedback = false;
    }

    if (!this.capabilities.deviceOrientation) {
      // Disable gyroscope controls
    }

    // Auto-adjust graphics quality
    if (this.config.graphics.quality === 'auto') {
      this.config.graphics.quality = this.determineOptimalQuality();
    }
  }

  determineOptimalQuality() {
    const isMobile = this.isMobile();
    const hasWebGL2 = this.capabilities.webgl2;
    const devicePixelRatio = window.devicePixelRatio || 1;

    if (isMobile) {
      return devicePixelRatio > 2 ? 'medium' : 'low';
    }

    return hasWebGL2 ? 'high' : 'medium';
  }

  isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  setupEventListeners() {
    // Window events
    window.addEventListener('pagehide', this.onPageHide.bind(this));
    window.addEventListener('visibilitychange', this.onVisibilityChange.bind(this));

    // VR Scene events
    if (this.vrScene) {
      this.vrScene.addEventListener('healingInteraction', this.onHealingInteraction.bind(this));
      this.vrScene.addEventListener('geometryActivation', this.onGeometryActivation.bind(this));

      // Interactive element events
      if (this.vrScene.renderer) {
        const canvas = this.vrScene.renderer.domElement;

        canvas.addEventListener('click', (event) => {
          if (this.vrScene.interactiveElements) {
            this.vrScene.interactiveElements.handleClick(event, this.vrScene.camera);
          }
        });

        canvas.addEventListener('mousemove', (event) => {
          if (this.vrScene.interactiveElements) {
            this.vrScene.interactiveElements.handleMouseMove(event, this.vrScene.camera);
          }
        });

        canvas.addEventListener('touchstart', (event) => {
          if (this.vrScene.interactiveElements && event.touches.length === 1) {
            // Convert touch to mouse-like event
            const touch = event.touches[0];
            const mouseEvent = {
              clientX: touch.clientX,
              clientY: touch.clientY
            };
            this.vrScene.interactiveElements.handleClick(mouseEvent, this.vrScene.camera);
          }
        });
      }
    }

    // Performance events
    if (this.performanceMonitor) {
      this.performanceMonitor.addEventListener('performanceWarning', this.onPerformanceWarning.bind(this));
      this.performanceMonitor.addEventListener('performanceCritical', this.onPerformanceCritical.bind(this));
    }

    // Healing protocol events
    if (this.healingProtocol) {
      this.healingProtocol.addEventListener('sessionStart', this.onSessionStart.bind(this));
      this.healingProtocol.addEventListener('sessionEnd', this.onSessionEnd.bind(this));
      this.healingProtocol.addEventListener('healingEvent', this.onHealingEvent.bind(this));
    }

    // Game integration events
    if (this.gameIntegration) {
      this.gameIntegration.addEventListener('activitystarted', this.onGameActivityStarted.bind(this));
      this.gameIntegration.addEventListener('activitystopped', this.onGameActivityStopped.bind(this));
      this.gameIntegration.addEventListener('scoreupdate', this.onGameScoreUpdate.bind(this));
      this.gameIntegration.addEventListener('achievementunlocked', this.onGameAchievement.bind(this));
      this.gameIntegration.addEventListener('levelup', this.onGameLevelUp.bind(this));
      this.gameIntegration.addEventListener('notification', this.onGameNotification.bind(this));
    }
  }

  setupMenuCallbacks() {
    if (!this.mainMenu) return;

    this.mainMenu.setCallbacks({
      onStart: (settings) => {
        console.log('Starting experience with settings:', settings);

        // Apply settings
        this.currentMode = settings.mode;

        // Configure based on settings
        if (settings.audio && this.vrScene?.spatialAudio) {
          this.vrScene.spatialAudio.enable();
        }

        if (settings.particles && this.vrScene?.particleSystem) {
          this.vrScene.particleSystem.enable();
        }

        if (settings.vr && this.vrScene) {
          this.vrScene.enterVR();
        }

        // Start the experience
        if (!this.isRunning) {
          this.start();
        }

        // Hide menu and show menu button
        this.hideMenu();
      },

      onModeChange: (mode) => {
        this.setMode(mode);
      },

      onSettings: () => {
        console.log('Opening advanced settings...');
        // Future: Open advanced settings panel
      },

      onClose: () => {
        // Show menu button when menu is closed
        if (this.menuButton) {
          this.menuButton.style.display = 'block';
        }
      }
    });
  }

  showMenu() {
    if (this.mainMenu) {
      this.mainMenu.show();
      // Hide menu button when menu is shown
      if (this.menuButton) {
        this.menuButton.style.display = 'none';
      }
    }
  }

  hideMenu() {
    if (this.mainMenu) {
      this.mainMenu.hide();
      // Show menu button when menu is hidden
      if (this.menuButton) {
        this.menuButton.style.display = 'block';
      }
    }
  }

  /**
   * Create menu toggle button
   */
  createMenuButton() {
    const menuButton = document.createElement('button');
    menuButton.id = 'menu-toggle-button';
    menuButton.innerHTML = '☰ Menu';
    menuButton.style.cssText = `
      position: fixed;
      top: 20px;
      left: 20px;
      z-index: 1000;
      background: linear-gradient(45deg, #00ff88, #0088ff);
      border: none;
      color: white;
      padding: 10px 20px;
      font-size: 16px;
      border-radius: 25px;
      cursor: pointer;
      font-family: Arial, sans-serif;
      box-shadow: 0 4px 15px rgba(0, 255, 136, 0.3);
      transition: all 0.3s ease;
    `;

    menuButton.onmouseover = () => {
      menuButton.style.transform = 'scale(1.05)';
      menuButton.style.boxShadow = '0 6px 20px rgba(0, 255, 136, 0.4)';
    };

    menuButton.onmouseout = () => {
      menuButton.style.transform = 'scale(1)';
      menuButton.style.boxShadow = '0 4px 15px rgba(0, 255, 136, 0.3)';
    };

    menuButton.addEventListener('click', () => {
      this.showMenu();
    });

    document.body.appendChild(menuButton);
    this.menuButton = menuButton;
  }

  applyMobileOptimizations() {
    // Reduce particle count for mobile
    this.config.graphics.maxParticles = Math.min(this.config.graphics.maxParticles, 5000);

    // Lower target FPS for battery life
    this.config.graphics.targetFPS = 60;

    // Reduce audio quality
    this.config.audio.masterVolume *= 0.8;

    // Enable touch-specific features
    if (this.vrScene && this.vrScene.mobileControls) {
      this.vrScene.mobileControls.onHealingTap = this.onMobileHealingTap.bind(this);
    }

    console.log('📱 Mobile optimizations applied');
  }

  // Public API methods

  start() {
    if (!this.isInitialized) {
      console.warn('⚠️ Cannot start - application not initialized');
      return false;
    }

    if (this.isRunning) {
      console.warn('⚠️ Application already running');
      return false;
    }

    this.isRunning = true;
    this.healingSession.startTime = Date.now();

    // Start systems
    if (this.performanceMonitor) {
      this.performanceMonitor.start();
    }

    if (this.healingProtocol) {
      this.healingProtocol.startSession(this.currentMode);
    }

    // Start update loop
    this.startUpdateLoop();

    // Show game interface and start periodic updates
    if (this.gameInterface) {
      this.gameInterface.show();
      this.gameInterface.startPeriodicUpdates();
    }

    console.log('▶️ VR Healing Application started');
    return true;
  }

  stop() {
    if (!this.isRunning) return;

    this.isRunning = false;

    // Stop systems
    if (this.performanceMonitor) {
      this.performanceMonitor.stop();
    }

    if (this.healingProtocol) {
      this.healingProtocol.endSession();
    }

    // Calculate session stats
    if (this.healingSession.startTime) {
      this.healingSession.duration = Date.now() - this.healingSession.startTime;
    }

    console.log('⏹️ VR Healing Application stopped');
    console.log('📊 Session stats:', this.healingSession);
  }

  pause() {
    if (this.healingProtocol) {
      this.healingProtocol.pauseSession();
    }
    console.log('⏸️ VR Healing Application paused');
  }

  resume() {
    if (this.healingProtocol) {
      this.healingProtocol.resumeSession();
    }
    console.log('▶️ VR Healing Application resumed');
  }

  setMode(mode) {
    if (!['gentle', 'balanced', 'intense'].includes(mode)) {
      console.warn('⚠️ Invalid mode:', mode);
      return;
    }

    this.currentMode = mode;

    // Update all systems with new mode
    if (this.vrScene) {
      this.vrScene.setHealingMode(mode);
    }

    if (this.healingProtocol) {
      this.healingProtocol.setMode(mode);
    }

    // Switch to healing mode in game integration
    if (this.gameIntegration) {
      this.gameIntegration.startHealingMode(mode);
    }

    console.log(`🎛️ Mode changed to: ${mode}`);
  }

  /**
   * Initialize VR button after loading is complete
   */
  async initializeVRButton() {
    try {
      if (!this.vrScene) {
        console.warn('⚠️ VR Scene not available for button creation');
        return;
      }

      const vrButton = await this.vrScene.createVRButton();
      if (vrButton) {
        document.body.appendChild(vrButton);
        this.vrButton = vrButton;
        console.log('✅ VR Entry button created');

        // Add VR session event listeners
        this.setupVRSessionListeners();
      } else {
        console.log('ℹ️ VR not supported on this device');
        this.showVRUnsupportedMessage();
      }

      // Create menu button after VR button
      this.createMenuButton();
    } catch (error) {
      console.error('❌ Failed to initialize VR button:', error);
      // Still create menu button even if VR fails
      this.createMenuButton();
    }
  }

  /**
   * Setup VR session event listeners
   */
  setupVRSessionListeners() {
    if (!this.vrScene || !this.vrScene.renderer) return;

    this.vrScene.renderer.xr.addEventListener('sessionstart', () => {
      console.log('🥽 VR session started');
      this.onVRSessionStart();
    });

    this.vrScene.renderer.xr.addEventListener('sessionend', () => {
      console.log('🚪 VR session ended');
      this.onVRSessionEnd();
    });
  }

  /**
   * Handle VR session start
   */
  onVRSessionStart() {
    // Hide any UI elements that shouldn't be visible in VR
    const instructions = document.getElementById('instructions');
    if (instructions) {
      instructions.style.display = 'none';
    }

    // Start healing session if not already running
    if (!this.isRunning) {
      this.start();
    }

    console.log('🌟 VR healing experience active');
  }

  /**
   * Handle VR session end
   */
  onVRSessionEnd() {
    // Show desktop UI elements
    const instructions = document.getElementById('instructions');
    if (instructions) {
      instructions.style.display = 'block';
    }

    console.log('🖥️ Returned to desktop mode');
  }

  /**
   * Show message when VR is not supported
   */
  showVRUnsupportedMessage() {
    const vrUnsupportedDiv = document.createElement('div');
    vrUnsupportedDiv.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.3);
      color: rgba(255, 255, 255, 0.8);
      padding: 12px 24px;
      border-radius: 25px;
      font-family: Arial, sans-serif;
      font-size: 14px;
      backdrop-filter: blur(5px);
      z-index: 999;
    `;
    vrUnsupportedDiv.textContent = '🖥️ VR not supported - Enjoy desktop mode';
    document.body.appendChild(vrUnsupportedDiv);

    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (vrUnsupportedDiv.parentNode) {
        vrUnsupportedDiv.parentNode.removeChild(vrUnsupportedDiv);
      }
    }, 5000);
  }

  // Game Mode API

  startGameMode(gameMode = 'harmony', options = {}) {
    if (!this.gameIntegration) {
      console.warn('⚠️ Game integration not available');
      return false;
    }

    return this.gameIntegration.startGameMode(gameMode, options);
  }

  stopGameMode() {
    if (this.gameIntegration) {
      this.gameIntegration.stopGameMode();
    }
  }

  getAvailableGameModes() {
    if (!this.gameIntegration) return ['healing'];
    return this.gameIntegration.getAvailableGameModes();
  }

  getCurrentGameActivity() {
    if (!this.gameIntegration) return null;
    return this.gameIntegration.getCurrentActivity();
  }

  isInGameMode() {
    if (!this.gameIntegration) return false;
    return this.gameIntegration.isInGameMode();
  }

  getGameState() {
    if (!this.gameIntegration) return null;
    return this.gameIntegration.getGameState();
  }

  getGameSessionData() {
    if (!this.gameIntegration) return null;
    return this.gameIntegration.getSessionData();
  }

  setVolume(volume) {
    this.config.audio.masterVolume = Math.max(0, Math.min(1, volume));

    if (this.vrScene && this.vrScene.spatialAudio) {
      this.vrScene.spatialAudio.setMasterVolume(this.config.audio.masterVolume);
    }
  }

  setQuality(quality) {
    if (!['low', 'medium', 'high'].includes(quality)) {
      console.warn('⚠️ Invalid quality setting:', quality);
      return;
    }

    this.config.graphics.quality = quality;

    // Apply quality settings
    this.applyQualitySettings();
  }

  applyQualitySettings() {
    const quality = this.config.graphics.quality;
    let maxParticles, targetFPS;

    switch (quality) {
      case 'low':
        maxParticles = 2000;
        targetFPS = 30;
        break;
      case 'medium':
        maxParticles = 5000;
        targetFPS = 60;
        break;
      case 'high':
        maxParticles = 10000;
        targetFPS = 90;
        break;
    }

    this.config.graphics.maxParticles = maxParticles;
    this.config.graphics.targetFPS = targetFPS;

    // Update systems
    if (this.vrScene && this.vrScene.particleSystem) {
      this.vrScene.particleSystem.setMaxParticles(maxParticles);
    }

    if (this.performanceMonitor) {
      this.performanceMonitor.setTargetFPS(targetFPS);
    }
  }

  // Event handlers

  onPageHide(event) {
    // Use pagehide instead of beforeunload (modern alternative)
    if (event.persisted) {
      // Page is being cached, just pause
      this.pause();
    } else {
      // Page is being unloaded, stop completely
      this.stop();
    }
  }

  onVisibilityChange() {
    if (document.hidden) {
      this.pause();
    } else {
      this.resume();
    }
  }

  onHealingInteraction(event) {
    this.healingSession.totalInteractions++;
    this.healingSession.healingPoints += event.detail.points || 1;

    // Trigger haptic feedback if available
    if (this.config.interaction.hapticFeedback && navigator.vibrate) {
      navigator.vibrate([10]);
    }
  }

  onGeometryActivation(event) {
    console.log('🔮 Sacred geometry activated:', event.detail.type);

    // Award bonus points for geometry interaction
    this.healingSession.healingPoints += 5;
  }

  onMobileHealingTap(worldPosition) {
    // Handle mobile tap healing
    if (this.healingProtocol) {
      this.healingProtocol.createHealingEffect(worldPosition);
    }
  }

  onPerformanceWarning(event) {
    console.warn('⚠️ Performance warning:', event.detail);

    // Auto-adjust quality if enabled
    if (this.config.graphics.quality === 'high') {
      this.setQuality('medium');
    } else if (this.config.graphics.quality === 'medium') {
      this.setQuality('low');
    }
  }

  onPerformanceCritical(event) {
    console.error('🚨 Critical performance issue:', event.detail);

    // Emergency performance measures
    this.setQuality('low');

    if (this.vrScene && this.vrScene.particleSystem) {
      this.vrScene.particleSystem.setMaxParticles(1000);
    }
  }

  onSessionStart(event) {
    console.log('🌟 Healing session started');
  }

  onSessionEnd(event) {
    console.log('✅ Healing session completed');
    console.log('📊 Session results:', event.detail);
  }

  onHealingEvent(event) {
    // Handle specific healing events
    console.log('💚 Healing event:', event.detail.type);
  }

  // Game Integration Event Handlers

  onGameActivityStarted(event) {
    console.log(`🎮 Game activity started: ${event.activity}`);

    // Update session tracking
    this.healingSession.totalInteractions++;

    // You could trigger UI updates here
    this.dispatchGameEvent('gameActivityStarted', {
      activity: event.activity,
      timestamp: Date.now()
    });
  }

  onGameActivityStopped(event) {
    console.log('🎮 Game activity stopped', event.stats);

    // Update healing points from game score
    if (event.stats && event.stats.score) {
      this.healingSession.healingPoints += Math.floor(event.stats.score / 10);
    }

    this.dispatchGameEvent('gameActivityStopped', event.stats);
  }

  onGameScoreUpdate(event) {
    console.log(`🎯 Score update: +${event.points} (Total: ${event.score})`);

    // Update healing session with score
    this.healingSession.healingPoints += Math.floor(event.points / 10);
    this.healingSession.totalInteractions++;

    this.dispatchGameEvent('scoreUpdate', {
      points: event.points,
      totalScore: event.score,
      source: event.source
    });
  }

  onGameAchievement(event) {
    console.log(`🏆 Achievement unlocked: ${event.description}`);

    // Trigger haptic feedback for achievement
    if (this.config.interaction.hapticFeedback && navigator.vibrate) {
      navigator.vibrate([100, 50, 100, 50, 200]);
    }

    this.dispatchGameEvent('achievementUnlocked', {
      achievement: event.achievement,
      description: event.description
    });
  }

  onGameLevelUp(event) {
    console.log(`📈 Level up! New level: ${event.level}`);

    // Trigger celebration effects
    if (this.config.interaction.hapticFeedback && navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }

    this.dispatchGameEvent('levelUp', {
      level: event.level,
      score: event.score
    });
  }

  onGameNotification(event) {
    console.log(`📢 Game notification: ${event.message}`);

    this.dispatchGameEvent('notification', {
      message: event.message,
      type: event.type,
      duration: event.duration
    });
  }

  // Helper method to dispatch game events to external listeners
  dispatchGameEvent(type, data) {
    // You can add custom event dispatching here for UI updates
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent(`vrhealing-${type}`, {
        detail: data
      }));
    }
  }

  // Update Loop Management

  startUpdateLoop() {
    // The main update loop is handled by VRScene's render loop
    // We just need to ensure our game integration gets updates
    if (this.vrScene) {
      this.setupVRSceneUpdateHook();
    }
  }

  setupVRSceneUpdateHook() {
    // Hook into VRScene's render method to add our updates
    if (this.vrScene && typeof this.vrScene.render === 'function') {
      const originalRender = this.vrScene.render.bind(this.vrScene);

      this.vrScene.render = () => {
        // Call original render method first (this handles deltaTime internally)
        originalRender();

        // Get delta time for our updates (this will be small since originalRender just used it)
        const deltaTime = this.vrScene.clock.getDelta();

        // Update game integration with minimal deltaTime
        if (this.gameIntegration) {
          this.gameIntegration.update(Math.max(deltaTime, 1/60)); // Ensure minimum deltaTime
        }

        // Update session timer
        if (this.isRunning && this.healingSession.startTime) {
          this.healingSession.duration = Date.now() - this.healingSession.startTime;
        }

        // Dispatch position update for game systems
        if (this.gameIntegration && this.vrScene.camera) {
          // Create proper event for position update
          const positionEvent = new CustomEvent('positionupdate', {
            detail: { cameraPosition: this.vrScene.camera.position.clone() }
          });

          // Dispatch through VRScene if it has dispatchEvent capability
          if (this.vrScene.dispatchEvent) {
            this.vrScene.dispatchEvent(positionEvent);
          } else {
            // Fallback: call the method directly
            this.gameIntegration.onPositionUpdate({
              cameraPosition: this.vrScene.camera.position.clone()
            });
          }
        }
      };
    }
  }

  // Utility methods

  getSessionStats() {
    return {
      ...this.healingSession,
      isRunning: this.isRunning,
      currentMode: this.currentMode,
      capabilities: this.capabilities
    };
  }

  getPerformanceStats() {
    return this.performanceMonitor ? this.performanceMonitor.getStats() : null;
  }

  handleInitializationError(error) {
    // Create fallback interface
    const errorMessage = document.createElement('div');
    errorMessage.innerHTML = `
      <div style="text-align: center; padding: 50px; font-family: Arial;">
        <h2>🚨 VR Healing Application Error</h2>
        <p>Unable to initialize the application:</p>
        <p><strong>${error.message}</strong></p>
        <p>Please check your browser compatibility and try again.</p>
        <button onclick="location.reload()">Reload Application</button>
      </div>
    `;
    this.container.appendChild(errorMessage);
  }

  dispose() {
    this.stop();

    // Dispose all systems
    if (this.gameInterface) {
      this.gameInterface.dispose();
    }

    if (this.gameIntegration) {
      this.gameIntegration.dispose();
    }

    if (this.vrScene) {
      this.vrScene.dispose();
    }

    if (this.performanceMonitor) {
      this.performanceMonitor.dispose();
    }

    if (this.healingProtocol) {
      this.healingProtocol.dispose();
    }

    // Remove event listeners
    window.removeEventListener('pagehide', this.onPageHide.bind(this));
    window.removeEventListener('visibilitychange', this.onVisibilityChange.bind(this));

    console.log('🗑️ VR Healing Application disposed');
  }
}