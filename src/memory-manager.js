/**
 * WebXR Memory Manager
 * Advanced memory management for VR sessions with automatic cleanup and pooling
 */

class WebXRMemoryManager {
    constructor(renderer, scene) {
        this.renderer = renderer;
        this.scene = scene;
        
        this.memoryPools = new Map();
        this.objectRegistry = new WeakMap();
        this.disposalQueue = [];
        this.gcScheduler = null;
        
        this.memoryLimits = {
            textures: 200 * 1024 * 1024,    // 200MB
            geometries: 100 * 1024 * 1024,  // 100MB
            materials: 50 * 1024 * 1024,    // 50MB
            total: 500 * 1024 * 1024        // 500MB total
        };
        
        this.memoryUsage = {
            textures: 0,
            geometries: 0,
            materials: 0,
            buffers: 0,
            total: 0
        };
        
        this.setupMemoryMonitoring();
        this.initObjectPools();
        this.setupAutomaticCleanup();
    }
    
    setupMemoryMonitoring() {
        // Monitor native memory if available
        if (performance.memory) {
            this.nativeMemoryMonitor = setInterval(() => {
                const memory = performance.memory;
                this.memoryUsage.total = memory.usedJSHeapSize;
                
                if (memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.9) {
                    console.warn('Approaching memory limit, triggering cleanup');
                    this.emergencyCleanup();
                }
            }, 1000);
        }
        
        // Override THREE.js dispose methods to track memory
        this.wrapDisposeMethodsForTracking();
    }
    
    wrapDisposeMethodsForTracking() {
        // Wrap Texture dispose
        const originalTextureDispose = THREE.Texture.prototype.dispose;
        THREE.Texture.prototype.dispose = function() {
            if (this.__memorySize) {
                this.__memoryManager?.releaseTextureMemory(this.__memorySize);
            }
            originalTextureDispose.call(this);
        };
        
        // Wrap Geometry dispose
        const originalGeometryDispose = THREE.BufferGeometry.prototype.dispose;
        THREE.BufferGeometry.prototype.dispose = function() {
            if (this.__memorySize) {
                this.__memoryManager?.releaseGeometryMemory(this.__memorySize);
            }
            originalGeometryDispose.call(this);
        };
        
        // Wrap Material dispose
        const originalMaterialDispose = THREE.Material.prototype.dispose;
        THREE.Material.prototype.dispose = function() {
            if (this.__memorySize) {
                this.__memoryManager?.releaseMaterialMemory(this.__memorySize);
            }
            originalMaterialDispose.call(this);
        };
    }
    
    initObjectPools() {
        // Create pools for commonly used objects
        this.createPool('sphere_geometry', () => new THREE.SphereGeometry(1, 16, 16), 50);
        this.createPool('box_geometry', () => new THREE.BoxGeometry(1, 1, 1), 50);
        this.createPool('plane_geometry', () => new THREE.PlaneGeometry(1, 1), 50);
        this.createPool('cylinder_geometry', () => new THREE.CylinderGeometry(1, 1, 1, 8), 25);
        
        this.createPool('basic_material', () => new THREE.MeshBasicMaterial(), 25);
        this.createPool('standard_material', () => new THREE.MeshStandardMaterial(), 25);
        this.createPool('points_material', () => new THREE.PointsMaterial(), 25);
        
        this.createPool('vector3', () => new THREE.Vector3(), 100);
        this.createPool('matrix4', () => new THREE.Matrix4(), 50);
        this.createPool('quaternion', () => new THREE.Quaternion(), 50);
        this.createPool('color', () => new THREE.Color(), 50);
    }
    
    createPool(type, factory, initialSize = 10) {
        const pool = {
            factory: factory,
            available: [],
            inUse: new Set(),
            maxSize: initialSize * 2,
            created: 0
        };
        
        // Pre-populate pool
        for (let i = 0; i < initialSize; i++) {
            const obj = factory();
            this.trackObjectMemory(obj);
            pool.available.push(obj);
            pool.created++;
        }
        
        this.memoryPools.set(type, pool);
        return pool;
    }
    
