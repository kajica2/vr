/**
 * HealingInterface - VR user interface for healing session controls
 * Provides immersive controls for frequency selection, protocol management, and collaboration
 */

import THREE from '../three-unified.js';

export class HealingInterface {
    constructor(vrApp) {
        this.vrApp = vrApp;
        this.scene = vrApp.scene;
        this.camera = vrApp.camera;

        // Interface elements
        this.interfaceGroup = new THREE.Group();
        this.panels = new Map();
        this.buttons = new Map();
        this.sliders = new Map();

        // State
        this.isVisible = true;
        this.activePanel = 'main';
        this.selectedFrequency = 528;
        this.selectedProtocol = 'solfeggio';

        // Interaction
        this.raycaster = new THREE.Raycaster();
        this.interactables = [];

        // Materials
        this.materials = this.createMaterials();

        // Layout configuration
        this.layout = {
            distance: 2.5, // Distance from user
            height: 1.6,   // Eye level
            panelWidth: 1.2,
            panelHeight: 0.8,
            buttonSize: 0.15,
            spacing: 0.05
        };
    }

    async init() {
        this.createMainPanel();
        this.createFrequencyPanel();
        this.createProtocolPanel();
        this.createCollaborationPanel();
        this.createSettingsPanel();

        // Position interface in front of user
        this.interfaceGroup.position.set(0, this.layout.height, -this.layout.distance);
        this.scene.add(this.interfaceGroup);

        // Show main panel by default
        this.showPanel('main');

        console.log('🎛️ Healing Interface initialized');
    }

    createMaterials() {
        return {
            panel: new THREE.MeshBasicMaterial({
                color: 0x001122,
                transparent: true,
                opacity: 0.8
            }),

            panelFrame: new THREE.MeshBasicMaterial({
                color: 0x4fc3f7,
                transparent: true,
                opacity: 0.6
            }),

            button: new THREE.MeshBasicMaterial({
                color: 0x2196f3,
                transparent: true,
                opacity: 0.8
            }),

            buttonHover: new THREE.MeshBasicMaterial({
                color: 0x64b5f6,
                transparent: true,
                opacity: 0.9
            }),

            buttonActive: new THREE.MeshBasicMaterial({
                color: 0x4fc3f7,
                transparent: true,
                opacity: 1.0
            }),

            text: new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.9
            }),

            slider: new THREE.MeshBasicMaterial({
                color: 0x4fc3f7,
                transparent: true,
                opacity: 0.8
            }),

