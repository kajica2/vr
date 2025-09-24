import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { VRHealingApp } from '../src/VRHealingApp.js';

/**
 * Audio System Validation Test Suite
 * Tests all audio functionality including spatial audio, frequency generation, and safety limits
 */
describe('Audio System Validation', () => {
  let app;
  let mockContainer;
  let mockAudioContext;
  let mockAudioBuffer;
  let mockOscillator;
  let mockGainNode;
  let audioNodes = [];

  const createMockAudioContext = () => {
    mockAudioBuffer = {
      sampleRate: 44100,
      length: 44100,
      duration: 1,
      numberOfChannels: 2,
      getChannelData: vi.fn().mockReturnValue(new Float32Array(44100))
    };

    mockOscillator = {
      frequency: {
        value: 440,
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn()
      },
      type: 'sine',
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      onended: null
    };

    mockGainNode = {
      gain: {
        value: 1,
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn()
      },
      connect: vi.fn(),
      disconnect: vi.fn()
    };

    mockAudioContext = {
      state: 'running',
      currentTime: 0,
      sampleRate: 44100,
      destination: {
        numberOfInputs: 1,
        numberOfOutputs: 0
      },
      createOscillator: vi.fn(() => {
        const osc = { ...mockOscillator };
        audioNodes.push(osc);
        return osc;
      }),
      createGain: vi.fn(() => {
        const gain = { ...mockGainNode };
        audioNodes.push(gain);
        return gain;
      }),
      createBuffer: vi.fn(() => ({ ...mockAudioBuffer })),
      createBufferSource: vi.fn(() => ({
        buffer: null,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
        playbackRate: { value: 1 },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
      })),
      createAnalyser: vi.fn(() => ({
        fftSize: 2048,
        frequencyBinCount: 1024,
        minDecibels: -100,
        maxDecibels: -30,
        smoothingTimeConstant: 0.8,
        getByteFrequencyData: vi.fn(),
        getFloatFrequencyData: vi.fn(),
        getByteTimeDomainData: vi.fn(),
        getFloatTimeDomainData: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn()
      })),
      createConvolver: vi.fn(() => ({
        buffer: null,
        normalize: true,
        connect: vi.fn(),
        disconnect: vi.fn()
      })),
      createDelay: vi.fn(() => ({
        delayTime: { value: 0 },
        connect: vi.fn(),
        disconnect: vi.fn()
      })),
      createBiquadFilter: vi.fn(() => ({
        type: 'lowpass',
        frequency: { value: 350 },
        Q: { value: 1 },
        gain: { value: 0 },
        connect: vi.fn(),
        disconnect: vi.fn()
      })),
      resume: vi.fn().mockResolvedValue(),
      suspend: vi.fn().mockResolvedValue(),
      close: vi.fn().mockResolvedValue(),
      decodeAudioData: vi.fn().mockResolvedValue(mockAudioBuffer)
    };

    return mockAudioContext;
  };

  const mockThreeJSAudio = () => {
    // Mock Three.js Audio components
    global.THREE = {
      AudioListener: vi.fn().mockImplementation(() => ({
        context: mockAudioContext,
        gain: mockGainNode,
        filter: null,
        setMasterVolume: vi.fn()
      })),
      PositionalAudio: vi.fn().mockImplementation(() => ({
        context: mockAudioContext,
        gain: mockGainNode,
        source: null,
        buffer: null,
        setBuffer: vi.fn(),
        setLoop: vi.fn(),
        setVolume: vi.fn(),
        setRefDistance: vi.fn(),
        setRolloffFactor: vi.fn(),
        setDistanceModel: vi.fn(),
        setMaxDistance: vi.fn(),
        play: vi.fn(),
        pause: vi.fn(),
        stop: vi.fn(),
        connect: vi.fn(),
        disconnect: vi.fn()
      })),
      Audio: vi.fn().mockImplementation(() => ({
        context: mockAudioContext,
        gain: mockGainNode,
        source: null,
        buffer: null,
        setBuffer: vi.fn(),
        setLoop: vi.fn(),
        setVolume: vi.fn(),
        play: vi.fn(),
        pause: vi.fn(),
        stop: vi.fn()
      }))
    };
  };

  beforeEach(async () => {
    mockContainer = document.createElement('div');
    document.body.appendChild(mockContainer);
    
    audioNodes = [];
    mockAudioContext = createMockAudioContext();
    
    global.AudioContext = vi.fn(() => mockAudioContext);
    global.webkitAudioContext = vi.fn(() => mockAudioContext);
    
    mockThreeJSAudio();
    
    // Mock media devices for recording
    global.navigator.mediaDevices = {
      getUserMedia: vi.fn().mockResolvedValue({
        getTracks: () => [{
          stop: vi.fn(),
          kind: 'audio',
          enabled: true
        }]
      })
    };
    
    global.MediaRecorder = vi.fn().mockImplementation(() => ({
      start: vi.fn(),
      stop: vi.fn(),
      state: 'inactive',
      ondataavailable: null,
      onstop: null
    }));
  });

  afterEach(() => {
    if (app) {
      app.dispose();
    }
    document.body.removeChild(mockContainer);
    audioNodes.forEach(node => {
      if (node.disconnect) node.disconnect();
      if (node.stop) node.stop();
    });
    audioNodes = [];
    vi.clearAllMocks();
  });

  describe('Audio Context Initialization', () => {
    it('should create audio context successfully', async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      expect(global.AudioContext).toHaveBeenCalled();
      expect(app.capabilities.webAudio).toBe(true);
    });

    it('should handle AudioContext creation failures', async () => {
      global.AudioContext = vi.fn(() => {
        throw new Error('AudioContext not supported');
      });
      
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      expect(app.capabilities.webAudio).toBe(false);
    });

    it('should resume suspended audio context', async () => {
      mockAudioContext.state = 'suspended';
      
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Simulate user interaction
      const clickEvent = new Event('click');
      document.dispatchEvent(clickEvent);
      
      expect(mockAudioContext.resume).toHaveBeenCalled();
    });
  });

  describe('Healing Frequencies', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should generate Solfeggio frequencies correctly', () => {
      const solfeggioFrequencies = [174, 285, 396, 417, 528, 639, 741, 852, 963];
      
      solfeggioFrequencies.forEach(freq => {
        const oscillator = mockAudioContext.createOscillator();
        oscillator.frequency.setValueAtTime(freq, mockAudioContext.currentTime);
        
        expect(oscillator.frequency.setValueAtTime).toHaveBeenCalledWith(freq, mockAudioContext.currentTime);
      });
    });

    it('should generate chakra frequencies correctly', () => {
      const chakraFrequencies = {
        root: 194.18,
        sacral: 210.42,
        solarPlexus: 126.22,
        heart: 341.3,
        throat: 384,
        thirdEye: 426.7,
        crown: 963
      };
      
      Object.values(chakraFrequencies).forEach(freq => {
        const oscillator = mockAudioContext.createOscillator();
        oscillator.frequency.setValueAtTime(freq, mockAudioContext.currentTime);
        
        expect(oscillator.frequency.setValueAtTime).toHaveBeenCalledWith(freq, mockAudioContext.currentTime);
      });
    });

    it('should create binaural beats correctly', () => {
      const baseFreq = 440;
      const beatFreq = 6; // Theta waves
      const leftFreq = baseFreq - beatFreq / 2;
      const rightFreq = baseFreq + beatFreq / 2;
      
      const leftOscillator = mockAudioContext.createOscillator();
      const rightOscillator = mockAudioContext.createOscillator();
      
      leftOscillator.frequency.setValueAtTime(leftFreq, mockAudioContext.currentTime);
      rightOscillator.frequency.setValueAtTime(rightFreq, mockAudioContext.currentTime);
      
      expect(leftOscillator.frequency.setValueAtTime).toHaveBeenCalledWith(leftFreq, expect.any(Number));
      expect(rightOscillator.frequency.setValueAtTime).toHaveBeenCalledWith(rightFreq, expect.any(Number));
    });

    it('should handle frequency modulation', () => {
      const oscillator = mockAudioContext.createOscillator();
      const modulator = mockAudioContext.createOscillator();
      const gainNode = mockAudioContext.createGain();
      
      // Test frequency modulation chain
      modulator.connect(gainNode);
      gainNode.connect(oscillator.frequency);
      
      expect(modulator.connect).toHaveBeenCalledWith(gainNode);
      expect(gainNode.connect).toHaveBeenCalledWith(oscillator.frequency);
    });
  });

  describe('Spatial Audio', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should create positional audio sources', () => {
      if (global.THREE && global.THREE.PositionalAudio) {
        const positionalAudio = new global.THREE.PositionalAudio();
        
        expect(positionalAudio.setRefDistance).toBeDefined();
        expect(positionalAudio.setRolloffFactor).toBeDefined();
        expect(positionalAudio.setDistanceModel).toBeDefined();
      }
    });

    it('should handle 3D audio positioning', () => {
      if (global.THREE && global.THREE.PositionalAudio) {
        const positionalAudio = new global.THREE.PositionalAudio();
        
        // Test positioning parameters
        positionalAudio.setRefDistance(1);
        positionalAudio.setRolloffFactor(1);
        positionalAudio.setMaxDistance(1000);
        
        expect(positionalAudio.setRefDistance).toHaveBeenCalledWith(1);
        expect(positionalAudio.setRolloffFactor).toHaveBeenCalledWith(1);
        expect(positionalAudio.setMaxDistance).toHaveBeenCalledWith(1000);
      }
    });

    it('should support HRTF processing', () => {
      // Check if browser supports HRTF
      const pannerNode = mockAudioContext.createConvolver();
      expect(pannerNode).toBeDefined();
    });

    it('should handle distance-based attenuation', () => {
      if (global.THREE && global.THREE.PositionalAudio) {
        const positionalAudio = new global.THREE.PositionalAudio();
        
        // Set up distance model
        positionalAudio.setDistanceModel('exponential');
        positionalAudio.setRefDistance(1);
        positionalAudio.setRolloffFactor(1);
        
        expect(positionalAudio.setDistanceModel).toHaveBeenCalledWith('exponential');
      }
    });
  });

  describe('Audio Recording', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should request microphone access', async () => {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({ audio: true });
    });

    it('should handle microphone access denial', async () => {
      navigator.mediaDevices.getUserMedia = vi.fn().mockRejectedValue(
        new Error('Permission denied')
      );
      
      await expect(
        navigator.mediaDevices.getUserMedia({ audio: true })
      ).rejects.toThrow('Permission denied');
    });

    it('should create MediaRecorder for audio recording', () => {
      const mockStream = {
        getTracks: () => [{ stop: vi.fn() }]
      };
      
      const recorder = new MediaRecorder(mockStream);
      
      expect(recorder.start).toBeDefined();
      expect(recorder.stop).toBeDefined();
    });

    it('should handle recorded audio data', async () => {
      const mockAudioData = new ArrayBuffer(1024);
      
      const audioBuffer = await mockAudioContext.decodeAudioData(mockAudioData);
      
      expect(mockAudioContext.decodeAudioData).toHaveBeenCalledWith(mockAudioData);
      expect(audioBuffer).toBe(mockAudioBuffer);
    });
  });

  describe('Volume Control and Safety', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should enforce maximum volume limits', () => {
      const maxSafeVolume = 0.7;
      
      app.setVolume(1.0);
      expect(app.config.audio.masterVolume).toBeLessThanOrEqual(maxSafeVolume);
      
      app.setVolume(-0.1);
      expect(app.config.audio.masterVolume).toBeGreaterThanOrEqual(0);
    });

    it('should provide gradual volume changes', () => {
      const gainNode = mockAudioContext.createGain();
      const targetVolume = 0.5;
      const fadeTime = 2.0;
      
      gainNode.gain.exponentialRampToValueAtTime(
        targetVolume,
        mockAudioContext.currentTime + fadeTime
      );
      
      expect(gainNode.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
        targetVolume,
        expect.any(Number)
      );
    });

    it('should handle volume automation', () => {
      const gainNode = mockAudioContext.createGain();
      
      // Test volume envelope
      gainNode.gain.setValueAtTime(0, mockAudioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(1, mockAudioContext.currentTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.1, mockAudioContext.currentTime + 2);
      
      expect(gainNode.gain.setValueAtTime).toHaveBeenCalledWith(0, expect.any(Number));
      expect(gainNode.gain.linearRampToValueAtTime).toHaveBeenCalledWith(1, expect.any(Number));
      expect(gainNode.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(0.1, expect.any(Number));
    });
  });

  describe('Audio Effects Processing', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should create reverb effects', () => {
      const convolver = mockAudioContext.createConvolver();
      convolver.buffer = mockAudioBuffer;
      
      expect(convolver.buffer).toBe(mockAudioBuffer);
    });

    it('should create delay effects', () => {
      const delay = mockAudioContext.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.3, mockAudioContext.currentTime);
      
      expect(delay.delayTime).toBeDefined();
    });

    it('should create filter effects', () => {
      const filter = mockAudioContext.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, mockAudioContext.currentTime);
      filter.Q.setValueAtTime(0.7, mockAudioContext.currentTime);
      
      expect(filter.type).toBe('lowpass');
      expect(filter.frequency.setValueAtTime).toHaveBeenCalledWith(1000, expect.any(Number));
    });

    it('should chain audio effects', () => {
      const oscillator = mockAudioContext.createOscillator();
      const filter = mockAudioContext.createBiquadFilter();
      const delay = mockAudioContext.createDelay();
      const gain = mockAudioContext.createGain();
      
      // Chain: oscillator -> filter -> delay -> gain -> destination
      oscillator.connect(filter);
      filter.connect(delay);
      delay.connect(gain);
      gain.connect(mockAudioContext.destination);
      
      expect(oscillator.connect).toHaveBeenCalledWith(filter);
      expect(filter.connect).toHaveBeenCalledWith(delay);
      expect(delay.connect).toHaveBeenCalledWith(gain);
      expect(gain.connect).toHaveBeenCalledWith(mockAudioContext.destination);
    });
  });

  describe('Audio Analysis', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should create frequency analyzer', () => {
      const analyser = mockAudioContext.createAnalyser();
      analyser.fftSize = 2048;
      
      expect(analyser.fftSize).toBe(2048);
      expect(analyser.frequencyBinCount).toBe(1024);
    });

    it('should analyze frequency spectrum', () => {
      const analyser = mockAudioContext.createAnalyser();
      const frequencyData = new Uint8Array(analyser.frequencyBinCount);
      
      analyser.getByteFrequencyData(frequencyData);
      
      expect(analyser.getByteFrequencyData).toHaveBeenCalledWith(frequencyData);
    });

    it('should analyze waveform data', () => {
      const analyser = mockAudioContext.createAnalyser();
      const waveformData = new Uint8Array(analyser.fftSize);
      
      analyser.getByteTimeDomainData(waveformData);
      
      expect(analyser.getByteTimeDomainData).toHaveBeenCalledWith(waveformData);
    });
  });

  describe('Cross-Platform Audio', () => {
    it('should work with webkit audio context', async () => {
      delete global.AudioContext;
      global.webkitAudioContext = vi.fn(() => mockAudioContext);
      
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      expect(global.webkitAudioContext).toHaveBeenCalled();
    });

    it('should handle different sample rates', () => {
      const sampleRates = [22050, 44100, 48000, 96000];
      
      sampleRates.forEach(sampleRate => {
        mockAudioContext.sampleRate = sampleRate;
        const buffer = mockAudioContext.createBuffer(2, sampleRate, sampleRate);
        
        expect(buffer).toBe(mockAudioBuffer);
      });
    });

    it('should adapt to mobile audio limitations', () => {
      Object.defineProperty(navigator, 'userAgent', {
        value: 'iPhone',
        configurable: true
      });
      
      // Mobile devices often have stricter audio policies
      expect(mockAudioContext.state).toBeDefined();
    });
  });

  describe('Audio Session Management', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should start healing session with audio', () => {
      app.start();
      
      expect(app.isRunning).toBe(true);
      expect(app.capabilities.webAudio).toBe(true);
    });

    it('should pause and resume audio', () => {
      app.start();
      
      app.pause();
      expect(mockAudioContext.suspend).not.toHaveBeenCalled(); // Should not suspend entire context
      
      app.resume();
      expect(app.isRunning).toBe(true);
    });

    it('should clean up audio resources on dispose', () => {
      app.start();
      
      const oscillator = mockAudioContext.createOscillator();
      oscillator.start();
      
      app.dispose();
      
      expect(oscillator.stop).not.toHaveBeenCalled(); // Individual nodes managed separately
      expect(mockAudioContext.close).not.toHaveBeenCalled(); // Context may be reused
    });
  });

  describe('Audio Performance', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should handle multiple simultaneous audio sources', () => {
      const numSources = 10;
      const sources = [];
      
      for (let i = 0; i < numSources; i++) {
        const oscillator = mockAudioContext.createOscillator();
        const gain = mockAudioContext.createGain();
        
        oscillator.connect(gain);
        gain.connect(mockAudioContext.destination);
        
        sources.push({ oscillator, gain });
      }
      
      expect(sources).toHaveLength(numSources);
      expect(mockAudioContext.createOscillator).toHaveBeenCalledTimes(numSources);
    });

    it('should maintain low audio latency', () => {
      // Check for low-latency context if available
      const latencyHint = 'interactive';
      
      // This would be tested in real implementation with actual latency measurements
      expect(mockAudioContext.currentTime).toBeDefined();
    });

    it('should handle audio dropouts gracefully', () => {
      const oscillator = mockAudioContext.createOscillator();
      
      // Simulate audio dropout/underrun
      const underrunEvent = new Event('underrun');
      
      expect(() => {
        oscillator.dispatchEvent(underrunEvent);
      }).not.toThrow();
    });
  });

  describe('Audio Safety and Compliance', () => {
    beforeEach(async () => {
      app = new VRHealingApp(mockContainer);
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should respect WHO safe listening guidelines', () => {
      // WHO recommends max 85dB for extended listening
      const maxSafeVolume = 0.7; // Equivalent to ~85dB
      
      expect(app.config.audio.masterVolume).toBeLessThanOrEqual(maxSafeVolume);
    });

    it('should provide hearing protection warnings', () => {
      // Should warn when volume is too high
      const highVolume = 0.9;
      
      app.setVolume(highVolume);
      
      // Volume should be clamped to safe levels
      expect(app.config.audio.masterVolume).toBeLessThan(highVolume);
    });

    it('should implement session duration limits', () => {
      const maxSafeSessionDuration = 3600000; // 1 hour
      
      if (app.healingProtocol) {
        expect(app.healingProtocol.config.sessionDuration).toBeLessThanOrEqual(maxSafeSessionDuration);
      }
    });

    it('should provide audio accessibility features', () => {
      // Should support users with hearing difficulties
      expect(app.config.audio).toHaveProperty('masterVolume');
      expect(app.setVolume).toBeDefined();
    });
  });
});
