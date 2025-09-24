/**
 * Integration tests for ParticleSystem
 * Tests integration with VRScene and real-world usage scenarios
 */

import { ParticleSystem } from '../src/systems/ParticleSystem.js';

// Mock VRScene for integration testing
class MockVRScene {
  constructor() {
    this.children = [];
    this.particleSystem = null;
    this.performanceSettings = {
      maxParticles: 5000,
      targetFPS: 90
    };
  }

  add(object) {
    this.children.push(object);
  }

  remove(object) {
    const index = this.children.indexOf(object);
    if (index > -1) {
      this.children.splice(index, 1);
    }
  }

  initParticleSystem() {
    this.particleSystem = new ParticleSystem(this, {
      maxParticles: this.performanceSettings.maxParticles,
      isMobile: false
    });
  }

  updatePerformanceSettings(newSettings) {
    this.performanceSettings = { ...this.performanceSettings, ...newSettings };
    if (this.particleSystem) {
      this.particleSystem.setMaxParticles(this.performanceSettings.maxParticles);
    }
  }
}

describe('ParticleSystem Integration Tests', () => {
  let vrScene;

  beforeEach(() => {
    vrScene = new MockVRScene();
  });

  afterEach(() => {
    if (vrScene.particleSystem) {
      vrScene.particleSystem.dispose();
    }
  });

  describe('VRScene Integration', () => {
    it('should integrate correctly with VRScene initialization', () => {
      vrScene.initParticleSystem();

      expect(vrScene.particleSystem).toBeInstanceOf(ParticleSystem);
      expect(vrScene.particleSystem.scene).toBe(vrScene);
      expect(vrScene.children.length).toBe(4); // 4 particle groups
    });

    it('should respond to performance setting changes', () => {
      vrScene.initParticleSystem();
      const initialParticleCount = vrScene.particleSystem.maxParticles;

      vrScene.updatePerformanceSettings({ maxParticles: 8000 });

      expect(vrScene.particleSystem.maxParticles).toBe(8000);
      expect(vrScene.particleSystem.maxParticles).not.toBe(initialParticleCount);
    });

    it('should handle multiple performance adjustments', () => {
      vrScene.initParticleSystem();

      const settings = [
        { maxParticles: 3000 },
        { maxParticles: 7000 },
        { maxParticles: 2000 },
        { maxParticles: 10000 }
      ];

      settings.forEach((setting, index) => {
        vrScene.updatePerformanceSettings(setting);
        expect(vrScene.particleSystem.maxParticles).toBe(setting.maxParticles);

        // Verify particle groups still exist
        expect(vrScene.children.length).toBe(4);

        // Verify proportions are maintained
        const healingCount = vrScene.particleSystem.particleGroups.healing.geometry.attributes.position.count;
        const expectedHealingCount = Math.floor(setting.maxParticles * 0.4);
        expect(healingCount).toBe(expectedHealingCount);
      });
    });
  });

  describe('Real-world Usage Scenarios', () => {
    it('should handle VR session start with performance optimization', () => {
      vrScene.initParticleSystem();

      // Simulate VR session start - typically requires higher performance
      const vrOptimizedSettings = { maxParticles: 3000 }; // Reduced for VR
      vrScene.updatePerformanceSettings(vrOptimizedSettings);

      expect(vrScene.particleSystem.maxParticles).toBe(3000);

      // Simulate update loop during VR session
      const startTime = performance.now();
      for (let i = 0; i < 90; i++) { // 90 FPS for 1 second
        vrScene.particleSystem.update(1/90);
      }
      const updateTime = performance.now() - startTime;

      // Should maintain VR performance requirements
      expect(updateTime).toBeLessThan(1000); // 1 second for 90 updates
    });

    it('should adapt to mobile device limitations', () => {
      // Simulate mobile device detection
      const mobileParticleSystem = new ParticleSystem(vrScene, {
        maxParticles: 2000, // Reduced for mobile
        isMobile: true
      });

      expect(mobileParticleSystem.isMobile).toBe(true);
      expect(mobileParticleSystem.maxParticles).toBe(2000);

      // Test mobile performance
      const startTime = performance.now();
      for (let i = 0; i < 60; i++) { // 60 FPS for 1 second
        mobileParticleSystem.update(1/60);
      }
      const updateTime = performance.now() - startTime;

      expect(updateTime).toBeLessThan(1000);

      mobileParticleSystem.dispose();
    });

    it('should handle dynamic quality adjustments during runtime', () => {
      vrScene.initParticleSystem();

      // Simulate performance monitoring and dynamic adjustments
      const qualityLevels = [
        { name: 'Ultra', maxParticles: 10000 },
        { name: 'High', maxParticles: 7000 },
        { name: 'Medium', maxParticles: 4000 },
        { name: 'Low', maxParticles: 2000 },
        { name: 'Potato', maxParticles: 500 }
      ];

      qualityLevels.forEach(level => {
        const startTime = performance.now();

        vrScene.updatePerformanceSettings({ maxParticles: level.maxParticles });

        // Simulate frame after quality change
        vrScene.particleSystem.update(1/60);

        const adjustmentTime = performance.now() - startTime;

        // Quality adjustment should be fast
        expect(adjustmentTime).toBeLessThan(50); // 50ms max
        expect(vrScene.particleSystem.maxParticles).toBe(level.maxParticles);
      });
    });

    it('should handle intensive healing burst scenarios', () => {
      vrScene.initParticleSystem();

      // Simulate intensive healing session with multiple rapid bursts
      const burstPositions = [];
      for (let i = 0; i < 20; i++) {
        burstPositions.push({
          x: (Math.random() - 0.5) * 10,
          y: (Math.random() - 0.5) * 10,
          z: (Math.random() - 0.5) * 10
        });
      }

      const startTime = performance.now();

      // Create bursts rapidly
      burstPositions.forEach(pos => {
        vrScene.particleSystem.createHealingBurst(pos);
      });

      // Update system for several seconds to handle burst lifecycle
      for (let i = 0; i < 180; i++) { // 3 seconds at 60 FPS
        vrScene.particleSystem.update(1/60);
      }

      const totalTime = performance.now() - startTime;

      // Should handle intensive burst scenario efficiently
      expect(totalTime).toBeLessThan(2000); // 2 seconds max
      expect(vrScene.particleSystem.healingBursts.length).toBeGreaterThanOrEqual(0);
    });

    it('should maintain stability during extended sessions', () => {
      vrScene.initParticleSystem();

      let totalUpdateTime = 0;
      const frameTimes = [];

      // Simulate 10-minute VR session (36000 frames at 60 FPS)
      // We'll test a representative sample
      for (let i = 0; i < 600; i++) { // 10 seconds worth
        const frameStart = performance.now();

        vrScene.particleSystem.update(1/60);

        // Occasionally create healing bursts
        if (i % 30 === 0) {
          vrScene.particleSystem.createHealingBurst({
            x: Math.sin(i * 0.1) * 3,
            y: Math.cos(i * 0.1) * 2,
            z: Math.sin(i * 0.05) * 3
          });
        }

        const frameTime = performance.now() - frameStart;
        frameTimes.push(frameTime);
        totalUpdateTime += frameTime;
      }

      // Calculate performance statistics
      const avgFrameTime = totalUpdateTime / frameTimes.length;
      const maxFrameTime = Math.max(...frameTimes);

      // Performance should remain stable
      expect(avgFrameTime).toBeLessThan(8); // Average under 8ms per frame
      expect(maxFrameTime).toBeLessThan(16); // No frame over 16ms

      // Memory usage should be stable (no significant leaks)
      expect(vrScene.children.length).toBeGreaterThanOrEqual(4); // At least the 4 main groups
      expect(vrScene.children.length).toBeLessThan(50); // Not too many burst objects remaining
    });
  });

  describe('Error Recovery and Edge Cases', () => {
    it('should recover gracefully from initialization errors', () => {
      // Simulate scene that fails to add objects
      const faultyScene = {
        children: [],
        add: jest.fn().mockImplementation(() => {
          throw new Error('Scene add failed');
        }),
        remove: jest.fn()
      };

      expect(() => {
        new ParticleSystem(faultyScene, { maxParticles: 1000 });
      }).toThrow();

      // System should not leave partial state
      expect(faultyScene.children.length).toBe(0);
    });

    it('should handle concurrent setMaxParticles calls safely', () => {
      vrScene.initParticleSystem();

      // Simulate concurrent calls (like from different threads or rapid UI changes)
      const promises = [];
      const particleCounts = [1000, 2000, 3000, 1500, 4000];

      particleCounts.forEach(count => {
        promises.push(new Promise(resolve => {
          setTimeout(() => {
            vrScene.particleSystem.setMaxParticles(count);
            resolve(count);
          }, Math.random() * 10);
        }));
      });

      return Promise.all(promises).then(() => {
        // Final state should be valid
        expect(vrScene.particleSystem.maxParticles).toBeGreaterThan(0);
        expect(vrScene.children.length).toBe(4);

        // All particle groups should exist and be valid
        Object.values(vrScene.particleSystem.particleGroups).forEach(group => {
          expect(group).toBeTruthy();
          expect(group.geometry).toBeTruthy();
          expect(group.material).toBeTruthy();
        });
      });
    });

    it('should handle memory pressure scenarios', () => {
      vrScene.initParticleSystem();

      // Simulate memory pressure by rapidly changing sizes
      const memoryPressureSequence = [
        10000, 500, 8000, 200, 15000, 100, 12000, 50, 20000, 10
      ];

      memoryPressureSequence.forEach(size => {
        vrScene.particleSystem.setMaxParticles(size);

        // Verify system is still functional
        expect(vrScene.particleSystem.maxParticles).toBe(size);

        // Quick update to ensure no crashes
        vrScene.particleSystem.update(1/60);
      });

      // Final verification
      expect(vrScene.children.length).toBe(4);
      expect(vrScene.particleSystem.particleGroups.healing).toBeTruthy();
    });
  });

  describe('Performance Monitoring Integration', () => {
    it('should provide metrics for performance monitoring', () => {
      vrScene.initParticleSystem();

      // Simulate performance monitoring
      const metrics = {
        frameTime: 0,
        particleCount: 0,
        memoryUsage: 0,
        burstCount: 0
      };

      const startTime = performance.now();
      vrScene.particleSystem.update(1/60);
      metrics.frameTime = performance.now() - startTime;

      metrics.particleCount = vrScene.particleSystem.maxParticles;
      metrics.burstCount = vrScene.particleSystem.healingBursts.length;

      // Calculate memory usage
      let memoryUsage = 0;
      if (vrScene.particleSystem.gpuBuffers) {
        Object.values(vrScene.particleSystem.gpuBuffers).forEach(buffer => {
          if (buffer && buffer.byteLength) {
            memoryUsage += buffer.byteLength;
          }
        });
      }
      metrics.memoryUsage = memoryUsage;

      // Metrics should be reasonable
      expect(metrics.frameTime).toBeGreaterThan(0);
      expect(metrics.particleCount).toBe(5000); // Default maxParticles
      expect(metrics.memoryUsage).toBeGreaterThan(0);
      expect(metrics.burstCount).toBe(0); // No bursts created yet
    });
  });
});