import THREE, { EventDispatcher } from '../three-unified.js';
import { GameCore } from './GameCore.js';
import { ObstacleSystem } from './ObstacleSystem.js';
import { GeometryPuzzles } from './GeometryPuzzles.js';
import { SinglePlayerModes } from './SinglePlayerModes.js';

/**
 * Game Integration System
 * Coordinates all game systems and provides unified interface
 */
export class GameIntegration extends EventDispatcher {
  constructor(vrScene, healingProtocol, options = {}) {
    super();

    this.vrScene = vrScene;
    this.healingProtocol = healingProtocol;
    this.isInitialized = false;
    this.isGameMode = false;

    // Game systems
    this.gameCore = null;
    this.obstacleSystem = null;
    this.geometryPuzzles = null;
    this.singlePlayerModes = null;

    // Game state
    this.currentActivity = null;
    this.sessionData = {
      startTime: null,
      activities: [],
      totalScore: 0,
      achievements: new Set()
    };

    // Configuration
    this.config = {
      enableObstacles: true,
      enablePuzzles: true,
      enableSinglePlayer: true,
      difficultyProgression: true,
      autoSave: true,
      ...options
    };

    this.init();
  }

  async init() {
    try {
      console.log('🎮 Initializing Game Integration...');

      // Initialize core game system
      this.gameCore = new GameCore(this.vrScene, this.healingProtocol);

      // Initialize sub-systems based on configuration
      if (this.config.enableObstacles && this.vrScene && this.vrScene.scene && this.vrScene.physicsWorld) {
        this.obstacleSystem = new ObstacleSystem(
          this.vrScene.scene,
          this.vrScene.physicsWorld,
          {
            maxObstacles: 15,
            spawnRate: 1.5,
            baseSpeed: 1.2
          }
        );
      } else if (this.config.enableObstacles) {
        console.warn('⚠️ ObstacleSystem initialization deferred - physics not ready');
      }

      if (this.config.enablePuzzles && this.vrScene && this.vrScene.scene && this.vrScene.physicsWorld) {
        this.geometryPuzzles = new GeometryPuzzles(
          this.vrScene.scene,
          this.vrScene.physicsWorld,
          {
            puzzleCount: 7,
            difficultyLevel: 1,
            timeLimit: 600
          }
        );
      } else if (this.config.enablePuzzles) {
        console.warn('⚠️ GeometryPuzzles initialization deferred - physics not ready');
      }

      if (this.config.enableSinglePlayer) {
        this.singlePlayerModes = new SinglePlayerModes(
          this.gameCore,
          this.vrScene
        );
      }

      // Setup event coordination
      this.setupEventListeners();

      // Setup interaction handlers
      this.setupInteractionHandlers();

      this.isInitialized = true;
      console.log('✅ Game Integration initialized successfully');

    } catch (error) {
      console.error('❌ Failed to initialize Game Integration:', error);
      throw error;
    }
  }

  // Call this method after physics world is ready
  completePhysicsInitialization() {
    if (!this.vrScene || !this.vrScene.physicsWorld) {
      console.warn('⚠️ Cannot complete physics initialization - physics world not available');
      return;
    }

    // Initialize obstacle system if it wasn't created
    if (this.config.enableObstacles && !this.obstacleSystem) {
      console.log('🚀 Initializing ObstacleSystem (deferred)');
      this.obstacleSystem = new ObstacleSystem(
        this.vrScene.scene,
        this.vrScene.physicsWorld,
        {
          maxObstacles: 15,
          spawnRate: 1.5,
          baseSpeed: 1.2
        }
      );

      // Setup events for obstacle system
      if (this.obstacleSystem) {
        this.obstacleSystem.addEventListener('obstaclecollision', this.onObstacleCollision.bind(this));
        this.obstacleSystem.addEventListener('obstaclespawned', this.onObstacleSpawned.bind(this));
      }
    }

    // Initialize geometry puzzles if it wasn't created
    if (this.config.enablePuzzles && !this.geometryPuzzles) {
      console.log('🧩 Initializing GeometryPuzzles (deferred)');
      this.geometryPuzzles = new GeometryPuzzles(
        this.vrScene.scene,
        this.vrScene.physicsWorld,
        {
          puzzleCount: 7,
          difficultyLevel: 1,
          timeLimit: 600
        }
      );

      // Setup events for geometry puzzles
      if (this.geometryPuzzles) {
        this.geometryPuzzles.addEventListener('puzzlecompleted', this.onPuzzleCompleted.bind(this));
        this.geometryPuzzles.addEventListener('correctplacement', this.onCorrectPlacement.bind(this));
      }
    }
  }

