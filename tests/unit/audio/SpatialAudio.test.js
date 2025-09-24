/**
 * Spatial Audio System Tests
 * Tests for 3D audio positioning and healing frequencies
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Spatial Audio System', () => {
  let spatialAudio;
  let mockAudioContext;
  let mockGainNode;
  let mockPannerNode;
  let mockOscillatorNode;

  beforeEach(() => {
    // Create mock audio nodes
    mockGainNode = {
      connect: vi.fn(),
      disconnect: vi.fn(),
      gain: { value: 1, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }
    };

    mockPannerNode = {
      connect: vi.fn(),
      disconnect: vi.fn(),
      setPosition: vi.fn(),
      setOrientation: vi.fn(),
      positionX: { value: 0, setValueAtTime: vi.fn() },
      positionY: { value: 0, setValueAtTime: vi.fn() },
      positionZ: { value: 0, setValueAtTime: vi.fn() },
      panningModel: 'HRTF',
      distanceModel: 'inverse',
      refDistance: 1,
      maxDistance: 10000,
      rolloffFactor: 1,
      coneInnerAngle: 360,
      coneOuterAngle: 0,
      coneOuterGain: 0
    };

    mockOscillatorNode = {
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      frequency: {
        value: 440,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn()
      },
      type: 'sine'
    };

    mockAudioContext = {
      createGain: vi.fn().mockReturnValue(mockGainNode),
      createPanner: vi.fn().mockReturnValue(mockPannerNode),
      createOscillator: vi.fn().mockReturnValue(mockOscillatorNode),
      createBiquadFilter: vi.fn().mockReturnValue({
        connect: vi.fn(),
        disconnect: vi.fn(),
        frequency: { value: 1000, setValueAtTime: vi.fn() },
        Q: { value: 1, setValueAtTime: vi.fn() },
        type: 'lowpass'
      }),
      destination: {},
      currentTime: 0,
      sampleRate: 44100,
      state: 'running',
      listener: {
        setPosition: vi.fn(),
        setOrientation: vi.fn(),
        positionX: { value: 0, setValueAtTime: vi.fn() },
        positionY: { value: 0, setValueAtTime: vi.fn() },
        positionZ: { value: 0, setValueAtTime: vi.fn() },
        forwardX: { value: 0, setValueAtTime: vi.fn() },
        forwardY: { value: 0, setValueAtTime: vi.fn() },
        forwardZ: { value: -1, setValueAtTime: vi.fn() },
        upX: { value: 0, setValueAtTime: vi.fn() },
        upY: { value: 1, setValueAtTime: vi.fn() },
        upZ: { value: 0, setValueAtTime: vi.fn() }
      }
    };

    // Mock global AudioContext
    global.AudioContext = vi.fn().mockImplementation(() => mockAudioContext);

    // Create spatial audio system
    spatialAudio = {
      audioContext: null,
      listenerPosition: { x: 0, y: 0, z: 0 },
      listenerOrientation: {
        forward: { x: 0, y: 0, z: -1 },
        up: { x: 0, y: 1, z: 0 }
      },
      audioSources: new Map(),
      healingFrequencies: {
        solfeggio: [174, 285, 396, 417, 528, 639, 741, 852, 963],
        chakra: [194.18, 210.42, 126.22, 136.10, 141.27, 221.23, 172.06, 211.44],
        binaural: {
          alpha: { base: 200, beat: 10 },
          theta: { base: 200, beat: 6 },
          delta: { base: 200, beat: 3 }
        }
      },

      async initialize() {
        try {
          this.audioContext = new AudioContext();
          await this.audioContext.resume();
          return true;
        } catch (error) {
          console.error('Audio initialization failed:', error);
          return false;
        }
      },

      createAudioSource(id, options = {}) {
        const source = {
          id,
          position: options.position || { x: 0, y: 0, z: 0 },
          gainNode: this.audioContext.createGain(),
          pannerNode: this.audioContext.createPanner(),
          oscillator: null,
          buffer: null,
          isPlaying: false,
          volume: options.volume || 1,
          frequency: options.frequency || 440,
          type: options.type || 'sine'
        };

        // Configure panner
        source.pannerNode.panningModel = 'HRTF';
        source.pannerNode.distanceModel = 'inverse';
        source.pannerNode.refDistance = options.refDistance || 1;
        source.pannerNode.maxDistance = options.maxDistance || 10000;

        // Connect audio graph
        source.gainNode.connect(source.pannerNode);
        source.pannerNode.connect(this.audioContext.destination);

        this.audioSources.set(id, source);
        this.updateSourcePosition(id, source.position);

        return source;
      },

      updateSourcePosition(sourceId, position) {
        const source = this.audioSources.get(sourceId);
        if (!source) return;

        source.position = { ...position };

        if (source.pannerNode.positionX) {
          // Use AudioParam interface for modern browsers
          source.pannerNode.positionX.setValueAtTime(position.x, this.audioContext.currentTime);
          source.pannerNode.positionY.setValueAtTime(position.y, this.audioContext.currentTime);
          source.pannerNode.positionZ.setValueAtTime(position.z, this.audioContext.currentTime);
        } else {
          // Fallback for older browsers
          source.pannerNode.setPosition(position.x, position.y, position.z);
        }
      },

      updateListenerPosition(position) {
        this.listenerPosition = { ...position };

        const listener = this.audioContext.listener;
        if (listener.positionX) {
          listener.positionX.setValueAtTime(position.x, this.audioContext.currentTime);
          listener.positionY.setValueAtTime(position.y, this.audioContext.currentTime);
          listener.positionZ.setValueAtTime(position.z, this.audioContext.currentTime);
        } else {
          listener.setPosition(position.x, position.y, position.z);
        }
      },

      updateListenerOrientation(forward, up) {
        this.listenerOrientation = { forward: { ...forward }, up: { ...up } };

        const listener = this.audioContext.listener;
        if (listener.forwardX) {
          listener.forwardX.setValueAtTime(forward.x, this.audioContext.currentTime);
          listener.forwardY.setValueAtTime(forward.y, this.audioContext.currentTime);
          listener.forwardZ.setValueAtTime(forward.z, this.audioContext.currentTime);
          listener.upX.setValueAtTime(up.x, this.audioContext.currentTime);
          listener.upY.setValueAtTime(up.y, this.audioContext.currentTime);
          listener.upZ.setValueAtTime(up.z, this.audioContext.currentTime);
        } else {
          listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
        }
      },

      playFrequency(sourceId, frequency, duration = null) {
        const source = this.audioSources.get(sourceId);
        if (!source) return;

        this.stopSource(sourceId);

        source.oscillator = this.audioContext.createOscillator();
        source.oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        source.oscillator.type = source.type;

        source.oscillator.connect(source.gainNode);
        source.oscillator.start();
        source.isPlaying = true;

        if (duration) {
          source.oscillator.stop(this.audioContext.currentTime + duration);
          setTimeout(() => {
            source.isPlaying = false;
          }, duration * 1000);
        }
      },

      playHealingFrequency(sourceId, frequencyType, note = 0) {
        const frequencies = this.healingFrequencies[frequencyType];
        if (!frequencies) return;

        let frequency;
        if (Array.isArray(frequencies)) {
          frequency = frequencies[note % frequencies.length];
        } else {
          // For binaural beats
          frequency = frequencies.base;
        }

        this.playFrequency(sourceId, frequency);
      },

      createBinauralBeat(leftSourceId, rightSourceId, baseFreq, beatFreq) {
        const leftFreq = baseFreq;
        const rightFreq = baseFreq + beatFreq;

        this.playFrequency(leftSourceId, leftFreq);
        this.playFrequency(rightSourceId, rightFreq);

        // Position sources for stereo effect
        this.updateSourcePosition(leftSourceId, { x: -1, y: 0, z: 0 });
        this.updateSourcePosition(rightSourceId, { x: 1, y: 0, z: 0 });
      },

      stopSource(sourceId) {
        const source = this.audioSources.get(sourceId);
        if (!source || !source.isPlaying) return;

        if (source.oscillator) {
          source.oscillator.stop();
          source.oscillator = null;
        }
        source.isPlaying = false;
      },

      setVolume(sourceId, volume) {
        const source = this.audioSources.get(sourceId);
        if (!source) return;

        source.volume = Math.max(0, Math.min(1, volume));
        source.gainNode.gain.setValueAtTime(
          source.volume,
          this.audioContext.currentTime
        );
      },

      fadeIn(sourceId, duration = 1) {
        const source = this.audioSources.get(sourceId);
        if (!source) return;

        source.gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        source.gainNode.gain.linearRampToValueAtTime(
          source.volume,
          this.audioContext.currentTime + duration
        );
      },

      fadeOut(sourceId, duration = 1) {
        const source = this.audioSources.get(sourceId);
        if (!source) return;

        source.gainNode.gain.linearRampToValueAtTime(
          0,
          this.audioContext.currentTime + duration
        );

        setTimeout(() => {
          this.stopSource(sourceId);
        }, duration * 1000);
      }
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
    if (spatialAudio.audioSources) {
      spatialAudio.audioSources.clear();
    }
  });

  describe('Initialization', () => {
    it('should initialize audio context successfully', async () => {
      const result = await spatialAudio.initialize();

      expect(result).toBe(true);
      expect(spatialAudio.audioContext).toBeDefined();
      expect(AudioContext).toHaveBeenCalled();
    });

    it('should handle audio context creation failure', async () => {
      global.AudioContext = vi.fn().mockImplementation(() => {
        throw new Error('Audio not supported');
      });

      const result = await spatialAudio.initialize();

      expect(result).toBe(false);
    });
  });

  describe('Audio Source Management', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
    });

    it('should create audio source with default parameters', () => {
      const source = spatialAudio.createAudioSource('test-source');

      expect(source.id).toBe('test-source');
      expect(source.position).toEqual({ x: 0, y: 0, z: 0 });
      expect(source.volume).toBe(1);
      expect(source.frequency).toBe(440);
      expect(spatialAudio.audioSources.has('test-source')).toBe(true);
    });

    it('should create audio source with custom options', () => {
      const options = {
        position: { x: 5, y: 2, z: -3 },
        volume: 0.5,
        frequency: 528,
        type: 'square'
      };

      const source = spatialAudio.createAudioSource('custom-source', options);

      expect(source.position).toEqual(options.position);
      expect(source.volume).toBe(options.volume);
      expect(source.frequency).toBe(options.frequency);
      expect(source.type).toBe(options.type);
    });

    it('should configure panner node correctly', () => {
      spatialAudio.createAudioSource('panner-test');

      expect(mockAudioContext.createPanner).toHaveBeenCalled();
      expect(mockPannerNode.panningModel).toBe('HRTF');
      expect(mockPannerNode.distanceModel).toBe('inverse');
    });
  });

  describe('Spatial Positioning', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
      spatialAudio.createAudioSource('positioned-source');
    });

    it('should update source position', () => {
      const newPosition = { x: 10, y: 5, z: -2 };
      spatialAudio.updateSourcePosition('positioned-source', newPosition);

      expect(mockPannerNode.positionX.setValueAtTime)
        .toHaveBeenCalledWith(10, mockAudioContext.currentTime);
      expect(mockPannerNode.positionY.setValueAtTime)
        .toHaveBeenCalledWith(5, mockAudioContext.currentTime);
      expect(mockPannerNode.positionZ.setValueAtTime)
        .toHaveBeenCalledWith(-2, mockAudioContext.currentTime);
    });

    it('should update listener position', () => {
      const newPosition = { x: 3, y: 1.8, z: 0.5 };
      spatialAudio.updateListenerPosition(newPosition);

      expect(mockAudioContext.listener.positionX.setValueAtTime)
        .toHaveBeenCalledWith(3, mockAudioContext.currentTime);
      expect(mockAudioContext.listener.positionY.setValueAtTime)
        .toHaveBeenCalledWith(1.8, mockAudioContext.currentTime);
      expect(mockAudioContext.listener.positionZ.setValueAtTime)
        .toHaveBeenCalledWith(0.5, mockAudioContext.currentTime);
    });

    it('should update listener orientation', () => {
      const forward = { x: 0.5, y: 0, z: -0.866 };
      const up = { x: 0, y: 1, z: 0 };

      spatialAudio.updateListenerOrientation(forward, up);

      expect(mockAudioContext.listener.forwardX.setValueAtTime)
        .toHaveBeenCalledWith(0.5, mockAudioContext.currentTime);
      expect(mockAudioContext.listener.forwardZ.setValueAtTime)
        .toHaveBeenCalledWith(-0.866, mockAudioContext.currentTime);
      expect(mockAudioContext.listener.upY.setValueAtTime)
        .toHaveBeenCalledWith(1, mockAudioContext.currentTime);
    });

    it('should handle invalid source ID gracefully', () => {
      expect(() => {
        spatialAudio.updateSourcePosition('nonexistent', { x: 0, y: 0, z: 0 });
      }).not.toThrow();
    });
  });

  describe('Frequency Generation', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
      spatialAudio.createAudioSource('freq-source');
    });

    it('should play frequency correctly', () => {
      spatialAudio.playFrequency('freq-source', 528);

      expect(mockAudioContext.createOscillator).toHaveBeenCalled();
      expect(mockOscillatorNode.frequency.setValueAtTime)
        .toHaveBeenCalledWith(528, mockAudioContext.currentTime);
      expect(mockOscillatorNode.start).toHaveBeenCalled();
    });

    it('should play frequency with duration', () => {
      vi.useFakeTimers();
      spatialAudio.playFrequency('freq-source', 440, 2);

      expect(mockOscillatorNode.stop)
        .toHaveBeenCalledWith(mockAudioContext.currentTime + 2);

      vi.advanceTimersByTime(2000);
      expect(spatialAudio.audioSources.get('freq-source').isPlaying).toBe(false);

      vi.useRealTimers();
    });

    it('should stop existing oscillator before playing new frequency', () => {
      spatialAudio.playFrequency('freq-source', 440);
      const firstOscillator = spatialAudio.audioSources.get('freq-source').oscillator;

      spatialAudio.playFrequency('freq-source', 528);

      expect(firstOscillator.stop).toHaveBeenCalled();
    });
  });

  describe('Healing Frequencies', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
      spatialAudio.createAudioSource('healing-source');
    });

    it('should play Solfeggio frequencies', () => {
      spatialAudio.playHealingFrequency('healing-source', 'solfeggio', 4);

      expect(mockOscillatorNode.frequency.setValueAtTime)
        .toHaveBeenCalledWith(528, mockAudioContext.currentTime); // 5th Solfeggio frequency
    });

    it('should play Chakra frequencies', () => {
      spatialAudio.playHealingFrequency('healing-source', 'chakra', 0);

      expect(mockOscillatorNode.frequency.setValueAtTime)
        .toHaveBeenCalledWith(194.18, mockAudioContext.currentTime); // Root chakra
    });

    it('should handle out-of-bounds frequency indices', () => {
      spatialAudio.playHealingFrequency('healing-source', 'solfeggio', 20);

      // Should wrap around using modulo
      const expectedIndex = 20 % spatialAudio.healingFrequencies.solfeggio.length;
      const expectedFreq = spatialAudio.healingFrequencies.solfeggio[expectedIndex];

      expect(mockOscillatorNode.frequency.setValueAtTime)
        .toHaveBeenCalledWith(expectedFreq, mockAudioContext.currentTime);
    });

    it('should handle invalid frequency type', () => {
      expect(() => {
        spatialAudio.playHealingFrequency('healing-source', 'invalid', 0);
      }).not.toThrow();
    });
  });

  describe('Binaural Beats', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
      spatialAudio.createAudioSource('left-ear');
      spatialAudio.createAudioSource('right-ear');
    });

    it('should create binaural beat with correct frequencies', () => {
      spatialAudio.createBinauralBeat('left-ear', 'right-ear', 200, 10);

      // Left ear should play base frequency
      expect(spatialAudio.audioSources.get('left-ear').oscillator.frequency.setValueAtTime)
        .toHaveBeenCalledWith(200, mockAudioContext.currentTime);

      // Right ear should play base + beat frequency
      expect(spatialAudio.audioSources.get('right-ear').oscillator.frequency.setValueAtTime)
        .toHaveBeenCalledWith(210, mockAudioContext.currentTime);
    });

    it('should position sources for stereo effect', () => {
      spatialAudio.createBinauralBeat('left-ear', 'right-ear', 200, 10);

      const leftSource = spatialAudio.audioSources.get('left-ear');
      const rightSource = spatialAudio.audioSources.get('right-ear');

      expect(leftSource.position.x).toBe(-1);
      expect(rightSource.position.x).toBe(1);
    });
  });

  describe('Volume Control', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
      spatialAudio.createAudioSource('volume-source');
    });

    it('should set volume correctly', () => {
      spatialAudio.setVolume('volume-source', 0.7);

      expect(mockGainNode.gain.setValueAtTime)
        .toHaveBeenCalledWith(0.7, mockAudioContext.currentTime);
    });

    it('should clamp volume to valid range', () => {
      spatialAudio.setVolume('volume-source', 1.5);
      expect(spatialAudio.audioSources.get('volume-source').volume).toBe(1);

      spatialAudio.setVolume('volume-source', -0.3);
      expect(spatialAudio.audioSources.get('volume-source').volume).toBe(0);
    });

    it('should fade in correctly', () => {
      spatialAudio.fadeIn('volume-source', 2);

      expect(mockGainNode.gain.setValueAtTime)
        .toHaveBeenCalledWith(0, mockAudioContext.currentTime);
      expect(mockGainNode.gain.linearRampToValueAtTime)
        .toHaveBeenCalledWith(1, mockAudioContext.currentTime + 2);
    });

    it('should fade out correctly', () => {
      vi.useFakeTimers();
      spatialAudio.fadeOut('volume-source', 1.5);

      expect(mockGainNode.gain.linearRampToValueAtTime)
        .toHaveBeenCalledWith(0, mockAudioContext.currentTime + 1.5);

      vi.advanceTimersByTime(1500);
      expect(spatialAudio.audioSources.get('volume-source').isPlaying).toBe(false);

      vi.useRealTimers();
    });
  });

  describe('Performance Optimization', () => {
    beforeEach(async () => {
      await spatialAudio.initialize();
    });

    it('should handle multiple simultaneous sources', () => {
      const sourceCount = 10;
      for (let i = 0; i < sourceCount; i++) {
        spatialAudio.createAudioSource(`source-${i}`);
        spatialAudio.playFrequency(`source-${i}`, 440 + i * 10);
      }

      expect(spatialAudio.audioSources.size).toBe(sourceCount);
      expect(mockAudioContext.createOscillator).toHaveBeenCalledTimes(sourceCount);
    });

    it('should properly cleanup stopped sources', () => {
      spatialAudio.createAudioSource('cleanup-test');
      spatialAudio.playFrequency('cleanup-test', 440);

      spatialAudio.stopSource('cleanup-test');

      expect(mockOscillatorNode.stop).toHaveBeenCalled();
      expect(spatialAudio.audioSources.get('cleanup-test').isPlaying).toBe(false);
    });
  });
});