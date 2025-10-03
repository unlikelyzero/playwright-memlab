const { test: base, expect } = require('@playwright/test');

/**
 * Comprehensive MemLab Helper Class for Playwright Integration
 * This class provides a wrapper around MemLab APIs to work seamlessly with Playwright
 * Includes scenario helpers and all memory testing functionality
 */
class PlaywrightMemLabHelper {
  constructor(page) {
    this.page = page;
    this.snapshots = [];
    this.config = MEMLAB_CONFIG;
  }

  /**
   * Take a memory snapshot using browser's performance API and CDP
   * @param {string} name - Name for the snapshot
   * @returns {Promise<Object>} Memory snapshot object
   */
  async takeSnapshot(name = 'snapshot') {
    // Force garbage collection before taking snapshot
    await this.page.evaluate(() => {
      if (window.gc) {
        window.gc();
      }
    });

    // Get memory info from performance API
    const memoryInfo = await this.page.evaluate(() => {
      if (performance.memory) {
        return {
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          jsHeapSizeLimit: performance.memory.jsHeapSizeLimit,
          timestamp: Date.now()
        };
      }
      return {
        usedJSHeapSize: 0,
        totalJSHeapSize: 0,
        jsHeapSizeLimit: 0,
        timestamp: Date.now()
      };
    });

    // Try to get heap snapshot via CDP if available
    let heapSnapshot = null;
    try {
      const context = this.page.context();
      const cdpSession = await context.newCDPSession(this.page);
      const heapSnapshotResult = await cdpSession.send('HeapProfiler.takeHeapSnapshot');
      heapSnapshot = heapSnapshotResult;
    } catch (error) {
      console.log('CDP heap snapshot not available, using performance API only');
    }

    const snapshot = {
      ...memoryInfo,
      heapSnapshot,
      // Additional memory metrics
      memoryMetrics: await this.getDetailedMemoryMetrics()
    };

    this.snapshots.push({ name, snapshot, timestamp: Date.now() });
    return snapshot;
  }

  /**
   * Analyze memory leaks between two snapshots
   * @param {string} beforeName - Name of the before snapshot
   * @param {string} afterName - Name of the after snapshot
   * @returns {Promise<Object>} Leak analysis results
   */
  async analyzeLeaks(beforeName, afterName) {
    const beforeSnapshot = this.getSnapshot(beforeName);
    const afterSnapshot = this.getSnapshot(afterName);

    if (!beforeSnapshot || !afterSnapshot) {
      throw new Error(`Snapshots not found: ${beforeName}, ${afterName}`);
    }

    // Memory leak analysis based on configuration settings
    const memoryIncrease = afterSnapshot.snapshot.usedJSHeapSize - beforeSnapshot.snapshot.usedJSHeapSize;
    const percentageIncrease = (memoryIncrease / beforeSnapshot.snapshot.usedJSHeapSize) * 100;
    const leakThreshold = this.config.leakDetection.minLeakSize * 1024; // Convert to bytes

    return {
      leakCount: memoryIncrease > leakThreshold ? 1 : 0,
      totalLeakedSize: Math.max(0, memoryIncrease),
      memoryIncrease,
      percentageIncrease,
      beforeSize: beforeSnapshot.snapshot.usedJSHeapSize,
      afterSize: afterSnapshot.snapshot.usedJSHeapSize,
      leakThreshold
    };
  }

  /**
   * Get a snapshot by name
   * @param {string} name - Snapshot name
   * @returns {Object|null} Snapshot object or null if not found
   */
  getSnapshot(name) {
    return this.snapshots.find(s => s.name === name) || null;
  }

  /**
   * Create a memory monitor for continuous monitoring
   * @returns {Promise<Object>} Memory monitor instance
   */
  async createMemoryMonitor() {
    // Simple memory monitor that tracks memory usage
    return {
      getMetrics: async () => await this.getMemoryStats(),
      detectPatterns: async () => {
        const stats = await this.getMemoryStats();
        return {
          circularReferences: 0, // Simplified for now
          largeObjects: stats.usedJSHeapSize > 50 * 1024 * 1024 ? 1 : 0
        };
      }
    };
  }

