# 🔮 VR Spatial Healing Protocol

An immersive WebXR application that combines sacred geometry, healing frequencies, and spatial audio for transformative healing experiences.

## ✨ Features

### 🎧 Advanced Audio System
- **Solfeggio Frequencies**: 174Hz to 963Hz healing tones
- **Binaural Beats**: Brainwave entrainment (Delta, Theta, Alpha, Beta, Gamma)
- **Spatial Audio**: 3D positioned healing sources with HRTF processing
- **Chakra Frequencies**: Energy center-specific tone therapy

### 🌌 Sacred Geometry Visualization
- **Dynamic Patterns**: Flower of Life, Metatron's Cube, Torus Fields
- **Platonic Solids**: Tetrahedron, Cube, Octahedron, Dodecahedron, Icosahedron
- **Fibonacci Spirals**: Golden ratio sacred mathematics
- **Mandala Formations**: Rotating lotus patterns

### ✨ Particle Healing Systems
- **GPU-Accelerated**: High-performance particle rendering
- **Chakra Activation**: Color-coded energy center visualization
- **Healing Bursts**: Interactive energy release effects
- **Ambient Energy**: Continuous healing particle flows

### 👥 Real-time Collaboration
- **Firebase Integration**: Multi-user healing sessions
- **Presence System**: See other participants in real-time
- **Synchronized Experiences**: Shared frequency and geometry states
- **Session Management**: Create, join, and manage healing circles

### 📱 Device Compatibility
- **Meta Quest**: Native WebXR support
- **Desktop VR**: PC-based headset compatibility
- **Mobile AR**: Smartphone augmented reality mode
- **Browser Fallback**: 2D experience for unsupported devices

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- A WebXR-compatible browser (Chrome, Edge, Firefox Reality)
- VR headset (recommended) or smartphone for AR mode

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/vr-spatial-healing-protocol.git
cd vr-spatial-healing-protocol

# Install dependencies
npm install

# Start development server
npm run dev
```

### Environment Setup

1. Copy the example environment file:
```bash
cp config/.env.example config/.env
```

2. Configure Firebase (optional, for collaboration):
```env
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_PROJECT_ID=your_project_id
# ... other Firebase config
```

3. Start the application:
```bash
npm run dev
```

4. Open your browser to `https://localhost:3000`

## 🎮 Usage

### Basic Controls
- **VR Controllers**: Point and click to interact
- **Keyboard Shortcuts**:
  - `Space`: Toggle healing session
  - `H`: Trigger healing burst
  - `G`: Change sacred geometry pattern
  - `1-9`: Set Solfeggio frequencies
  - `Ctrl+P`: Toggle performance monitor

### Healing Protocols

#### 1. Solfeggio Journey (54 minutes)
Complete frequency progression through all 9 Solfeggio tones:
```
174Hz (6min) → 285Hz (6min) → 396Hz (6min) → 417Hz (6min) → 528Hz (6min)
→ 639Hz (6min) → 741Hz (6min) → 852Hz (6min) → 963Hz (6min)
```

#### 2. Chakra Balancing (45 minutes)
Energy center activation sequence:
```
Root (396Hz, 5min) → Sacral (417Hz, 5min) → Solar Plexus (528Hz, 10min)
→ Heart (639Hz, 10min) → Throat (741Hz, 5min) → Third Eye (852Hz, 5min) → Crown (963Hz, 5min)
```

#### 3. Healing Focus (30 minutes)
Targeted healing with love frequency:
```
Preparation (174Hz, 5min) → Core Healing (528Hz, 20min) → Integration (741Hz, 5min)
```

#### 4. Rapid Relief (15 minutes)
Quick therapeutic session:
```
Cellular Healing (285Hz, 5min) → Love Frequency (528Hz, 5min) → Detoxification (741Hz, 5min)
```

### Collaboration Mode

1. **Create Session**:
   - Click "Create Session" in the collaboration panel
   - Share the session ID with participants
   - Set healing protocol and start session

2. **Join Session**:
   - Enter session ID when prompted
   - Sync with group healing frequency
   - Experience collective healing energy

## 🛠️ Development

### Project Structure
```
vr-spatial-healing-protocol/
├── src/
│   ├── components/          # VR components
│   │   ├── VRHealingApp.js  # Main VR application
│   │   └── HealingInterface.js # UI controls
│   ├── systems/             # Core systems
│   │   ├── SacredGeometryGenerator.js
│   │   ├── HealingParticleSystem.js
│   │   └── FirebaseCollaboration.js
│   ├── audio/               # Audio processing
│   │   ├── AudioEngine.js   # Core audio system
│   │   └── SpatialAudioManager.js
│   └── utils/               # Utilities
│       └── PerformanceMonitor.js
├── docs/                    # Documentation
├── config/                  # Configuration files
├── assets/                  # Static assets
└── tests/                   # Test files
```

### Key Technologies
- **Three.js**: 3D graphics and WebXR
- **Tone.js**: Web Audio API abstraction
- **Firebase**: Real-time collaboration
- **Vite**: Build tool and dev server
- **WebXR**: Virtual/Augmented Reality APIs

### Performance Optimization

The application includes built-in performance monitoring and optimization:

