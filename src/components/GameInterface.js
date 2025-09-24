/**
 * Game Interface Component
 * Provides UI controls for the VR Healing Game modes
 */
export class GameInterface {
  constructor(vrHealingApp) {
    this.app = vrHealingApp;
    this.container = null;
    this.isVisible = false;
    this.currentScore = 0;
    this.currentLevel = 1;
    this.currentActivity = null;

    this.init();
  }

  init() {
    this.createInterface();
    this.setupEventListeners();
    this.setupGameEventListeners();
    console.log('🎮 Game Interface initialized');
  }

  createInterface() {
    // Create main container
    this.container = document.createElement('div');
    this.container.id = 'vr-game-interface';
    this.container.style.cssText = `
      position: fixed;
      top: 20px;
      left: 20px;
      width: 320px;
      background: rgba(0, 0, 0, 0.9);
      color: white;
      font-family: 'Arial', sans-serif;
      border-radius: 12px;
      padding: 20px;
      z-index: 9999;
      backdrop-filter: blur(10px);
      border: 2px solid rgba(0, 255, 136, 0.3);
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
      transform: translateX(-100%);
      transition: transform 0.3s ease;
    `;

    this.container.innerHTML = `
      <div class="game-header">
        <h3 style="margin: 0 0 15px 0; color: #00ff88; display: flex; align-items: center; justify-content: between;">
          <span>🎮 Healing Game</span>
          <button id="toggle-interface" style="background: none; border: 1px solid #00ff88; color: #00ff88; padding: 4px 8px; border-radius: 4px; cursor: pointer; margin-left: auto;">−</button>
        </h3>
      </div>

      <div id="game-content">
        <!-- Status Panel -->
        <div class="status-panel" style="background: rgba(255, 255, 255, 0.05); padding: 12px; border-radius: 8px; margin-bottom: 15px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Score:</span>
            <span id="current-score" style="color: #00ff88; font-weight: bold;">0</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
            <span>Level:</span>
            <span id="current-level" style="color: #44aaff; font-weight: bold;">1</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Activity:</span>
            <span id="current-activity" style="color: #ffaa44; font-size: 12px;">Healing Mode</span>
          </div>
        </div>

        <!-- Game Mode Buttons -->
        <div class="game-modes" style="margin-bottom: 15px;">
          <h4 style="margin: 0 0 10px 0; color: #cccccc; font-size: 14px;">🎯 Game Modes</h4>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
            <button onclick="window.gameInterface.startGame('harmony')" class="mode-btn harmony-btn">🎵 Harmony</button>
            <button onclick="window.gameInterface.startGame('affirmation')" class="mode-btn affirmation-btn">✨ Affirmation</button>
            <button onclick="window.gameInterface.startGame('obstacles')" class="mode-btn obstacle-btn">⚡ Obstacles</button>
            <button onclick="window.gameInterface.startGame('puzzles')" class="mode-btn puzzle-btn">🧩 Puzzles</button>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <button onclick="window.gameInterface.startGame('meditation')" class="mode-btn meditation-btn">🧘 Meditation</button>
            <button onclick="window.gameInterface.startGame('mixed')" class="mode-btn mixed-btn">🌀 Mixed</button>
          </div>
        </div>

        <!-- Control Buttons -->
        <div class="controls" style="margin-bottom: 15px;">
          <div style="display: flex; gap: 8px; margin-bottom: 8px;">
            <button onclick="window.gameInterface.stopGame()" id="stop-game-btn" style="flex: 1; background: #ff4444; border: none; color: white; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 12px;" disabled>⏹️ Stop Game</button>
            <button onclick="window.gameInterface.startHealing()" style="flex: 1; background: #44ff44; border: none; color: white; padding: 8px; border-radius: 6px; cursor: pointer; font-size: 12px;">🌟 Healing Mode</button>
          </div>
        </div>

        <!-- Achievements -->
        <div class="achievements" style="background: rgba(255, 255, 255, 0.05); padding: 10px; border-radius: 8px;">
          <h4 style="margin: 0 0 8px 0; color: #cccccc; font-size: 12px;">🏆 Recent Achievements</h4>
          <div id="achievements-list" style="max-height: 60px; overflow-y: auto; font-size: 11px; color: #aaaaaa;">
            <div style="text-align: center; opacity: 0.6;">No achievements yet</div>
          </div>
        </div>

        <!-- Quick Help -->
        <div class="help" style="margin-top: 10px; font-size: 11px; color: #888888;">
          <strong>Controls:</strong><br>
          <span style="color: #00ff88;">Space</span> - Toggle Game Mode<br>
          <span style="color: #00ff88;">H</span> - Healing Mode<br>
          <span style="color: #00ff88;">O</span> - Obstacles<br>
          <span style="color: #00ff88;">P</span> - Puzzles
        </div>
      </div>
    `;

    // Add CSS for mode buttons
    const style = document.createElement('style');
    style.textContent = `
      .mode-btn {
        background: linear-gradient(135deg, rgba(0, 255, 136, 0.2), rgba(0, 136, 255, 0.2));
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: white;
        padding: 8px 6px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 11px;
        transition: all 0.2s ease;
      }

      .mode-btn:hover {
        background: linear-gradient(135deg, rgba(0, 255, 136, 0.4), rgba(0, 136, 255, 0.4));
        border-color: rgba(255, 255, 255, 0.4);
        transform: translateY(-1px);
      }

      .mode-btn:active {
        transform: translateY(0);
      }

      .mode-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
      }

      .harmony-btn { border-color: rgba(255, 136, 0, 0.5); }
      .affirmation-btn { border-color: rgba(255, 0, 136, 0.5); }
      .obstacle-btn { border-color: rgba(255, 68, 68, 0.5); }
      .puzzle-btn { border-color: rgba(136, 0, 255, 0.5); }
      .meditation-btn { border-color: rgba(0, 255, 255, 0.5); }
      .mixed-btn { border-color: rgba(255, 255, 0, 0.5); }

      #vr-game-interface.minimized {
        transform: translateX(-280px);
      }

      #vr-game-interface.minimized #toggle-interface {
        transform: rotate(180deg);
      }
    `;

    document.head.appendChild(style);
    document.body.appendChild(this.container);

    // Make available globally for button clicks
    window.gameInterface = this;
  }

