import THREE, { EventDispatcher } from '../three-unified.js';
import * as CANNON from 'cannon-es';

/**
 * Physics-Based Sacred Geometry Puzzle System
 * Interactive puzzles using Platonic solids and sacred forms
 */
export class GeometryPuzzles extends EventDispatcher {
  constructor(scene, physicsWorld, options = {}) {
    super();

    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.isActive = false;

    // Configuration
    this.config = {
      puzzleCount: options.puzzleCount || 5,
      difficultyLevel: options.difficultyLevel || 1,
      timeLimit: options.timeLimit || 300, // 5 minutes
      allowHints: options.allowHints !== false,
      ...options
    };

    // Puzzle management
    this.currentPuzzle = null;
    this.solvedPuzzles = new Set();
    this.availablePuzzles = [];
    this.puzzleElements = new Map();
    this.targetZones = new Map();

    // Interaction system
    this.draggedElement = null;
    this.interactionRaycaster = new THREE.Raycaster();
    this.interactionPlane = new THREE.Plane();

    // Platonic solids definitions
    this.platonicSolids = {
      tetrahedron: {
        geometry: () => new THREE.TetrahedronGeometry(1),
        element: 'fire',
        color: 0xff4444,
        vertices: 4,
        faces: 4,
        symbol: '🔥'
      },
      cube: {
        geometry: () => new THREE.BoxGeometry(1.5, 1.5, 1.5),
        element: 'earth',
        color: 0x44ff44,
        vertices: 8,
        faces: 6,
        symbol: '🌍'
      },
      octahedron: {
        geometry: () => new THREE.OctahedronGeometry(1),
        element: 'air',
        color: 0x4444ff,
        vertices: 6,
        faces: 8,
        symbol: '💨'
      },
      icosahedron: {
        geometry: () => new THREE.IcosahedronGeometry(1),
        element: 'water',
        color: 0x44ffff,
        vertices: 12,
        faces: 20,
        symbol: '💧'
      },
      dodecahedron: {
        geometry: () => new THREE.DodecahedronGeometry(1),
        element: 'ether',
        color: 0xff44ff,
        vertices: 20,
        faces: 12,
        symbol: '✨'
      }
    };

    // Puzzle types
    this.puzzleTypes = {
      elementalAlignment: this.createElementalAlignmentPuzzle.bind(this),
      sacredRatios: this.createSacredRatiosPuzzle.bind(this),
      flowOfLife: this.createFlowerOfLifePuzzle.bind(this),
      merkabaStar: this.createMerkabaStarPuzzle.bind(this),
      fibonacciSpiral: this.createFibonacciSpiralPuzzle.bind(this)
    };

    this.init();
  }

  init() {
    this.createAvailablePuzzles();
    this.setupInteractionControls();
    console.log('🧩 Geometry Puzzles initialized');
  }

  createAvailablePuzzles() {
    // Generate puzzle definitions based on difficulty
    const puzzleNames = Object.keys(this.puzzleTypes);

    for (let i = 0; i < this.config.puzzleCount; i++) {
      const randomType = puzzleNames[Math.floor(Math.random() * puzzleNames.length)];
      const puzzle = {
        id: `puzzle_${i}`,
        type: randomType,
        difficulty: Math.min(this.config.difficultyLevel + Math.floor(i / 2), 5),
        completed: false,
        elements: [],
        targets: [],
        score: 0,
        hints: 3
      };

      this.availablePuzzles.push(puzzle);
    }
  }

  startPuzzleSession() {
    this.isActive = true;
    this.loadNextPuzzle();

    this.dispatchEvent({ type: 'puzzlesessionstart' });
    console.log('🧩 Puzzle session started');
  }

  stopPuzzleSession() {
    this.isActive = false;

    if (this.currentPuzzle) {
      this.clearCurrentPuzzle();
    }

    this.dispatchEvent({ type: 'puzzlesessionstop' });
    console.log('🧩 Puzzle session stopped');
  }

