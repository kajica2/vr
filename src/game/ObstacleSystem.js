import THREE, { EventDispatcher } from '../three-unified.js';
import * as CANNON from 'cannon-es';

/**
 * Dynamic Obstacle Avoidance System
 * Creates moving obstacles and challenges for the healing game
 */
export class ObstacleSystem extends EventDispatcher {
  constructor(scene, physicsWorld, options = {}) {
    super();

    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.isActive = false;

    // Configuration
    this.config = {
      maxObstacles: options.maxObstacles || 20,
      spawnRate: options.spawnRate || 2.0, // obstacles per second
      baseSpeed: options.baseSpeed || 1.0,
      speedVariation: options.speedVariation || 0.5,
      boundarySize: options.boundarySize || 20,
      difficultyMultiplier: 1.0,
      ...options
    };

    // Obstacle management
    this.obstacles = new Map();
    this.obstaclePool = [];
    this.spawnTimer = 0;
    this.collisionCount = 0;

    // Obstacle types and behaviors
    this.obstacleTypes = {
      sphere: {
        geometry: () => new THREE.SphereGeometry(0.3, 16, 16),
        color: 0xff4444,
        speed: 1.0,
        pattern: 'linear'
      },
      cube: {
        geometry: () => new THREE.BoxGeometry(0.6, 0.6, 0.6),
        color: 0x4444ff,
        speed: 0.8,
        pattern: 'zigzag'
      },
      crystal: {
        geometry: () => new THREE.OctahedronGeometry(0.4),
        color: 0xff44ff,
        speed: 1.2,
        pattern: 'spiral'
      },
      void: {
        geometry: () => new THREE.IcosahedronGeometry(0.5),
        color: 0x444444,
        speed: 0.6,
        pattern: 'seeking'
      }
    };

    // Movement patterns
    this.movementPatterns = {
      linear: this.linearMovement.bind(this),
      zigzag: this.zigzagMovement.bind(this),
      spiral: this.spiralMovement.bind(this),
      seeking: this.seekingMovement.bind(this),
      orbital: this.orbitalMovement.bind(this)
    };

    this.init();
  }

  init() {
    this.createObstaclePool();
    this.setupCollisionDetection();
    console.log('⚡ Obstacle System initialized');
  }

  createObstaclePool() {
    // Pre-create obstacles for better performance
    for (let i = 0; i < this.config.maxObstacles; i++) {
      const obstacle = this.createObstacle('sphere', false);
      this.obstaclePool.push(obstacle);
    }
  }