  setupEventListeners() {
    // Toggle interface visibility
    const toggleBtn = document.getElementById('toggle-interface');
    toggleBtn.addEventListener('click', () => {
      this.container.classList.toggle('minimized');
      toggleBtn.textContent = this.container.classList.contains('minimized') ? '+' : '−';
    });

    // Update interface based on app state
    this.updateStatus();
  }

  setupGameEventListeners() {
    // Listen to VR Healing App game events
    if (typeof window !== 'undefined') {
      window.addEventListener('vrhealing-scoreUpdate', (event) => {
        this.currentScore = event.detail.totalScore;
        this.updateScore();
      });

      window.addEventListener('vrhealing-levelUp', (event) => {
        this.currentLevel = event.detail.level;
        this.updateLevel();
        this.showLevelUpAnimation();
      });

      window.addEventListener('vrhealing-achievementUnlocked', (event) => {
        this.addAchievement(event.detail.description);
      });

      window.addEventListener('vrhealing-gameActivityStarted', (event) => {
        this.currentActivity = event.detail.activity;
        this.updateActivity();
        this.updateControlButtons(true);
      });

      window.addEventListener('vrhealing-gameActivityStopped', (event) => {
        this.currentActivity = 'Healing Mode';
        this.updateActivity();
        this.updateControlButtons(false);
      });

      window.addEventListener('vrhealing-notification', (event) => {
        this.showNotification(event.detail.message, event.detail.type);
      });
    }
  }

  // Public API Methods

  startGame(mode) {
    if (!this.app) return;

    const success = this.app.startGameMode(mode);

    if (success) {
      this.currentActivity = mode;
      this.updateActivity();
      this.updateControlButtons(true);

      this.showNotification(`🎮 Started ${mode} mode!`, 'success');
    } else {
      this.showNotification(`❌ Failed to start ${mode} mode`, 'error');
    }
  }

  stopGame() {
    if (!this.app) return;

    this.app.stopGameMode();
    this.currentActivity = 'Healing Mode';
    this.updateActivity();
    this.updateControlButtons(false);

    this.showNotification('🌟 Returned to Healing Mode', 'info');
  }

  startHealing() {
    if (!this.app) return;

    this.app.setMode('balanced');
    this.currentActivity = 'Healing Mode';
    this.updateActivity();
    this.updateControlButtons(false);

    this.showNotification('🌟 Healing Mode activated', 'success');
  }

  show() {
    this.isVisible = true;
    this.container.style.transform = 'translateX(0)';
  }

  hide() {
    this.isVisible = false;
    this.container.style.transform = 'translateX(-100%)';
  }