  loadNextPuzzle() {
    // Find next unsolved puzzle
    const nextPuzzle = this.availablePuzzles.find(p => !p.completed);

    if (!nextPuzzle) {
      this.completePuzzleSession();
      return;
    }

    this.currentPuzzle = nextPuzzle;
    this.createPuzzle(nextPuzzle);

    this.dispatchEvent({
      type: 'puzzleloaded',
      puzzle: nextPuzzle
    });
  }

  createPuzzle(puzzleData) {
    this.clearCurrentPuzzle();

    // Create puzzle using the appropriate generator
    const generator = this.puzzleTypes[puzzleData.type];
    if (generator) {
      generator(puzzleData);
    }

    console.log(`🧩 Created puzzle: ${puzzleData.type} (difficulty: ${puzzleData.difficulty})`);
  }

  // Puzzle Generators

  createElementalAlignmentPuzzle(puzzleData) {
    // Create Platonic solids that need to be placed on elemental zones
    const elements = ['fire', 'earth', 'air', 'water', 'ether'];
    const usedElements = elements.slice(0, 3 + puzzleData.difficulty);

    // Create target zones
    usedElements.forEach((element, index) => {
      const angle = (index / usedElements.length) * Math.PI * 2;
      const radius = 6;
      const position = new THREE.Vector3(
        Math.cos(angle) * radius,
        0.1,
        Math.sin(angle) * radius
      );

      const zone = this.createTargetZone(element, position, puzzleData);
      this.targetZones.set(`${puzzleData.id}_${element}`, zone);
      puzzleData.targets.push(zone);
    });

    // Create corresponding Platonic solids
    usedElements.forEach((element, index) => {
      const solid = this.createPlatonicSolid(element, puzzleData, index);
      this.puzzleElements.set(`${puzzleData.id}_solid_${element}`, solid);
      puzzleData.elements.push(solid);
    });
  }

  createSacredRatiosPuzzle(puzzleData) {
    // Puzzle involving golden ratio and sacred proportions
    const positions = [
      new THREE.Vector3(-4, 1, 0),
      new THREE.Vector3(-1.528, 1, 0), // Golden ratio division
      new THREE.Vector3(1.528, 1, 0),
      new THREE.Vector3(4, 1, 0)
    ];

    // Create geometric elements that need to be arranged in golden ratio
    positions.forEach((position, index) => {
      const size = 1.0 / Math.pow(1.618, index); // Golden ratio scaling
      const element = this.createScaledGeometry('dodecahedron', size, position, puzzleData);
      this.puzzleElements.set(`${puzzleData.id}_ratio_${index}`, element);
      puzzleData.elements.push(element);
    });

    // Create target positions
    const targetPositions = [
      new THREE.Vector3(-3, 0.1, -3),
      new THREE.Vector3(-1, 0.1, -3),
      new THREE.Vector3(1, 0.1, -3),
      new THREE.Vector3(3, 0.1, -3)
    ];

    targetPositions.forEach((position, index) => {
      const zone = this.createRatioTargetZone(position, puzzleData, index);
      this.targetZones.set(`${puzzleData.id}_ratio_target_${index}`, zone);
      puzzleData.targets.push(zone);
    });
  }

  createFlowerOfLifePuzzle(puzzleData) {
    // Create interlocking circles puzzle
    const centerPositions = this.generateFlowerOfLifePattern(7); // 7 circles

    centerPositions.forEach((position, index) => {
      // Create moveable circle elements
      const circle = this.createCircleElement(position, puzzleData, index);
      this.puzzleElements.set(`${puzzleData.id}_circle_${index}`, circle);
      puzzleData.elements.push(circle);

      // Create target zones
      const targetPos = position.clone().add(new THREE.Vector3(0, 0, -8));
      const zone = this.createCircleTargetZone(targetPos, puzzleData, index);
      this.targetZones.set(`${puzzleData.id}_circle_target_${index}`, zone);
      puzzleData.targets.push(zone);
    });
  }