            sliderTrack: new THREE.MeshBasicMaterial({
                color: 0x333333,
                transparent: true,
                opacity: 0.6
            })
        };
    }

    createMainPanel() {
        const panel = this.createPanel('main', 'Healing Control Center');

        // Frequency display
        const frequencyDisplay = this.createFrequencyDisplay();
        frequencyDisplay.position.set(0, 0.25, 0.01);
        panel.add(frequencyDisplay);

        // Protocol buttons
        const protocolButtons = this.createProtocolButtons();
        protocolButtons.position.set(0, 0, 0.01);
        panel.add(protocolButtons);

        // Quick actions
        const quickActions = this.createQuickActions();
        quickActions.position.set(0, -0.25, 0.01);
        panel.add(quickActions);

        this.panels.set('main', panel);
        this.interfaceGroup.add(panel);
    }

    createFrequencyPanel() {
        const panel = this.createPanel('frequency', 'Frequency Selection');

        // Solfeggio frequency buttons
        const solfeggioFreqs = [174, 285, 396, 417, 528, 639, 741, 852, 963];
        const frequencyGrid = new THREE.Group();

        solfeggioFreqs.forEach((freq, index) => {
            const row = Math.floor(index / 3);
            const col = index % 3;
            const x = (col - 1) * 0.3;
            const y = (1 - row) * 0.2;

            const button = this.createButton(`${freq}Hz`, () => {
                this.setFrequency(freq);
            });
            button.position.set(x, y, 0);
            button.userData = { frequency: freq, type: 'frequency' };

            frequencyGrid.add(button);
            this.interactables.push(button);
        });

        frequencyGrid.position.set(0, 0.1, 0.01);
        panel.add(frequencyGrid);

        // Custom frequency slider
        const customSlider = this.createFrequencySlider();
        customSlider.position.set(0, -0.25, 0.01);
        panel.add(customSlider);

        // Back button
        const backButton = this.createButton('Back', () => {
            this.showPanel('main');
        });
        backButton.position.set(0, -0.35, 0.01);
        panel.add(backButton);
        this.interactables.push(backButton);

        this.panels.set('frequency', panel);
        this.interfaceGroup.add(panel);
    }

    createProtocolPanel() {
        const panel = this.createPanel('protocol', 'Healing Protocols');

        const protocols = [
            { name: 'Solfeggio', duration: '54min', description: 'Complete frequency journey' },
            { name: 'Chakra', duration: '45min', description: 'Energy center balancing' },
            { name: 'Healing Focus', duration: '30min', description: 'Targeted healing' },
            { name: 'Rapid Relief', duration: '15min', description: 'Quick therapeutic session' }
        ];

        protocols.forEach((protocol, index) => {
            const protocolButton = this.createProtocolButton(protocol);
            protocolButton.position.set(0, 0.25 - index * 0.15, 0.01);
            panel.add(protocolButton);
            this.interactables.push(protocolButton);
        });

        // Back button
        const backButton = this.createButton('Back', () => {
            this.showPanel('main');
        });
        backButton.position.set(0, -0.35, 0.01);
        panel.add(backButton);
        this.interactables.push(backButton);

        this.panels.set('protocol', panel);
        this.interfaceGroup.add(panel);
    }

    createCollaborationPanel() {
        const panel = this.createPanel('collaboration', 'Collaboration');

        // Session info
        const sessionInfo = this.createSessionInfo();
        sessionInfo.position.set(0, 0.25, 0.01);
        panel.add(sessionInfo);

        // Participants list
        const participantsList = this.createParticipantsList();
        participantsList.position.set(0, 0, 0.01);
        panel.add(participantsList);

        // Session controls
        const sessionControls = this.createSessionControls();
        sessionControls.position.set(0, -0.25, 0.01);
        panel.add(sessionControls);

        // Back button
        const backButton = this.createButton('Back', () => {
            this.showPanel('main');
        });
        backButton.position.set(0, -0.35, 0.01);
        panel.add(backButton);
        this.interactables.push(backButton);

        this.panels.set('collaboration', panel);
        this.interfaceGroup.add(panel);
    }

    createSettingsPanel() {
        const panel = this.createPanel('settings', 'Settings');

        // Volume controls
        const volumeControls = this.createVolumeControls();
        volumeControls.position.set(0, 0.2, 0.01);
        panel.add(volumeControls);

        // Performance settings
        const performanceSettings = this.createPerformanceSettings();
        performanceSettings.position.set(0, 0, 0.01);
        panel.add(performanceSettings);

        // Visual settings
        const visualSettings = this.createVisualSettings();
        visualSettings.position.set(0, -0.2, 0.01);
        panel.add(visualSettings);

        // Back button
        const backButton = this.createButton('Back', () => {
            this.showPanel('main');
        });
        backButton.position.set(0, -0.35, 0.01);
        panel.add(backButton);
        this.interactables.push(backButton);

        this.panels.set('settings', panel);
        this.interfaceGroup.add(panel);
    }

    createPanel(id, title) {
        const group = new THREE.Group();

        // Background panel
        const panelGeometry = new THREE.PlaneGeometry(this.layout.panelWidth, this.layout.panelHeight);
        const panelMesh = new THREE.Mesh(panelGeometry, this.materials.panel);
        group.add(panelMesh);

        // Frame
        const frameGeometry = new THREE.PlaneGeometry(
            this.layout.panelWidth + 0.02,
            this.layout.panelHeight + 0.02
        );
        const frameMesh = new THREE.Mesh(frameGeometry, this.materials.panelFrame);
        frameMesh.position.z = -0.001;
        group.add(frameMesh);

        // Title
        if (title) {
            const titleText = this.createText(title, 0.06);
            titleText.position.set(0, this.layout.panelHeight / 2 - 0.1, 0.01);
            group.add(titleText);
        }

        group.visible = false;
        return group;
    }

    createButton(text, onClick, size = this.layout.buttonSize) {
        const group = new THREE.Group();

        // Button background
        const buttonGeometry = new THREE.PlaneGeometry(size * 3, size);
        const buttonMesh = new THREE.Mesh(buttonGeometry, this.materials.button);
        group.add(buttonMesh);

        // Button text
        const buttonText = this.createText(text, 0.03);
        buttonText.position.z = 0.001;
        group.add(buttonText);

        // Interaction data
        group.userData = {
            type: 'button',
            onClick,
            originalMaterial: this.materials.button,
            hoverMaterial: this.materials.buttonHover,
            mesh: buttonMesh
        };

        return group;
    }

    createText(text, size) {
        // Simple text creation using plane geometry with canvas texture
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = 512;
        canvas.height = 128;

        context.fillStyle = 'white';
        context.font = `${size * 400}px Arial`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, canvas.width / 2, canvas.height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        const material = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true
        });

        const geometry = new THREE.PlaneGeometry(size * 4, size);
        const mesh = new THREE.Mesh(geometry, material);

        return mesh;
    }

    createFrequencyDisplay() {
        const group = new THREE.Group();

        // Current frequency text
        const frequencyText = this.createText(`${this.selectedFrequency} Hz`, 0.08);
        group.add(frequencyText);

        // Frequency info
        const info = this.getFrequencyInfo(this.selectedFrequency);
        const infoText = this.createText(info.name, 0.04);
        infoText.position.y = -0.08;
        group.add(infoText);

        group.userData = { type: 'frequencyDisplay', frequencyText, infoText };
        return group;
    }

    createProtocolButtons() {
        const group = new THREE.Group();

        const buttons = [
            { label: 'Frequencies', action: () => this.showPanel('frequency') },
            { label: 'Protocols', action: () => this.showPanel('protocol') },
            { label: 'Collaborate', action: () => this.showPanel('collaboration') },
            { label: 'Settings', action: () => this.showPanel('settings') }
        ];

        buttons.forEach((btn, index) => {
            const button = this.createButton(btn.label, btn.action);
            button.position.set((index - 1.5) * 0.3, 0, 0);
            group.add(button);
            this.interactables.push(button);
        });

        return group;
    }

    createQuickActions() {
        const group = new THREE.Group();

        const startButton = this.createButton('Start Healing', () => {
            this.vrApp.startHealingSession();
        }, 0.2);
        startButton.position.set(-0.3, 0, 0);
        group.add(startButton);
        this.interactables.push(startButton);

        const stopButton = this.createButton('Stop Healing', () => {
            this.vrApp.endHealingSession();
        }, 0.2);
        stopButton.position.set(0.3, 0, 0);
        group.add(stopButton);
        this.interactables.push(stopButton);

        return group;
    }

    createFrequencySlider() {
        const group = new THREE.Group();

        // Slider track
        const trackGeometry = new THREE.PlaneGeometry(0.6, 0.02);
        const trackMesh = new THREE.Mesh(trackGeometry, this.materials.sliderTrack);
        group.add(trackMesh);

        // Slider handle
        const handleGeometry = new THREE.PlaneGeometry(0.04, 0.06);
        const handleMesh = new THREE.Mesh(handleGeometry, this.materials.slider);
        handleMesh.position.z = 0.001;
        group.add(handleMesh);

        // Labels
        const minLabel = this.createText('100Hz', 0.02);
        minLabel.position.set(-0.35, 0, 0);
        group.add(minLabel);

        const maxLabel = this.createText('1000Hz', 0.02);
        maxLabel.position.set(0.35, 0, 0);
        group.add(maxLabel);

        group.userData = {
            type: 'slider',
            handle: handleMesh,
            track: trackMesh,
            min: 100,
            max: 1000,
            value: this.selectedFrequency
        };

        this.sliders.set('customFrequency', group);
        this.interactables.push(group);

        return group;
    }

    createProtocolButton(protocol) {
        const group = new THREE.Group();

        // Main button
        const button = this.createButton(protocol.name, () => {
            this.startProtocol(protocol.name.toLowerCase());
        }, 0.12);
        group.add(button);

        // Duration label
        const durationText = this.createText(protocol.duration, 0.025);
        durationText.position.set(0.25, 0.03, 0);
        group.add(durationText);

        // Description
        const descText = this.createText(protocol.description, 0.02);
        descText.position.set(0, -0.06, 0);
        group.add(descText);

        this.interactables.push(button);
        return group;
    }

    createSessionInfo() {
        const group = new THREE.Group();

        const sessionText = this.createText('Session: Not Connected', 0.04);
        group.add(sessionText);

        group.userData = { type: 'sessionInfo', sessionText };
        return group;
    }

    createParticipantsList() {
        const group = new THREE.Group();

        const participantsText = this.createText('Participants: 1', 0.03);
        group.add(participantsText);

        group.userData = { type: 'participantsList', participantsText };
        return group;
    }

    createSessionControls() {
        const group = new THREE.Group();

        const createButton = this.createButton('Create Session', () => {
            this.createCollaborationSession();
        });
        createButton.position.set(-0.2, 0, 0);
        group.add(createButton);
        this.interactables.push(createButton);

        const joinButton = this.createButton('Join Session', () => {
            this.joinCollaborationSession();
        });
        joinButton.position.set(0.2, 0, 0);
        group.add(joinButton);
        this.interactables.push(joinButton);

        return group;
    }

    createVolumeControls() {
        const group = new THREE.Group();

        const volumeSlider = this.createSlider('volume', 0, 1, 0.7);
        volumeSlider.position.set(0, 0, 0);
        group.add(volumeSlider);

        const label = this.createText('Volume', 0.03);
        label.position.set(0, 0.08, 0);
        group.add(label);

        return group;
    }

    createPerformanceSettings() {
        const group = new THREE.Group();

        const qualityButton = this.createButton('Quality: High', () => {
            this.toggleQuality();
        });
        group.add(qualityButton);
        this.interactables.push(qualityButton);

        return group;
    }

    createVisualSettings() {
        const group = new THREE.Group();

        const particlesButton = this.createButton('Particles: On', () => {
            this.toggleParticles();
        });
        group.add(particlesButton);
        this.interactables.push(particlesButton);

        return group;
    }

    createSlider(id, min, max, value) {
        const group = new THREE.Group();

        // Track
        const trackGeometry = new THREE.PlaneGeometry(0.4, 0.02);
        const trackMesh = new THREE.Mesh(trackGeometry, this.materials.sliderTrack);
        group.add(trackMesh);

        // Handle
        const handleGeometry = new THREE.PlaneGeometry(0.03, 0.05);
        const handleMesh = new THREE.Mesh(handleGeometry, this.materials.slider);
        const normalizedValue = (value - min) / (max - min);
        handleMesh.position.x = (normalizedValue - 0.5) * 0.4;
        handleMesh.position.z = 0.001;
        group.add(handleMesh);

        group.userData = {
            type: 'slider',
            id,
            handle: handleMesh,
            track: trackMesh,
            min,
            max,
            value
        };

        this.sliders.set(id, group);
        this.interactables.push(group);

        return group;
    }

    // Interface actions
    showPanel(panelId) {
        this.panels.forEach((panel, id) => {
            panel.visible = id === panelId;
        });
        this.activePanel = panelId;
    }

    setFrequency(frequency) {
        this.selectedFrequency = frequency;
        this.vrApp.audioEngine.setFrequency(frequency);
        this.vrApp.sacredGeometry.setFrequency(frequency);

        // Update frequency display
        const mainPanel = this.panels.get('main');
        if (mainPanel) {
            const frequencyDisplay = mainPanel.children.find(child =>
                child.userData.type === 'frequencyDisplay'
            );
            if (frequencyDisplay) {
                // Update text (simplified - in production, update canvas texture)
                console.log(`🎵 Frequency set to ${frequency}Hz`);
            }
        }
    }

    startProtocol(protocolName) {
        console.log(`🌟 Starting ${protocolName} protocol`);

        switch (protocolName) {
            case 'solfeggio':
                this.vrApp.audioEngine.startSolfeggioSession();
                break;
            case 'chakra':
                this.vrApp.audioEngine.startChakraSession();
                break;
            case 'healing focus':
                this.setFrequency(528);
                this.vrApp.startHealingSession();
                break;
            case 'rapid relief':
                this.startRapidRelief();
                break;
        }

        this.showPanel('main');
    }

    startRapidRelief() {
        const frequencies = [285, 528, 741];
        let currentIndex = 0;

        const playNext = () => {
            if (currentIndex < frequencies.length) {
                this.setFrequency(frequencies[currentIndex]);
                currentIndex++;
                setTimeout(playNext, 5 * 60 * 1000); // 5 minutes each
            }
        };

        this.vrApp.startHealingSession();
        playNext();
    }

    async createCollaborationSession() {
        try {
            const sessionId = await this.vrApp.collaboration.createSession({
                name: 'VR Healing Session',
                maxParticipants: 8,
                healingProtocol: this.selectedProtocol
            });
            console.log(`🏠 Created session: ${sessionId}`);
        } catch (error) {
            console.error('❌ Failed to create session:', error);
        }
    }

    async joinCollaborationSession() {
        // In a real implementation, this would show a session browser or prompt for session ID
        const sessionId = prompt('Enter Session ID:');
        if (sessionId) {
            try {
                await this.vrApp.collaboration.joinSession(sessionId);
                console.log(`👥 Joined session: ${sessionId}`);
            } catch (error) {
                console.error('❌ Failed to join session:', error);
            }
        }
    }

    toggleQuality() {
        // Toggle between quality levels
        console.log('🎮 Quality setting toggled');
    }

    toggleParticles() {
        // Toggle particle systems
        console.log('✨ Particles toggled');
    }

    getFrequencyInfo(frequency) {
        const frequencies = {
            174: { name: 'Foundation', description: 'Pain relief' },
            285: { name: 'Quantum Cognition', description: 'Cellular healing' },
            396: { name: 'Liberation', description: 'Fear release' },
            417: { name: 'Resonance', description: 'Change facilitation' },
            528: { name: 'Transformation', description: 'Love frequency' },
            639: { name: 'Connection', description: 'Relationships' },
            741: { name: 'Expression', description: 'Awakening intuition' },
            852: { name: 'Awareness', description: 'Spiritual order' },
            963: { name: 'Unity', description: 'Divine connection' }
        };

        return frequencies[frequency] || { name: 'Custom', description: 'Custom frequency' };
    }

    // Interaction handling
    handleControllerInteraction(controller, event) {
        if (event.type === 'selectstart') {
            this.handleControllerSelect(controller);
        }
    }

    handleControllerSelect(controller) {
        // Cast ray from controller
        const tempMatrix = new THREE.Matrix4();
        tempMatrix.identity().extractRotation(controller.matrixWorld);

        this.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
        this.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

        const intersects = this.raycaster.intersectObjects(this.interactables, true);

        if (intersects.length > 0) {
            const intersectedObject = intersects[0].object.parent;
            const userData = intersectedObject.userData;

            if (userData.type === 'button' && userData.onClick) {
                userData.onClick();
                this.animateButtonPress(intersectedObject);
            } else if (userData.type === 'slider') {
                this.handleSliderInteraction(intersectedObject, intersects[0].point);
            }
        }
    }

    handleSliderInteraction(slider, point) {
        const userData = slider.userData;
        const track = userData.track;
        const handle = userData.handle;

        // Convert point to local coordinates
        const localPoint = track.worldToLocal(point.clone());
        const normalizedValue = (localPoint.x + 0.2) / 0.4; // Assuming track width of 0.4
        const clampedValue = Math.max(0, Math.min(1, normalizedValue));

        // Update handle position
        handle.position.x = (clampedValue - 0.5) * 0.4;

        // Update value
        userData.value = userData.min + clampedValue * (userData.max - userData.min);

        // Apply setting based on slider ID
        this.applySliderValue(userData.id, userData.value);
    }

    applySliderValue(sliderId, value) {
        switch (sliderId) {
            case 'volume':
                this.vrApp.audioEngine.setVolume(value);
                break;
            case 'customFrequency':
                this.setFrequency(Math.round(value));
                break;
        }
    }

    animateButtonPress(button) {
        const originalScale = button.scale.clone();
        button.scale.multiplyScalar(0.9);

        setTimeout(() => {
            button.scale.copy(originalScale);
        }, 100);
    }

    // Update method
    update(deltaTime) {
        // Update interface animations
        if (this.isVisible) {
            // Gentle floating animation
            const time = Date.now() * 0.001;
            this.interfaceGroup.position.y = this.layout.height + Math.sin(time * 0.5) * 0.02;

            // Update dynamic content
            this.updateDynamicContent();
        }
    }

    updateDynamicContent() {
        // Update session info
        const collaborationPanel = this.panels.get('collaboration');
        if (collaborationPanel && collaborationPanel.visible) {
            // Update participant count, session status, etc.
        }

        // Update frequency display
        const mainPanel = this.panels.get('main');
        if (mainPanel && mainPanel.visible) {
            // Update current frequency display
        }
    }

    // Visibility control
    show() {
        this.isVisible = true;
        this.interfaceGroup.visible = true;
    }

    hide() {
        this.isVisible = false;
        this.interfaceGroup.visible = false;
    }

    toggle() {
        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }
    }

    // Cleanup
    dispose() {
        this.scene.remove(this.interfaceGroup);

        // Dispose materials
        Object.values(this.materials).forEach(material => {
            material.dispose();
        });

        console.log('🎛️ Healing Interface disposed');
    }
}