  toggle() {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  // Update Methods

  updateStatus() {
    this.updateScore();
    this.updateLevel();
    this.updateActivity();
  }

  updateScore() {
    const scoreElement = document.getElementById('current-score');
    if (scoreElement) {
      scoreElement.textContent = this.currentScore.toLocaleString();

      // Add animation for score increase
      scoreElement.style.transform = 'scale(1.1)';
      setTimeout(() => {
        scoreElement.style.transform = 'scale(1)';
      }, 200);
    }
  }

  updateLevel() {
    const levelElement = document.getElementById('current-level');
    if (levelElement) {
      levelElement.textContent = this.currentLevel;
    }
  }

  updateActivity() {
    const activityElement = document.getElementById('current-activity');
    if (activityElement) {
      activityElement.textContent = this.currentActivity || 'Healing Mode';
    }
  }

  updateControlButtons(gameActive) {
    const stopBtn = document.getElementById('stop-game-btn');
    const modeButtons = document.querySelectorAll('.mode-btn');

    if (stopBtn) {
      stopBtn.disabled = !gameActive;
    }

    modeButtons.forEach(btn => {
      btn.disabled = gameActive;
    });
  }

  addAchievement(description) {
    const achievementsList = document.getElementById('achievements-list');
    if (!achievementsList) return;

    // Remove placeholder if it exists
    const placeholder = achievementsList.querySelector('div[style*="text-align: center"]');
    if (placeholder) {
      placeholder.remove();
    }

    // Create achievement element
    const achievement = document.createElement('div');
    achievement.style.cssText = `
      padding: 4px 8px;
      margin: 2px 0;
      background: rgba(0, 255, 136, 0.1);
      border-left: 3px solid #00ff88;
      border-radius: 4px;
      font-size: 11px;
      animation: slideIn 0.3s ease;
    `;
    achievement.textContent = `🏆 ${description}`;

    // Add to top of list
    achievementsList.insertBefore(achievement, achievementsList.firstChild);

    // Limit to 3 achievements shown
    const achievements = achievementsList.querySelectorAll('div');
    if (achievements.length > 3) {
      achievements[achievements.length - 1].remove();
    }

    // Add slide-in animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translateX(-10px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }
    `;
    document.head.appendChild(style);
  }

  showLevelUpAnimation() {
    // Create level up notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) scale(0);
      background: linear-gradient(45deg, #00ff88, #0088ff);
      color: white;
      padding: 20px 30px;
      border-radius: 15px;
      font-size: 24px;
      font-weight: bold;
      z-index: 10000;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
      animation: levelUpPop 2s ease;
    `;
    notification.textContent = `🎉 LEVEL ${this.currentLevel}! 🎉`;

    document.body.appendChild(notification);

    // Add animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes levelUpPop {
        0% { transform: translate(-50%, -50%) scale(0); }
        50% { transform: translate(-50%, -50%) scale(1.2); }
        70% { transform: translate(-50%, -50%) scale(1); }
        100% { transform: translate(-50%, -50%) scale(0); }
      }
    `;
    document.head.appendChild(style);

    // Remove after animation
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 2000);
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');

    const colors = {
      success: '#00ff88',
      error: '#ff4444',
      info: '#4488ff',
      warning: '#ffaa44'
    };

    notification.style.cssText = `
      position: fixed;
      top: 100px;
      right: 20px;
      background: ${colors[type] || colors.info};
      color: white;
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 14px;
      z-index: 10000;
      animation: slideInRight 0.3s ease, slideOutRight 0.3s ease 2.7s;
      max-width: 300px;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Add animations
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);

    // Remove after delay
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 3000);
  }

  // Periodic updates
  startPeriodicUpdates() {
    setInterval(() => {
      if (this.app) {
        const gameState = this.app.getGameState();
        if (gameState) {
          this.currentScore = gameState.score;
          this.currentLevel = gameState.level;
          this.updateStatus();
        }

        const currentActivity = this.app.getCurrentGameActivity();
        if (currentActivity !== this.currentActivity) {
          this.currentActivity = currentActivity || 'Healing Mode';
          this.updateActivity();
        }

        const isInGame = this.app.isInGameMode();
        this.updateControlButtons(isInGame);
      }
    }, 1000);
  }

  dispose() {
    if (this.container && document.body.contains(this.container)) {
      document.body.removeChild(this.container);
    }

    // Clean up global reference
    if (window.gameInterface === this) {
      delete window.gameInterface;
    }

    console.log('🎮 Game Interface disposed');
  }
}