  createObstacle(type = 'sphere', addToScene = true) {
    const typeConfig = this.obstacleTypes[type];
    if (!typeConfig) {
      console.warn('Unknown obstacle type:', type);
      return null;
    }

    // Create visual mesh
    const geometry = typeConfig.geometry();
    const material = new THREE.MeshPhongMaterial({
      color: typeConfig.color,
      transparent: true,
      opacity: 0.8,
      shininess: 100
    });

    const mesh = new THREE.Mesh(geometry, material);

    // Add glow effect
    const glowGeometry = typeConfig.geometry();
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: typeConfig.color,
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide
    });
    glowMaterial.blending = THREE.AdditiveBlending;

    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    glowMesh.scale.setScalar(1.2);
    mesh.add(glowMesh);

    // Create physics body
    let shape;
    switch (type) {
      case 'sphere':
        shape = new CANNON.Sphere(0.3);
        break;
      case 'cube':
        shape = new CANNON.Box(new CANNON.Vec3(0.3, 0.3, 0.3));
        break;
      default:
        shape = new CANNON.Sphere(0.4);
    }

    const body = new CANNON.Body({
      mass: 1,
      shape: shape,
      material: this.physicsWorld.materials.get('obstacle')
    });

    // Obstacle data
    const obstacle = {
      id: THREE.MathUtils.generateUUID(),
      type,
      mesh,
      body,
      glowMesh,
      isActive: false,
      spawnTime: 0,
      speed: typeConfig.speed * (this.config.baseSpeed +
        (Math.random() - 0.5) * this.config.speedVariation),
      pattern: typeConfig.pattern,
      patternData: {},
      health: 1,
      maxHealth: 1
    };

    // Initialize pattern-specific data
    this.initializePatternData(obstacle);

    if (addToScene) {
      this.scene.add(mesh);
      this.physicsWorld.world.addBody(body);
    }

    return obstacle;
  }

  initializePatternData(obstacle) {
    switch (obstacle.pattern) {
      case 'zigzag':
        obstacle.patternData = {
          direction: Math.random() > 0.5 ? 1 : -1,
          amplitude: 2 + Math.random() * 3,
          frequency: 0.02 + Math.random() * 0.03
        };
        break;

      case 'spiral':
        obstacle.patternData = {
          centerX: (Math.random() - 0.5) * 10,
          centerZ: (Math.random() - 0.5) * 10,
          radius: 2 + Math.random() * 3,
          angle: Math.random() * Math.PI * 2,
          angularSpeed: 0.02 + Math.random() * 0.03
        };
        break;

      case 'seeking':
        obstacle.patternData = {
          seekStrength: 0.1 + Math.random() * 0.2,
          avoidanceRadius: 3 + Math.random() * 2,
          lastTargetUpdate: 0
        };
        break;

      case 'orbital':
        obstacle.patternData = {
          centerX: 0,
          centerZ: 0,
          radius: 5 + Math.random() * 5,
          angle: Math.random() * Math.PI * 2,
          angularSpeed: 0.01 + Math.random() * 0.02,
          verticalOffset: (Math.random() - 0.5) * 4
        };
        break;
    }
  }

  start() {
    this.isActive = true;
    this.spawnTimer = 0;
    this.collisionCount = 0;

    this.dispatchEvent({ type: 'obstaclesystemstart' });
    console.log('⚡ Obstacle system started');
  }

  stop() {
    this.isActive = false;

    // Return all active obstacles to pool
    this.obstacles.forEach(obstacle => {
      this.deactivateObstacle(obstacle.id);
    });

    this.dispatchEvent({ type: 'obstaclesystemstop' });
    console.log('⚡ Obstacle system stopped');
  }

  setDifficulty(multiplier) {
    this.config.difficultyMultiplier = multiplier;

    // Adjust spawn rate and speed
    this.config.spawnRate = Math.min(5.0, 2.0 * multiplier);
    this.config.baseSpeed = Math.min(3.0, 1.0 * multiplier);

    console.log(`⚡ Difficulty set to ${multiplier}x`);
  }

  update(deltaTime, playerPosition = null) {
    if (!this.isActive) return;

    // Update spawn timer
    this.spawnTimer += deltaTime;

    // Spawn new obstacles
    const spawnInterval = 1.0 / (this.config.spawnRate * this.config.difficultyMultiplier);
    if (this.spawnTimer >= spawnInterval && this.obstacles.size < this.config.maxObstacles) {
      this.spawnObstacle();
      this.spawnTimer = 0;
    }

    // Update active obstacles
    this.obstacles.forEach((obstacle, id) => {
      this.updateObstacle(obstacle, deltaTime, playerPosition);

      // Remove obstacles that are too far away
      if (this.isObstacleOutOfBounds(obstacle)) {
        this.deactivateObstacle(id);
      }
    });
  }

  spawnObstacle() {
    if (this.obstaclePool.length === 0) return;

    const obstacle = this.obstaclePool.pop();
    if (!obstacle) return;

    // Choose random type
    const types = Object.keys(this.obstacleTypes);
    const randomType = types[Math.floor(Math.random() * types.length)];

    // Update obstacle type
    this.updateObstacleType(obstacle, randomType);

    // Position at boundary
    const spawnPosition = this.getSpawnPosition();
    obstacle.mesh.position.copy(spawnPosition);
    obstacle.body.position.set(spawnPosition.x, spawnPosition.y, spawnPosition.z);

    // Activate obstacle
    obstacle.isActive = true;
    obstacle.spawnTime = Date.now();
    obstacle.health = obstacle.maxHealth;

    // Add to scene and physics
    this.scene.add(obstacle.mesh);
    this.physicsWorld.world.addBody(obstacle.body);

    // Store in active obstacles
    this.obstacles.set(obstacle.id, obstacle);

    this.dispatchEvent({
      type: 'obstaclespawned',
      obstacle: obstacle
    });
  }

  updateObstacleType(obstacle, newType) {
    const typeConfig = this.obstacleTypes[newType];

    obstacle.type = newType;
    obstacle.pattern = typeConfig.pattern;
    obstacle.speed = typeConfig.speed * (this.config.baseSpeed +
      (Math.random() - 0.5) * this.config.speedVariation);

    // Update visual
    obstacle.mesh.material.color.setHex(typeConfig.color);
    obstacle.glowMesh.material.color.setHex(typeConfig.color);

    // Reinitialize pattern data
    this.initializePatternData(obstacle);
  }

  getSpawnPosition() {
    const boundary = this.config.boundarySize;
    const side = Math.floor(Math.random() * 4);

    switch (side) {
      case 0: // Top
        return new THREE.Vector3(
          (Math.random() - 0.5) * boundary * 2,
          Math.random() * 5 + 1,
          boundary
        );
      case 1: // Right
        return new THREE.Vector3(
          boundary,
          Math.random() * 5 + 1,
          (Math.random() - 0.5) * boundary * 2
        );
      case 2: // Bottom
        return new THREE.Vector3(
          (Math.random() - 0.5) * boundary * 2,
          Math.random() * 5 + 1,
          -boundary
        );
      case 3: // Left
        return new THREE.Vector3(
          -boundary,
          Math.random() * 5 + 1,
          (Math.random() - 0.5) * boundary * 2
        );
      default:
        return new THREE.Vector3(0, 2, boundary);
    }
  }

  updateObstacle(obstacle, deltaTime, playerPosition) {
    // Update movement based on pattern
    const movement = this.movementPatterns[obstacle.pattern](obstacle, deltaTime, playerPosition);

    // Apply movement to physics body
    obstacle.body.velocity.set(movement.x, movement.y, movement.z);

    // Sync mesh position with physics
    obstacle.mesh.position.copy(obstacle.body.position);
    obstacle.mesh.quaternion.copy(obstacle.body.quaternion);

    // Update visual effects
    this.updateObstacleEffects(obstacle, deltaTime);
  }

  updateObstacleEffects(obstacle, deltaTime) {
    // Pulsing glow effect
    const time = Date.now() * 0.001;
    const pulse = Math.sin(time * 4) * 0.1 + 0.9;
    obstacle.glowMesh.material.opacity = 0.3 * pulse;

    // Rotation animation
    obstacle.mesh.rotation.x += deltaTime * 0.5;
    obstacle.mesh.rotation.y += deltaTime * 0.3;

    // Health-based color changes
    if (obstacle.health < obstacle.maxHealth) {
      const healthRatio = obstacle.health / obstacle.maxHealth;
      obstacle.mesh.material.opacity = 0.5 + healthRatio * 0.3;
    }
  }

  // Movement Patterns
  linearMovement(obstacle, deltaTime, playerPosition) {
    // Move towards center
    const direction = new THREE.Vector3(0, 0, 0).sub(obstacle.mesh.position).normalize();
    return direction.multiplyScalar(obstacle.speed);
  }

  zigzagMovement(obstacle, deltaTime, playerPosition) {
    const data = obstacle.patternData;
    const time = Date.now() * 0.001;

    const forward = new THREE.Vector3(0, 0, 0).sub(obstacle.mesh.position).normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));

    const zigzagOffset = Math.sin(time * data.frequency * 100) * data.amplitude * data.direction;

    return forward.multiplyScalar(obstacle.speed).add(
      right.multiplyScalar(zigzagOffset * 0.1)
    );
  }

  spiralMovement(obstacle, deltaTime, playerPosition) {
    const data = obstacle.patternData;

    data.angle += data.angularSpeed;

    const targetX = data.centerX + Math.cos(data.angle) * data.radius;
    const targetZ = data.centerZ + Math.sin(data.angle) * data.radius;

    const direction = new THREE.Vector3(targetX, obstacle.mesh.position.y, targetZ)
      .sub(obstacle.mesh.position).normalize();

    return direction.multiplyScalar(obstacle.speed);
  }

  seekingMovement(obstacle, deltaTime, playerPosition) {
    const data = obstacle.patternData;

    if (!playerPosition) {
      return this.linearMovement(obstacle, deltaTime, playerPosition);
    }

    const distanceToPlayer = obstacle.mesh.position.distanceTo(playerPosition);

    let direction;
    if (distanceToPlayer < data.avoidanceRadius) {
      // Avoid player if too close
      direction = obstacle.mesh.position.clone().sub(playerPosition).normalize();
    } else {
      // Seek player
      direction = playerPosition.clone().sub(obstacle.mesh.position).normalize();
      direction.multiplyScalar(data.seekStrength);
    }

    return direction.multiplyScalar(obstacle.speed);
  }

  orbitalMovement(obstacle, deltaTime, playerPosition) {
    const data = obstacle.patternData;

    data.angle += data.angularSpeed;

    const targetX = data.centerX + Math.cos(data.angle) * data.radius;
    const targetZ = data.centerZ + Math.sin(data.angle) * data.radius;
    const targetY = 2 + Math.sin(data.angle * 2) * data.verticalOffset;

    const direction = new THREE.Vector3(targetX, targetY, targetZ)
      .sub(obstacle.mesh.position).normalize();

    return direction.multiplyScalar(obstacle.speed);
  }

  isObstacleOutOfBounds(obstacle) {
    const pos = obstacle.mesh.position;
    const boundary = this.config.boundarySize * 1.5;

    return Math.abs(pos.x) > boundary ||
           Math.abs(pos.z) > boundary ||
           pos.y < -5 || pos.y > 15;
  }

  deactivateObstacle(obstacleId) {
    const obstacle = this.obstacles.get(obstacleId);
    if (!obstacle) return;

    // Remove from scene and physics
    this.scene.remove(obstacle.mesh);
    this.physicsWorld.world.removeBody(obstacle.body);

    // Reset obstacle state
    obstacle.isActive = false;
    obstacle.health = obstacle.maxHealth;

    // Return to pool
    this.obstaclePool.push(obstacle);
    this.obstacles.delete(obstacleId);

    this.dispatchEvent({
      type: 'obstacledeactivated',
      obstacleId: obstacleId
    });
  }

  setupCollisionDetection() {
    // This will be called by the physics system when collisions occur
    this.physicsWorld.world.addEventListener('beginContact', (event) => {
      // Safety check for event and contact
      if (!event || !event.contact) {
        console.warn('Invalid collision event in ObstacleSystem:', event);
        return;
      }

      const { bodyA, bodyB } = event.contact;

      // Additional safety check for bodies
      if (!bodyA || !bodyB) {
        console.warn('Invalid collision bodies in ObstacleSystem:', { bodyA, bodyB });
        return;
      }

      // Check if collision involves an obstacle
      const obstacleBody = this.findObstacleByBody(bodyA) || this.findObstacleByBody(bodyB);
      if (obstacleBody) {
        this.handleObstacleCollision(obstacleBody, event);
      }
    });
  }

  findObstacleByBody(body) {
    for (const obstacle of this.obstacles.values()) {
      if (obstacle.body === body) {
        return obstacle;
      }
    }
    return null;
  }

  handleObstacleCollision(obstacle, collisionEvent) {
    this.collisionCount++;

    // Damage obstacle
    obstacle.health -= 0.5;

    // Visual feedback
    obstacle.mesh.material.emissive.setHex(0xff0000);
    setTimeout(() => {
      if (obstacle.mesh && obstacle.mesh.material) {
        obstacle.mesh.material.emissive.setHex(0x000000);
      }
    }, 200);

    // Remove obstacle if destroyed
    if (obstacle.health <= 0) {
      this.createDestructionEffect(obstacle);
      this.deactivateObstacle(obstacle.id);
    }

    this.dispatchEvent({
      type: 'obstaclecollision',
      obstacle: obstacle,
      collisionCount: this.collisionCount
    });
  }

  createDestructionEffect(obstacle) {
    // Create particle explosion effect
    const particleCount = 10;
    const particles = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = obstacle.mesh.position.x + (Math.random() - 0.5) * 2;
      positions[i * 3 + 1] = obstacle.mesh.position.y + (Math.random() - 0.5) * 2;
      positions[i * 3 + 2] = obstacle.mesh.position.z + (Math.random() - 0.5) * 2;
    }

    particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: obstacle.mesh.material.color,
      size: 0.1,
      transparent: true,
      opacity: 1.0
    });

    const effect = new THREE.Points(particles, material);
    this.scene.add(effect);

    // Animate and remove effect
    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / 1000; // 1 second duration

      if (progress >= 1.0) {
        this.scene.remove(effect);
        particles.dispose();
        material.dispose();
        return;
      }

      // Fade out and expand
      material.opacity = 1.0 - progress;
      material.size = 0.1 + progress * 0.5;

      requestAnimationFrame(animate);
    };

    animate();
  }

  // Public API
  getActiveObstacles() {
    return Array.from(this.obstacles.values());
  }

  getCollisionCount() {
    return this.collisionCount;
  }

  clearAllObstacles() {
    this.obstacles.forEach(obstacle => {
      this.deactivateObstacle(obstacle.id);
    });
  }

  getObstacleStats() {
    return {
      active: this.obstacles.size,
      pooled: this.obstaclePool.length,
      collisions: this.collisionCount,
      spawnRate: this.config.spawnRate * this.config.difficultyMultiplier,
      difficulty: this.config.difficultyMultiplier
    };
  }

  dispose() {
    this.stop();

    // Clean up all obstacles
    [...this.obstacles.values(), ...this.obstaclePool].forEach(obstacle => {
      if (obstacle.mesh) {
        obstacle.mesh.geometry.dispose();
        obstacle.mesh.material.dispose();
        if (obstacle.glowMesh) {
          obstacle.glowMesh.geometry.dispose();
          obstacle.glowMesh.material.dispose();
        }
      }
    });

    this.obstacles.clear();
    this.obstaclePool.length = 0;

    console.log('⚡ Obstacle System disposed');
  }
}