    // Get object from pool
    getPooledObject(type, ...args) {
        const pool = this.memoryPools.get(type);
        if (!pool) {
            console.warn(`Pool ${type} not found`);
            return pool.factory(...args);
        }
        
        let obj;
        if (pool.available.length > 0) {
            obj = pool.available.pop();
        } else if (pool.created < pool.maxSize) {
            obj = pool.factory(...args);
            this.trackObjectMemory(obj);
            pool.created++;
        } else {
            // Pool is full, create temporary object
            obj = pool.factory(...args);
            obj.__temporary = true;
        }
        
        pool.inUse.add(obj);
        obj.__poolType = type;
        return obj;
    }
    
    // Return object to pool
    returnToPool(obj) {
        if (!obj.__poolType) return false;
        
        const pool = this.memoryPools.get(obj.__poolType);
        if (!pool) return false;
        
        pool.inUse.delete(obj);
        
        if (obj.__temporary) {
            // Dispose temporary objects
            this.disposeObject(obj);
            return true;
        }
        
        // Reset object state
        this.resetPooledObject(obj);
        
        if (pool.available.length < pool.maxSize / 2) {
            pool.available.push(obj);
        } else {
            // Pool is full, dispose excess objects
            this.disposeObject(obj);
            pool.created--;
        }
        
        return true;
    }
    
    resetPooledObject(obj) {
        // Reset common THREE.js objects to default state
        if (obj.isVector3) {
            obj.set(0, 0, 0);
        } else if (obj.isMatrix4) {
            obj.identity();
        } else if (obj.isQuaternion) {
            obj.set(0, 0, 0, 1);
        } else if (obj.isColor) {
            obj.setRGB(1, 1, 1);
        } else if (obj.isMaterial) {
            // Reset material properties to defaults
            obj.transparent = false;
            obj.opacity = 1.0;
            obj.visible = true;
            if (obj.map) {
                obj.map = null;
            }
        }
    }
    
    // Memory tracking
    trackObjectMemory(obj) {
        let memorySize = 0;
        
        if (obj.isTexture) {
            memorySize = this.calculateTextureMemory(obj);
            this.memoryUsage.textures += memorySize;
        } else if (obj.isBufferGeometry) {
            memorySize = this.calculateGeometryMemory(obj);
            this.memoryUsage.geometries += memorySize;
        } else if (obj.isMaterial) {
            memorySize = this.calculateMaterialMemory(obj);
            this.memoryUsage.materials += memorySize;
        }
        
        obj.__memorySize = memorySize;
        obj.__memoryManager = this;
        this.objectRegistry.set(obj, { size: memorySize, type: obj.type });
    }
    
    calculateTextureMemory(texture) {
        if (!texture.image) return 0;
        
        const width = texture.image.width || 256;
        const height = texture.image.height || 256;
        let bytesPerPixel = 4; // RGBA default
        
        // Adjust for different formats
        if (texture.format === THREE.RGBFormat) bytesPerPixel = 3;
        if (texture.format === THREE.RGFormat) bytesPerPixel = 2;
        if (texture.format === THREE.RedFormat) bytesPerPixel = 1;
        
        let totalMemory = width * height * bytesPerPixel;
        
        // Add mipmap memory if enabled
        if (texture.generateMipmaps) {
            totalMemory += totalMemory / 3; // Approximate mipmap overhead
        }
        
        return totalMemory;
    }
    
    calculateGeometryMemory(geometry) {
        let memory = 0;
        
        Object.values(geometry.attributes).forEach(attribute => {
            memory += attribute.array.byteLength;
        });
        
        if (geometry.index) {
            memory += geometry.index.array.byteLength;
        }
        
        return memory;
    }
    
    calculateMaterialMemory(material) {
        // Base material memory
        let memory = 1024; // Estimated base size
        
        // Add texture memory references (not actual texture memory)
        const textureProperties = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'envMap'];
        textureProperties.forEach(prop => {
            if (material[prop]) {
                memory += 64; // Reference overhead
            }
        });
        
