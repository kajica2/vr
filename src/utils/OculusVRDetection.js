/**
 * Oculus Quest 2 VR Detection and Compatibility Handler
 * Ensures proper WebXR detection and initialization for Oculus devices
 */

export class OculusVRDetection {
  constructor() {
    this.isOculusBrowser = this.detectOculusBrowser();
    this.vrSupported = false;
    this.sessionFeatures = [];
    this.debugInfo = {};
  }

  /**
   * Detect if running on Oculus Browser
   */
  detectOculusBrowser() {
    const ua = navigator.userAgent.toLowerCase();
    const isOculus = ua.includes('oculusbrowser') ||
                     ua.includes('quest') ||
                     ua.includes('pacific') ||
                     (ua.includes('mobile vr') && ua.includes('android'));

    if (isOculus) {
      console.log('🥽 Oculus Browser detected:', navigator.userAgent);
    }

    return isOculus;
  }

  /**
   * Enhanced WebXR availability check
   */
  async checkWebXRAvailability() {
    this.debugInfo.hasNavigatorXR = 'xr' in navigator;
    this.debugInfo.userAgent = navigator.userAgent;

    if (!('xr' in navigator)) {
      console.warn('❌ WebXR API not available in navigator');

      // Check if we're in an iframe or non-secure context
      if (window.self !== window.top) {
        console.warn('⚠️ Running in iframe - WebXR may be restricted');
        this.debugInfo.inIframe = true;
      }

      if (window.location.protocol !== 'https:') {
        console.warn('⚠️ Not running on HTTPS - WebXR requires secure context');
        this.debugInfo.isSecure = false;
      }

      return false;
    }

    // Log XR object properties for debugging
    console.log('✅ navigator.xr available');
    this.debugInfo.xrMethods = Object.getOwnPropertyNames(navigator.xr);

    return true;
  }

  /**
   * Check VR session support with proper error handling
   */
  async checkVRSupport() {
    try {
      if (!await this.checkWebXRAvailability()) {
        return false;
      }

      // Try different session modes for Oculus compatibility
      const sessionModes = ['immersive-vr'];

      for (const mode of sessionModes) {
        try {
          console.log(`🔍 Checking support for ${mode}...`);
          const supported = await navigator.xr.isSessionSupported(mode);

          if (supported) {
            console.log(`✅ ${mode} is supported`);
            this.vrSupported = true;
            this.debugInfo.supportedMode = mode;

            // Check for optional features
            await this.checkOptionalFeatures(mode);

            return true;
          } else {
            console.log(`❌ ${mode} is not supported`);
          }
        } catch (error) {
          console.warn(`⚠️ Error checking ${mode}:`, error.message);
          this.debugInfo[`${mode}Error`] = error.message;
        }
      }

      // Additional check for Oculus-specific issues
      if (this.isOculusBrowser && !this.vrSupported) {
        console.warn('⚠️ Oculus browser detected but VR not supported. Possible causes:');
        console.warn('- Browser permissions not granted');
        console.warn('- Oculus Link/Air Link interference');
        console.warn('- Browser needs restart');
        console.warn('- Check Settings > Device > Browser > WebXR');
      }

      return false;
    } catch (error) {
      console.error('❌ Error checking VR support:', error);
      this.debugInfo.generalError = error.message;
      return false;
    }
  }

  /**
   * Check optional WebXR features
   */
  async checkOptionalFeatures(mode) {
    const features = [
      'local-floor',
      'bounded-floor',
      'hand-tracking',
      'hit-test',
      'dom-overlay',
      'anchors',
      'depth-sensing',
      'light-estimation',
      'camera-access',
      'secondary-views'
    ];

    this.sessionFeatures = [];

    for (const feature of features) {
      try {
        const testSession = await navigator.xr.isSessionSupported(mode);
        if (testSession) {
          this.sessionFeatures.push(feature);
          console.log(`  ✓ Feature available: ${feature}`);
        }
      } catch (e) {
        // Feature not supported
      }
    }

    this.debugInfo.availableFeatures = this.sessionFeatures;
  }

