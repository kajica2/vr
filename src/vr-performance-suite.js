/**
 * VR Performance Suite - Main Integration
 * Comprehensive performance optimization system for 3D Spatial Healing Protocol VR
 */

import VRPerformanceOptimizer from './performance-optimizer.js';
import TextureOptimizer from './texture-optimizer.js';
import InstancedRenderer from './instanced-renderer.js';
import MobileVRProfiler from './mobile-profiler.js';
import WebXRMemoryManager from './memory-manager.js';
import ProgressiveLoader from './progressive-loader.js';
import FrameRateMonitor from './frame-monitor.js';
import BufferPool from './buffer-pool.js';

class VRPerformanceSuite {
    constructor(renderer, scene, camera, options = {}) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.options = {
            enableLOD: true,
            enableFrustumCulling: true,
            enableOcclusionCulling: true,
            enableTextureOptimization: true,
            enableInstancedRendering: true,
            enableMobileOptimization: true,
            enableMemoryManagement: true,
            enableProgressiveLoading: true,
            enableFrameMonitoring: true,
            enableBufferPooling: true,
            enableAdaptiveQuality: true,
            enablePerformanceHooks: true,
            ...options
        };
        
        this.modules = {};
        this.isInitialized = false;
        this.isVRActive = false;
        this.performance = {
            startTime: performance.now(),
            frameCount: 0,
            lastFrameTime: 0
        };
        
