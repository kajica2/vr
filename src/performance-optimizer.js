/**
 * VR Performance Optimizer
 * Comprehensive performance optimization system for 3D Spatial Healing Protocol VR
 */

class VRPerformanceOptimizer {
    constructor(renderer, scene, camera) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.stats = {
            frameRate: 90,
            frameTime: 0,
            droppedFrames: 0,
            memoryUsage: 0,
            drawCalls: 0,
            triangles: 0
        };
        
        this.qualitySettings = {
            high: { renderScale: 1.5, shadowMapSize: 2048, particleCount: 5000 },
            medium: { renderScale: 1.2, shadowMapSize: 1024, particleCount: 3000 },
            low: { renderScale: 0.8, shadowMapSize: 512, particleCount: 1000 },
            mobile: { renderScale: 0.6, shadowMapSize: 256, particleCount: 500 }
        };
        
        this.currentQuality = 'high';
        this.frameHistory = [];
        this.adaptiveQualityEnabled = true;
        
        this.initPerformanceMonitoring();
        this.setupAdaptiveQuality();
    }
    
    initPerformanceMonitoring() {
        // Frame rate monitoring
        this.frameCounter = 0;
        this.lastTime = performance.now();
        
        // Memory monitoring
        if (performance.memory) {
            this.memoryMonitor = setInterval(() => {
                this.stats.memoryUsage = performance.memory.usedJSHeapSize / 1024 / 1024;
            }, 1000);
        }
        
        // WebXR specific monitoring
        if (navigator.xr) {
            this.setupXRPerformanceMonitoring();
        }
    }
    
    setupXRPerformanceMonitoring() {
        // Monitor XR session performance
        const originalRequestAnimationFrame = this.renderer.setAnimationLoop.bind(this.renderer);
        this.renderer.setAnimationLoop = (callback) => {
            originalRequestAnimationFrame((timestamp, frame) => {
                this.updatePerformanceStats(timestamp, frame);
                callback(timestamp, frame);
            });
        };
    }
    
    updatePerformanceStats(timestamp, frame) {
        this.frameCounter++;
        const deltaTime = timestamp - this.lastTime;
        
        if (deltaTime >= 1000) {
            this.stats.frameRate = (this.frameCounter * 1000) / deltaTime;
            this.stats.frameTime = deltaTime / this.frameCounter;
            
            this.frameHistory.push(this.stats.frameRate);
            if (this.frameHistory.length > 60) {
                this.frameHistory.shift();
            }
            
            this.frameCounter = 0;
            this.lastTime = timestamp;
            
            if (this.adaptiveQualityEnabled) {
                this.adjustQualityBasedOnPerformance();
            }
        }
        
        // WebXR frame metrics
        if (frame && frame.session) {
            const pose = frame.getViewerPose(frame.session.renderState.baseSpace);
            if (pose) {
                this.updateRenderStats();
            }
        }
    }
    
    updateRenderStats() {
        const renderInfo = this.renderer.info;
        this.stats.drawCalls = renderInfo.render.calls;
        this.stats.triangles = renderInfo.render.triangles;
    }
    
    adjustQualityBasedOnPerformance() {
        const avgFrameRate = this.frameHistory.reduce((a, b) => a + b, 0) / this.frameHistory.length;
        
        if (avgFrameRate < 60 && this.currentQuality !== 'mobile') {
            this.downgradeQuality();
        } else if (avgFrameRate > 85 && this.currentQuality !== 'high') {
            this.upgradeQuality();
        }
    }
    
    downgradeQuality() {
        const qualities = ['high', 'medium', 'low', 'mobile'];
        const currentIndex = qualities.indexOf(this.currentQuality);
        if (currentIndex < qualities.length - 1) {
            this.setQuality(qualities[currentIndex + 1]);
            console.log(`Performance: Downgraded to ${this.currentQuality}`);
        }
    }
    
    upgradeQuality() {
        const qualities = ['mobile', 'low', 'medium', 'high'];
        const currentIndex = qualities.indexOf(this.currentQuality);
        if (currentIndex < qualities.length - 1) {
            this.setQuality(qualities[currentIndex + 1]);
            console.log(`Performance: Upgraded to ${this.currentQuality}`);
        }
    }
    
    setQuality(quality) {
        if (!this.qualitySettings[quality]) return;
        
        this.currentQuality = quality;
        const settings = this.qualitySettings[quality];
        
        // Apply render scale
        this.renderer.setPixelRatio(window.devicePixelRatio * settings.renderScale);
        
        // Apply shadow map size
        this.scene.traverse((object) => {
            if (object.isLight && object.castShadow) {
                object.shadow.mapSize.setScalar(settings.shadowMapSize);
                object.shadow.map?.dispose();
                object.shadow.map = null;
            }
        });
        
        // Trigger particle count update
        this.scene.dispatchEvent({ type: 'qualityChanged', quality: settings });
    }
    
    // Level of Detail (LOD) Management
    setupLODSystem() {
        this.lodObjects = new Map();
        this.lodDistances = {
            high: [10, 25, 50],
            medium: [15, 30, 60],
            low: [20, 40, 80]
        };
    }
    
    addLODObject(object, lodLevels) {
        this.lodObjects.set(object, lodLevels);
    }
    
    updateLOD(cameraPosition) {
        this.lodObjects.forEach((lodLevels, object) => {
            const distance = cameraPosition.distanceTo(object.position);
            const distances = this.lodDistances[this.currentQuality] || this.lodDistances.medium;
            
            let lodIndex = 0;
            for (let i = 0; i < distances.length; i++) {
                if (distance > distances[i]) {
                    lodIndex = i + 1;
                }
            }
            
            if (lodIndex < lodLevels.length) {
                if (object.visible && object.lodLevel !== lodIndex) {
                    object.lodLevel = lodIndex;
                    this.applyLOD(object, lodLevels[lodIndex]);
                }
            } else {
                object.visible = false;
            }
        });
    }
    
    applyLOD(object, lodLevel) {
        if (object.isMesh) {
            object.geometry = lodLevel.geometry;
            if (lodLevel.material) {
                object.material = lodLevel.material;
            }
        }
        
        // Update particle systems
        if (object.isPoints) {
            const particleCount = Math.floor(lodLevel.particleCount || 1000);
            this.updateParticleCount(object, particleCount);
        }
    }
    
    updateParticleCount(particleSystem, count) {
        if (particleSystem.geometry.attributes.position.count !== count) {
            particleSystem.geometry.setDrawRange(0, count);
            particleSystem.geometry.attributes.position.needsUpdate = true;
        }
    }
    
    // Frustum Culling Optimization
    setupFrustumCulling() {
        this.frustum = new THREE.Frustum();
        this.cameraMatrix = new THREE.Matrix4();
    }
    
    updateFrustumCulling() {
        this.cameraMatrix.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
        this.frustum.setFromProjectionMatrix(this.cameraMatrix);
        
        this.scene.traverse((object) => {
            if (object.isMesh || object.isPoints) {
                const wasVisible = object.visible;
                object.visible = this.frustum.intersectsObject(object);
                
                if (wasVisible !== object.visible) {
                    object.dispatchEvent({ type: 'visibilityChanged', visible: object.visible });
                }
            }
        });
    }
    
    // Occlusion Culling
    setupOcclusionCulling() {
        this.occluders = [];
        this.raycaster = new THREE.Raycaster();
    }
    
    addOccluder(object) {
        this.occluders.push(object);
    }
    
    updateOcclusionCulling() {
        this.scene.traverse((object) => {
            if (object.isMesh && object.visible) {
                const direction = new THREE.Vector3().subVectors(object.position, this.camera.position).normalize();
                this.raycaster.set(this.camera.position, direction);
                
                const intersections = this.raycaster.intersectObjects(this.occluders);
                if (intersections.length > 0) {
                    const firstIntersection = intersections[0];
                    const objectDistance = this.camera.position.distanceTo(object.position);
                    
                    if (firstIntersection.distance < objectDistance - 1) {
                        object.visible = false;
                    }
                }
            }
        });
    }
    
    // Memory Management
    setupMemoryManagement() {
        this.objectPool = new Map();
        this.disposalQueue = [];
        this.memoryLimit = 500; // MB
    }
    
    getPooledObject(type, count = 1) {
        if (!this.objectPool.has(type)) {
            this.objectPool.set(type, []);
        }
        
        const pool = this.objectPool.get(type);
        if (pool.length >= count) {
            return pool.splice(0, count);
        }
        
        return this.createNewObjects(type, count);
    }
    
    returnToPool(type, objects) {
        if (!this.objectPool.has(type)) {
            this.objectPool.set(type, []);
        }
        
        const pool = this.objectPool.get(type);
        pool.push(...objects);
        
        // Limit pool size
        if (pool.length > 100) {
            const excess = pool.splice(100);
            this.scheduleDisposal(excess);
        }
    }
    
    scheduleDisposal(objects) {
        this.disposalQueue.push(...objects);
        
        if (this.disposalQueue.length > 50) {
            this.disposeObjects();
        }
    }
    
    disposeObjects() {
        this.disposalQueue.forEach(object => {
            if (object.geometry) object.geometry.dispose();
            if (object.material) {
                if (Array.isArray(object.material)) {
                    object.material.forEach(mat => mat.dispose());
                } else {
                    object.material.dispose();
                }
            }
            if (object.texture) object.texture.dispose();
        });
        
        this.disposalQueue = [];
    }
    
    checkMemoryUsage() {
        if (this.stats.memoryUsage > this.memoryLimit) {
            this.disposeObjects();
            this.clearUnusedTextures();
            this.downgradeQuality();
        }
    }
    
    clearUnusedTextures() {
        const usedTextures = new Set();
        
        this.scene.traverse((object) => {
            if (object.material) {
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                materials.forEach(material => {
                    if (material.map) usedTextures.add(material.map);
                    if (material.normalMap) usedTextures.add(material.normalMap);
                    if (material.roughnessMap) usedTextures.add(material.roughnessMap);
                });
            }
        });
        
        // Dispose unused textures (implementation depends on texture management system)
    }
    
    // Progressive Loading
    setupProgressiveLoading() {
        this.loadingQueue = [];
        this.loadingInProgress = false;
        this.loadingPriority = {
            immediate: [],
            high: [],
            medium: [],
            low: []
        };
    }
    
    addToLoadingQueue(asset, priority = 'medium') {
        this.loadingPriority[priority].push(asset);
        this.processLoadingQueue();
    }
    
    processLoadingQueue() {
        if (this.loadingInProgress) return;
        
        const priorities = ['immediate', 'high', 'medium', 'low'];
        for (const priority of priorities) {
            if (this.loadingPriority[priority].length > 0) {
                this.loadingInProgress = true;
                const asset = this.loadingPriority[priority].shift();
                this.loadAsset(asset).then(() => {
                    this.loadingInProgress = false;
                    this.processLoadingQueue();
                });
                break;
            }
        }
    }
    
    async loadAsset(asset) {
        // Implement progressive loading based on asset type
        switch (asset.type) {
            case 'texture':
                return this.loadTexture(asset);
            case 'geometry':
                return this.loadGeometry(asset);
            case 'audio':
                return this.loadAudio(asset);
            default:
                return Promise.resolve();
        }
    }
    
    // Performance Monitoring UI
    createPerformanceMonitor() {
        const monitor = document.createElement('div');
        monitor.id = 'performance-monitor';
        monitor.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 10px;
            border-radius: 5px;
            font-family: monospace;
            font-size: 12px;
            z-index: 10000;
            display: none;
        `;
        
        document.body.appendChild(monitor);
        
        setInterval(() => {
            monitor.innerHTML = `
                FPS: ${this.stats.frameRate.toFixed(1)}<br>
                Frame Time: ${this.stats.frameTime.toFixed(2)}ms<br>
                Memory: ${this.stats.memoryUsage.toFixed(1)}MB<br>
                Draw Calls: ${this.stats.drawCalls}<br>
                Triangles: ${this.stats.triangles}<br>
                Quality: ${this.currentQuality}
            `;
        }, 100);
        
        return monitor;
    }
    
    showPerformanceMonitor() {
        const monitor = document.getElementById('performance-monitor');
        if (monitor) monitor.style.display = 'block';
    }
    
    hidePerformanceMonitor() {
        const monitor = document.getElementById('performance-monitor');
        if (monitor) monitor.style.display = 'none';
    }
    
    // Public API
    getStats() {
        return { ...this.stats };
    }
    
    setAdaptiveQuality(enabled) {
        this.adaptiveQualityEnabled = enabled;
    }
    
    forceQuality(quality) {
        this.adaptiveQualityEnabled = false;
        this.setQuality(quality);
    }
    
    dispose() {
        if (this.memoryMonitor) {
            clearInterval(this.memoryMonitor);
        }
        this.disposeObjects();
        this.lodObjects.clear();
        this.objectPool.clear();
    }
}

export default VRPerformanceOptimizer;