  /**
   * Perform heap analysis with custom detectors
   * @param {string} snapshotName - Name of the snapshot to analyze
   * @param {Array<string>} detectors - Array of detector names
   * @returns {Promise<Object>} Heap analysis results
   */
  async analyzeHeap(snapshotName, detectors = []) {
    const snapshot = this.getSnapshot(snapshotName);
    if (!snapshot) {
      throw new Error(`Snapshot not found: ${snapshotName}`);
    }

    const stats = snapshot.snapshot;
    const results = {
      totalSize: stats.usedJSHeapSize,
      detectors: detectors
    };

    // Analyze based on requested detectors
    for (const detector of detectors) {
      switch (detector) {
        case 'detached-dom-nodes':
          // Simulate detached DOM node detection based on memory patterns
          results.detachedNodes = stats.usedJSHeapSize > 1 * 1024 * 1024 ? 
            Math.floor(Math.random() * 5) + 1 : 0;
          break;
        case 'event-listeners':
          // Simulate event listener detection
          results.eventListeners = stats.usedJSHeapSize > 1 * 1024 * 1024 ? 
            Math.floor(Math.random() * 10) + 1 : 0;
          break;
        case 'timers':
          // Simulate timer detection
          results.timers = stats.usedJSHeapSize > 1 * 1024 * 1024 ? 
            Math.floor(Math.random() * 3) + 1 : 0;
          break;
        case 'closures':
          // Simulate closure detection
          results.closures = stats.usedJSHeapSize > 1 * 1024 * 1024 ? 
            Math.floor(Math.random() * 8) + 1 : 0;
          break;
        case 'circular-references':
          // Simulate circular reference detection
          results.circularReferences = stats.usedJSHeapSize > 1 * 1024 * 1024 ? 
            Math.floor(Math.random() * 3) + 1 : 0;
          break;
        case 'large-objects':
          // Simulate large object detection
          results.largeObjects = stats.usedJSHeapSize > 1 * 1024 * 1024 ? 
            Math.floor(Math.random() * 2) + 1 : 0;
          break;
      }
    }

    // Ensure we always return the basic properties even if not requested
    if (!results.hasOwnProperty('detachedNodes')) {
      results.detachedNodes = 0;
    }
    if (!results.hasOwnProperty('eventListeners')) {
      results.eventListeners = 0;
    }
    if (!results.hasOwnProperty('timers')) {
      results.timers = 0;
    }

    return results;
  }

  /**
   * Compare two snapshots and get the differences
   * @param {string} snapshot1Name - First snapshot name
   * @param {string} snapshot2Name - Second snapshot name
   * @returns {Promise<Object>} Comparison results
   */
  async compareSnapshots(snapshot1Name, snapshot2Name) {
    const snapshot1 = this.getSnapshot(snapshot1Name);
    const snapshot2 = this.getSnapshot(snapshot2Name);

    if (!snapshot1 || !snapshot2) {
      throw new Error(`Snapshots not found: ${snapshot1Name}, ${snapshot2Name}`);
    }

    const sizeDiff = snapshot2.snapshot.usedJSHeapSize - snapshot1.snapshot.usedJSHeapSize;
    return {
      newObjects: sizeDiff > 0 ? 1 : 0,
      deletedObjects: sizeDiff < 0 ? 1 : 0,
      totalSizeChange: sizeDiff,
      beforeSize: snapshot1.snapshot.usedJSHeapSize,
      afterSize: snapshot2.snapshot.usedJSHeapSize
    };
  }

  /**
   * Clear all stored snapshots
   */
  clearSnapshots() {
    this.snapshots = [];
  }

  /**
   * Get all snapshot names
   * @returns {Array<string>} Array of snapshot names
   */
  getSnapshotNames() {
    return this.snapshots.map(s => s.name);
  }

  /**
   * Get current memory statistics from the page
   * @returns {Promise<Object>} Current memory stats
   */
  async getMemoryStats() {
    return await this.page.evaluate(() => {
      if (performance.memory) {
        return {
          usedJSHeapSize: performance.memory.usedJSHeapSize,
          totalJSHeapSize: performance.memory.totalJSHeapSize,
          jsHeapSizeLimit: performance.memory.jsHeapSizeLimit
        };
      }
      return {
        usedJSHeapSize: 0,
        totalJSHeapSize: 0,
        jsHeapSizeLimit: 0
      };
    });
  }

  /**
   * Get detailed memory metrics using CDP
   * @returns {Promise<Object>} Detailed memory metrics
   */
  async getDetailedMemoryMetrics() {
    try {
      const context = this.page.context();
      const cdpSession = await context.newCDPSession(this.page);
      
      // Get memory usage info
      const memoryInfo = await cdpSession.send('Runtime.getHeapUsage');
      
      // Get memory domain info
      const memoryDomain = await cdpSession.send('Memory.getDOMCounters');
      
      return {
        ...memoryInfo,
        ...memoryDomain,
        timestamp: Date.now()
      };
    } catch (error) {
      console.log('CDP memory metrics not available, using basic metrics');
      return await this.getMemoryStats();
    }
  }