- **Adaptive Quality**: Automatic quality adjustment based on device capability
- **GPU Particle Systems**: Hardware-accelerated particle rendering
- **Frustum Culling**: Only render visible objects
- **Level-of-Detail**: Distance-based model complexity
- **Memory Management**: Automatic cleanup of unused resources

### Testing

```bash
# Run unit tests
npm test

# Run in different VR environments
npm run test:quest     # Meta Quest optimization
npm run test:desktop   # Desktop VR testing
npm run test:mobile    # Mobile AR testing
```

## 🎵 Healing Frequency Reference

### Solfeggio Frequencies
| Frequency | Name | Effect | Chakra |
|-----------|------|--------|---------|
| 174 Hz | Foundation | Pain relief, security | - |
| 285 Hz | Quantum Cognition | Cellular healing | - |
| 396 Hz | Liberation | Fear release | Root |
| 417 Hz | Resonance | Change facilitation | Sacral |
| 528 Hz | Transformation | Love, DNA repair | Solar Plexus |
| 639 Hz | Connection | Relationships | Heart |
| 741 Hz | Expression | Awakening intuition | Throat |
| 852 Hz | Awareness | Spiritual order | Third Eye |
| 963 Hz | Unity | Divine connection | Crown |

### Binaural Beat States
| Range | State | Benefits |
|-------|-------|----------|
| 0.5-4 Hz | Delta | Deep healing, regeneration |
| 4-8 Hz | Theta | Meditation, emotional healing |
| 8-13 Hz | Alpha | Relaxation, stress reduction |
| 13-30 Hz | Beta | Focus, concentration |
| 30-100 Hz | Gamma | Higher consciousness |

## 🔧 Configuration

### Audio Settings
```javascript
// config/audio.js
export const audioConfig = {
  sampleRate: 48000,
  bufferSize: 4096,
  spatialAudio: true,
  masterVolume: 0.7,
  frequencyRange: [20, 20000]
};
```

### Performance Settings
```javascript
// config/performance.js
export const performanceConfig = {
  targetFPS: 90,
  pixelRatio: {
    mobile: 0.8,
    desktop: 1.2,
    quest: 1.0
  },
  particleCount: {
    low: 500,
    medium: 1000,
    high: 2000
  }
};
```

## 🌐 Browser Compatibility

| Browser | Desktop | Mobile | VR Support |
|---------|---------|--------|------------|
| Chrome | ✅ | ✅ | ✅ |
| Edge | ✅ | ✅ | ✅ |
| Firefox | ✅ | ⚠️ | ✅ |
| Safari | ⚠️ | ⚠️ | ❌ |

**Note**: WebXR requires HTTPS for security. Use the included development server for local testing.

## 🎯 Use Cases

### Personal Healing
- Stress reduction and relaxation
- Meditation enhancement
- Pain management support
- Sleep improvement

### Therapeutic Applications
- Sound therapy sessions
- Chakra balancing treatments
- PTSD and trauma therapy
- Addiction recovery support

### Spiritual Practice
- Guided meditation
- Energy healing
- Consciousness expansion
- Group ceremonies

### Research Applications
- Frequency healing studies
- VR therapy research
- Biofeedback experiments
- Consciousness research

## 🛡️ Safety & Precautions

### Medical Considerations
- Consult healthcare providers for serious conditions
- Not a substitute for medical treatment
- Individual sensitivity to frequencies varies
- Monitor exposure duration

### Technical Safety
- Start with low volume levels
- Take breaks during extended sessions
- Ensure proper VR headset fit
- Stay hydrated during sessions

### Contraindications
- Epilepsy or seizure disorders
- Pacemakers or medical implants
- Severe vestibular disorders
- Pregnancy (consult doctor)

## 📚 Scientific Background

### Research Support
- **Royal Rife**: Frequency healing pioneer
- **Dr. Leonard Horowitz**: 528Hz love frequency research
- **Dr. Masaru Emoto**: Water consciousness studies
- **Cymatics**: Visible sound vibration patterns

### Measurable Effects
- Heart rate variability improvement
- Brainwave entrainment (EEG)
- Stress marker reduction (cortisol)
- Pain response modulation

## 🤝 Contributing

We welcome contributions! Please read our [Contributing Guide](CONTRIBUTING.md) for details on our code of conduct and development process.

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Install dependencies: `npm install`
4. Start development server: `npm run dev`
5. Make your changes
6. Test thoroughly
7. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Three.js Community**: For excellent WebXR support
- **Tone.js**: For powerful Web Audio abstractions
- **Firebase**: For real-time collaboration infrastructure
- **Frequency Healing Researchers**: For scientific foundation
- **Sacred Geometry Artists**: For visual inspiration

## 📞 Support

- **Documentation**: [GitHub Wiki](https://github.com/your-username/vr-spatial-healing-protocol/wiki)
- **Issues**: [GitHub Issues](https://github.com/your-username/vr-spatial-healing-protocol/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-username/vr-spatial-healing-protocol/discussions)
- **Email**: support@vr-healing-protocol.com

---

### 🌟 Experience the Future of Healing

*"In the intersection of ancient wisdom and modern technology lies the potential for profound transformation."*

Start your healing journey today with the VR Spatial Healing Protocol.