  setupEventListeners() {
    // Game Core events
    if (this.gameCore) {
      this.gameCore.addEventListener('gamestart', this.onGameStart.bind(this));
      this.gameCore.addEventListener('gamestop', this.onGameStop.bind(this));
      this.gameCore.addEventListener('scorechange', this.onScoreChange.bind(this));
      this.gameCore.addEventListener('achievement', this.onAchievement.bind(this));
      this.gameCore.addEventListener('levelup', this.onLevelUp.bind(this));
    }

    // Obstacle System events
    if (this.obstacleSystem) {
      this.obstacleSystem.addEventListener('obstaclecollision', this.onObstacleCollision.bind(this));
      this.obstacleSystem.addEventListener('obstaclespawned', this.onObstacleSpawned.bind(this));
    }

    // Geometry Puzzles events
    if (this.geometryPuzzles) {
      this.geometryPuzzles.addEventListener('puzzlecompleted', this.onPuzzleCompleted.bind(this));
      this.geometryPuzzles.addEventListener('correctplacement', this.onCorrectPlacement.bind(this));
    }

    // Single Player Modes events
    if (this.singlePlayerModes) {
      this.singlePlayerModes.addEventListener('modestarted', this.onModeStarted.bind(this));
      this.singlePlayerModes.addEventListener('modestopped', this.onModeStopped.bind(this));
    }

    // VR Scene events
    if (this.vrScene) {
      this.vrScene.addEventListener('positionupdate', this.onPositionUpdate.bind(this));
      this.vrScene.addEventListener('controllerinteraction', this.onControllerInteraction.bind(this));
    }
  }

  setupInteractionHandlers() {
    // Setup unified interaction system
    if (this.vrScene && this.vrScene.renderer && this.vrScene.renderer.domElement) {
      const canvas = this.vrScene.renderer.domElement;

      // Mouse/touch events
      canvas.addEventListener('pointerdown', this.handlePointerDown.bind(this));
      canvas.addEventListener('pointermove', this.handlePointerMove.bind(this));
      canvas.addEventListener('pointerup', this.handlePointerUp.bind(this));

      // Keyboard events
      window.addEventListener('keydown', this.handleKeyDown.bind(this));
    }
  }

  // Public API Methods

  startGameMode(mode = 'harmony', options = {}) {
    if (!this.isInitialized) {
      console.warn('Game Integration not initialized');
      return false;
    }

    this.isGameMode = true;
    this.sessionData.startTime = Date.now();

    // Start appropriate game system based on mode
    switch (mode) {
      case 'harmony':
      case 'affirmation':
      case 'meditation':
      case 'frequency':
      case 'breathwork':
      case 'chakra':
      case 'crystal':
        if (this.singlePlayerModes) {
          return this.singlePlayerModes.startMode(mode, options);
        }
        break;

      case 'obstacles':
        return this.startObstacleChallenge(options);

      case 'puzzles':
        return this.startGeometryPuzzles(options);

      case 'mixed':
        return this.startMixedMode(options);

      default:
        console.warn('Unknown game mode:', mode);
        return false;
    }

    return false;
  }

  stopGameMode() {
    if (!this.isGameMode) return;

    this.isGameMode = false;

    // Stop all active systems
    if (this.singlePlayerModes) {
      this.singlePlayerModes.stopCurrentMode();
    }

    if (this.obstacleSystem) {
      this.obstacleSystem.stop();
    }

    if (this.geometryPuzzles) {
      this.geometryPuzzles.stopPuzzleSession();
    }

    // Calculate session summary
    const sessionSummary = this.calculateSessionSummary();

    this.dispatchEvent({
      type: 'gamemodestop',
      summary: sessionSummary
    });

    this.currentActivity = null;
    console.log('🎮 Game mode stopped');
  }

  startObstacleChallenge(options = {}) {
    if (!this.obstacleSystem) return false;

    this.currentActivity = 'obstacles';

    // Configure obstacle system based on options
    if (options.difficulty) {
      this.obstacleSystem.setDifficulty(options.difficulty);
    }

    this.obstacleSystem.start();

    // Start core game scoring
    this.gameCore.startGame('obstacles', options);

    this.dispatchEvent({
      type: 'obstacleschallengestarted',
      options
    });

    return true;
  }

  startGeometryPuzzles(options = {}) {
    if (!this.geometryPuzzles) return false;

    this.currentActivity = 'puzzles';
    this.geometryPuzzles.startPuzzleSession();

    // Start core game scoring
    this.gameCore.startGame('geometry', options);

    this.dispatchEvent({
      type: 'geometrypuzzlesstarted',
      options
    });

    return true;
  }