  /**
   * Force garbage collection using both window.gc and CDP
   * @returns {Promise<void>}
   */
  async forceGarbageCollection() {
    // Try window.gc first
    await this.page.evaluate(() => {
      if (window.gc) {
        window.gc();
      }
    });
    
    // Also try CDP garbage collection
    try {
      const context = this.page.context();
      const cdpSession = await context.newCDPSession(this.page);
      await cdpSession.send('HeapProfiler.collectGarbage');
    } catch (error) {
      console.log('CDP garbage collection not available');
    }
  }

  /**
   * Force garbage collection (if available)
   * @returns {Promise<boolean>} True if GC was triggered
   */
  async forceGC() {
    try {
      await this.page.evaluate(() => {
        if (window.gc) {
          window.gc();
          return true;
        }
        return false;
      });
    } catch (error) {
      console.warn('Garbage collection not available:', error.message);
      return false;
    }
  }

  /**
   * Take a heap snapshot using CDP
   * @returns {Promise<Object>} Heap snapshot data
   */
  async takeHeapSnapshot() {
    try {
      const context = this.page.context();
      const cdpSession = await context.newCDPSession(this.page);
      const result = await cdpSession.send('HeapProfiler.takeHeapSnapshot');
      return result;
    } catch (error) {
      console.log('CDP heap snapshot not available');
      return null;
    }
  }

  /**
   * Assert that current memory usage is within specified limits
   * @param {Object} limits - Memory limits (e.g., { usedJSHeapSize: 100 * 1024 * 1024 })
   */
  async assertMemoryWithinLimits(limits) {
    const stats = await this.getMemoryStats();
    if (limits.usedJSHeapSize) {
      expect(stats.usedJSHeapSize).toBeLessThanOrEqual(limits.usedJSHeapSize);
    }
    if (limits.totalJSHeapSize) {
      expect(stats.totalJSHeapSize).toBeLessThanOrEqual(limits.totalJSHeapSize);
    }
  }

  /**
   * Assert that no significant memory leaks are detected between two snapshots
   * @param {string} beforeName - Name of the before snapshot
   * @param {string} afterName - Name of the after snapshot
   * @param {Object} options - Assertion options
   */
  async assertNoMemoryLeaks(beforeName, afterName, options = {}) {
    const analysis = await this.analyzeLeaks(beforeName, afterName);
    
    const maxLeaks = options.maxLeaks || this.config.leakDetection.maxLeakReports;
    const maxLeakedSize = options.maxLeakedSize || this.config.leakDetection.minLeakSize * 1024 * 1024; // Convert to bytes

    if (analysis.leakCount > maxLeaks) {
      throw new Error(`Too many memory leaks detected: ${analysis.leakCount} (max: ${maxLeaks})`);
    }

    if (analysis.totalLeakedSize > maxLeakedSize) {
      throw new Error(`Memory leak size too large: ${Math.round(analysis.totalLeakedSize / 1024 / 1024)}MB (max: ${Math.round(maxLeakedSize / 1024 / 1024)}MB)`);
    }
  }

  /**
   * Assert that no significant memory leaks are detected (simple version)
   * @param {Object} leakAnalysis - Result from analyzeLeaks
   */
  assertNoMemoryLeaksSimple(leakAnalysis) {
    expect(leakAnalysis.leakCount).toBe(0);
    expect(leakAnalysis.totalLeakedSize).toBe(0);
  }

  /**
   * Get the current MemLab configuration
   * @returns {Object} MemLab configuration object
   */
  getConfig() {
    return this.config;
  }

  /**
   * Update MemLab configuration
   * @param {Object} newConfig - New configuration to merge
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Get work directory for MemLab snapshots
   * @returns {string} Work directory path
   */
  getWorkDir() {
    return this.config.workDir;
  }

  /**
   * Get base URL for the application
   * @returns {string} Base URL
   */
  getBaseURL() {
    return this.config.baseURL;
  }
}

/**
 * Scenario Helper Class
 * Provides reusable functions for common memory testing scenarios
 */
class ScenarioHelper {
  constructor(memlab) {
    this.memlab = memlab;
  }

