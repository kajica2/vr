/**
 * Enhanced Loading Manager with Progress Tracking
 * Shows detailed loading progress and current files being loaded
 */

export class LoadingManager {
  constructor() {
    this.totalAssets = 0;
    this.loadedAssets = 0;
    this.currentFile = '';
    this.loadingSteps = [];
    this.isLoading = false;
    this.onProgress = null;
    this.onComplete = null;
    this.onError = null;
    this.allowSkip = true;
    this.isSkipped = false;

    // UI Elements
    this.progressBar = null;
    this.progressText = null;
    this.currentFileText = null;
    this.loadingStepsContainer = null;
    this.skipButton = null;

    this.initializeUI();
    this.checkVRCapabilities();
  }

  async checkVRCapabilities() {
    // Check WebXR support
    const capabilities = {
      webxr: false,
      immersiveVR: false,
      immersiveAR: false,
      inline: false
    };

    try {
      if ('xr' in navigator) {
        capabilities.webxr = true;

        // Check for VR support
        try {
          capabilities.immersiveVR = await navigator.xr.isSessionSupported('immersive-vr');
        } catch (e) {
          console.log('VR check failed:', e);
        }

        // Check for AR support
        try {
          capabilities.immersiveAR = await navigator.xr.isSessionSupported('immersive-ar');
        } catch (e) {
          console.log('AR check failed:', e);
        }

        // Check for inline support
        try {
          capabilities.inline = await navigator.xr.isSessionSupported('inline');
        } catch (e) {
          console.log('Inline check failed:', e);
        }
      }
    } catch (error) {
      console.log('WebXR detection error:', error);
    }

    this.updateVRStatus(capabilities);
  }

  updateVRStatus(capabilities) {
    const vrStep = document.querySelector('[data-step="vr"]');
    if (!vrStep) return;

    if (capabilities.immersiveVR) {
      vrStep.innerHTML = '🥽 VR Interface (Available)';
      vrStep.style.color = '#00ff88';
    } else if (capabilities.webxr) {
      vrStep.innerHTML = '🖥️ Fallback Mode (VR Not Available)';
      vrStep.style.color = '#ffaa00';
    } else {
      vrStep.innerHTML = '🖥️ Desktop Mode (WebXR Not Supported)';
      vrStep.style.color = '#ffaa00';
    }
  }

  initializeUI() {
    // Create enhanced loading UI
    const loadingScreen = document.getElementById('loading-screen');
    if (!loadingScreen) return;

    // Check if already enhanced
    if (loadingScreen.dataset.enhanced === 'true') {
      this.setupReferences();
      return;
    }

    // Enhanced loading content
    const enhancedContent = `
      <div class="loading-content">
        <div class="loading-title">🔮 VR Healing Protocol</div>
        <div class="loading-subtitle">Preparing your immersive healing experience...</div>

        <!-- Progress Bar -->
        <div class="progress-container">
          <div class="progress-bar">
            <div class="progress-fill" id="progress-fill"></div>
            <div class="progress-text" id="progress-text">0%</div>
          </div>
        </div>

        <!-- Skip Loading Button -->
        <div class="skip-container" style="text-align: center; margin: 15px 0;">
          <button id="skip-loading-btn" class="skip-button" style="
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.3);
            color: rgba(255, 255, 255, 0.8);
            padding: 8px 16px;
            font-size: 0.9em;
            border-radius: 20px;
            cursor: pointer;
            transition: all 0.3s ease;
            backdrop-filter: blur(5px);
          " onmouseover="this.style.background='rgba(255, 255, 255, 0.2)'; this.style.color='#fff'"
             onmouseout="this.style.background='rgba(255, 255, 255, 0.1)'; this.style.color='rgba(255, 255, 255, 0.8)'">
            ⏭️ Skip Loading
          </button>
        </div>

        <!-- Current File Loading -->
        <div class="current-file">
          <div class="current-file-label">Loading:</div>
          <div class="current-file-name" id="current-file-name">Initializing...</div>
        </div>

        <!-- Loading Steps -->
        <div class="loading-steps" id="loading-steps">
          <div class="step pending" data-step="dependencies">📦 Loading Dependencies</div>
          <div class="step pending" data-step="three">🎨 Three.js Graphics Engine</div>
          <div class="step pending" data-step="audio">🎵 Spatial Audio System</div>
          <div class="step pending" data-step="physics">⚡ Physics Engine</div>
          <div class="step pending" data-step="geometry">🔷 Sacred Geometry</div>
          <div class="step pending" data-step="particles">✨ Particle Systems</div>
          <div class="step pending" data-step="vr">🥽 VR Interface</div>
          <div class="step pending" data-step="complete">🌟 Ready to Heal</div>
        </div>

        <div class="loading-spinner"></div>

        <div class="loading-tips">
          <div id="loading-tip">💡 Tip: Use headphones for the best spatial audio experience</div>
        </div>
      </div>
    `;

    loadingScreen.innerHTML = enhancedContent;
    loadingScreen.dataset.enhanced = 'true';

    this.setupReferences();
    this.addEnhancedStyles();
    this.startTipRotation();
  }