  createMerkabaStarPuzzle(puzzleData) {
    // Create two interlocking tetrahedrons (Star of David in 3D)
    const positions = [
      new THREE.Vector3(-2, 2, 0),  // Upper tetrahedron
      new THREE.Vector3(2, 2, 0)    // Lower tetrahedron (inverted)
    ];

    positions.forEach((position, index) => {
      const tetrahedron = this.createTetrahedron(position, puzzleData, index === 1);
      this.puzzleElements.set(`${puzzleData.id}_tetra_${index}`, tetrahedron);
      puzzleData.elements.push(tetrahedron);
    });

    // Create central target zone for perfect alignment
    const centerZone = this.createMerkabaTargetZone(new THREE.Vector3(0, 0.1, -6), puzzleData);
    this.targetZones.set(`${puzzleData.id}_merkaba_center`, centerZone);
    puzzleData.targets.push(centerZone);
  }

  createFibonacciSpiralPuzzle(puzzleData) {
    // Create elements that need to be arranged in Fibonacci spiral
    const spiralPoints = this.generateFibonacciSpiral(8);

    spiralPoints.forEach((point, index) => {
      const size = 0.3 + (index * 0.1); // Growing size following sequence
      const element = this.createSpiralElement(point, size, puzzleData, index);
      this.puzzleElements.set(`${puzzleData.id}_spiral_${index}`, element);
      puzzleData.elements.push(element);

      // Create target zone
      const targetPoint = point.clone().add(new THREE.Vector3(0, 0, -10));
      const zone = this.createSpiralTargetZone(targetPoint, size, puzzleData, index);
      this.targetZones.set(`${puzzleData.id}_spiral_target_${index}`, zone);
      puzzleData.targets.push(zone);
    });
  }

  // Helper Methods for Creating Puzzle Elements