        this.init();
    }
    
    async init() {
        console.log('🚀 Initializing VR Performance Suite...');
        
        try {
            // Initialize modules based on options
            await this.initializeModules();
            
            // Setup coordination hooks
            this.setupCoordinationHooks();
            
            // Setup VR session management
            this.setupVRSessionManagement();
            
            // Setup performance monitoring
            this.setupPerformanceMonitoring();
            
            // Setup automatic optimizations
            this.setupAutomaticOptimizations();
            
            this.isInitialized = true;
            console.log('✅ VR Performance Suite initialized successfully');
            
            // Trigger initial optimization pass
            this.performInitialOptimization();
            
        } catch (error) {
            console.error('❌ Failed to initialize VR Performance Suite:', error);
            throw error;
        }
    }
    
    async initializeModules() {
        const initPromises = [];
        
        // Core performance optimizer
        if (this.options.enableLOD || this.options.enableFrustumCulling || this.options.enableAdaptiveQuality) {
            this.modules.optimizer = new VRPerformanceOptimizer(this.renderer, this.scene, this.camera);
            console.log('📊 Performance Optimizer initialized');
        }
        
        // Texture optimization
        if (this.options.enableTextureOptimization) {
            this.modules.textureOptimizer = new TextureOptimizer(this.renderer);
            console.log('🖼️  Texture Optimizer initialized');
        }
        
        // Instanced rendering
        if (this.options.enableInstancedRendering) {
            this.modules.instancedRenderer = new InstancedRenderer(this.renderer, this.scene);
            console.log('🔄 Instanced Renderer initialized');
        }
        
        // Mobile optimization
        if (this.options.enableMobileOptimization) {
            this.modules.mobileProfiler = new MobileVRProfiler(this.renderer, this.scene, this.camera);
            console.log('📱 Mobile VR Profiler initialized');
        }
        
        // Memory management
        if (this.options.enableMemoryManagement) {
            this.modules.memoryManager = new WebXRMemoryManager(this.renderer, this.scene);
            console.log('💾 Memory Manager initialized');
        }
        
        // Progressive loading
        if (this.options.enableProgressiveLoading) {
            this.modules.progressiveLoader = new ProgressiveLoader(this.scene, this.camera);
            console.log('⏳ Progressive Loader initialized');
        }
        
        // Frame rate monitoring
        if (this.options.enableFrameMonitoring) {
            this.modules.frameMonitor = new FrameRateMonitor(this.renderer, this.scene, this.camera);
            console.log('📈 Frame Rate Monitor initialized');
        }
        
        // Buffer pooling
        if (this.options.enableBufferPooling) {
            this.modules.bufferPool = new BufferPool();
            const gl = this.renderer.getContext();
            if (gl) {
                this.modules.bufferPool.setupWebGLPools(gl);
            }
            console.log('🗂️  Buffer Pool initialized');
        }
        
        await Promise.all(initPromises);
    }
    
    setupCoordinationHooks() {
        if (!this.options.enablePerformanceHooks) return;
        
        // Pre-render optimizations
        this.scene.addEventListener('beforeRender', () => {
            this.performPreRenderOptimizations();
        });
        
        // Post-render cleanup
        this.scene.addEventListener('afterRender', () => {
            this.performPostRenderCleanup();
        });
        
        // Quality change coordination
        this.scene.addEventListener('qualityChanged', (event) => {
            this.handleQualityChange(event.quality, event.settings);
        });
        
        // Memory pressure handling
        this.scene.addEventListener('memoryPressure', (event) => {
            this.handleMemoryPressure(event.severe);
        });
        
        console.log('🔗 Coordination hooks established');
    }
    
    setupVRSessionManagement() {
        if (!navigator.xr) return;
        
        navigator.xr.addEventListener('sessionstart', () => {
            this.isVRActive = true;
            this.handleVRSessionStart();
        });
        
        navigator.xr.addEventListener('sessionend', () => {
            this.isVRActive = false;
            this.handleVRSessionEnd();
        });
        
        console.log('🥽 VR session management configured');
    }
    
    setupPerformanceMonitoring() {
        // Real-time performance tracking
        this.performanceInterval = setInterval(() => {
            this.updatePerformanceMetrics();
        }, 1000);
        
        // Periodic optimization checks
        this.optimizationInterval = setInterval(() => {
            this.performPeriodicOptimizations();
        }, 5000);
        
        console.log('📊 Performance monitoring active');
    }
    
    setupAutomaticOptimizations() {
        // Enable automatic optimizations based on performance
        if (this.modules.optimizer && this.options.enableAdaptiveQuality) {
            this.modules.optimizer.setAdaptiveQuality(true);
        }
        
        // Enable mobile-specific optimizations
        if (this.modules.mobileProfiler) {
            this.modules.mobileProfiler.optimizeForMobileVR();
        }
        
        console.log('🤖 Automatic optimizations enabled');
    }
    
    performInitialOptimization() {
        console.log('🔧 Performing initial optimization pass...');
        
        // Setup LOD system
        if (this.modules.optimizer) {
            this.modules.optimizer.setupLODSystem();
            this.modules.optimizer.setupFrustumCulling();
            this.modules.optimizer.setupOcclusionCulling();
        }
        
        // Optimize existing textures
        if (this.modules.textureOptimizer) {
            this.optimizeExistingTextures();
        }
        
        // Setup instanced rendering for repeated objects
        if (this.modules.instancedRenderer) {
            this.setupInstancedObjects();
        }
        
        // Initialize memory management
        if (this.modules.memoryManager) {
            this.modules.memoryManager.setupMemoryMonitoring();
        }
        
        console.log('✅ Initial optimization complete');
    }
    
    // Frame-by-frame update (call this in your render loop)
    update(timestamp) {
        if (!this.isInitialized) return;
        
        this.performance.frameCount++;
        this.performance.lastFrameTime = timestamp;
        
        // Update frame monitoring
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.updateFrameMetrics(timestamp);
        }
        
        // Update LOD system based on camera position
        if (this.modules.optimizer) {
            this.modules.optimizer.updateLOD(this.camera.position);
            this.modules.optimizer.updateFrustumCulling();
            this.modules.optimizer.updateOcclusionCulling();
        }
        
        // Update instanced rendering
        if (this.modules.instancedRenderer) {
            this.modules.instancedRenderer.updateInstances();
        }
        
        // Update texture streaming
        if (this.modules.textureOptimizer) {
            this.updateTextureStreaming();
        }
        
        // Mobile-specific adaptations
        if (this.modules.mobileProfiler) {
            this.modules.mobileProfiler.updateFrameStats(timestamp - this.performance.lastFrameTime);
            this.modules.mobileProfiler.adaptQualityForMobile();
        }
    }
    
    performPreRenderOptimizations() {
        // Update memory management
        if (this.modules.memoryManager) {
            this.modules.memoryManager.checkMemoryUsage();
        }
        
        // Process progressive loading queue
        if (this.modules.progressiveLoader) {
            this.modules.progressiveLoader.processNextInQueue();
        }
    }
    
    performPostRenderCleanup() {
        // Return buffers to pool
        if (this.modules.bufferPool) {
            // This would be called by individual systems
            // as they finish using buffers
        }
        
        // Update performance metrics
        this.updatePerformanceMetrics();
    }
    
    handleQualityChange(quality, settings) {
        console.log(`🎚️  Quality changed to: ${quality}`);
        
        // Coordinate quality changes across modules
        if (this.modules.textureOptimizer) {
            this.modules.textureOptimizer.optimizeForDevice(quality);
        }
        
        if (this.modules.instancedRenderer) {
            // Update particle counts based on quality
            const particleCount = settings.particleCount || 2000;
            this.scene.dispatchEvent({ type: 'updateParticleCount', count: particleCount });
        }
    }
    
    handleMemoryPressure(severe = false) {
        console.warn(`⚠️  Memory pressure detected (severe: ${severe})`);
        
        if (this.modules.memoryManager) {
            if (severe) {
                this.modules.memoryManager.emergencyCleanup();
            } else {
                this.modules.memoryManager.performGarbageCollection();
            }
        }
        
        if (this.modules.bufferPool) {
            if (severe) {
                this.modules.bufferPool.performEmergencyCleanup();
            } else {
                this.modules.bufferPool.performCleanup();
            }
        }
        
        if (this.modules.textureOptimizer && severe) {
            this.modules.textureOptimizer.cleanupUnusedTextures([]);
        }
    }
    
    handleVRSessionStart() {
        console.log('🥽 VR session started - applying VR optimizations');
        
        // Apply VR-specific optimizations
        if (this.modules.optimizer) {
            this.modules.optimizer.setQuality('high'); // Start with high quality for VR
        }
        
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.targetFPS = 90; // VR target
        }
        
        // Preload VR-specific assets
        if (this.modules.progressiveLoader) {
            this.preloadVRAssets();
        }
    }
    
    handleVRSessionEnd() {
        console.log('🥽 VR session ended - reverting to desktop optimizations');
        
        // Revert to desktop optimizations
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.targetFPS = 60;
        }
        
        // Clean up VR-specific resources
        if (this.modules.memoryManager) {
            this.modules.memoryManager.cleanupAfterXRSession();
        }
    }
    
    updatePerformanceMetrics() {
        // Aggregate performance data from all modules
        const metrics = {
            general: {
                frameCount: this.performance.frameCount,
                sessionDuration: (performance.now() - this.performance.startTime) / 1000,
                isVRActive: this.isVRActive
            }
        };
        
        if (this.modules.optimizer) {
            metrics.optimizer = this.modules.optimizer.getStats();
        }
        
        if (this.modules.frameMonitor) {
            metrics.frameRate = this.modules.frameMonitor.generatePerformanceReport();
        }
        
        if (this.modules.memoryManager) {
            metrics.memory = this.modules.memoryManager.getMemoryStats();
        }
        
        if (this.modules.bufferPool) {
            metrics.bufferPool = this.modules.bufferPool.getPoolStats();
        }
        
        if (this.modules.mobileProfiler) {
            metrics.mobile = this.modules.mobileProfiler.getMobilePerformanceMetrics();
        }
        
        if (this.modules.progressiveLoader) {
            metrics.loading = this.modules.progressiveLoader.getLoadingProgress();
        }
        
        // Store latest metrics
        this.latestMetrics = metrics;
        
        return metrics;
    }
    
    performPeriodicOptimizations() {
        // Check if optimizations are needed based on performance
        const metrics = this.updatePerformanceMetrics();
        
        if (metrics.frameRate && metrics.frameRate.averageFPS < 45) {
            console.log('🔧 Performance below threshold, applying optimizations');
            this.applyPerformanceOptimizations();
        }
        
        // Memory cleanup
        if (metrics.memory && metrics.memory.usage.total > metrics.memory.limits.total * 0.8) {
            console.log('💾 Memory usage high, performing cleanup');
            this.handleMemoryPressure(false);
        }
    }
    
    applyPerformanceOptimizations() {
        // Progressive quality reduction
        if (this.modules.optimizer) {
            this.modules.optimizer.downgradeQuality();
        }
        
        // Reduce texture quality
        if (this.modules.textureOptimizer) {
            this.modules.textureOptimizer.reduceTextureMemory();
        }
        
        // Reduce particle counts
        this.scene.dispatchEvent({ type: 'performanceOptimization', reduceParticles: true });
    }
    
    // Helper methods for specific optimizations
    optimizeExistingTextures() {
        this.scene.traverse((object) => {
            if (object.material && object.material.map) {
                this.modules.textureOptimizer.optimizeTexture(object.material.map);
            }
        });
    }
    
    setupInstancedObjects() {
        // Find repeated geometries and convert to instanced rendering
        const geometryMap = new Map();
        
        this.scene.traverse((object) => {
            if (object.isMesh && object.geometry) {
                const geometryId = object.geometry.uuid;
                if (!geometryMap.has(geometryId)) {
                    geometryMap.set(geometryId, []);
                }
                geometryMap.get(geometryId).push(object);
            }
        });
        
        // Convert groups with more than 5 instances
        geometryMap.forEach((objects, geometryId) => {
            if (objects.length > 5) {
                this.convertToInstancedMesh(objects);
            }
        });
    }
    
    convertToInstancedMesh(objects) {
        if (objects.length === 0) return;
        
        const firstObject = objects[0];
        const geometry = firstObject.geometry;
        const material = firstObject.material;
        
        // Create instanced mesh
        const instancedMesh = this.modules.instancedRenderer.createInstancedMesh(
            geometry,
            material,
            objects.length,
            `instanced_${geometry.uuid}`
        );
        
        // Add instances
        objects.forEach((object, index) => {
            this.modules.instancedRenderer.addInstance(
                `instanced_${geometry.uuid}`,
                object.position,
                object.quaternion,
                object.scale,
                new THREE.Color(1, 1, 1)
            );
            
            // Remove original object
            object.parent?.remove(object);
        });
    }
    
    updateTextureStreaming() {
        // Update texture streaming based on visible objects
        const visibleObjects = [];
        
        this.scene.traverse((object) => {
            if (object.isMesh && object.visible) {
                visibleObjects.push(object);
            }
        });
        
        if (this.modules.textureOptimizer.updateTextureStreaming) {
            this.modules.textureOptimizer.updateTextureStreaming(this.camera, visibleObjects);
        }
    }
    
    preloadVRAssets() {
        // Preload assets commonly used in VR sessions
        const vrAssets = [
            { url: '/assets/textures/vr-ui.jpg', type: 'texture', priority: 'critical' },
            { url: '/assets/models/hand-controller.gltf', type: 'model', priority: 'high' },
            { url: '/assets/audio/spatial-ambient.ogg', type: 'audio', priority: 'medium' }
        ];
        
        vrAssets.forEach(asset => {
            this.modules.progressiveLoader.addAsset(asset.url, asset.type, {
                priority: asset.priority,
                essential: true
            });
        });
    }
    
    // Public API
    getPerformanceReport() {
        return this.updatePerformanceMetrics();
    }
    
    showPerformanceOverlay() {
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.showOverlay();
        }
        
        if (this.modules.optimizer) {
            this.modules.optimizer.showPerformanceMonitor();
        }
    }
    
    hidePerformanceOverlay() {
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.hideOverlay();
        }
        
        if (this.modules.optimizer) {
            this.modules.optimizer.hidePerformanceMonitor();
        }
    }
    
    setQuality(quality) {
        if (this.modules.optimizer) {
            this.modules.optimizer.forceQuality(quality);
        }
        
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.forceQuality(quality);
        }
    }
    
    enableAdaptiveQuality(enabled = true) {
        if (this.modules.optimizer) {
            this.modules.optimizer.setAdaptiveQuality(enabled);
        }
        
        if (this.modules.frameMonitor) {
            this.modules.frameMonitor.setAdaptiveQuality(enabled);
        }
    }
    
    // Asset management
    loadAsset(url, type, options = {}) {
        if (this.modules.progressiveLoader) {
            return this.modules.progressiveLoader.addAsset(url, type, options);
        }
        
        // Fallback to standard loading
        return this.loadAssetFallback(url, type);
    }
    
    loadAssetFallback(url, type) {
        // Basic asset loading without optimization
        switch (type) {
            case 'texture':
                return new THREE.TextureLoader().loadAsync(url);
            case 'audio':
                return new THREE.AudioLoader().loadAsync(url);
            default:
                return Promise.reject(new Error(`Unsupported asset type: ${type}`));
        }
    }
    
    // Memory management
    getMemoryStats() {
        if (this.modules.memoryManager) {
            return this.modules.memoryManager.getMemoryStats();
        }
        return null;
    }
    
    cleanupMemory() {
        if (this.modules.memoryManager) {
            this.modules.memoryManager.performGarbageCollection();
        }
        
        if (this.modules.bufferPool) {
            this.modules.bufferPool.performCleanup();
        }
    }
    
    // Buffer pooling
    getBuffer(type, length) {
        if (this.modules.bufferPool) {
            return this.modules.bufferPool.getTypedArray(type, length);
        }
        
        // Fallback to direct allocation
        const constructor = this.getTypedArrayConstructor(type);
        return new constructor(length);
    }
    
    returnBuffer(buffer) {
        if (this.modules.bufferPool && buffer.constructor) {
            this.modules.bufferPool.returnTypedArray(buffer);
        }
    }
    
    getTypedArrayConstructor(type) {
        switch (type) {
            case 'Float32Array': return Float32Array;
            case 'Uint16Array': return Uint16Array;
            case 'Uint32Array': return Uint32Array;
            default: return Float32Array;
        }
    }
    
    // Cleanup and disposal
    dispose() {
        console.log('🧹 Disposing VR Performance Suite...');
        
        // Clear intervals
        if (this.performanceInterval) {
            clearInterval(this.performanceInterval);
        }
        
        if (this.optimizationInterval) {
            clearInterval(this.optimizationInterval);
        }
        
        // Dispose modules
        Object.values(this.modules).forEach(module => {
            if (module && typeof module.dispose === 'function') {
                module.dispose();
            }
        });
        
        this.modules = {};
        this.isInitialized = false;
        
        console.log('✅ VR Performance Suite disposed');
    }
}

export default VRPerformanceSuite;