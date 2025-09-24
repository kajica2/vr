/**
 * VRHealingApp Unit Tests
 * Tests for the main application class and core functionality
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { VRHealingApp } from '../../src/VRHealingApp.js';
import { VRTestUtils } from '../setup/test-setup.js';

describe('VRHealingApp', () => {
  let app;
  let container;

  beforeEach(() => {
    // Create mock container
    container = document.createElement('div');
    container.style.width = '800px';
    container.style.height = '600px';

    // Initialize app
    app = new VRHealingApp(container);
  });

  afterEach(() => {
    if (app && app.isRunning) {
      app.stop();
    }
    vi.clearAllMocks();
  });

  describe('Constructor', () => {
    it('should initialize with default configuration', () => {
      expect(app.container).toBe(container);
      expect(app.isInitialized).toBe(false);
      expect(app.isRunning).toBe(false);
      expect(app.currentMode).toBe('balanced');
    });

    it('should use document.body as default container', () => {
      const appNoContainer = new VRHealingApp();
      expect(appNoContainer.container).toBe(document.body);
    });

    it('should initialize with correct default config', () => {
      expect(app.config.graphics.quality).toBe('auto');
      expect(app.config.graphics.targetFPS).toBe(60);
      expect(app.config.audio.masterVolume).toBe(0.7);
      expect(app.config.audio.spatialAudio).toBe(true);
    });
  });

  describe('Initialization', () => {
    it('should initialize all core systems', async () => {
      await app.initialize();

      expect(app.isInitialized).toBe(true);
      expect(app.vrScene).toBeDefined();
      expect(app.performanceMonitor).toBeDefined();
      expect(app.healingProtocol).toBeDefined();
    });

    it('should handle initialization errors gracefully', async () => {
      // Mock a system that fails to initialize
      const originalConsoleError = console.error;
      console.error = vi.fn();

      // Force an error by removing the container
      app.container = null;

      await expect(app.initialize()).rejects.toThrow();
      expect(app.isInitialized).toBe(false);

      console.error = originalConsoleError;
    });

    it('should not reinitialize if already initialized', async () => {
      await app.initialize();
      const firstVrScene = app.vrScene;

      await app.initialize();
      expect(app.vrScene).toBe(firstVrScene);
    });
  });

  describe('Mode Management', () => {
    beforeEach(async () => {
      await app.initialize();
    });

    it('should switch between healing modes', () => {
      app.setMode('gentle');
      expect(app.currentMode).toBe('gentle');

      app.setMode('intense');
      expect(app.currentMode).toBe('intense');
    });

    it('should reject invalid modes', () => {
      expect(() => app.setMode('invalid')).toThrow();
      expect(app.currentMode).toBe('balanced');
    });

    it('should update healing protocol when mode changes', () => {
      const updateSpy = vi.spyOn(app.healingProtocol, 'updateMode');
      app.setMode('gentle');
      expect(updateSpy).toHaveBeenCalledWith('gentle');
    });
  });

  describe('Session Management', () => {
    beforeEach(async () => {
      await app.initialize();
    });

    it('should start healing session correctly', async () => {
      await app.startSession();

      expect(app.isRunning).toBe(true);
      expect(app.healingSession.startTime).toBeDefined();
      expect(app.healingSession.duration).toBe(0);
    });

    it('should stop healing session correctly', async () => {
      await app.startSession();
      await app.stopSession();

      expect(app.isRunning).toBe(false);
      expect(app.healingSession.duration).toBeGreaterThan(0);
    });

    it('should track session metrics', async () => {
      await app.startSession();

      // Simulate some interactions
      app.recordInteraction('geometry_touch');
      app.recordInteraction('frequency_adjustment');
      app.addHealingPoints(10);

      expect(app.healingSession.totalInteractions).toBe(2);
      expect(app.healingSession.healingPoints).toBe(10);

      await app.stopSession();
    });
  });

  describe('WebXR Integration', () => {
    beforeEach(async () => {
      await app.initialize();
    });

    it('should detect VR capability', async () => {
      const isVRSupported = await app.checkVRSupport();
      expect(isVRSupported).toBe(true);
    });

    it('should enter VR mode', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      navigator.xr.requestSession.mockResolvedValueOnce(mockSession);

      await app.enterVR();
      expect(app.vrScene.isVRMode).toBe(true);
    });

    it('should exit VR mode', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      navigator.xr.requestSession.mockResolvedValueOnce(mockSession);

      await app.enterVR();
      await app.exitVR();

      expect(app.vrScene.isVRMode).toBe(false);
    });

    it('should handle VR session end gracefully', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      navigator.xr.requestSession.mockResolvedValueOnce(mockSession);

      await app.enterVR();

      // Simulate session end
      const endCallback = mockSession.addEventListener.mock.calls
        .find(call => call[0] === 'end')[1];
      endCallback();

      expect(app.vrScene.isVRMode).toBe(false);
    });
  });

  describe('Performance Monitoring', () => {
    beforeEach(async () => {
      await app.initialize();
      await app.startSession();
    });

    afterEach(async () => {
      if (app.isRunning) {
        await app.stopSession();
      }
    });

    it('should monitor frame rate', () => {
      const perfData = app.getPerformanceMetrics();
      expect(perfData).toHaveProperty('fps');
      expect(perfData).toHaveProperty('frameTime');
      expect(perfData).toHaveProperty('renderTime');
    });

    it('should detect performance issues', () => {
      // Mock low FPS
      app.performanceMonitor.currentFPS = 25;

      const hasIssues = app.hasPerformanceIssues();
      expect(hasIssues).toBe(true);
    });

    it('should auto-adjust quality settings', () => {
      app.performanceMonitor.currentFPS = 25;
      app.optimizePerformance();

      expect(app.config.graphics.quality).toBe('low');
    });
  });

  describe('Error Handling', () => {
    it('should handle WebXR not available', async () => {
      navigator.xr = undefined;

      await app.initialize();
      const isVRSupported = await app.checkVRSupport();
      expect(isVRSupported).toBe(false);
    });

    it('should handle WebGL context loss', async () => {
      await app.initialize();

      // Simulate context loss
      const canvas = app.vrScene.renderer.domElement;
      const lostEvent = new Event('webglcontextlost');
      canvas.dispatchEvent(lostEvent);

      expect(app.vrScene.isContextLost).toBe(true);
    });

    it('should recover from context restoration', async () => {
      await app.initialize();

      // Simulate context loss and restoration
      const canvas = app.vrScene.renderer.domElement;
      canvas.dispatchEvent(new Event('webglcontextlost'));
      canvas.dispatchEvent(new Event('webglcontextrestored'));

      expect(app.vrScene.isContextLost).toBe(false);
    });
  });

  describe('Configuration', () => {
    it('should update configuration', () => {
      const newConfig = {
        graphics: { quality: 'high' },
        audio: { masterVolume: 0.5 }
      };

      app.updateConfig(newConfig);

      expect(app.config.graphics.quality).toBe('high');
      expect(app.config.audio.masterVolume).toBe(0.5);
    });

    it('should validate configuration updates', () => {
      const invalidConfig = {
        graphics: { quality: 'invalid' }
      };

      expect(() => app.updateConfig(invalidConfig)).toThrow();
    });

    it('should persist configuration', () => {
      const newConfig = { graphics: { quality: 'high' } };
      app.updateConfig(newConfig);
      app.saveConfig();

      // Create new app instance
      const newApp = new VRHealingApp(container);
      newApp.loadConfig();

      expect(newApp.config.graphics.quality).toBe('high');
    });
  });

  describe('Event System', () => {
    beforeEach(async () => {
      await app.initialize();
    });

    it('should emit session events', async () => {
      const eventSpy = vi.fn();
      app.addEventListener('sessionstart', eventSpy);

      await app.startSession();
      expect(eventSpy).toHaveBeenCalled();
    });

    it('should emit mode change events', () => {
      const eventSpy = vi.fn();
      app.addEventListener('modechange', eventSpy);

      app.setMode('gentle');
      expect(eventSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          detail: { mode: 'gentle', previousMode: 'balanced' }
        })
      );
    });

    it('should emit performance events', () => {
      const eventSpy = vi.fn();
      app.addEventListener('performance', eventSpy);

      app.performanceMonitor.currentFPS = 25;
      app.performanceMonitor.checkPerformance();

      expect(eventSpy).toHaveBeenCalled();
    });
  });
});