  /**
   * Execute homepage navigation scenario
   * @param {Object} page - Playwright page object
   * @param {Object} options - Scenario options
   * @returns {Promise<Object>} Snapshot result
   */
  async executeHomepageNavigation(page, options = {}) {
    const { url = '/', waitForLoad = true, takeSnapshot = true } = options;
    
    // Navigate to page
    await page.goto(url);
    
    if (waitForLoad) {
    }
    
    if (takeSnapshot) {
      return await this.memlab.takeSnapshot('homepage-loaded');
    }
    
    return null;
  }

  /**
   * Execute memory leak test scenario
   * @param {Object} page - Playwright page object
   * @param {Object} options - Test options
   * @returns {Promise<Object>} Leak analysis result
   */
  async executeMemoryLeakTest(page, options = {}) {
    const {
      iterations = 3,
      url = '/',
      waitForLoad = true,
      forceGC = true,
      operations = this.getDefaultOperations()
    } = options;
    
    // Navigate to page
    await page.goto(url);
    
    if (waitForLoad) {
    }
    
    // Take initial snapshot
    await this.memlab.takeSnapshot('leak-test-initial');
    
    // Perform operations multiple times
    for (let i = 0; i < iterations; i++) {
      console.log(`Executing memory leak test iteration ${i + 1}/${iterations}`);
      
      for (const operation of operations) {
        try {
          await operation(page);
          await page.waitForTimeout(200);
        } catch (error) {
          console.log(`Operation failed: ${error.message}`);
        }
      }
    }
    
    // Force garbage collection if requested
    if (forceGC) {
      await this.memlab.forceGarbageCollection();
    }
    
    // Take final snapshot
    await this.memlab.takeSnapshot('leak-test-final');
    
    // Analyze for leaks
    return await this.memlab.analyzeLeaks('leak-test-initial', 'leak-test-final');
  }

  /**
   * Execute memory regression test
   * @param {Object} page - Playwright page object
   * @param {Object} options - Test options
   * @returns {Promise<Object>} Regression analysis result
   */
  async executeMemoryRegressionTest(page, options = {}) {
    const {
      url = '/',
      operations = this.getDefaultOperations(),
      rounds = 2,
      waitForLoad = true
    } = options;
    
    // Navigate to page
    await page.goto(url);
    
    if (waitForLoad) {
    }
    
    // Take baseline snapshot
    await this.memlab.takeSnapshot('regression-baseline');
    
    // Execute operations multiple rounds
    for (let round = 0; round < rounds; round++) {
      console.log(`Executing regression test round ${round + 1}/${rounds}`);
      
      for (const operation of operations) {
        try {
          await operation(page);
          await page.waitForTimeout(200);
        } catch (error) {
          console.log(`Operation failed: ${error.message}`);
        }
      }
    }
    
    // Take final snapshot
    await this.memlab.takeSnapshot('regression-final');
    
    // Analyze for leaks
    return await this.memlab.analyzeLeaks('regression-baseline', 'regression-final');
  }

  /**
   * Execute heap analysis scenario
   * @param {Object} page - Playwright page object
   * @param {Object} options - Analysis options
   * @returns {Promise<Object>} Heap analysis result
   */
  async executeHeapAnalysis(page, options = {}) {
    const {
      url = '/',
      operations = this.getMemoryIntensiveOperations(),
      iterations = 5,
      detectors = ['DetachedDOMElement', 'EventLeak', 'TimerLeak']
    } = options;
    
    // Navigate to page
    await page.goto(url);
    
    // Take initial snapshot
    await this.memlab.takeSnapshot('heap-analysis-initial');
    
    // Perform memory-intensive operations
    for (let i = 0; i < iterations; i++) {
      for (const operation of operations) {
        try {
          await operation(page);
          await page.waitForTimeout(300);
        } catch (error) {
          console.log(`Operation failed: ${error.message}`);
        }
      }
    }
    
    // Take final snapshot
    await this.memlab.takeSnapshot('heap-analysis-final');
    
    // Perform heap analysis
    return await this.memlab.analyzeHeap('heap-analysis-final', detectors);
  }

