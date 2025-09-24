/**
 * Texture Atlas and Compression Optimizer
 * Handles texture optimization, atlasing, and compression for VR performance
 */

class TextureOptimizer {
    constructor(renderer) {
        this.renderer = renderer;
        this.textureAtlases = new Map();
        this.compressedTextures = new Map();
        this.textureCache = new Map();
        this.loadingQueue = [];
        this.compressionFormats = this.detectCompressionSupport();
        
        this.atlasSize = 2048;
        this.maxAtlasSize = 4096;
        this.compressionQuality = 0.8;
        
        this.setupTextureCompression();
    }
    
    detectCompressionSupport() {
        const gl = this.renderer.getContext();
        const formats = {
            s3tc: !!gl.getExtension('WEBGL_compressed_texture_s3tc'),
            etc1: !!gl.getExtension('WEBGL_compressed_texture_etc1'),
            etc: !!gl.getExtension('WEBGL_compressed_texture_etc'),
            astc: !!gl.getExtension('WEBGL_compressed_texture_astc'),
            bptc: !!gl.getExtension('EXT_texture_compression_bptc'),
            rgtc: !!gl.getExtension('EXT_texture_compression_rgtc')
        };
        
        console.log('Supported compression formats:', formats);
        return formats;
    }
    
    setupTextureCompression() {
        // Override THREE.js TextureLoader to add compression
        const originalLoad = THREE.TextureLoader.prototype.load;
        
        THREE.TextureLoader.prototype.load = (url, onLoad, onProgress, onError) => {
            return this.loadCompressedTexture(url, onLoad, onProgress, onError, originalLoad);
        };
    }
    
    async loadCompressedTexture(url, onLoad, onProgress, onError, originalLoad) {
        // Check cache first
        if (this.textureCache.has(url)) {
            const cachedTexture = this.textureCache.get(url);
            if (onLoad) onLoad(cachedTexture);
            return cachedTexture;
        }
        
        // Determine best compression format
        const compressedUrl = this.getCompressedTextureUrl(url);
        
        try {
            const texture = await this.loadTextureWithCompression(compressedUrl || url);
            
            // Apply optimization settings
            this.optimizeTexture(texture);
            
            // Cache the texture
            this.textureCache.set(url, texture);
            
            if (onLoad) onLoad(texture);
            return texture;
        } catch (error) {
            // Fallback to original texture
            return originalLoad.call(this, url, onLoad, onProgress, onError);
        }
    }
    
    getCompressedTextureUrl(url) {
        const ext = url.split('.').pop().toLowerCase();
        if (ext !== 'jpg' && ext !== 'png') return null;
        
        // Priority order for compression formats
        if (this.compressionFormats.s3tc) {
            return url.replace(/\.(jpg|png)$/i, '.dds');
        }
        if (this.compressionFormats.etc) {
            return url.replace(/\.(jpg|png)$/i, '.ktx');
        }
        if (this.compressionFormats.astc) {
            return url.replace(/\.(jpg|png)$/i, '.astc');
        }
        
        return null;
    }
    
    async loadTextureWithCompression(url) {
        return new Promise((resolve, reject) => {
            const loader = new THREE.TextureLoader();
            loader.load(url, resolve, undefined, reject);
        });
    }
    
    optimizeTexture(texture) {
        // Set optimal parameters for VR
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        
        // Anisotropy for better quality at distance
        const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
        texture.anisotropy = Math.min(4, maxAnisotropy);
        
        // Power of 2 sizing
        this.ensurePowerOfTwo(texture);
        
        return texture;
    }
    