  /**
   * Request VR session with Oculus-optimized settings
   */
  async requestVRSession(renderer) {
    try {
      // Validate renderer
      if (!renderer || !renderer.xr) {
        throw new Error('Renderer not properly initialized for XR');
      }

      if (!this.vrSupported) {
        throw new Error('VR not supported on this device');
      }

      // Make sure XR is enabled
      renderer.xr.enabled = true;

      // Required features for basic VR
      const requiredFeatures = ['local-floor'];

      // Optional features that enhance experience
      const optionalFeatures = [
        'bounded-floor',
        'hand-tracking',
        'hit-test'
      ];

      // Filter optional features based on what's available
      const availableOptional = optionalFeatures.filter(f =>
        this.sessionFeatures.includes(f)
      );

      console.log('📱 Requesting VR session with features:', {
        required: requiredFeatures,
        optional: availableOptional
      });

      const sessionInit = {
        requiredFeatures,
        optionalFeatures: availableOptional
      };

      // Request the session
      const session = await navigator.xr.requestSession('immersive-vr', sessionInit);

      console.log('✅ VR session created successfully');

      // Set up the session with the renderer
      await renderer.xr.setSession(session);

      // Log session capabilities
      console.log('Session capabilities:', {
        inputSources: session.inputSources.length,
        renderState: session.renderState,
        visibilityState: session.visibilityState
      });

      return session;
    } catch (error) {
      console.error('❌ Failed to start VR session:', error);

      // Provide helpful error messages
      if (error.name === 'NotSupportedError') {
        alert('VR is not supported on this device. Please ensure:\n' +
              '- You are using Oculus Browser\n' +
              '- WebXR is enabled in browser settings\n' +
              '- No other VR apps are running');
      } else if (error.name === 'SecurityError') {
        alert('VR access denied. Please ensure:\n' +
              '- Site is served over HTTPS\n' +
              '- Browser permissions are granted');
      } else if (error.name === 'InvalidStateError') {
        alert('VR session already active or browser state invalid.\n' +
              'Please refresh the page and try again.');
      } else {
        alert(`Failed to start VR: ${error.message}`);
      }

      throw error;
    }
  }

  /**
   * Create enhanced VR button for Oculus
   */
  createVRButton(renderer) {
    const button = document.createElement('button');
    button.id = 'vr-button';
    button.textContent = 'Enter VR';

    // Enhanced styling for better visibility on Oculus
    button.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 16px 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 30px;
      font-size: 18px;
      font-weight: bold;
      cursor: pointer;
      z-index: 10000;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
      transition: all 0.3s ease;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    button.onmouseover = () => {
      button.style.transform = 'translateX(-50%) scale(1.05)';
      button.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.6)';
    };

    button.onmouseout = () => {
      button.style.transform = 'translateX(-50%) scale(1)';
      button.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
    };

    button.onclick = async () => {
      try {
        button.disabled = true;
        button.textContent = 'Starting VR...';

        await this.requestVRSession(renderer);

        button.textContent = 'Exit VR';
        button.style.background = 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
      } catch (error) {
        console.error('❌ VR Session Error:', error);
        button.disabled = false;
        button.textContent = 'Enter VR';
        button.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

        // Show user-friendly error message
        const errorMsg = error.message || 'Failed to enter VR';
        button.title = errorMsg;

        // Temporarily show error in button
        button.textContent = 'VR Error - Try Again';
        setTimeout(() => {
          button.textContent = 'Enter VR';
          button.title = 'Click to enter VR mode';
        }, 3000);
      }
    };

    // Check VR availability and update button state
    this.updateButtonState(button);

    return button;
  }

  /**
   * Update VR button state based on availability
   */
  async updateButtonState(button) {
    const isAvailable = await this.checkVRSupport();

    if (!isAvailable) {
      button.disabled = true;
      button.style.opacity = '0.5';
      button.style.cursor = 'not-allowed';

      if (!('xr' in navigator)) {
        button.textContent = 'WebXR Not Available';
        button.title = 'WebXR API is not available in this browser';
      } else if (this.isOculusBrowser) {
        button.textContent = 'VR Not Detected';
        button.title = 'Check Oculus Browser settings and permissions';
      } else {
        button.textContent = 'VR Not Supported';
        button.title = 'This device or browser does not support VR';
      }
    } else {
      button.disabled = false;
      button.style.opacity = '1';
      button.style.cursor = 'pointer';
      button.textContent = 'Enter VR';
      button.title = 'Click to enter VR mode';
    }
  }

  /**
   * Get debug information for troubleshooting
   */
  getDebugInfo() {
    return {
      ...this.debugInfo,
      isOculusBrowser: this.isOculusBrowser,
      vrSupported: this.vrSupported,
      availableFeatures: this.sessionFeatures,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Display debug info on page
   */
  showDebugInfo() {
    const debugDiv = document.createElement('div');
    debugDiv.id = 'vr-debug-info';
    debugDiv.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      background: rgba(0, 0, 0, 0.9);
      color: #00ff00;
      padding: 15px;
      border-radius: 5px;
      font-family: monospace;
      font-size: 12px;
      max-width: 400px;
      z-index: 10001;
      max-height: 80vh;
      overflow-y: auto;
    `;

    const info = this.getDebugInfo();
    debugDiv.innerHTML = `
      <h3 style="margin: 0 0 10px 0; color: #00ff88;">VR Debug Info</h3>
      <pre style="margin: 0; white-space: pre-wrap;">${JSON.stringify(info, null, 2)}</pre>
      <button onclick="this.parentElement.remove()" style="
        margin-top: 10px;
        padding: 5px 10px;
        background: #ff4444;
        color: white;
        border: none;
        border-radius: 3px;
        cursor: pointer;
      ">Close</button>
    `;

    document.body.appendChild(debugDiv);
  }
}

// Export singleton instance
export const oculusVR = new OculusVRDetection();