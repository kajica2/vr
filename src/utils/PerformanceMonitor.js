/**
 * Performance monitoring system for VR applications
 * Tracks FPS, memory usage, and provides optimization recommendations
 */
export class PerformanceMonitor extends EventTarget {
  constructor(targetFPS = 60) {
    super();

    this.targetFPS = targetFPS;
    this.isRunning = false;
    this.startTime = 0;
    this.frameCount = 0;
    this.lastFrameTime = 0;

    // Performance metrics
    this.metrics = {
      fps: {
        current: 0,
        average: 0,
        min: Infinity,
        max: 0,
        history: []
      },
      memory: {
        used: 0,
        total: 0,
        percentage: 0,
        history: []
      },
      renderTime: {
        current: 0,
        average: 0,
        max: 0,
        history: []
      }
    };

    // Performance thresholds
    this.thresholds = {
      fpsWarning: targetFPS * 0.8,  // 80% of target
      fpsCritical: targetFPS * 0.6, // 60% of target
      memoryWarning: 70,            // 70% memory usage
      memoryCritical: 85,           // 85% memory usage
      renderTimeWarning: 1000 / targetFPS * 1.5 // 150% of frame budget
    };

    // Monitoring intervals
    this.updateInterval = null;
    this.memoryCheckInterval = null;
    this.historyMaxLength = 300; // Keep 5 minutes of history at 60fps
    this.lastWarningTime = 0;
    this.warningCooldown = 5000; // 5 seconds between warnings

    this.init();
  }

  init() {
    // Check for performance API support
    this.hasPerformanceAPI = 'performance' in window && 'now' in window.performance;
    this.hasMemoryAPI = 'memory' in window.performance;

    console.log('📊 Performance Monitor initialized');
    console.log('🎯 Target FPS:', this.targetFPS);
    console.log('📊 Performance API:', this.hasPerformanceAPI);
    console.log('🧠 Memory API:', this.hasMemoryAPI);
  }

  start() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.startTime = this.hasPerformanceAPI ? performance.now() : Date.now();
    this.frameCount = 0;
    this.lastFrameTime = this.startTime;

    // Start monitoring loops
    this.updateInterval = setInterval(() => {
      this.updateMetrics();
    }, 1000); // Update every second

    if (this.hasMemoryAPI) {
      this.memoryCheckInterval = setInterval(() => {
        this.updateMemoryMetrics();
      }, 2000); // Check memory every 2 seconds
    }

    // Start FPS monitoring
    this.requestFrame();