    ensurePowerOfTwo(texture) {
        if (texture.image) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            const width = THREE.MathUtils.ceilPowerOfTwo(texture.image.width);
            const height = THREE.MathUtils.ceilPowerOfTwo(texture.image.height);
            
            if (width !== texture.image.width || height !== texture.image.height) {
                canvas.width = width;
                canvas.height = height;
                ctx.drawImage(texture.image, 0, 0, width, height);
                texture.image = canvas;
                texture.needsUpdate = true;
            }
        }
    }
    
    // Texture Atlas Creation
    createTextureAtlas(textures, atlasName = 'default') {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = this.atlasSize;
        canvas.height = this.atlasSize;
        
        const atlas = {
            texture: null,
            uvMappings: new Map(),
            canvas: canvas,
            ctx: ctx,
            currentX: 0,
            currentY: 0,
            rowHeight: 0
        };
        
        // Pack textures into atlas
        textures.forEach((texture, index) => {
            this.packTextureIntoAtlas(texture, atlas, index);
        });
        
        // Create THREE.js texture from atlas
        atlas.texture = new THREE.CanvasTexture(canvas);
        this.optimizeTexture(atlas.texture);
        
        this.textureAtlases.set(atlasName, atlas);
        return atlas;
    }
    
    packTextureIntoAtlas(texture, atlas, index) {
        if (!texture.image) return;
        
        const img = texture.image;
        const width = img.width;
        const height = img.height;
        
        // Check if texture fits in current row
        if (atlas.currentX + width > this.atlasSize) {
            // Move to next row
            atlas.currentX = 0;
            atlas.currentY += atlas.rowHeight;
            atlas.rowHeight = 0;
        }
        
        // Check if texture fits in atlas
        if (atlas.currentY + height > this.atlasSize) {
            console.warn(`Texture ${index} too large for atlas`);
            return;
        }
        
        // Draw texture to atlas
        atlas.ctx.drawImage(img, atlas.currentX, atlas.currentY);
        
        // Store UV mapping
        const uvMapping = {
            u: atlas.currentX / this.atlasSize,
            v: atlas.currentY / this.atlasSize,
            width: width / this.atlasSize,
            height: height / this.atlasSize
        };
        
        atlas.uvMappings.set(texture, uvMapping);
        
        // Update position
        atlas.currentX += width;
        atlas.rowHeight = Math.max(atlas.rowHeight, height);
    }
    
    getAtlasUVMapping(atlasName, originalTexture) {
        const atlas = this.textureAtlases.get(atlasName);
        return atlas ? atlas.uvMappings.get(originalTexture) : null;
    }
    
    // Update geometry UVs for atlas
    updateGeometryForAtlas(geometry, atlasName, originalTexture) {
        const uvMapping = this.getAtlasUVMapping(atlasName, originalTexture);
        if (!uvMapping) return;
        
        const uvAttribute = geometry.attributes.uv;
        if (!uvAttribute) return;
        
        const uvArray = uvAttribute.array;
        
        for (let i = 0; i < uvArray.length; i += 2) {
            // Transform UV coordinates to atlas space
            uvArray[i] = uvMapping.u + (uvArray[i] * uvMapping.width);
            uvArray[i + 1] = uvMapping.v + (uvArray[i + 1] * uvMapping.height);
        }
        
        uvAttribute.needsUpdate = true;
    }
    
    // Texture Streaming for Progressive Loading
    setupTextureStreaming() {
        this.streamingLevels = new Map();
        this.visibilityThreshold = 0.1; // Objects smaller than this won't load high-res
    }
    
    addStreamingTexture(texture, levels) {
        // levels = [{ url: 'low.jpg', size: 256 }, { url: 'med.jpg', size: 512 }, { url: 'high.jpg', size: 1024 }]
        this.streamingLevels.set(texture, levels);
    }
    
    updateTextureStreaming(camera, objects) {
        objects.forEach(object => {
            if (!object.material || !object.material.map) return;
            
            const texture = object.material.map;
            const levels = this.streamingLevels.get(texture);
            if (!levels) return;
            
            // Calculate screen space size
            const distance = camera.position.distanceTo(object.position);
            const screenSize = this.calculateScreenSize(object, distance, camera);
            
            // Select appropriate texture level
            const targetLevel = this.selectTextureLevel(screenSize, levels);
            this.loadTextureLevel(texture, targetLevel);
        });
    }
    
    calculateScreenSize(object, distance, camera) {
        // Estimate screen space size based on object bounds and distance
        const boundingBox = new THREE.Box3().setFromObject(object);
        const size = boundingBox.getSize(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z);
        
        // Project to screen space
        const fov = camera.fov * Math.PI / 180;
        const screenHeight = 2 * distance * Math.tan(fov / 2);
        return maxDimension / screenHeight;
    }
    
    selectTextureLevel(screenSize, levels) {
        if (screenSize < 0.05) return levels[0]; // Low quality for very small objects
        if (screenSize < 0.2) return levels[1] || levels[0]; // Medium quality
        return levels[2] || levels[1] || levels[0]; // High quality for large objects
    }
    
    async loadTextureLevel(texture, level) {
        if (texture.currentLevel === level) return;
        
        try {
            const newTexture = await this.loadCompressedTexture(level.url);
            
            // Copy properties from old texture
            newTexture.wrapS = texture.wrapS;
            newTexture.wrapT = texture.wrapT;
            newTexture.minFilter = texture.minFilter;
            newTexture.magFilter = texture.magFilter;
            newTexture.anisotropy = texture.anisotropy;
            
            // Replace texture image
            texture.image = newTexture.image;
            texture.needsUpdate = true;
            texture.currentLevel = level;
            
        } catch (error) {
            console.warn('Failed to load texture level:', error);
        }
    }
    
    // Memory management
    getTextureMemoryUsage() {
        let totalMemory = 0;
        
        this.textureCache.forEach(texture => {
            if (texture.image) {
                const width = texture.image.width || 256;
                const height = texture.image.height || 256;
                const bytesPerPixel = 4; // RGBA
                totalMemory += width * height * bytesPerPixel;
                
                // Add mipmap memory
                if (texture.generateMipmaps) {
                    totalMemory += totalMemory / 3; // Approximate mipmap overhead
                }
            }
        });
        
        return totalMemory / (1024 * 1024); // Return in MB
    }
    
    cleanupUnusedTextures(activeTextures) {
        const activeSet = new Set(activeTextures);
        
        this.textureCache.forEach((texture, url) => {
            if (!activeSet.has(texture)) {
                texture.dispose();
                this.textureCache.delete(url);
            }
        });
    }
    
    // GPU memory optimization
    optimizeForDevice(deviceType) {
        switch (deviceType) {
            case 'mobile':
                this.atlasSize = 1024;
                this.compressionQuality = 0.6;
                break;
            case 'quest2':
                this.atlasSize = 2048;
                this.compressionQuality = 0.8;
                break;
            case 'desktop':
                this.atlasSize = 4096;
                this.compressionQuality = 0.9;
                break;
        }
    }
    
    dispose() {
        // Dispose all cached textures
        this.textureCache.forEach(texture => texture.dispose());
        this.textureCache.clear();
        
        // Dispose atlases
        this.textureAtlases.forEach(atlas => {
            atlas.texture.dispose();
        });
        this.textureAtlases.clear();
        
        this.compressedTextures.clear();
    }
}

export default TextureOptimizer;