  startMixedMode(options = {}) {
    // Start multiple systems for complex gameplay
    this.currentActivity = 'mixed';

    const systems = [];

    if (this.obstacleSystem && options.includeObstacles !== false) {
      this.obstacleSystem.setDifficulty(options.obstacleDifficulty || 1);
      this.obstacleSystem.start();
      systems.push('obstacles');
    }

    if (this.singlePlayerModes && options.includeHarmony !== false) {
      this.singlePlayerModes.startMode('harmony', {
        targetParticles: options.harmonyTargets || 30
      });
      systems.push('harmony');
    }

    // Start core game
    this.gameCore.startGame('mixed', options);

    this.dispatchEvent({
      type: 'mixedmodestarted',
      systems,
      options
    });

    return true;
  }

  // Healing Mode (Original VR experience)
  startHealingMode(mode = 'balanced') {
    this.isGameMode = false;

    // Stop any active game systems
    this.stopGameMode();

    // Return to original healing protocol
    if (this.healingProtocol) {
      this.healingProtocol.setMode(mode);
    }

    this.dispatchEvent({
      type: 'healingmodestarted',
      mode
    });

    console.log(`🌟 Healing mode started: ${mode}`);
  }

  // Update Loop
  update(deltaTime) {
    if (!this.isInitialized) return;

    // Update game core (always active for scoring/zones)
    if (this.gameCore) {
      this.gameCore.update(deltaTime);
    }

    // Update active systems only during game mode
    if (this.isGameMode) {
      if (this.obstacleSystem && this.obstacleSystem.isActive) {
        const playerPosition = this.vrScene.camera ? this.vrScene.camera.position : null;
        this.obstacleSystem.update(deltaTime, playerPosition);
      }

      if (this.singlePlayerModes) {
        this.singlePlayerModes.update(deltaTime);
      }
    }
  }

  // Event Handlers

  onGameStart(event) {
    this.sessionData.activities.push({
      type: 'game_start',
      mode: event.gameMode,
      timestamp: Date.now()
    });

    this.dispatchEvent({
      type: 'activitystarted',
      activity: event.gameMode
    });
  }

  onGameStop(event) {
    this.sessionData.activities.push({
      type: 'game_stop',
      stats: event.stats,
      timestamp: Date.now()
    });

    this.dispatchEvent({
      type: 'activitystopped',
      stats: event.stats
    });
  }

  onScoreChange(event) {
    this.sessionData.totalScore = event.totalScore;

    // Check for score-based features unlock
    this.checkScoreUnlocks(event.totalScore);

    this.dispatchEvent({
      type: 'scoreupdate',
      score: event.totalScore,
      points: event.points,
      source: event.source
    });
  }

  onAchievement(event) {
    this.sessionData.achievements.add(event.achievement);

    // Visual achievement notification
    this.showAchievementNotification(event.achievement, event.description);

    this.dispatchEvent({
      type: 'achievementunlocked',
      achievement: event.achievement,
      description: event.description
    });
  }

  onLevelUp(event) {
    // Automatically increase difficulty for adaptive gameplay
    if (this.config.difficultyProgression) {
      if (this.obstacleSystem) {
        this.obstacleSystem.setDifficulty(event.newLevel * 0.5 + 1);
      }
    }

    this.dispatchEvent({
      type: 'levelup',
      level: event.newLevel,
      score: event.score
    });
  }

  onObstacleCollision(event) {
    // Handle obstacle collision effects
    this.gameCore.addScore(-10, 'obstacle_penalty'); // Penalty for collision

    // Visual feedback
    this.showCollisionFeedback();

    this.dispatchEvent({
      type: 'collision',
      obstacle: event.obstacle,
      penalty: 10
    });
  }

  onObstacleSpawned(event) {
    // Optional: Provide player warning about new obstacles
    this.dispatchEvent({
      type: 'obstaclewarning',
      obstacle: event.obstacle
    });
  }

  onPuzzleCompleted(event) {
    this.gameCore.addScore(event.totalScore, 'puzzle_completion');

    this.dispatchEvent({
      type: 'puzzlesolved',
      puzzle: event.puzzle,
      score: event.totalScore
    });
  }

  onCorrectPlacement(event) {
    // Positive feedback for correct puzzle placement
    this.showSuccessFeedback();

    this.dispatchEvent({
      type: 'correctplacement',
      element: event.element,
      points: event.points
    });
  }

  onModeStarted(event) {
    this.currentActivity = event.mode;

    this.dispatchEvent({
      type: 'singlepayermodestarted',
      mode: event.mode
    });
  }

  onModeStopped(event) {
    this.dispatchEvent({
      type: 'singleplayermodestopped',
      stats: event.stats
    });
  }

  onPositionUpdate(event) {
    // Forward position updates to game core for zone checking
    if (this.gameCore && this.isGameMode) {
      this.gameCore.checkPlayerPosition(event.cameraPosition);
    }
  }

  onControllerInteraction(event) {
    // Handle VR controller interactions
    this.dispatchEvent({
      type: 'vrinteraction',
      controller: event.controller,
      interaction: event.interaction
    });
  }

