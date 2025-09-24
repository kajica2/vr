/**
 * WebXR Manager Tests
 * Tests for WebXR session management and device detection
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { VRTestUtils } from '../../setup/test-setup.js';

describe('WebXR Manager', () => {
  let webXRManager;
  let mockXRSystem;

  beforeEach(() => {
    // Reset WebXR mocks
    mockXRSystem = {
      isSessionSupported: vi.fn().mockResolvedValue(true),
      requestSession: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    };

    global.navigator.xr = mockXRSystem;

    // Create WebXR manager instance
    webXRManager = {
      isSupported: false,
      currentSession: null,
      supportedModes: [],

      async initialize() {
        try {
          this.isSupported = await this.checkSupport();
          this.supportedModes = await this.getSupportedModes();
          return true;
        } catch (error) {
          console.error('WebXR initialization failed:', error);
          return false;
        }
      },

      async checkSupport() {
        if (!navigator.xr) {
          return false;
        }

        try {
          const immersiveVR = await navigator.xr.isSessionSupported('immersive-vr');
          const immersiveAR = await navigator.xr.isSessionSupported('immersive-ar');
          const inline = await navigator.xr.isSessionSupported('inline');

          return immersiveVR || immersiveAR || inline;
        } catch (error) {
          return false;
        }
      },

      async getSupportedModes() {
        if (!navigator.xr) return [];

        const modes = [];
        const testModes = ['immersive-vr', 'immersive-ar', 'inline'];

        for (const mode of testModes) {
          try {
            const supported = await navigator.xr.isSessionSupported(mode);
            if (supported) modes.push(mode);
          } catch (error) {
            // Mode not supported
          }
        }

        return modes;
      },

      async requestSession(mode = 'immersive-vr', options = {}) {
        if (!this.isSupported) {
          throw new Error('WebXR not supported');
        }

        const session = await navigator.xr.requestSession(mode, options);
        this.currentSession = session;

        // Set up event listeners
        session.addEventListener('end', () => {
          this.currentSession = null;
        });

        return session;
      },

      async endSession() {
        if (this.currentSession) {
          await this.currentSession.end();
          this.currentSession = null;
        }
      },

      getDeviceCapabilities() {
        if (!this.currentSession) {
          return null;
        }

        return {
          hasDisplay: true,
          hasPosition: true,
          hasOrientation: true,
          inputSources: this.currentSession.inputSources,
          renderState: this.currentSession.renderState
        };
      }
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize successfully when WebXR is available', async () => {
      const result = await webXRManager.initialize();

      expect(result).toBe(true);
      expect(webXRManager.isSupported).toBe(true);
      expect(mockXRSystem.isSessionSupported).toHaveBeenCalled();
    });

    it('should handle missing WebXR API', async () => {
      global.navigator.xr = undefined;

      const result = await webXRManager.initialize();

      expect(result).toBe(false);
      expect(webXRManager.isSupported).toBe(false);
    });

    it('should detect supported session modes', async () => {
      mockXRSystem.isSessionSupported
        .mockResolvedValueOnce(true)  // immersive-vr
        .mockResolvedValueOnce(false) // immersive-ar
        .mockResolvedValueOnce(true); // inline

      await webXRManager.initialize();

      expect(webXRManager.supportedModes).toContain('immersive-vr');
      expect(webXRManager.supportedModes).toContain('inline');
      expect(webXRManager.supportedModes).not.toContain('immersive-ar');
    });
  });

  describe('Session Management', () => {
    beforeEach(async () => {
      await webXRManager.initialize();
    });

    it('should request VR session successfully', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      const session = await webXRManager.requestSession('immersive-vr');

      expect(session).toBe(mockSession);
      expect(webXRManager.currentSession).toBe(mockSession);
      expect(mockXRSystem.requestSession).toHaveBeenCalledWith('immersive-vr', {});
    });

    it('should request session with custom options', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      const options = {
        requiredFeatures: ['local-floor'],
        optionalFeatures: ['hand-tracking']
      };

      await webXRManager.requestSession('immersive-vr', options);

      expect(mockXRSystem.requestSession).toHaveBeenCalledWith('immersive-vr', options);
    });

    it('should handle session request failure', async () => {
      mockXRSystem.requestSession.mockRejectedValue(new Error('User denied'));

      await expect(webXRManager.requestSession('immersive-vr'))
        .rejects.toThrow('User denied');
    });

    it('should end session correctly', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');
      await webXRManager.endSession();

      expect(mockSession.end).toHaveBeenCalled();
      expect(webXRManager.currentSession).toBeNull();
    });

    it('should handle session end event', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');

      // Simulate session end
      const endHandler = mockSession.addEventListener.mock.calls
        .find(call => call[0] === 'end')[1];
      endHandler();

      expect(webXRManager.currentSession).toBeNull();
    });
  });

  describe('Device Capabilities', () => {
    beforeEach(async () => {
      await webXRManager.initialize();
    });

    it('should return null capabilities when no session', () => {
      const capabilities = webXRManager.getDeviceCapabilities();
      expect(capabilities).toBeNull();
    });

    it('should return device capabilities during session', async () => {
      const mockSession = VRTestUtils.createMockXRSession({
        inputSources: [
          { handedness: 'left', targetRayMode: 'tracked-pointer' },
          { handedness: 'right', targetRayMode: 'tracked-pointer' }
        ]
      });
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');
      const capabilities = webXRManager.getDeviceCapabilities();

      expect(capabilities).toEqual({
        hasDisplay: true,
        hasPosition: true,
        hasOrientation: true,
        inputSources: mockSession.inputSources,
        renderState: mockSession.renderState
      });
    });
  });

  describe('Reference Spaces', () => {
    let mockSession;

    beforeEach(async () => {
      await webXRManager.initialize();
      mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);
      await webXRManager.requestSession('immersive-vr');
    });

    it('should request local reference space', async () => {
      const mockReferenceSpace = { type: 'local' };
      mockSession.requestReferenceSpace.mockResolvedValue(mockReferenceSpace);

      const referenceSpace = await mockSession.requestReferenceSpace('local');

      expect(referenceSpace).toBe(mockReferenceSpace);
      expect(mockSession.requestReferenceSpace).toHaveBeenCalledWith('local');
    });

    it('should request local-floor reference space', async () => {
      const mockReferenceSpace = { type: 'local-floor' };
      mockSession.requestReferenceSpace.mockResolvedValue(mockReferenceSpace);

      const referenceSpace = await mockSession.requestReferenceSpace('local-floor');

      expect(referenceSpace).toBe(mockReferenceSpace);
      expect(mockSession.requestReferenceSpace).toHaveBeenCalledWith('local-floor');
    });

    it('should handle unsupported reference space', async () => {
      mockSession.requestReferenceSpace.mockRejectedValue(
        new Error('Reference space not supported')
      );

      await expect(mockSession.requestReferenceSpace('unbounded'))
        .rejects.toThrow('Reference space not supported');
    });
  });

  describe('Input Sources', () => {
    let mockSession;

    beforeEach(async () => {
      await webXRManager.initialize();
      mockSession = VRTestUtils.createMockXRSession({
        inputSources: [
          {
            handedness: 'left',
            targetRayMode: 'tracked-pointer',
            targetRaySpace: { position: { x: -0.5, y: 1.5, z: -0.5 } },
            gripSpace: { position: { x: -0.5, y: 1.5, z: -0.5 } }
          },
          {
            handedness: 'right',
            targetRayMode: 'tracked-pointer',
            targetRaySpace: { position: { x: 0.5, y: 1.5, z: -0.5 } },
            gripSpace: { position: { x: 0.5, y: 1.5, z: -0.5 } }
          }
        ]
      });
      mockXRSystem.requestSession.mockResolvedValue(mockSession);
      await webXRManager.requestSession('immersive-vr');
    });

    it('should detect hand controllers', () => {
      const inputSources = mockSession.inputSources;

      expect(inputSources).toHaveLength(2);
      expect(inputSources[0].handedness).toBe('left');
      expect(inputSources[1].handedness).toBe('right');
    });

    it('should handle controller tracking', () => {
      const leftController = mockSession.inputSources[0];
      const rightController = mockSession.inputSources[1];

      expect(leftController.targetRayMode).toBe('tracked-pointer');
      expect(rightController.targetRayMode).toBe('tracked-pointer');
      expect(leftController.targetRaySpace).toBeDefined();
      expect(rightController.targetRaySpace).toBeDefined();
    });
  });

  describe('Performance Considerations', () => {
    beforeEach(async () => {
      await webXRManager.initialize();
    });

    it('should handle high refresh rate displays', async () => {
      const mockSession = VRTestUtils.createMockXRSession({
        renderState: {
          baseLayer: null,
          depthFar: 1000,
          depthNear: 0.1,
          inlineVerticalFieldOfView: null,
          layers: []
        }
      });
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');

      // Test animation frame timing
      let frameCount = 0;
      const startTime = performance.now();

      const testFrames = (timestamp) => {
        frameCount++;
        if (frameCount < 120) { // Test 2 seconds at 60fps
          mockSession.requestAnimationFrame(testFrames);
        } else {
          const duration = performance.now() - startTime;
          const avgFrameTime = duration / frameCount;
          expect(avgFrameTime).toBeLessThan(20); // Should be ~16.67ms for 60fps
        }
      };

      mockSession.requestAnimationFrame(testFrames);
    });

    it('should handle render state updates', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');

      const newRenderState = {
        depthNear: 0.05,
        depthFar: 2000,
        baseLayer: { /* mock base layer */ }
      };

      mockSession.updateRenderState(newRenderState);

      expect(mockSession.updateRenderState).toHaveBeenCalledWith(newRenderState);
    });
  });

  describe('Error Handling', () => {
    it('should handle WebXR API errors gracefully', async () => {
      mockXRSystem.isSessionSupported.mockRejectedValue(new Error('API Error'));

      const result = await webXRManager.initialize();

      expect(result).toBe(false);
      expect(webXRManager.isSupported).toBe(false);
    });

    it('should handle session interruption', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');

      // Simulate session interruption
      const eventHandler = mockSession.addEventListener.mock.calls
        .find(call => call[0] === 'visibilitychange')?.[1];

      if (eventHandler) {
        eventHandler({ type: 'visibilitychange', session: mockSession });
      }

      // Should handle gracefully without throwing
      expect(webXRManager.currentSession).toBe(mockSession);
    });

    it('should handle device disconnection', async () => {
      const mockSession = VRTestUtils.createMockXRSession();
      mockXRSystem.requestSession.mockResolvedValue(mockSession);

      await webXRManager.requestSession('immersive-vr');

      // Simulate device disconnection by ending session
      const endHandler = mockSession.addEventListener.mock.calls
        .find(call => call[0] === 'end')[1];
      endHandler();

      expect(webXRManager.currentSession).toBeNull();
    });
  });
});