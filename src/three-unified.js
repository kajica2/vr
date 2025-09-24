/**
 * Unified Three.js imports for VR Healing Protocol
 * Provides both named exports and default THREE object for compatibility
 */

// Core Three.js - import everything we need
import * as THREE from 'three';

// Export the full THREE namespace as default for backward compatibility
export default THREE;

// Also export as named export for explicit usage
export { THREE };

// Export EventDispatcher directly for compatibility
export const EventDispatcher = THREE.EventDispatcher;

// Re-export commonly used classes for direct import
export const {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  Object3D,
  Group,
  Vector3,
  Vector2,
  Euler,
  Matrix4,
  Quaternion,
  Color,
  MathUtils,
  BufferGeometry,
  BoxGeometry,
  SphereGeometry,
  PlaneGeometry,
  CylinderGeometry,
  TetrahedronGeometry,
  OctahedronGeometry,
  IcosahedronGeometry,
  DodecahedronGeometry,
  TorusGeometry,
  RingGeometry,
  CircleGeometry,
  Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshPhongMaterial,
  PointsMaterial,
  LineBasicMaterial,
  ShaderMaterial,
  Light,
  AmbientLight,
  DirectionalLight,
  PointLight,
  HemisphereLight,
  Texture,
  TextureLoader,
  CubeTextureLoader,
  Clock,
  AnimationMixer,
  AnimationAction,
  Raycaster,
  Mesh,
  Points,
  Line,
  BufferAttribute,
  DoubleSide,
  FrontSide,
  BackSide,
  AdditiveBlending,
  Spherical,
  EdgesGeometry,
  WireframeGeometry,
  LineSegments,
  CatmullRomCurve3
} = THREE;

// WebXR related exports
export const {
  XRControllerModelFactory
} = THREE;

// Export performance monitoring utilities
export class ThreePerformanceMonitor {
  constructor(renderer) {
    this.renderer = renderer;
    this.info = renderer.info;
    this.startTime = performance.now();
    this.frameCount = 0;
    this.lastFPS = 0;
  }

  getStats() {
    this.frameCount++;
    const currentTime = performance.now();
    const deltaTime = currentTime - this.startTime;

    if (deltaTime >= 1000) {
      this.lastFPS = Math.round((this.frameCount * 1000) / deltaTime);
      this.frameCount = 0;
      this.startTime = currentTime;
    }

    return {
      fps: this.lastFPS,
      drawCalls: this.info.render.calls,
      triangles: this.info.render.triangles,
      geometries: this.info.memory.geometries,
      textures: this.info.memory.textures,
      programs: this.info.programs?.length || 0
    };
  }

  isPerformanceDegraded() {
    const stats = this.getStats();
    return stats.fps < 30 || stats.drawCalls > 500 || stats.triangles > 100000;
  }

  reset() {
    this.info.reset();
  }
}