    console.log('📊 Performance monitoring started');
  }

  stop() {
    if (!this.isRunning) return;

    this.isRunning = false;

    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }

    if (this.memoryCheckInterval) {
      clearInterval(this.memoryCheckInterval);
      this.memoryCheckInterval = null;
    }

    console.log('📊 Performance monitoring stopped');
  }

  requestFrame() {
    if (!this.isRunning) return;

    const now = this.hasPerformanceAPI ? performance.now() : Date.now();

    // Calculate frame time
    const frameTime = now - this.lastFrameTime;
    this.updateRenderTimeMetrics(frameTime);

    this.frameCount++;
    this.lastFrameTime = now;

    // Continue monitoring
    requestAnimationFrame(() => this.requestFrame());
  }

  updateMetrics() {
    if (!this.isRunning) return;

    const now = this.hasPerformanceAPI ? performance.now() : Date.now();
    const elapsed = (now - this.startTime) / 1000; // Convert to seconds

    if (elapsed > 0) {
      // Calculate current FPS
      const currentFPS = this.frameCount / elapsed;
      this.updateFPSMetrics(currentFPS);

      // Reset for next measurement
      this.frameCount = 0;
      this.startTime = now;
    }

    // Check for performance issues
    this.checkPerformanceThresholds();
  }

  updateFPSMetrics(currentFPS) {
    const fps = this.metrics.fps;

    fps.current = Math.round(currentFPS);

    // Update min/max
    fps.min = Math.min(fps.min, fps.current);
    fps.max = Math.max(fps.max, fps.current);

    // Add to history
    fps.history.push({
      time: Date.now(),
      value: fps.current
    });

    // Trim history
    if (fps.history.length > this.historyMaxLength) {
      fps.history.shift();
    }

    // Calculate average from history
    if (fps.history.length > 0) {
      const sum = fps.history.reduce((acc, entry) => acc + entry.value, 0);
      fps.average = Math.round(sum / fps.history.length);
    }
  }

  updateRenderTimeMetrics(frameTime) {
    const renderTime = this.metrics.renderTime;

    renderTime.current = frameTime;
    renderTime.max = Math.max(renderTime.max, frameTime);

    // Add to history
    renderTime.history.push({
      time: Date.now(),
      value: frameTime
    });

    // Trim history
    if (renderTime.history.length > this.historyMaxLength) {
      renderTime.history.shift();
    }

    // Calculate average
    if (renderTime.history.length > 0) {
      const sum = renderTime.history.reduce((acc, entry) => acc + entry.value, 0);
      renderTime.average = sum / renderTime.history.length;
    }
  }

  updateMemoryMetrics() {
    if (!this.hasMemoryAPI) return;

    const memory = this.metrics.memory;
    const memInfo = performance.memory;

    memory.used = Math.round(memInfo.usedJSHeapSize / 1024 / 1024); // MB
    memory.total = Math.round(memInfo.totalJSHeapSize / 1024 / 1024); // MB
    memory.percentage = memory.total > 0 ? Math.round((memory.used / memory.total) * 100) : 0;

    // Add to history
    memory.history.push({
      time: Date.now(),
      used: memory.used,
      total: memory.total,
      percentage: memory.percentage
    });

    // Trim history
    if (memory.history.length > this.historyMaxLength / 30) { // Less frequent memory samples
      memory.history.shift();
    }
  }

  checkPerformanceThresholds() {
    const now = Date.now();

    // Rate limit warnings
    if (now - this.lastWarningTime < this.warningCooldown) {
      return;
    }

    const fps = this.metrics.fps.current;
    const memory = this.metrics.memory.percentage;
    const renderTime = this.metrics.renderTime.current;

    // FPS warnings
    if (fps < this.thresholds.fpsCritical) {
      this.emitPerformanceEvent('performanceCritical', {
        type: 'fps',
        current: fps,
        target: this.targetFPS,
        message: `Critical FPS drop: ${fps} (target: ${this.targetFPS})`
      });
      this.lastWarningTime = now;
    } else if (fps < this.thresholds.fpsWarning) {
      this.emitPerformanceEvent('performanceWarning', {
        type: 'fps',
        current: fps,
        target: this.targetFPS,
        message: `FPS below target: ${fps} (target: ${this.targetFPS})`
      });
      this.lastWarningTime = now;
    }

    // Memory warnings
    if (this.hasMemoryAPI) {
      if (memory > this.thresholds.memoryCritical) {
        this.emitPerformanceEvent('performanceCritical', {
          type: 'memory',
          current: memory,
          threshold: this.thresholds.memoryCritical,
          message: `Critical memory usage: ${memory}%`
        });
        this.lastWarningTime = now;
      } else if (memory > this.thresholds.memoryWarning) {
        this.emitPerformanceEvent('performanceWarning', {
          type: 'memory',
          current: memory,
          threshold: this.thresholds.memoryWarning,
          message: `High memory usage: ${memory}%`
        });
        this.lastWarningTime = now;
      }
    }

    // Render time warnings
    if (renderTime > this.thresholds.renderTimeWarning) {
      this.emitPerformanceEvent('performanceWarning', {
        type: 'renderTime',
        current: renderTime,
        threshold: this.thresholds.renderTimeWarning,
        message: `Slow frame render: ${renderTime.toFixed(2)}ms`
      });
      this.lastWarningTime = now;
    }
  }

  emitPerformanceEvent(eventType, data) {
    const event = new CustomEvent(eventType, {
      detail: data
    });
    this.dispatchEvent(event);
  }

  // Public API methods

  setTargetFPS(fps) {
    this.targetFPS = fps;
    this.thresholds.fpsWarning = fps * 0.8;
    this.thresholds.fpsCritical = fps * 0.6;
    this.thresholds.renderTimeWarning = 1000 / fps * 1.5;
  }

  getStats() {
    return {
      isRunning: this.isRunning,
      targetFPS: this.targetFPS,
      metrics: JSON.parse(JSON.stringify(this.metrics)),
      thresholds: this.thresholds,
      hasPerformanceAPI: this.hasPerformanceAPI,
      hasMemoryAPI: this.hasMemoryAPI
    };
  }

  getCurrentFPS() {
    return this.metrics.fps.current;
  }

  getAverageFPS() {
    return this.metrics.fps.average;
  }

  getMemoryUsage() {
    return this.hasMemoryAPI ? this.metrics.memory : null;
  }

  getRenderTime() {
    return this.metrics.renderTime;
  }

  getPerformanceScore() {
    // Calculate overall performance score (0-100)
    let score = 100;

    // FPS score (50% weight)
    const fpsRatio = this.metrics.fps.average / this.targetFPS;
    const fpsScore = Math.min(100, fpsRatio * 100);
    score = score * 0.5 + fpsScore * 0.5;

    // Memory score (30% weight) - only if available
    if (this.hasMemoryAPI) {
      const memoryScore = Math.max(0, 100 - this.metrics.memory.percentage);
      score = score * 0.7 + memoryScore * 0.3;
    }

    // Render time score (20% weight)
    const targetRenderTime = 1000 / this.targetFPS;
    const renderTimeRatio = targetRenderTime / this.metrics.renderTime.average;
    const renderTimeScore = Math.min(100, renderTimeRatio * 100);
    score = score * 0.8 + renderTimeScore * 0.2;

    return Math.round(Math.max(0, Math.min(100, score)));
  }

  getOptimizationSuggestions() {
    const suggestions = [];
    const fps = this.metrics.fps.current;
    const memory = this.metrics.memory.percentage;
    const renderTime = this.metrics.renderTime.current;

    if (fps < this.thresholds.fpsWarning) {
      suggestions.push({
        type: 'fps',
        severity: fps < this.thresholds.fpsCritical ? 'critical' : 'warning',
        message: 'Consider reducing particle count or graphics quality',
        action: 'reduceQuality'
      });
    }

    if (this.hasMemoryAPI && memory > this.thresholds.memoryWarning) {
      suggestions.push({
        type: 'memory',
        severity: memory > this.thresholds.memoryCritical ? 'critical' : 'warning',
        message: 'High memory usage detected. Consider disposing unused resources',
        action: 'cleanupMemory'
      });
    }

    if (renderTime > this.thresholds.renderTimeWarning) {
      suggestions.push({
        type: 'renderTime',
        severity: 'warning',
        message: 'Frame rendering is slow. Optimize shaders or reduce complexity',
        action: 'optimizeRendering'
      });
    }

    return suggestions;
  }

  exportMetrics(format = 'json') {
    const exportData = {
      timestamp: new Date().toISOString(),
      session: {
        targetFPS: this.targetFPS,
        duration: this.isRunning ? Date.now() - this.startTime : 0
      },
      metrics: this.metrics,
      performanceScore: this.getPerformanceScore(),
      suggestions: this.getOptimizationSuggestions()
    };

    switch (format) {
      case 'json':
        return JSON.stringify(exportData, null, 2);
      case 'csv':
        return this.metricsToCSV(exportData);
      default:
        return exportData;
    }
  }

  metricsToCSV(data) {
    const headers = ['Time', 'FPS', 'Memory Used (MB)', 'Memory %', 'Render Time (ms)'];
    const rows = [headers.join(',')];

    const maxLength = Math.max(
      data.metrics.fps.history.length,
      data.metrics.memory.history.length,
      data.metrics.renderTime.history.length
    );

    for (let i = 0; i < maxLength; i++) {
      const fpsData = data.metrics.fps.history[i];
      const memoryData = data.metrics.memory.history[i];
      const renderData = data.metrics.renderTime.history[i];

      const row = [
        fpsData ? new Date(fpsData.time).toISOString() : '',
        fpsData ? fpsData.value : '',
        memoryData ? memoryData.used : '',
        memoryData ? memoryData.percentage : '',
        renderData ? renderData.value.toFixed(2) : ''
      ];

      rows.push(row.join(','));
    }

    return rows.join('\n');
  }

  dispose() {
    this.stop();

    // Clear all data
    this.metrics.fps.history = [];
    this.metrics.memory.history = [];
    this.metrics.renderTime.history = [];

    console.log('📊 Performance Monitor disposed');
  }
}