import THREE, { EventDispatcher } from '../three-unified.js';

/**
 * Core Game System for 3D Spatial Healing Protocol
 * Transforms meditation experience into structured gameplay
 */
export class GameCore extends EventDispatcher {
  constructor(vrScene, healingProtocol) {
    super();

    this.vrScene = vrScene;
    this.healingProtocol = healingProtocol;
    this.isGameActive = false;
    this.currentGameMode = null;

    // Game State
    this.gameState = {
      score: 0,
      level: 1,
      lives: 3,
      powerUps: [],
      achievements: new Set(),
      streakCount: 0,
      maxStreak: 0,
      totalInteractions: 0
    };

    // Game Modes Available
    this.gameModes = {
      harmony: new HarmonyChallenge(this),
      affirmation: new AffirmationQuest(this),
      geometry: new GeometryPuzzle(this),
      meditation: new MeditationFlow(this),
      multiplayer: new CollaborativeHealing(this)
    };

    // Zone Management
    this.zones = new Map();
    this.activeZones = new Set();

    // Goal and Objective System
    this.objectives = [];
    this.currentObjective = null;

    // Timer and Duration Management
    this.gameTimer = null;
    this.sessionDuration = 0;
    this.timeRemaining = 0;

    this.init();
  }

  init() {
    this.setupZones();
    this.setupEventListeners();
    this.initializeScoring();
    console.log('🎮 Game Core initialized');
  }

  // Zone Management for Spatial Gameplay
  setupZones() {
    // Solfeggio frequency zones for goal-oriented movement
    const solfeggioFrequencies = [
      { freq: 396, position: new THREE.Vector3(-4, 0, -4), color: 0xff0000, name: 'Liberation' },
      { freq: 417, position: new THREE.Vector3(-4, 0, 0), color: 0xff8800, name: 'Change' },
      { freq: 528, position: new THREE.Vector3(-4, 0, 4), color: 0xffff00, name: 'Love' },
      { freq: 639, position: new THREE.Vector3(0, 0, 4), color: 0x00ff00, name: 'Connection' },
      { freq: 741, position: new THREE.Vector3(4, 0, 4), color: 0x0088ff, name: 'Expression' },
      { freq: 852, position: new THREE.Vector3(4, 0, 0), color: 0x4400ff, name: 'Intuition' },
      { freq: 963, position: new THREE.Vector3(4, 0, -4), color: 0x8800ff, name: 'Unity' }
    ];

    solfeggioFrequencies.forEach((zone, index) => {
      const zoneData = {
        id: `solfeggio_${zone.freq}`,
        position: zone.position,
        radius: 2.0,
        frequency: zone.freq,
        color: zone.color,
        name: zone.name,
        isActive: false,
        pointValue: 10 + (index * 5),
        mesh: this.createZoneVisualization(zone)
      };

      this.zones.set(zoneData.id, zoneData);
      this.vrScene.scene.add(zoneData.mesh);
    });
  }