        return memory;
    }
    
    releaseTextureMemory(size) {
        this.memoryUsage.textures = Math.max(0, this.memoryUsage.textures - size);
    }
    
    releaseGeometryMemory(size) {
        this.memoryUsage.geometries = Math.max(0, this.memoryUsage.geometries - size);
    }
    
    releaseMaterialMemory(size) {
        this.memoryUsage.materials = Math.max(0, this.memoryUsage.materials - size);
    }
    
    // Automatic cleanup system
    setupAutomaticCleanup() {
        this.gcScheduler = setInterval(() => {
            this.performGarbageCollection();
        }, 30000); // Every 30 seconds
        
        // Cleanup on WebXR session end
        if (navigator.xr) {
            this.setupXRSessionCleanup();
        }
        
        // Cleanup on page visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.performMajorCleanup();
            }
        });
    }
    
    setupXRSessionCleanup() {
        navigator.xr.addEventListener('sessionstart', () => {
            console.log('XR session started, optimizing memory');
            this.prepareForXRSession();
        });
        
        navigator.xr.addEventListener('sessionend', () => {
            console.log('XR session ended, cleaning up memory');
            this.cleanupAfterXRSession();
        });
    }
    
    prepareForXRSession() {
        // Pre-load commonly used assets
        this.preloadXRAssets();
        
        // Increase pool sizes for VR
        this.memoryPools.forEach(pool => {
            while (pool.available.length < pool.maxSize && pool.created < pool.maxSize) {
                const obj = pool.factory();
                this.trackObjectMemory(obj);
                pool.available.push(obj);
                pool.created++;
            }
        });
    }
    
    cleanupAfterXRSession() {
        // Dispose unused objects
        this.performMajorCleanup();
        
        // Reduce pool sizes
        this.memoryPools.forEach(pool => {
            while (pool.available.length > pool.maxSize / 2) {
                const obj = pool.available.pop();
                this.disposeObject(obj);
                pool.created--;
            }
        });
    }
    
    preloadXRAssets() {
        // Preload textures and geometries commonly used in VR
        const commonAssets = [
            'sphere_geometry',
            'box_geometry',
            'standard_material',
            'basic_material'
        ];
        
        commonAssets.forEach(assetType => {
            for (let i = 0; i < 10; i++) {
                this.getPooledObject(assetType);
            }
        });
    }
    
    performGarbageCollection() {
        // Process disposal queue
        this.processDisposalQueue();
        
        // Check memory limits
        this.checkMemoryLimits();
        
        // Clean unused textures
        this.cleanUnusedTextures();
        
        // Suggest native GC if available
        if (window.gc && this.memoryUsage.total > this.memoryLimits.total * 0.8) {
            window.gc();
        }
    }
    
    processDisposalQueue() {
        const batchSize = Math.min(this.disposalQueue.length, 50); // Process in batches
        
        for (let i = 0; i < batchSize; i++) {
            const obj = this.disposalQueue.shift();
            if (obj) {
                this.disposeObjectImmediate(obj);
            }
        }
    }
    
    checkMemoryLimits() {
        if (this.memoryUsage.textures > this.memoryLimits.textures) {
            this.reduceTextureMemory();
        }
        
        if (this.memoryUsage.geometries > this.memoryLimits.geometries) {
            this.reduceGeometryMemory();
        }
        
        if (this.memoryUsage.materials > this.memoryLimits.materials) {
            this.reduceMaterialMemory();
        }
    }
    
    reduceTextureMemory() {
        console.warn('Texture memory limit exceeded, reducing quality');
        
        this.scene.traverse((object) => {
            if (object.material && object.material.map) {
                const texture = object.material.map;
                if (texture.image && texture.image.width > 512) {
                    this.resizeTexture(texture, 0.5);
                }
            }
        });
    }
    
    resizeTexture(texture, scale) {
        if (!texture.image) return;
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        const newWidth = Math.floor(texture.image.width * scale);
        const newHeight = Math.floor(texture.image.height * scale);
        
        canvas.width = newWidth;
        canvas.height = newHeight;
        
        ctx.drawImage(texture.image, 0, 0, newWidth, newHeight);
        
        const oldSize = this.calculateTextureMemory(texture);
        texture.image = canvas;
        texture.needsUpdate = true;
        
        const newSize = this.calculateTextureMemory(texture);
        this.memoryUsage.textures += (newSize - oldSize);
        texture.__memorySize = newSize;
    }
    
    cleanUnusedTextures() {
        const usedTextures = new Set();
        
        // Collect all textures in use
        this.scene.traverse((object) => {
            if (object.material) {
                const materials = Array.isArray(object.material) ? object.material : [object.material];
                materials.forEach(material => {
                    Object.keys(material).forEach(key => {
                        if (material[key] && material[key].isTexture) {
                            usedTextures.add(material[key]);
                        }
                    });
                });
            }
        });
        
        // Find and dispose unused textures
        // This would require tracking all created textures
        // Implementation depends on how textures are managed globally
    }
    
    // Emergency cleanup when approaching memory limits
    emergencyCleanup() {
        console.warn('Emergency memory cleanup triggered');
        
        // Dispose all pooled objects
        this.memoryPools.forEach(pool => {
            pool.available.forEach(obj => this.disposeObjectImmediate(obj));
            pool.available = [];
            pool.created = 0;
        });
        
        // Process entire disposal queue immediately
        while (this.disposalQueue.length > 0) {
            const obj = this.disposalQueue.shift();
            this.disposeObjectImmediate(obj);
        }
        
        // Force garbage collection if available
        if (window.gc) {
            window.gc();
        }
        
        // Trigger quality reduction
        this.scene.dispatchEvent({ type: 'memoryPressure', severe: true });
    }
    
    performMajorCleanup() {
        this.performGarbageCollection();
        
        // Clear renderer info
        this.renderer.info.reset();
        
        // Compact pools
        this.memoryPools.forEach(pool => {
            if (pool.available.length > pool.maxSize / 3) {
                const excess = pool.available.splice(pool.maxSize / 3);
                excess.forEach(obj => {
                    this.disposeObjectImmediate(obj);
                    pool.created--;
                });
            }
        });
    }
    
    // Queue object for disposal
    scheduleDisposal(obj) {
        if (obj && !this.disposalQueue.includes(obj)) {
            this.disposalQueue.push(obj);
        }
    }
    
    // Dispose object immediately
    disposeObject(obj) {
        this.scheduleDisposal(obj);
    }
    
    disposeObjectImmediate(obj) {
        if (!obj) return;
        
        if (obj.dispose && typeof obj.dispose === 'function') {
            obj.dispose();
        }
        
        // Remove from registry
        this.objectRegistry.delete(obj);
    }
    
    // Memory statistics
    getMemoryStats() {
        const poolStats = {};
        this.memoryPools.forEach((pool, type) => {
            poolStats[type] = {
                available: pool.available.length,
                inUse: pool.inUse.size,
                created: pool.created,
                maxSize: pool.maxSize
            };
        });
        
        return {
            usage: { ...this.memoryUsage },
            limits: { ...this.memoryLimits },
            pools: poolStats,
            disposalQueue: this.disposalQueue.length,
            nativeMemory: performance.memory ? {
                used: performance.memory.usedJSHeapSize / 1024 / 1024,
                total: performance.memory.totalJSHeapSize / 1024 / 1024,
                limit: performance.memory.jsHeapSizeLimit / 1024 / 1024
            } : null
        };
    }
    
    // Cleanup on disposal
    dispose() {
        // Clear monitoring
        if (this.nativeMemoryMonitor) {
            clearInterval(this.nativeMemoryMonitor);
        }
        
        if (this.gcScheduler) {
            clearInterval(this.gcScheduler);
        }
        
        // Dispose all pools
        this.memoryPools.forEach(pool => {
            pool.available.forEach(obj => this.disposeObjectImmediate(obj));
            pool.inUse.forEach(obj => this.disposeObjectImmediate(obj));
        });
        
        this.memoryPools.clear();
        
        // Process final disposal queue
        while (this.disposalQueue.length > 0) {
            const obj = this.disposalQueue.shift();
            this.disposeObjectImmediate(obj);
        }
        
        document.removeEventListener('visibilitychange', this.performMajorCleanup);
    }
}

export default WebXRMemoryManager;