  setupReferences() {
    // Get UI references
    this.progressBar = document.getElementById('progress-fill');
    this.progressText = document.getElementById('progress-text');
    this.currentFileText = document.getElementById('current-file-name');
    this.loadingStepsContainer = document.getElementById('loading-steps');
    this.skipButton = document.getElementById('skip-loading-btn');

    // Setup skip button event listener
    if (this.skipButton) {
      this.skipButton.addEventListener('click', () => this.skipLoading());
    }
  }

  addEnhancedStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .progress-container {
        width: 100%;
        margin: 20px 0;
      }

      .progress-bar {
        position: relative;
        width: 100%;
        height: 8px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 4px;
        overflow: hidden;
        margin-bottom: 10px;
      }

      .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #00ff88, #0088ff);
        border-radius: 4px;
        transition: width 0.3s ease;
        width: 0%;
        box-shadow: 0 0 10px rgba(0, 255, 136, 0.5);
      }

      .progress-text {
        text-align: center;
        font-size: 1.1em;
        font-weight: bold;
        color: #00ff88;
        margin-top: 5px;
      }

      .current-file {
        margin: 20px 0;
        padding: 15px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        border-left: 3px solid #00ff88;
      }

      .current-file-label {
        font-size: 0.9em;
        opacity: 0.7;
        margin-bottom: 5px;
      }

      .current-file-name {
        font-family: 'Monaco', 'Consolas', monospace;
        font-size: 0.9em;
        color: #00ff88;
        word-break: break-all;
      }

      .loading-steps {
        margin: 25px 0;
        text-align: left;
      }

      .step {
        padding: 8px 12px;
        margin: 4px 0;
        border-radius: 6px;
        font-size: 0.9em;
        transition: all 0.3s ease;
        border-left: 3px solid transparent;
      }

      .step.pending {
        background: rgba(255, 255, 255, 0.05);
        color: rgba(255, 255, 255, 0.6);
      }

      .step.loading {
        background: rgba(0, 255, 136, 0.1);
        border-left-color: #00ff88;
        color: #00ff88;
        animation: pulse 1.5s ease-in-out infinite;
      }

      .step.completed {
        background: rgba(0, 255, 136, 0.15);
        border-left-color: #00ff88;
        color: #00ff88;
      }

      .step.error {
        background: rgba(255, 0, 0, 0.1);
        border-left-color: #ff4444;
        color: #ff4444;
      }

      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }

      .loading-tips {
        margin-top: 30px;
        font-size: 0.9em;
        opacity: 0.8;
        min-height: 40px;
      }

      #loading-tip {
        transition: opacity 0.5s ease;
      }

      /* Mobile optimizations */
      @media (max-width: 768px) {
        .loading-content {
          padding: 15px;
          max-width: 90%;
        }

        .loading-title {
          font-size: 2em;
        }

        .step {
          font-size: 0.8em;
          padding: 6px 10px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  startTipRotation() {
    const tips = [
      '💡 Tip: Use headphones for the best spatial audio experience',
      '🎯 Tip: Find a quiet space for optimal healing focus',
      '📱 Tip: Works great on Quest VR browsers',
      '🌟 Tip: Allow audio permissions for healing frequencies',
      '🔮 Tip: Sacred geometry patterns adapt to your device performance',
      '🎵 Tip: Solfeggio frequencies support cellular healing',
      '🧘 Tip: Take deep breaths as the experience loads'
    ];

    let tipIndex = 0;
    const tipElement = document.getElementById('loading-tip');

    setInterval(() => {
      if (!tipElement) return;

      tipElement.style.opacity = '0';

      setTimeout(() => {
        tipIndex = (tipIndex + 1) % tips.length;
        tipElement.textContent = tips[tipIndex];
        tipElement.style.opacity = '1';
      }, 250);
    }, 4000);
  }

  startLoading(totalSteps = 8) {
    this.isLoading = true;
    this.totalAssets = totalSteps;
    this.loadedAssets = 0;
    this.updateProgress();
  }

  setCurrentFile(filename, step = null) {
    this.currentFile = filename;
    if (this.currentFileText) {
      this.currentFileText.textContent = filename;
    }

    if (step) {
      this.updateStep(step, 'loading');
    }
  }

  incrementProgress(filename = null, step = null) {
    this.loadedAssets++;

    if (filename) {
      this.setCurrentFile(filename);
    }

    if (step) {
      this.updateStep(step, 'completed');
    }

    this.updateProgress();

    if (this.loadedAssets >= this.totalAssets) {
      setTimeout(() => this.completeLoading(), 500);
    }
  }

  updateStep(stepName, status) {
    const stepElement = this.loadingStepsContainer?.querySelector(`[data-step="${stepName}"]`);
    if (stepElement) {
      stepElement.className = `step ${status}`;
    }
  }

  updateProgress() {
    const percentage = Math.round((this.loadedAssets / this.totalAssets) * 100);

    if (this.progressBar) {
      this.progressBar.style.width = `${percentage}%`;
    }

    if (this.progressText) {
      this.progressText.textContent = `${percentage}%`;
    }

    if (this.onProgress) {
      this.onProgress(percentage, this.loadedAssets, this.totalAssets);
    }
  }

  skipLoading() {
    if (!this.allowSkip || !this.isLoading) return;

    console.log('⏭️ Loading skipped by user');
    this.isSkipped = true;

    // Set progress to 100%
    this.loadedAssets = this.totalAssets;

    // Update UI to show skipped state
    if (this.progressBar) {
      this.progressBar.style.width = '100%';
      this.progressBar.style.background = 'linear-gradient(90deg, #ff8800, #ffaa00)';
    }

    if (this.progressText) {
      this.progressText.textContent = '⏭️ Skipping...';
    }

    // Mark all steps as completed rapidly
    const steps = this.loadingStepsContainer?.querySelectorAll('.step');
    if (steps) {
      steps.forEach((step, index) => {
        setTimeout(() => {
          step.className = 'step completed';
        }, index * 50); // Rapid animation
      });
    }

    // Complete loading after brief animation
    setTimeout(() => this.completeLoading(), 500);
  }

  completeLoading() {
    this.isLoading = false;
    this.setCurrentFile(this.isSkipped ? '⏭️ Loading skipped - Ready!' : '🌟 Healing experience ready!');

    if (this.progressText) {
      this.progressText.textContent = this.isSkipped ? '⏭️ Skipped' : '✅ Complete';
    }

    // Hide skip button
    if (this.skipButton) {
      this.skipButton.style.display = 'none';
    }

    // Mark all steps as completed
    const steps = this.loadingStepsContainer?.querySelectorAll('.step');
    steps?.forEach(step => {
      step.className = 'step completed';
    });

    if (this.onComplete) {
      this.onComplete();
    }

    // Hide loading screen after a brief moment
    setTimeout(() => this.hideLoadingScreen(), 1000);
  }

  hideLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.add('hidden');
      setTimeout(() => {
        loadingScreen.style.display = 'none';
      }, 500);
    }
  }

  showError(message, step = null) {
    this.setCurrentFile(`❌ Error: ${message}`);

    if (step) {
      this.updateStep(step, 'error');
    }

    if (this.onError) {
      this.onError(message);
    }
  }

  // Static method to create and integrate with existing app
  static integrate(app) {
    const manager = new LoadingManager();

    // Override existing loading methods if they exist
    if (app.showLoading) {
      const originalShowLoading = app.showLoading.bind(app);
      app.showLoading = () => {
        originalShowLoading();
        manager.startLoading();
      };
    }

    return manager;
  }
}

// Export for global use
window.LoadingManager = LoadingManager;