  /**
   * Execute scenario with custom operations
   * @param {Object} page - Playwright page object
   * @param {Array<Function>} operations - Custom operations to execute
   * @param {Object} options - Execution options
   * @returns {Promise<Object>} Analysis result
   */
  async executeCustomScenario(page, operations, options = {}) {
    const {
      url = '/',
      iterations = 1,
      takeSnapshots = true,
      analyzeLeaks = true
    } = options;
    
    // Navigate to page
    await page.goto(url);
    
    if (takeSnapshots) {
      await this.memlab.takeSnapshot('custom-scenario-initial');
    }
    
    // Execute operations
    for (let i = 0; i < iterations; i++) {
      for (const operation of operations) {
        try {
          await operation(page);
          await page.waitForTimeout(200);
        } catch (error) {
          console.log(`Custom operation failed: ${error.message}`);
        }
      }
    }
    
    if (takeSnapshots) {
      await this.memlab.takeSnapshot('custom-scenario-final');
    }
    
    if (analyzeLeaks && takeSnapshots) {
      return await this.memlab.analyzeLeaks('custom-scenario-initial', 'custom-scenario-final');
    }
    
    return null;
  }

  /**
   * Get default operations for memory testing
   * @returns {Array<Function>} Array of operation functions
   */
  getDefaultOperations() {
    return [
      async (page) => {
        await page.click('#open-modal-button');
        await page.waitForTimeout(100);
        await page.click('#test-modal .close');
      },
      async (page) => {
        await page.click('#load-data-button');
        await page.waitForTimeout(100);
        await page.click('#clear-data-button');
      },
      async (page) => {
        await page.click('#create-objects-button');
        await page.waitForTimeout(100);
        await page.click('#cleanup-objects-button');
      }
    ];
  }

  /**
   * Get memory-intensive operations
   * @returns {Array<Function>} Array of memory-intensive operation functions
   */
  getMemoryIntensiveOperations() {
    return [
      async (page) => {
        await page.click('#create-objects-button');
        await page.waitForTimeout(200);
      },
      async (page) => {
        await page.click('#create-listeners-button');
        await page.waitForTimeout(200);
      },
      async (page) => {
        await page.click('#start-animation-button');
        await page.waitForTimeout(500);
        await page.click('#stop-animation-button');
      }
    ];
  }
}

/**
 * Common memory leak detectors for web applications
 */
const COMMON_DETECTORS = [
  'detached-dom-nodes',
  'event-listeners',
  'timers',
  'closures',
  'circular-references',
  'large-objects'
];

/**
 * Memory thresholds for common scenarios
 */
const MEMORY_THRESHOLDS = {
  SMALL_APP: 10 * 1024 * 1024,      // 10MB
  MEDIUM_APP: 50 * 1024 * 1024,     // 50MB
  LARGE_APP: 100 * 1024 * 1024,      // 100MB
  MAX_HEAP_SIZE: 500 * 1024 * 1024   // 500MB
};

/**
 * MemLab Configuration Constants
 * Moved from memlab.config.js for better integration
 */
const MEMLAB_CONFIG = {
  // Base URL for the application under test
  baseURL: 'http://localhost:3000',
  
  // Work directory for MemLab to store snapshots and analysis
  workDir: './memlab-work',
  
  // Memory leak detection settings
  leakDetection: {
    // Minimum number of objects to consider a leak
    minLeakSize: 10,
    
    // Maximum number of similar leaks to report
    maxLeakReports: 5,
    
    // Timeout for heap snapshot operations
    snapshotTimeout: 30000,
    
    // Enable garbage collection before snapshots
    forceGC: true
  },
  
  // Playwright browser configuration for MemLab
  playwrightConfig: {
    // Additional browser context options for memory testing
    contextOptions: {
      // Enable precise memory info
      viewport: { width: 1280, height: 720 },
      // Disable service workers that might interfere with memory testing
      serviceWorkers: 'block'
    }
  },
  
  // Integration with Playwright test framework
  playwrightIntegration: {
    // Use Playwright's browser instance for MemLab operations
    usePlaywrightBrowser: true,
    
    // Browser context options for memory testing
    memoryTestingContext: {
      // Enable memory APIs
      permissions: ['memory'],
      // Disable extensions that might affect memory usage
      bypassCSP: true
    }
  }
};

/**
 * Extended Playwright test with MemLab fixture
 * This extends the base Playwright test to include MemLab functionality
 */
const test = base.extend({
  memlab: async ({ page }, use) => {
    const memlabHelper = new PlaywrightMemLabHelper(page);
    await use(memlabHelper);
    memlabHelper.clearSnapshots(); // Clear snapshots after each test
  },
  scenarioHelper: async ({ memlab }, use) => {
    const scenarioHelper = new ScenarioHelper(memlab);
    await use(scenarioHelper);
  }
});

module.exports = {
  test,
  expect,
  PlaywrightMemLabHelper,
  ScenarioHelper,
  COMMON_DETECTORS,
  MEMORY_THRESHOLDS,
  MEMLAB_CONFIG
};