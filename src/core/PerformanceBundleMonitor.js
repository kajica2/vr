/**
 * Performance Bundle Monitor for VR Healing Protocol
 * Tracks bundle loading performance and provides optimization insights
 */

export class PerformanceBundleMonitor {
  constructor() {
    this.loadMetrics = new Map();
    this.resourceTimings = [];
    this.bundleStats = {
      totalSize: 0,
      loadedSize: 0,
      chunksLoaded: 0,
      totalChunks: 0,
      loadStartTime: performance.now()
    };

    this.initPerformanceObserver();
  }

  /**
   * Initialize performance observer for resource timing
   */
  initPerformanceObserver() {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach(entry => {
          if (entry.name.includes('.js') || entry.name.includes('.css')) {
            this.trackResourceLoad(entry);
          }
        });
      });

      observer.observe({ entryTypes: ['resource'] });
    }
  }

  /**
   * Track resource loading
   */
  trackResourceLoad(entry) {
    const timing = {
      name: entry.name.split('/').pop(),
      duration: entry.duration,
      transferSize: entry.transferSize || 0,
      encodedBodySize: entry.encodedBodySize || 0,
      decodedBodySize: entry.decodedBodySize || 0,
      startTime: entry.startTime,
      type: this.determineResourceType(entry.name)
    };

    this.resourceTimings.push(timing);
    this.bundleStats.loadedSize += timing.transferSize;

    // Track specific bundle metrics
    if (timing.type === 'main') {
      this.trackMainBundle(timing);
    } else if (timing.type === 'chunk') {
      this.trackChunk(timing);
    }
  }

  /**
   * Determine resource type
   */
  determineResourceType(name) {
    if (name.includes('index-') || name === 'index.js') return 'main';
    if (name.includes('three')) return 'three';
    if (name.includes('cannon')) return 'physics';
    if (name.includes('webxr')) return 'webxr';
    if (name.includes('game')) return 'game';
    if (name.includes('audio')) return 'audio';
    return 'chunk';
  }

  /**
   * Track main bundle performance
   */
  trackMainBundle(timing) {
    const loadTime = timing.duration;
    const sizeKB = (timing.transferSize / 1024).toFixed(2);

    console.log(`📦 Main bundle loaded: ${sizeKB}KB in ${loadTime.toFixed(2)}ms`);

    // Performance warnings
    if (loadTime > 3000) {
      console.warn(`⚠️ Main bundle slow loading: ${loadTime.toFixed(2)}ms`);
    }
    if (timing.transferSize > 800 * 1024) {
      console.warn(`⚠️ Main bundle large: ${sizeKB}KB`);
    }
  }

  /**
   * Track chunk loading
   */
  trackChunk(timing) {
    this.bundleStats.chunksLoaded++;

    const loadTime = timing.duration;
    const sizeKB = (timing.transferSize / 1024).toFixed(2);

    console.log(`🧩 Chunk loaded (${timing.type}): ${sizeKB}KB in ${loadTime.toFixed(2)}ms`);

    // Store metrics by type
    if (!this.loadMetrics.has(timing.type)) {
      this.loadMetrics.set(timing.type, []);
    }
    this.loadMetrics.get(timing.type).push(timing);
  }

  /**
   * Get performance report
   */
  getPerformanceReport() {
    const totalLoadTime = performance.now() - this.bundleStats.loadStartTime;

    const report = {
      overall: {
        totalLoadTime: totalLoadTime.toFixed(2) + 'ms',
        totalSize: (this.bundleStats.loadedSize / 1024).toFixed(2) + 'KB',
        chunksLoaded: this.bundleStats.chunksLoaded,
        averageChunkSize: this.bundleStats.chunksLoaded > 0
          ? ((this.bundleStats.loadedSize / this.bundleStats.chunksLoaded) / 1024).toFixed(2) + 'KB'
          : '0KB'
      },
      byType: this.getMetricsByType(),
      recommendations: this.generateRecommendations()
    };

    return report;
  }

  /**
   * Get metrics grouped by resource type
   */
  getMetricsByType() {
    const metrics = {};

    for (const [type, timings] of this.loadMetrics) {
      const totalSize = timings.reduce((sum, t) => sum + t.transferSize, 0);
      const avgLoadTime = timings.reduce((sum, t) => sum + t.duration, 0) / timings.length;

      metrics[type] = {
        count: timings.length,
        totalSize: (totalSize / 1024).toFixed(2) + 'KB',
        averageLoadTime: avgLoadTime.toFixed(2) + 'ms',
        fastest: Math.min(...timings.map(t => t.duration)).toFixed(2) + 'ms',
        slowest: Math.max(...timings.map(t => t.duration)).toFixed(2) + 'ms'
      };
    }

    return metrics;
  }

  /**
   * Generate performance recommendations
   */
  generateRecommendations() {
    const recommendations = [];

    // Check main bundle size
    const mainBundleEntry = this.resourceTimings.find(t => t.type === 'main');
    if (mainBundleEntry && mainBundleEntry.transferSize > 500 * 1024) {
      recommendations.push({
        type: 'bundle_size',
        severity: 'warning',
        message: `Main bundle is ${(mainBundleEntry.transferSize / 1024).toFixed(2)}KB. Consider code splitting.`
      });
    }

    // Check loading times
    const slowChunks = this.resourceTimings.filter(t => t.duration > 2000);
    if (slowChunks.length > 0) {
      recommendations.push({
        type: 'load_time',
        severity: 'warning',
        message: `${slowChunks.length} chunks loaded slowly (>2s). Check network or chunk size.`
      });
    }

    // Check chunk count
    if (this.bundleStats.chunksLoaded > 20) {
      recommendations.push({
        type: 'chunk_count',
        severity: 'info',
        message: `Many chunks loaded (${this.bundleStats.chunksLoaded}). Consider bundling smaller modules.`
      });
    }

    // Mobile-specific recommendations
    if (this.isMobile()) {
      const totalMobileSize = this.bundleStats.loadedSize;
      if (totalMobileSize > 1024 * 1024) { // > 1MB
        recommendations.push({
          type: 'mobile_size',
          severity: 'warning',
          message: `Total bundle size ${(totalMobileSize / 1024 / 1024).toFixed(2)}MB may impact mobile VR performance.`
        });
      }
    }

    return recommendations;
  }

  /**
   * Track dynamic import performance
   */
  trackDynamicImport(moduleName, promise) {
    const startTime = performance.now();

    return promise.then(module => {
      const loadTime = performance.now() - startTime;
      console.log(`🔄 Dynamic import (${moduleName}): ${loadTime.toFixed(2)}ms`);

      this.loadMetrics.set(`dynamic_${moduleName}`, [{
        name: moduleName,
        duration: loadTime,
        type: 'dynamic',
        startTime
      }]);

      return module;
    }).catch(error => {
      const loadTime = performance.now() - startTime;
      console.error(`❌ Dynamic import failed (${moduleName}): ${loadTime.toFixed(2)}ms`, error);
      throw error;
    });
  }

  /**
   * Check if on mobile device
   */
  isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  /**
   * Get real-time metrics
   */
  getRealTimeMetrics() {
    return {
      memoryUsage: this.getMemoryUsage(),
      networkStatus: this.getNetworkStatus(),
      loadingStatus: {
        chunksLoaded: this.bundleStats.chunksLoaded,
        totalSize: this.bundleStats.loadedSize,
        loadTime: performance.now() - this.bundleStats.loadStartTime
      }
    };
  }

  /**
   * Get memory usage if available
   */
  getMemoryUsage() {
    if ('memory' in performance) {
      return {
        used: (performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(2) + 'MB',
        total: (performance.memory.totalJSHeapSize / 1024 / 1024).toFixed(2) + 'MB',
        limit: (performance.memory.jsHeapSizeLimit / 1024 / 1024).toFixed(2) + 'MB'
      };
    }
    return null;
  }

  /**
   * Get network status
   */
  getNetworkStatus() {
    if ('connection' in navigator) {
      return {
        effectiveType: navigator.connection.effectiveType,
        downlink: navigator.connection.downlink,
        rtt: navigator.connection.rtt,
        saveData: navigator.connection.saveData
      };
    }
    return null;
  }

  /**
   * Log performance summary
   */
  logSummary() {
    console.group('📊 Bundle Performance Summary');

    const report = this.getPerformanceReport();

    console.log('Overall:', report.overall);
    console.log('By Type:', report.byType);

    if (report.recommendations.length > 0) {
      console.group('💡 Recommendations:');
      report.recommendations.forEach(rec => {
        console.log(`${rec.severity === 'warning' ? '⚠️' : 'ℹ️'} ${rec.message}`);
      });
      console.groupEnd();
    }

    console.groupEnd();
  }
}

// Global performance monitor instance
export const performanceBundleMonitor = new PerformanceBundleMonitor();

// Convenience function to track dynamic imports
export const trackDynamicImport = (name, promise) =>
  performanceBundleMonitor.trackDynamicImport(name, promise);