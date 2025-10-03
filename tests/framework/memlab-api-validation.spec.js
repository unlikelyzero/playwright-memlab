const { test, expect, MEMLAB_CONFIG } = require('../../fixtures/memlab-fixture');

/**
 * MemLab API Validation Tests
 * Tests to validate that MemLab APIs are working correctly
 */
test.describe('MemLab API Validation', () => {
  
  test('validate snapshot API', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test basic snapshot functionality
    const snapshot = await memlab.takeSnapshot('api-test');
    
    // Validate snapshot structure
    expect(snapshot).toBeDefined();
    expect(snapshot.usedJSHeapSize).toBeDefined();
    expect(snapshot.totalJSHeapSize).toBeDefined();
    expect(snapshot.jsHeapSizeLimit).toBeDefined();
    expect(snapshot.timestamp).toBeDefined();
    
    // Validate snapshot values
    expect(snapshot.usedJSHeapSize).toBeGreaterThan(0);
    expect(snapshot.totalJSHeapSize).toBeGreaterThan(snapshot.usedJSHeapSize);
    expect(snapshot.jsHeapSizeLimit).toBeGreaterThan(snapshot.totalJSHeapSize);
    
    console.log('Snapshot API validation passed');
  });

  test('validate memory stats API', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test memory stats functionality
    const stats = await memlab.getMemoryStats();
    
    // Validate stats structure
    expect(stats).toBeDefined();
    expect(stats.usedJSHeapSize).toBeDefined();
    expect(stats.totalJSHeapSize).toBeDefined();
    expect(stats.jsHeapSizeLimit).toBeDefined();
    
    // Validate stats values
    expect(stats.usedJSHeapSize).toBeGreaterThan(0);
    expect(stats.totalJSHeapSize).toBeGreaterThan(stats.usedJSHeapSize);
    expect(stats.jsHeapSizeLimit).toBeGreaterThan(stats.totalJSHeapSize);
    
    console.log('Memory stats API validation passed');
  });

  test('validate heap analysis API', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take a snapshot for analysis
    await memlab.takeSnapshot('heap-analysis-test');
    
    // Test heap analysis functionality
    const heapAnalysis = await memlab.analyzeHeap('heap-analysis-test', ['DetachedDOMElement', 'EventLeak']);
    
    // Validate heap analysis structure
    expect(heapAnalysis).toBeDefined();
    expect(heapAnalysis.totalSize).toBeDefined();
    expect(heapAnalysis.detachedNodes).toBeDefined();
    expect(heapAnalysis.eventListeners).toBeDefined();
    expect(heapAnalysis.timers).toBeDefined();
    
    // Validate heap analysis values
    expect(heapAnalysis.totalSize).toBeGreaterThan(0);
    expect(typeof heapAnalysis.detachedNodes).toBe('number');
    expect(typeof heapAnalysis.eventListeners).toBe('number');
    expect(typeof heapAnalysis.timers).toBe('number');
    
    console.log('Heap analysis API validation passed');
  });

  test('validate leak analysis API', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take initial snapshot
    await memlab.takeSnapshot('leak-analysis-initial');
    
    // Take final snapshot (no operations to keep it pure API test)
    await memlab.takeSnapshot('leak-analysis-final');
    
    // Test leak analysis functionality
    const leakAnalysis = await memlab.analyzeLeaks('leak-analysis-initial', 'leak-analysis-final');
    
    // Validate leak analysis structure
    expect(leakAnalysis).toBeDefined();
    expect(leakAnalysis.leakCount).toBeDefined();
    expect(leakAnalysis.totalLeakedSize).toBeDefined();
    expect(leakAnalysis.memoryIncrease).toBeDefined();
    expect(leakAnalysis.percentageIncrease).toBeDefined();
    expect(leakAnalysis.beforeSize).toBeDefined();
    expect(leakAnalysis.afterSize).toBeDefined();
    
    // Validate leak analysis values
    expect(typeof leakAnalysis.leakCount).toBe('number');
    expect(typeof leakAnalysis.totalLeakedSize).toBe('number');
    expect(typeof leakAnalysis.memoryIncrease).toBe('number');
    expect(typeof leakAnalysis.percentageIncrease).toBe('number');
    expect(leakAnalysis.beforeSize).toBeGreaterThan(0);
    expect(leakAnalysis.afterSize).toBeGreaterThan(0);
    
    console.log('Leak analysis API validation passed');
  });

  test('validate snapshot comparison API', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take first snapshot
    await memlab.takeSnapshot('comparison-first');
    
    // Take second snapshot (no operations to keep it pure API test)
    await memlab.takeSnapshot('comparison-second');
    
    // Test snapshot comparison functionality
    const comparison = await memlab.compareSnapshots('comparison-first', 'comparison-second');
    
    // Validate comparison structure
    expect(comparison).toBeDefined();
    expect(comparison.newObjects).toBeDefined();
    expect(comparison.deletedObjects).toBeDefined();
    expect(comparison.totalSizeChange).toBeDefined();
    expect(comparison.beforeSize).toBeDefined();
    expect(comparison.afterSize).toBeDefined();
    
    // Validate comparison values
    expect(typeof comparison.newObjects).toBe('number');
    expect(typeof comparison.deletedObjects).toBe('number');
    expect(typeof comparison.totalSizeChange).toBe('number');
    expect(comparison.beforeSize).toBeGreaterThan(0);
    expect(comparison.afterSize).toBeGreaterThan(0);
    
    console.log('Snapshot comparison API validation passed');
  });

  test('validate configuration API', async ({ page, memlab }) => {
    // Test configuration access
    const config = memlab.getConfig();
    
    // Validate configuration structure
    expect(config).toBeDefined();
    expect(config.baseURL).toBeDefined();
    expect(config.workDir).toBeDefined();
    expect(config.leakDetection).toBeDefined();
    expect(config.playwrightConfig).toBeDefined();
    expect(config.playwrightIntegration).toBeDefined();
    
    // Validate configuration values
    expect(config.baseURL).toBe('http://localhost:3000');
    expect(config.workDir).toBe('./memlab-work');
    expect(config.leakDetection.minLeakSize).toBe(10);
    expect(config.leakDetection.maxLeakReports).toBe(5);
    expect(config.leakDetection.snapshotTimeout).toBe(30000);
    expect(config.leakDetection.forceGC).toBe(true);
    
    // Test configuration update
    const originalMinLeakSize = config.leakDetection.minLeakSize;
    memlab.updateConfig({
      leakDetection: {
        minLeakSize: 20
      }
    });
    
    const updatedConfig = memlab.getConfig();
    expect(updatedConfig.leakDetection.minLeakSize).toBe(20);
    
    // Restore original configuration
    memlab.updateConfig({
      leakDetection: {
        minLeakSize: originalMinLeakSize
      }
    });
    
    console.log('Configuration API validation passed');
  });

  test('validate utility methods API', async ({ page, memlab }) => {
    // Test utility methods
    const workDir = memlab.getWorkDir();
    const baseURL = memlab.getBaseURL();
    
    // Validate utility method results
    expect(workDir).toBe('./memlab-work');
    expect(baseURL).toBe('http://localhost:3000');
    
    // Test snapshot management
    await page.goto('/');
    
    await memlab.takeSnapshot('utility-test-1');
    await memlab.takeSnapshot('utility-test-2');
    
    const snapshotNames = memlab.getSnapshotNames();
    expect(snapshotNames).toContain('utility-test-1');
    expect(snapshotNames).toContain('utility-test-2');
    
    // Test snapshot retrieval
    const snapshot1 = memlab.getSnapshot('utility-test-1');
    const snapshot2 = memlab.getSnapshot('utility-test-2');
    
    expect(snapshot1).toBeDefined();
    expect(snapshot2).toBeDefined();
    expect(snapshot1.snapshot).toBeDefined();
    expect(snapshot2.snapshot).toBeDefined();
    
    console.log('Utility methods API validation passed');
  });
});
