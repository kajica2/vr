/**
 * BufferPool - Memory-efficient buffer management system
 * Provides reusable typed arrays for performance optimization
 */
export class BufferPool {
  constructor() {
    this.pools = new Map();
    this.stats = {
      allocated: 0,
      reused: 0,
      peak: 0
    };
  }

  getTypedArray(type, size) {
    const key = `${type}_${size}`;

    if (!this.pools.has(key)) {
      this.pools.set(key, []);
    }

    const pool = this.pools.get(key);

    if (pool.length > 0) {
      this.stats.reused++;
      return pool.pop();
    }

    // Create new array
    let array;
    switch (type) {
      case 'Float32Array':
        array = new Float32Array(size);
        break;
      case 'Uint16Array':
        array = new Uint16Array(size);
        break;
      case 'Uint8Array':
        array = new Uint8Array(size);
        break;
      default:
        array = new Float32Array(size);
    }

    this.stats.allocated++;
    this.stats.peak = Math.max(this.stats.peak, this.stats.allocated - this.stats.reused);

    return array;
  }

  returnTypedArray(array) {
    if (!array || !array.constructor) return;

    const type = array.constructor.name;
    const size = array.length;
    const key = `${type}_${size}`;

    if (!this.pools.has(key)) {
      this.pools.set(key, []);
    }

    // Clear array and return to pool
    array.fill(0);
    this.pools.get(key).push(array);
  }

  getPoolStats() {
    return { ...this.stats };
  }

  dispose() {
    this.pools.clear();
    this.stats = { allocated: 0, reused: 0, peak: 0 };
  }
}