const { test, expect, COMMON_DETECTORS, MEMORY_THRESHOLDS } = require('../../fixtures/memlab-fixture');

/**
 * MemLab Integration Examples
 * Comprehensive tests covering MemLab framework capabilities and integration patterns
 * Focuses on ensuring MemLab integration works correctly if the framework changes
 */
test.describe('MemLab Integration Examples', () => {
  
  test('comprehensive memory snapshot capabilities', async ({ page, memlab }) => {
    // Test basic snapshot functionality
    await page.goto('/');
    
    const snapshot = await memlab.takeSnapshot('comprehensive-test');
    
    // Validate snapshot structure and values
    expect(snapshot).toBeDefined();
    expect(snapshot.usedJSHeapSize).toBeDefined();
    expect(snapshot.totalJSHeapSize).toBeDefined();
    expect(snapshot.jsHeapSizeLimit).toBeDefined();
    expect(snapshot.timestamp).toBeDefined();
    
    expect(snapshot.usedJSHeapSize).toBeGreaterThan(0);
    expect(snapshot.totalJSHeapSize).toBeGreaterThan(snapshot.usedJSHeapSize);
    expect(snapshot.jsHeapSizeLimit).toBeGreaterThan(snapshot.totalJSHeapSize);
    
    console.log(`Snapshot memory usage: ${Math.round(snapshot.usedJSHeapSize / 1024 / 1024)}MB`);
  });

  test('memory leak detection with multiple scenarios', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test different leak detection scenarios
    const scenarios = [
      { name: 'object-creation', button: '#create-objects-button' },
      { name: 'listener-creation', button: '#create-listeners-button' },
      { name: 'data-loading', button: '#load-data-button' }
    ];
    
    for (const scenario of scenarios) {
      // Take initial snapshot
      await memlab.takeSnapshot(`${scenario.name}-before`);
      
      // Perform scenario-specific actions
      await page.click(scenario.button);
      await page.waitForTimeout(1000);
      
      // Take final snapshot
      await memlab.takeSnapshot(`${scenario.name}-after`);
      
      // Analyze for leaks
      const leakAnalysis = await memlab.analyzeLeaks(`${scenario.name}-before`, `${scenario.name}-after`);
      
      // Validate leak analysis structure
      expect(leakAnalysis).toBeDefined();
      expect(leakAnalysis.leakCount).toBeDefined();
      expect(leakAnalysis.totalLeakedSize).toBeDefined();
      expect(leakAnalysis.memoryIncrease).toBeDefined();
      expect(leakAnalysis.percentageIncrease).toBeDefined();
      
      // Assert reasonable leak limits
      expect(leakAnalysis.leakCount).toBeLessThan(10);
      expect(leakAnalysis.totalLeakedSize).toBeLessThan(MEMORY_THRESHOLDS.SMALL_APP);
      
      if (leakAnalysis.leakCount > 0) {
        console.log(`${scenario.name} leak analysis:`, {
          leakCount: leakAnalysis.leakCount,
          totalLeakedSize: leakAnalysis.totalLeakedSize,
          percentageIncrease: leakAnalysis.percentageIncrease
        });
      }
      
      // Clean up for next scenario
      await page.click('#reset-state-button');
      await memlab.forceGC();
    }
  });

  test('heap analysis with all detector types', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test heap analysis with all available detectors
    await memlab.takeSnapshot('heap-analysis-comprehensive');
    
    const heapAnalysis = await memlab.analyzeHeap('heap-analysis-comprehensive', COMMON_DETECTORS);
    
    // Validate heap analysis structure
    expect(heapAnalysis).toBeDefined();
    expect(heapAnalysis.totalSize).toBeDefined();
    expect(heapAnalysis.detachedNodes).toBeDefined();
    expect(heapAnalysis.eventListeners).toBeDefined();
    expect(heapAnalysis.timers).toBeDefined();
    expect(heapAnalysis.detectors).toBeDefined();
    
    // Validate heap analysis values
    expect(heapAnalysis.totalSize).toBeGreaterThan(0);
    expect(typeof heapAnalysis.detachedNodes).toBe('number');
    expect(typeof heapAnalysis.eventListeners).toBe('number');
    expect(typeof heapAnalysis.timers).toBe('number');
    expect(Array.isArray(heapAnalysis.detectors)).toBe(true);
    
    console.log('Comprehensive heap analysis results:', {
      totalSize: heapAnalysis.totalSize,
      detachedNodes: heapAnalysis.detachedNodes,
      eventListeners: heapAnalysis.eventListeners,
      timers: heapAnalysis.timers,
      detectors: heapAnalysis.detectors
    });
  });

  test('memory monitoring and assertions', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test memory monitoring capabilities
    const initialStats = await memlab.getMemoryStats();
    expect(initialStats).toBeDefined();
    expect(initialStats.usedJSHeapSize).toBeGreaterThan(0);
    
    console.log('Initial memory stats:', initialStats);
    
    // Perform memory-intensive operations
    await page.click('#create-objects-button');
    await page.click('#create-listeners-button');
    await page.click('#load-data-button');
    
    // Test memory assertions
    await memlab.assertMemoryWithinLimits({
      usedJSHeapSize: MEMORY_THRESHOLDS.MEDIUM_APP,
      totalJSHeapSize: MEMORY_THRESHOLDS.LARGE_APP
    });
    
    // Test memory leak assertions
    await memlab.takeSnapshot('assertion-before');
    await page.click('#cleanup-objects-button');
    await page.click('#cleanup-listeners-button');
    await memlab.takeSnapshot('assertion-after');
    
    await memlab.assertNoMemoryLeaks('assertion-before', 'assertion-after', {
      maxLeaks: 2,
      maxLeakedSize: MEMORY_THRESHOLDS.SMALL_APP
    });
    
    console.log('Memory assertions passed');
  });

  test('snapshot management and comparison', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test snapshot management capabilities
    const snapshotNames = ['management-1', 'management-2', 'management-3'];
    
    // Take multiple snapshots
    for (const name of snapshotNames) {
      await memlab.takeSnapshot(name);
    }
    
    // Verify snapshot names
    const retrievedNames = memlab.getSnapshotNames();
    expect(retrievedNames).toEqual(expect.arrayContaining(snapshotNames));
    
    // Test snapshot retrieval
    const snapshot1 = memlab.getSnapshot('management-1');
    const snapshot2 = memlab.getSnapshot('management-2');
    
    expect(snapshot1).toBeDefined();
    expect(snapshot2).toBeDefined();
    expect(snapshot1.snapshot).toBeDefined();
    expect(snapshot2.snapshot).toBeDefined();
    
    // Test snapshot comparison
    const comparison = await memlab.compareSnapshots('management-1', 'management-2');
    
    expect(comparison).toBeDefined();
    expect(comparison.newObjects).toBeDefined();
    expect(comparison.deletedObjects).toBeDefined();
    expect(comparison.totalSizeChange).toBeDefined();
    expect(comparison.beforeSize).toBeDefined();
    expect(comparison.afterSize).toBeDefined();
    
    console.log('Snapshot comparison:', comparison);
    
    // Test snapshot cleanup
    memlab.clearSnapshots();
    expect(memlab.getSnapshotNames()).toEqual([]);
  });

  test('advanced memory monitoring', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test memory monitoring capabilities
    const monitor = await memlab.createMemoryMonitor();
    expect(monitor).toBeDefined();
    
    // Test memory stats over time
    const stats1 = await memlab.getMemoryStats();
    await page.click('#create-objects-button');
    const stats2 = await memlab.getMemoryStats();
    
    expect(stats1).toBeDefined();
    expect(stats2).toBeDefined();
    expect(stats2.usedJSHeapSize).toBeGreaterThanOrEqual(stats1.usedJSHeapSize);
    
    console.log('Memory monitoring stats:', {
      initial: Math.round(stats1.usedJSHeapSize / 1024 / 1024) + 'MB',
      afterAction: Math.round(stats2.usedJSHeapSize / 1024 / 1024) + 'MB',
      increase: Math.round((stats2.usedJSHeapSize - stats1.usedJSHeapSize) / 1024) + 'KB'
    });
  });

  test('multi-page memory testing', async ({ page, context, memlab }) => {
    // Test MemLab integration with multiple pages
    const testPage = await context.newPage();
    
    try {
      await testPage.goto('/');
      
      // Create MemLab helper for the test page
      const testMemlab = new (require('../../fixtures/memlab-fixture').PlaywrightMemLabHelper)(testPage);
      
      // Test snapshot on different page
      await testMemlab.takeSnapshot('multi-page-before');
      
      // Perform memory-intensive operations on test page
      await testPage.evaluate(() => {
        window.multiPageObjects = [];
        for (let i = 0; i < 1000; i++) {
          window.multiPageObjects.push({
            id: i,
            data: new Array(100).fill('multi-page test data')
          });
        }
      });
      
      await testMemlab.takeSnapshot('multi-page-after');
      
      // Test snapshot comparison across pages
      const diff = await testMemlab.compareSnapshots('multi-page-before', 'multi-page-after');
      
      expect(diff).toBeDefined();
      expect(diff.newObjects).toBeDefined();
      expect(diff.deletedObjects).toBeDefined();
      expect(diff.totalSizeChange).toBeDefined();
      
      console.log('Multi-page snapshot comparison:', {
        newObjects: diff.newObjects,
        deletedObjects: diff.deletedObjects,
        totalSizeChange: diff.totalSizeChange
      });
      
    } finally {
      await testPage.close();
    }
  });

  test('configuration and utility methods', async ({ page, memlab }) => {
    // Test configuration access
    const config = memlab.getConfig();
    expect(config).toBeDefined();
    expect(config.baseURL).toBe('http://localhost:3000');
    expect(config.workDir).toBe('./memlab-work');
    
    // Test utility methods
    const workDir = memlab.getWorkDir();
    const baseURL = memlab.getBaseURL();
    
    expect(workDir).toBe('./memlab-work');
    expect(baseURL).toBe('http://localhost:3000');
    
    // Test configuration updates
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
    
    console.log('Configuration and utility methods working correctly');
  });

  test('garbage collection and memory cleanup', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Test garbage collection capabilities
    await memlab.takeSnapshot('gc-before');
    
    // Create memory pressure
    await page.click('#create-objects-button');
    await page.click('#create-listeners-button');
    await page.click('#load-data-button');
    
    const beforeGC = await memlab.getMemoryStats();
    console.log('Memory before GC:', Math.round(beforeGC.usedJSHeapSize / 1024 / 1024) + 'MB');
    
    // Force garbage collection
    await memlab.forceGC();
    
    const afterGC = await memlab.getMemoryStats();
    console.log('Memory after GC:', Math.round(afterGC.usedJSHeapSize / 1024 / 1024) + 'MB');
    
    // Test cleanup operations
    await page.click('#cleanup-objects-button');
    await page.click('#cleanup-listeners-button');
    await page.click('#clear-data-button');
    
    await memlab.takeSnapshot('gc-after');
    
    // Verify memory cleanup
    const leakAnalysis = await memlab.analyzeLeaks('gc-before', 'gc-after');
    expect(leakAnalysis.leakCount).toBeLessThan(5);
    
    console.log('Garbage collection and cleanup working correctly');
  });
});