  createZoneVisualization(zone) {
    const geometry = new THREE.CylinderGeometry(2, 2, 0.1, 32);
    const material = new THREE.MeshBasicMaterial({
      color: zone.color,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(zone.position);
    mesh.position.y = -1; // Place on ground level

    // Add pulsing animation
    mesh.userData = {
      originalOpacity: 0.3,
      frequency: zone.freq,
      name: zone.name
    };

    return mesh;
  }

  // Core Game Loop
  startGame(gameMode = 'harmony', options = {}) {
    if (this.isGameActive) {
      console.warn('Game already active');
      return;
    }

    this.currentGameMode = this.gameModes[gameMode];
    if (!this.currentGameMode) {
      console.error('Invalid game mode:', gameMode);
      return;
    }

    this.isGameActive = true;
    this.sessionDuration = options.duration || 300; // 5 minutes default
    this.timeRemaining = this.sessionDuration;

    // Reset game state
    this.resetGameState();

    // Start the selected game mode
    this.currentGameMode.start(options);

    // Start game timer
    this.startGameTimer();

    // Notify systems
    this.dispatchEvent({ type: 'gamestart', gameMode, options });

    console.log(`🎮 Started game mode: ${gameMode}`);
  }

  stopGame() {
    if (!this.isGameActive) return;

    this.isGameActive = false;

    // Stop current game mode
    if (this.currentGameMode) {
      this.currentGameMode.stop();
    }

    // Stop timer
    this.stopGameTimer();

    // Calculate final scores and achievements
    const finalStats = this.calculateFinalStats();

    // Notify systems
    this.dispatchEvent({ type: 'gamestop', stats: finalStats });

    console.log('🎮 Game stopped. Final stats:', finalStats);
    return finalStats;
  }

  pauseGame() {
    if (!this.isGameActive) return;

    if (this.currentGameMode && this.currentGameMode.pause) {
      this.currentGameMode.pause();
    }

    this.stopGameTimer();
    this.dispatchEvent({ type: 'gamepaused' });
  }

  resumeGame() {
    if (!this.isGameActive) return;

    if (this.currentGameMode && this.currentGameMode.resume) {
      this.currentGameMode.resume();
    }

    this.startGameTimer();
    this.dispatchEvent({ type: 'gameresumed' });
  }

  // Timer Management
  startGameTimer() {
    this.stopGameTimer(); // Clear any existing timer

    this.gameTimer = setInterval(() => {
      this.timeRemaining--;

      if (this.timeRemaining <= 0) {
        this.stopGame();
      }

      // Dispatch timer updates
      this.dispatchEvent({
        type: 'timeupdate',
        timeRemaining: this.timeRemaining,
        progress: (this.sessionDuration - this.timeRemaining) / this.sessionDuration
      });

    }, 1000);
  }

  stopGameTimer() {
    if (this.gameTimer) {
      clearInterval(this.gameTimer);
      this.gameTimer = null;
    }
  }

  // Scoring System
  initializeScoring() {
    this.scoreMultipliers = {
      zone: 1.0,      // Base zone scoring
      streak: 1.0,    // Streak bonuses
      time: 1.0,      // Time-based bonuses
      accuracy: 1.0,  // Accuracy bonuses
      cooperation: 1.0 // Multiplayer cooperation
    };
  }

  addScore(points, source = 'general', multiplier = 1.0) {
    const basePoints = points * multiplier;
    const streakBonus = this.streakCount > 5 ? Math.floor(this.streakCount / 5) * 0.1 : 0;
    const finalPoints = Math.floor(basePoints * (1 + streakBonus));

    this.gameState.score += finalPoints;
    this.gameState.totalInteractions++;

    // Update streak
    this.streakCount++;
    this.gameState.maxStreak = Math.max(this.gameState.maxStreak, this.streakCount);

    // Dispatch scoring event
    this.dispatchEvent({
      type: 'scorechange',
      points: finalPoints,
      source,
      totalScore: this.gameState.score,
      streak: this.streakCount
    });

    // Check for level progression
    this.checkLevelProgression();

    return finalPoints;
  }

  breakStreak() {
    if (this.streakCount > 0) {
      this.dispatchEvent({
        type: 'streakbroken',
        previousStreak: this.streakCount
      });
      this.streakCount = 0;
    }
  }

  checkLevelProgression() {
    const requiredScore = this.gameState.level * 1000; // 1000 points per level

    if (this.gameState.score >= requiredScore) {
      this.gameState.level++;
      this.dispatchEvent({
        type: 'levelup',
        newLevel: this.gameState.level,
        score: this.gameState.score
      });

      // Unlock new features or increase difficulty
      this.onLevelUp();
    }
  }

  onLevelUp() {
    // Increase zone point values
    this.zones.forEach(zone => {
      zone.pointValue = Math.floor(zone.pointValue * 1.2);
    });

    // Add new objectives or features based on level
    if (this.gameState.level === 2) {
      this.unlockFeature('advanced_particles');
    } else if (this.gameState.level === 3) {
      this.unlockFeature('sacred_geometry_interaction');
    } else if (this.gameState.level === 5) {
      this.unlockFeature('multiplayer_mode');
    }
  }

  unlockFeature(featureName) {
    this.gameState.achievements.add(`feature_${featureName}`);
    this.dispatchEvent({
      type: 'featureunlocked',
      feature: featureName
    });
  }

  // Position-based Gameplay
  checkPlayerPosition(cameraPosition) {
    let playerInZone = false;

    this.zones.forEach((zone, zoneId) => {
      const distance = cameraPosition.distanceTo(zone.position);
      const wasActive = zone.isActive;

      zone.isActive = distance <= zone.radius;

      if (zone.isActive && !wasActive) {
        // Player entered zone
        this.onZoneEnter(zoneId, zone);
        playerInZone = true;
      } else if (!zone.isActive && wasActive) {
        // Player left zone
        this.onZoneExit(zoneId, zone);
      } else if (zone.isActive) {
        // Player remains in zone
        this.onZoneStay(zoneId, zone);
        playerInZone = true;
      }
    });

    return playerInZone;
  }

  onZoneEnter(zoneId, zone) {
    this.activeZones.add(zoneId);

    // Award points for entering zone
    this.addScore(zone.pointValue, 'zone_entry');

    // Visual feedback
    zone.mesh.material.opacity = 0.6;

    // Audio feedback
    if (this.vrScene.spatialAudio) {
      this.vrScene.spatialAudio.playFrequency(zone.frequency, 0.3);
    }

    this.dispatchEvent({
      type: 'zoneenter',
      zoneId,
      zone,
      frequency: zone.frequency,
      name: zone.name
    });
  }

  onZoneExit(zoneId, zone) {
    this.activeZones.delete(zoneId);

    // Visual feedback
    zone.mesh.material.opacity = zone.mesh.userData.originalOpacity;

    this.dispatchEvent({
      type: 'zoneexit',
      zoneId,
      zone
    });
  }

  onZoneStay(zoneId, zone) {
    // Continuous scoring for staying in zone
    const stayBonus = Math.floor(zone.pointValue * 0.1);
    this.addScore(stayBonus, 'zone_stay', 0.1);

    this.dispatchEvent({
      type: 'zonestay',
      zoneId,
      zone,
      bonus: stayBonus
    });
  }

  // Achievement System
  checkAchievements() {
    const achievements = [];

    // Score-based achievements
    if (this.gameState.score >= 5000 && !this.gameState.achievements.has('score_5k')) {
      achievements.push('score_5k');
      this.gameState.achievements.add('score_5k');
    }

    // Streak achievements
    if (this.gameState.maxStreak >= 20 && !this.gameState.achievements.has('streak_20')) {
      achievements.push('streak_20');
      this.gameState.achievements.add('streak_20');
    }

    // Zone achievements
    if (this.activeZones.size >= 3 && !this.gameState.achievements.has('multizone')) {
      achievements.push('multizone');
      this.gameState.achievements.add('multizone');
    }

    // Notify about new achievements
    achievements.forEach(achievement => {
      this.dispatchEvent({
        type: 'achievement',
        achievement,
        description: this.getAchievementDescription(achievement)
      });
    });

    return achievements;
  }

  getAchievementDescription(achievement) {
    const descriptions = {
      'score_5k': 'Healing Master - Reached 5,000 points',
      'streak_20': 'Flow State - Maintained 20+ action streak',
      'multizone': 'Harmonious - Activated multiple zones simultaneously',
      'feature_advanced_particles': 'Particle Adept - Unlocked advanced particle effects',
      'feature_sacred_geometry_interaction': 'Geometry Sage - Unlocked sacred geometry interaction',
      'feature_multiplayer_mode': 'Community Healer - Unlocked multiplayer mode'
    };

    return descriptions[achievement] || 'Special Achievement Unlocked';
  }

  resetGameState() {
    this.gameState = {
      score: 0,
      level: 1,
      lives: 3,
      powerUps: [],
      achievements: new Set(),
      streakCount: 0,
      maxStreak: 0,
      totalInteractions: 0
    };

    // Reset zones
    this.zones.forEach(zone => {
      zone.isActive = false;
      zone.mesh.material.opacity = zone.mesh.userData.originalOpacity;
    });

    this.activeZones.clear();
  }

  calculateFinalStats() {
    const sessionTime = this.sessionDuration - this.timeRemaining;
    const scorePerMinute = sessionTime > 0 ? (this.gameState.score / (sessionTime / 60)) : 0;

    return {
      ...this.gameState,
      sessionTime,
      scorePerMinute: Math.round(scorePerMinute),
      averageStreak: this.gameState.totalInteractions > 0 ?
        (this.gameState.maxStreak / this.gameState.totalInteractions) : 0,
      zonesVisited: this.zones.size,
      achievements: Array.from(this.gameState.achievements)
    };
  }

  setupEventListeners() {
    // Listen to VR scene events
    if (this.vrScene) {
      this.vrScene.addEventListener('positionupdate', (event) => {
        if (this.isGameActive) {
          this.checkPlayerPosition(event.cameraPosition);
        }
      });
    }

    // Listen to healing protocol events
    if (this.healingProtocol) {
      this.healingProtocol.addEventListener('healinginteraction', (event) => {
        if (this.isGameActive) {
          this.addScore(20, 'healing_interaction');
        }
      });
    }
  }

  // Public API
  getGameState() {
    return { ...this.gameState };
  }

  getAvailableGameModes() {
    return Object.keys(this.gameModes);
  }

  getCurrentGameMode() {
    return this.currentGameMode ? this.currentGameMode.constructor.name : null;
  }

  isInZone(zoneId) {
    return this.activeZones.has(zoneId);
  }

  getActiveZones() {
    return Array.from(this.activeZones);
  }

  // Animation update - called from main render loop
  update(deltaTime) {
    if (!this.isGameActive) return;

    // Update zone animations
    this.zones.forEach(zone => {
      if (zone.mesh && zone.mesh.userData) {
        // Pulsing effect based on frequency
        const pulse = Math.sin(Date.now() * zone.frequency * 0.001) * 0.2 + 0.5;
        zone.mesh.material.opacity = zone.mesh.userData.originalOpacity +
          (zone.isActive ? 0.3 : 0) + pulse * 0.1;
      }
    });

    // Update current game mode
    if (this.currentGameMode && this.currentGameMode.update) {
      this.currentGameMode.update(deltaTime);
    }

    // Check achievements periodically
    if (Math.random() < 0.01) { // 1% chance per frame
      this.checkAchievements();
    }
  }

  dispose() {
    this.stopGame();

    // Clean up zone meshes
    this.zones.forEach(zone => {
      if (zone.mesh) {
        this.vrScene.scene.remove(zone.mesh);
        zone.mesh.geometry.dispose();
        zone.mesh.material.dispose();
      }
    });

    // Clean up game modes
    Object.values(this.gameModes).forEach(gameMode => {
      if (gameMode.dispose) {
        gameMode.dispose();
      }
    });

    console.log('🎮 Game Core disposed');
  }
}

// Base Game Mode Class
export class GameMode extends EventDispatcher {
  constructor(gameCore) {
    super();
    this.gameCore = gameCore;
    this.isActive = false;
    this.config = {};
  }

  start(options = {}) {
    this.isActive = true;
    this.config = { ...this.config, ...options };
    console.log(`🎮 Started ${this.constructor.name}`);
  }

  stop() {
    this.isActive = false;
    console.log(`🎮 Stopped ${this.constructor.name}`);
  }

  pause() {
    // Override in subclasses
  }

  resume() {
    // Override in subclasses
  }

  update(deltaTime) {
    // Override in subclasses
  }

  dispose() {
    this.stop();
  }
}

// Individual Game Modes
export class HarmonyChallenge extends GameMode {
  constructor(gameCore) {
    super(gameCore);
    this.config = {
      targetParticles: 100,
      timeLimit: 180, // 3 minutes
      difficultyMultiplier: 1.0
    };
  }

  start(options = {}) {
    super.start(options);

    // Setup harmony challenge specific elements
    this.createHarmonyTargets();
    this.spawnChallengeParticles();

    this.dispatchEvent({ type: 'harmonystart' });
  }

  createHarmonyTargets() {
    // Implementation for harmony targets
  }

  spawnChallengeParticles() {
    // Implementation for challenge particles
  }
}

export class AffirmationQuest extends GameMode {
  constructor(gameCore) {
    super(gameCore);
    this.affirmations = [];
    this.collectedAffirmations = new Set();
  }

  start(options = {}) {
    super.start(options);
    this.createAffirmationNodes();
  }

  createAffirmationNodes() {
    // Implementation for affirmation collection game
  }
}

export class GeometryPuzzle extends GameMode {
  constructor(gameCore) {
    super(gameCore);
    this.puzzleElements = [];
    this.targetPositions = [];
  }

  start(options = {}) {
    super.start(options);
    this.createGeometryPuzzle();
  }

  createGeometryPuzzle() {
    // Implementation for geometry puzzle
  }
}

export class MeditationFlow extends GameMode {
  constructor(gameCore) {
    super(gameCore);
    this.breathingPattern = null;
    this.meditationPhase = 'preparation';
  }

  start(options = {}) {
    super.start(options);
    this.initiateMeditationSequence();
  }

  initiateMeditationSequence() {
    // Implementation for guided meditation with scoring
  }
}

export class CollaborativeHealing extends GameMode {
  constructor(gameCore) {
    super(gameCore);
    this.connectedPlayers = new Map();
    this.sharedObjectives = [];
  }

  start(options = {}) {
    super.start(options);
    this.setupMultiplayerSession();
  }

  setupMultiplayerSession() {
    // Implementation for multiplayer healing session
  }
}