  // Interaction Event Handlers

  handlePointerDown(event) {
    if (this.geometryPuzzles && this.currentActivity === 'puzzles') {
      this.geometryPuzzles.handlePointerDown(event);
    }
  }

  handlePointerMove(event) {
    if (this.geometryPuzzles && this.currentActivity === 'puzzles') {
      this.geometryPuzzles.handlePointerMove(event);
    }
  }

  handlePointerUp(event) {
    if (this.geometryPuzzles && this.currentActivity === 'puzzles') {
      this.geometryPuzzles.handlePointerUp(event);
    }
  }

  handleKeyDown(event) {
    // Keyboard shortcuts for game control
    switch (event.code) {
      case 'Space':
        if (this.isGameMode) {
          this.stopGameMode();
        } else {
          this.startGameMode('harmony');
        }
        event.preventDefault();
        break;

      case 'KeyH':
        this.startHealingMode('balanced');
        event.preventDefault();
        break;

      case 'KeyO':
        this.startGameMode('obstacles');
        event.preventDefault();
        break;

      case 'KeyP':
        this.startGameMode('puzzles');
        event.preventDefault();
        break;

      case 'KeyM':
        this.startGameMode('mixed');
        event.preventDefault();
        break;
    }
  }

  // Utility Methods

  checkScoreUnlocks(totalScore) {
    const unlocks = [
      { score: 1000, feature: 'advanced_particles' },
      { score: 2500, feature: 'crystal_resonance' },
      { score: 5000, feature: 'chakra_alignment' },
      { score: 10000, feature: 'master_mode' }
    ];

    unlocks.forEach(unlock => {
      if (totalScore >= unlock.score && !this.sessionData.achievements.has(unlock.feature)) {
        this.sessionData.achievements.add(unlock.feature);
        this.gameCore.unlockFeature(unlock.feature);
      }
    });
  }

  showAchievementNotification(achievement, description) {
    // Create floating achievement notification
    console.log(`🏆 Achievement Unlocked: ${description}`);

    this.dispatchEvent({
      type: 'notification',
      message: `🏆 ${description}`,
      type: 'achievement',
      duration: 4000
    });
  }

  showCollisionFeedback() {
    // Visual feedback for collisions
    this.dispatchEvent({
      type: 'feedback',
      type: 'collision',
      color: 0xff4444,
      intensity: 0.5
    });
  }

  showSuccessFeedback() {
    // Visual feedback for success
    this.dispatchEvent({
      type: 'feedback',
      type: 'success',
      color: 0x44ff44,
      intensity: 0.7
    });
  }

  calculateSessionSummary() {
    const sessionTime = Date.now() - this.sessionData.startTime;

    return {
      duration: sessionTime,
      totalScore: this.sessionData.totalScore,
      activities: this.sessionData.activities.length,
      achievements: Array.from(this.sessionData.achievements),
      averageScorePerMinute: sessionTime > 0 ?
        (this.sessionData.totalScore / (sessionTime / 60000)) : 0
    };
  }

  // Public Getters

  getGameState() {
    if (!this.gameCore) return null;
    return this.gameCore.getGameState();
  }

  getAvailableGameModes() {
    const modes = ['healing'];

    if (this.singlePlayerModes) {
      modes.push(...this.singlePlayerModes.getAvailableModes());
    }

    if (this.obstacleSystem) {
      modes.push('obstacles');
    }

    if (this.geometryPuzzles) {
      modes.push('puzzles');
    }

    modes.push('mixed');

    return modes;
  }

  getCurrentActivity() {
    return this.currentActivity;
  }

  isInGameMode() {
    return this.isGameMode;
  }

  getSessionData() {
    return { ...this.sessionData };
  }

  // Cleanup

  dispose() {
    this.stopGameMode();

    // Dispose all game systems
    if (this.gameCore) {
      this.gameCore.dispose();
    }

    if (this.obstacleSystem) {
      this.obstacleSystem.dispose();
    }

    if (this.geometryPuzzles) {
      this.geometryPuzzles.dispose();
    }

    if (this.singlePlayerModes) {
      this.singlePlayerModes.dispose();
    }

    // Remove event listeners
    if (this.vrScene && this.vrScene.renderer && this.vrScene.renderer.domElement) {
      const canvas = this.vrScene.renderer.domElement;
      canvas.removeEventListener('pointerdown', this.handlePointerDown.bind(this));
      canvas.removeEventListener('pointermove', this.handlePointerMove.bind(this));
      canvas.removeEventListener('pointerup', this.handlePointerUp.bind(this));
    }

    window.removeEventListener('keydown', this.handleKeyDown.bind(this));

    console.log('🎮 Game Integration disposed');
  }
}