  createPlatonicSolid(elementType, puzzleData, index) {
    const solidData = this.platonicSolids[this.getElementSolid(elementType)];
    if (!solidData) return null;

    // Create visual mesh
    const geometry = solidData.geometry();
    const material = new THREE.MeshPhongMaterial({
      color: solidData.color,
      transparent: true,
      opacity: 0.8,
      shininess: 100
    });

    const mesh = new THREE.Mesh(geometry, material);

    // Position randomly in spawn area
    const spawnRadius = 8;
    const angle = (index / 5) * Math.PI * 2;
    mesh.position.set(
      Math.cos(angle) * spawnRadius,
      2 + Math.random() * 2,
      Math.sin(angle) * spawnRadius + 8
    );

    // Create physics body
    const shape = new CANNON.Box(new CANNON.Vec3(0.75, 0.75, 0.75));
    const body = new CANNON.Body({
      mass: 1,
      shape: shape,
      material: this.physicsWorld.materials.get('puzzle')
    });

    body.position.copy(mesh.position);

    // Add hover effect
    const glowGeometry = solidData.geometry();
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: solidData.color,
      transparent: true,
      opacity: 0.2,
      side: THREE.BackSide
    });

    const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial);
    glowMesh.scale.setScalar(1.1);
    mesh.add(glowMesh);

    // Add to scene and physics
    this.scene.add(mesh);
    this.physicsWorld.world.addBody(body);

    return {
      id: `solid_${elementType}`,
      type: 'platonic_solid',
      element: elementType,
      mesh,
      body,
      glowMesh,
      isCorrectlyPlaced: false,
      targetZone: null
    };
  }

  createTargetZone(elementType, position, puzzleData) {
    const solidData = this.platonicSolids[this.getElementSolid(elementType)];

    // Create visual zone
    const geometry = new THREE.RingGeometry(1.5, 2.0, 32);
    const material = new THREE.MeshBasicMaterial({
      color: solidData.color,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.rotation.x = -Math.PI / 2; // Lay flat on ground

    // Add element symbol
    const symbolGeometry = new THREE.PlaneGeometry(1, 1);
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    context.font = '48px Arial';
    context.fillStyle = '#ffffff';
    context.textAlign = 'center';
    context.fillText(solidData.symbol, 32, 40);

    const symbolTexture = new THREE.CanvasTexture(canvas);
    const symbolMaterial = new THREE.MeshBasicMaterial({
      map: symbolTexture,
      transparent: true
    });

    const symbolMesh = new THREE.Mesh(symbolGeometry, symbolMaterial);
    symbolMesh.position.y = 0.1;
    symbolMesh.rotation.x = -Math.PI / 2;
    mesh.add(symbolMesh);

    this.scene.add(mesh);

    return {
      id: `zone_${elementType}`,
      element: elementType,
      position: position.clone(),
      radius: 2.0,
      mesh,
      symbolMesh,
      isOccupied: false,
      correctElement: elementType
    };
  }

  getElementSolid(element) {
    const mapping = {
      fire: 'tetrahedron',
      earth: 'cube',
      air: 'octahedron',
      water: 'icosahedron',
      ether: 'dodecahedron'
    };
    return mapping[element] || 'tetrahedron';
  }

  generateFlowerOfLifePattern(circleCount) {
    const positions = [new THREE.Vector3(0, 1, 0)]; // Center circle

    if (circleCount > 1) {
      // First ring of 6 circles
      for (let i = 0; i < 6 && positions.length < circleCount; i++) {
        const angle = (i / 6) * Math.PI * 2;
        positions.push(new THREE.Vector3(
          Math.cos(angle) * 2,
          1,
          Math.sin(angle) * 2
        ));
      }
    }

    return positions;
  }

  generateFibonacciSpiral(pointCount) {
    const points = [];
    let a = 0, b = 1;

    for (let i = 0; i < pointCount; i++) {
      const angle = i * 0.618 * Math.PI * 2; // Golden angle
      const radius = Math.sqrt(b) * 0.5;

      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        1,
        Math.sin(angle) * radius
      ));

      // Next Fibonacci number
      const temp = a + b;
      a = b;
      b = temp;
    }

    return points;
  }

  // Helper methods for creating puzzle elements

  createCircleElement(position, puzzleData, index) {
    // Create a torus for circle representation
    const geometry = new THREE.TorusGeometry(1, 0.2, 8, 32);
    const material = new THREE.MeshPhongMaterial({
      color: 0x44aaff,
      emissive: 0x002244,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.8
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    this.scene.add(mesh);

    // Create physics body
    const body = new CANNON.Body({
      mass: 1,
      shape: new CANNON.Box(new CANNON.Vec3(1, 0.2, 1)),
      position: new CANNON.Vec3(position.x, position.y, position.z)
    });
    this.physicsWorld.world.addBody(body);

    return {
      mesh,
      body,
      type: 'circle',
      index,
      puzzleId: puzzleData.id,
      isCorrectlyPlaced: false
    };
  }

  createCircleTargetZone(position, puzzleData, index) {
    // Create target zone for circle placement
    const geometry = new THREE.RingGeometry(0.8, 1.2, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.rotation.x = -Math.PI / 2;
    this.scene.add(mesh);

    return {
      mesh,
      position,
      type: 'circleTarget',
      index,
      puzzleId: puzzleData.id,
      occupied: false
    };
  }

  createTetrahedron(position, puzzleData, inverted = false) {
    const geometry = new THREE.TetrahedronGeometry(1.5);
    const material = new THREE.MeshPhongMaterial({
      color: inverted ? 0xff6666 : 0x6666ff,
      emissive: inverted ? 0x440000 : 0x000044,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.9
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    if (inverted) {
      mesh.rotation.z = Math.PI;
    }
    this.scene.add(mesh);

    // Create physics body
    const body = new CANNON.Body({
      mass: 1,
      shape: new CANNON.Box(new CANNON.Vec3(1, 1, 1)),
      position: new CANNON.Vec3(position.x, position.y, position.z)
    });
    this.physicsWorld.world.addBody(body);

    return {
      mesh,
      body,
      type: 'tetrahedron',
      inverted,
      puzzleId: puzzleData.id,
      isCorrectlyPlaced: false
    };
  }

  createMerkabaTargetZone(position, puzzleData) {
    // Create target zone for Merkaba star alignment
    const geometry = new THREE.OctahedronGeometry(2, 0);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffff00,
      wireframe: true,
      transparent: true,
      opacity: 0.4
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    this.scene.add(mesh);

    return {
      mesh,
      position,
      type: 'merkabaTarget',
      puzzleId: puzzleData.id,
      occupied: false
    };
  }

  createSpiralElement(position, size, puzzleData, index) {
    const geometry = new THREE.SphereGeometry(size, 16, 16);
    const hue = index / 8;
    const material = new THREE.MeshPhongMaterial({
      color: new THREE.Color().setHSL(hue, 0.7, 0.5),
      emissive: new THREE.Color().setHSL(hue, 0.7, 0.2),
      emissiveIntensity: 0.3
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    this.scene.add(mesh);

    // Create physics body
    const body = new CANNON.Body({
      mass: 0.5 + size,
      shape: new CANNON.Sphere(size),
      position: new CANNON.Vec3(position.x, position.y, position.z)
    });
    this.physicsWorld.world.addBody(body);

    return {
      mesh,
      body,
      type: 'spiralElement',
      size,
      index,
      puzzleId: puzzleData.id,
      isCorrectlyPlaced: false
    };
  }

  createScaledGeometry(geometryType, scale, position, puzzleData) {
    // Get the platonic solid definition
    const solidDef = this.platonicSolids[geometryType] || this.platonicSolids.dodecahedron;

    // Create scaled geometry
    const geometry = solidDef.geometry();
    geometry.scale(scale, scale, scale);

    const material = new THREE.MeshPhongMaterial({
      color: solidDef.color,
      emissive: solidDef.color,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.9
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    this.scene.add(mesh);

    // Create physics body
    const body = new CANNON.Body({
      mass: scale * 2,
      shape: new CANNON.Box(new CANNON.Vec3(scale, scale, scale)),
      position: new CANNON.Vec3(position.x, position.y, position.z)
    });
    this.physicsWorld.world.addBody(body);

    return {
      mesh,
      body,
      type: 'scaledGeometry',
      geometryType,
      scale,
      puzzleId: puzzleData.id,
      isCorrectlyPlaced: false
    };
  }

  createRatioTargetZone(position, puzzleData, index) {
    // Create target zone for golden ratio placement
    const ringSize = 1.0 / Math.pow(1.618, index);
    const geometry = new THREE.RingGeometry(
      ringSize * 0.8,
      ringSize * 1.2,
      32
    );

    const material = new THREE.MeshBasicMaterial({
      color: 0xffd700, // Golden color
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.rotation.x = -Math.PI / 2;
    this.scene.add(mesh);

    return {
      mesh,
      position,
      type: 'ratioTarget',
      index,
      targetScale: 1.0 / Math.pow(1.618, index),
      puzzleId: puzzleData.id,
      occupied: false
    };
  }

  // Interaction System

  setupInteractionControls() {
    // Mouse/touch interaction for drag and drop
    this.interactionPlane.setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 0)
    );
  }

  handlePointerDown(event) {
    if (!this.isActive || !this.currentPuzzle) return;

    // Cast ray to find clicked object
    const mouse = this.getMousePosition(event);
    this.interactionRaycaster.setFromCamera(mouse, this.vrScene.camera);

    const intersects = this.interactionRaycaster.intersectObjects(
      this.currentPuzzle.elements.map(el => el.mesh)
    );

    if (intersects.length > 0) {
      this.startDragging(intersects[0].object);
    }
  }

  handlePointerMove(event) {
    if (!this.draggedElement) return;

    const mouse = this.getMousePosition(event);
    this.interactionRaycaster.setFromCamera(mouse, this.vrScene.camera);

    const intersectPoint = new THREE.Vector3();
    this.interactionRaycaster.ray.intersectPlane(this.interactionPlane, intersectPoint);

    // Update physics body position
    this.draggedElement.body.position.set(
      intersectPoint.x,
      intersectPoint.y + 1,
      intersectPoint.z
    );
  }

  handlePointerUp(event) {
    if (this.draggedElement) {
      this.stopDragging();
    }
  }

  startDragging(mesh) {
    // Find the puzzle element
    const element = this.currentPuzzle.elements.find(el => el.mesh === mesh);
    if (!element) return;

    this.draggedElement = element;

    // Make physics body kinematic while dragging
    element.body.type = CANNON.Body.KINEMATIC;

    // Visual feedback
    element.mesh.material.emissive.setHex(0x333333);

    this.dispatchEvent({
      type: 'elementgrabbed',
      element: element
    });
  }

  stopDragging() {
    if (!this.draggedElement) return;

    // Restore physics
    this.draggedElement.body.type = CANNON.Body.DYNAMIC;

    // Remove visual feedback
    this.draggedElement.mesh.material.emissive.setHex(0x000000);

    // Check for placement
    this.checkElementPlacement(this.draggedElement);

    this.dispatchEvent({
      type: 'elementreleased',
      element: this.draggedElement
    });

    this.draggedElement = null;
  }

  getMousePosition(event) {
    const rect = this.vrScene.renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
  }

  // Puzzle Logic

  checkElementPlacement(element) {
    // Check if element is placed correctly in a target zone
    for (const target of this.currentPuzzle.targets) {
      const distance = element.mesh.position.distanceTo(target.position);

      if (distance <= target.radius) {
        if (this.isCorrectPlacement(element, target)) {
          this.handleCorrectPlacement(element, target);
          return true;
        } else {
          this.handleIncorrectPlacement(element, target);
          return false;
        }
      }
    }

    return false;
  }

  isCorrectPlacement(element, target) {
    // Check if the element matches the target requirements
    if (element.type === 'platonic_solid') {
      return element.element === target.correctElement;
    }

    // Add other placement logic for different puzzle types
    return true;
  }

  handleCorrectPlacement(element, target) {
    // Snap to exact position
    element.mesh.position.copy(target.position);
    element.mesh.position.y = 1;
    element.body.position.copy(element.mesh.position);

    // Mark as correctly placed
    element.isCorrectlyPlaced = true;
    element.targetZone = target;
    target.isOccupied = true;

    // Visual feedback
    element.mesh.material.emissive.setHex(0x004400);
    target.mesh.material.emissive.setHex(0x004400);

    // Audio feedback
    this.playPlacementSound(true);

    // Award points
    const points = this.calculatePlacementPoints(element, target);
    this.currentPuzzle.score += points;

    this.dispatchEvent({
      type: 'correctplacement',
      element,
      target,
      points,
      puzzle: this.currentPuzzle
    });

    // Check if puzzle is complete
    this.checkPuzzleCompletion();
  }

  handleIncorrectPlacement(element, target) {
    // Visual feedback for incorrect placement
    element.mesh.material.emissive.setHex(0x440000);
    target.mesh.material.emissive.setHex(0x440000);

    // Reset colors after feedback
    setTimeout(() => {
      if (element.mesh && element.mesh.material) {
        element.mesh.material.emissive.setHex(0x000000);
      }
      if (target.mesh && target.mesh.material) {
        target.mesh.material.emissive.setHex(0x000000);
      }
    }, 500);

    // Audio feedback
    this.playPlacementSound(false);

    this.dispatchEvent({
      type: 'incorrectplacement',
      element,
      target,
      puzzle: this.currentPuzzle
    });
  }

  calculatePlacementPoints(element, target) {
    const basePoints = 100;
    const difficultyMultiplier = this.currentPuzzle.difficulty * 0.5;
    return Math.floor(basePoints * (1 + difficultyMultiplier));
  }

  checkPuzzleCompletion() {
    const correctPlacements = this.currentPuzzle.elements.filter(el => el.isCorrectlyPlaced);

    if (correctPlacements.length === this.currentPuzzle.elements.length) {
      this.completePuzzle();
    }
  }

  completePuzzle() {
    this.currentPuzzle.completed = true;
    this.solvedPuzzles.add(this.currentPuzzle.id);

    // Bonus points for completion
    const completionBonus = this.currentPuzzle.difficulty * 200;
    this.currentPuzzle.score += completionBonus;

    // Create completion effect
    this.createCompletionEffect();

    this.dispatchEvent({
      type: 'puzzlecompleted',
      puzzle: this.currentPuzzle,
      totalScore: this.currentPuzzle.score,
      bonusPoints: completionBonus
    });

    // Load next puzzle after delay
    setTimeout(() => {
      this.loadNextPuzzle();
    }, 2000);
  }

  completePuzzleSession() {
    const totalScore = this.availablePuzzles.reduce((sum, puzzle) => sum + puzzle.score, 0);
    const solvedCount = this.solvedPuzzles.size;

    this.dispatchEvent({
      type: 'puzzlesessioncompleted',
      totalScore,
      solvedPuzzles: solvedCount,
      totalPuzzles: this.availablePuzzles.length,
      completion: (solvedCount / this.availablePuzzles.length) * 100
    });

    console.log(`🧩 Puzzle session completed! Score: ${totalScore}, Solved: ${solvedCount}/${this.availablePuzzles.length}`);
  }

  createCompletionEffect() {
    // Create sparkle effect around completed puzzle
    const center = new THREE.Vector3(0, 2, 0);
    const particleCount = 50;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const radius = Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;

      positions[i * 3] = center.x + radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = center.y + radius * Math.cos(phi);
      positions[i * 3 + 2] = center.z + radius * Math.sin(phi) * Math.sin(theta);

      colors[i * 3] = Math.random();
      colors[i * 3 + 1] = Math.random();
      colors[i * 3 + 2] = Math.random();
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      transparent: true,
      opacity: 1.0
    });

    const effect = new THREE.Points(geometry, material);
    this.scene.add(effect);

    // Animate effect
    const startTime = Date.now();
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / 3000; // 3 second duration

      if (progress >= 1.0) {
        this.scene.remove(effect);
        geometry.dispose();
        material.dispose();
        return;
      }

      // Expand and fade
      effect.scale.setScalar(1 + progress * 2);
      material.opacity = 1.0 - progress;

      requestAnimationFrame(animate);
    };

    animate();
  }

  playPlacementSound(isCorrect) {
    // Audio feedback for placement
    if (this.vrScene.spatialAudio) {
      const frequency = isCorrect ? 528 : 256; // Love frequency vs. lower tone
      this.vrScene.spatialAudio.playFrequency(frequency, 0.2);
    }
  }

  clearCurrentPuzzle() {
    // Remove all puzzle elements from scene and physics
    if (this.currentPuzzle) {
      this.currentPuzzle.elements.forEach(element => {
        if (element.mesh) {
          this.scene.remove(element.mesh);
          element.mesh.geometry.dispose();
          element.mesh.material.dispose();
        }
        if (element.body) {
          this.physicsWorld.world.removeBody(element.body);
        }
      });

      this.currentPuzzle.targets.forEach(target => {
        if (target.mesh) {
          this.scene.remove(target.mesh);
          target.mesh.geometry.dispose();
          target.mesh.material.dispose();
        }
      });
    }

    this.puzzleElements.clear();
    this.targetZones.clear();
  }

  // Public API

  getCurrentPuzzle() {
    return this.currentPuzzle;
  }

  getSolvedPuzzles() {
    return Array.from(this.solvedPuzzles);
  }

  getTotalScore() {
    return this.availablePuzzles.reduce((sum, puzzle) => sum + puzzle.score, 0);
  }

  getHint() {
    if (!this.currentPuzzle || this.currentPuzzle.hints <= 0) return null;

    this.currentPuzzle.hints--;

    // Provide visual hint by highlighting correct placement
    const unplacedElement = this.currentPuzzle.elements.find(el => !el.isCorrectlyPlaced);
    if (unplacedElement) {
      const correctTarget = this.currentPuzzle.targets.find(target =>
        this.isCorrectPlacement(unplacedElement, target)
      );

      if (correctTarget) {
        // Highlight the correct target zone
        correctTarget.mesh.material.opacity = 0.8;
        setTimeout(() => {
          if (correctTarget.mesh && correctTarget.mesh.material) {
            correctTarget.mesh.material.opacity = 0.4;
          }
        }, 2000);

        this.dispatchEvent({
          type: 'hintused',
          element: unplacedElement,
          target: correctTarget,
          hintsRemaining: this.currentPuzzle.hints
        });

        return { element: unplacedElement, target: correctTarget };
      }
    }

    return null;
  }

  dispose() {
    this.stopPuzzleSession();

    // Clean up interaction controls
    // (Remove event listeners if any were added)

    console.log('🧩 Geometry Puzzles disposed');
  }
}