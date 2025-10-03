const { test, expect, COMMON_DETECTORS, MEMORY_THRESHOLDS } = require('../../fixtures/memlab-fixture');

/**
 * Consolidated Memory Leak Detection
 * Comprehensive tests covering all memory leak scenarios without duplication
 * Focuses on different types of leaks: DOM, performance, and general memory leaks
 */
test.describe('Consolidated Memory Leak Detection', () => {
  
  test('DOM-related memory leaks', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take initial snapshot
    await memlab.takeSnapshot('dom-initial');
    
    // Test DOM node creation/cleanup cycles
    for (let i = 0; i < 5; i++) {
      await page.click('#create-dom-nodes-button');
      await page.click('#cleanup-dom-nodes-button');
    }
    
    // Test event listener creation/cleanup cycles
    for (let i = 0; i < 5; i++) {
      await page.click('#create-listeners-button');
      await page.click('#cleanup-listeners-button');
    }
    
    // Test timer creation/cleanup cycles
    for (let i = 0; i < 5; i++) {
      await page.click('#create-timers-button');
      await page.click('#cleanup-timers-button');
    }
    
    // Take final snapshot
    await memlab.takeSnapshot('dom-final');
    
    // Analyze for DOM-related leaks
    const leakAnalysis = await memlab.analyzeLeaks('dom-initial', 'dom-final');
    
    // Assert no significant DOM leaks
    expect(leakAnalysis.leakCount).toBeLessThan(3);
    expect(leakAnalysis.totalLeakedSize).toBeLessThan(MEMORY_THRESHOLDS.SMALL_APP);
    
    console.log(`DOM leak analysis: ${leakAnalysis.leakCount} leaks, ${Math.round(leakAnalysis.totalLeakedSize / 1024)}KB leaked`);
  });

  test('performance-related memory leaks', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take initial snapshot
    await memlab.takeSnapshot('performance-initial');
    
    // Test animation start/stop cycles
    for (let i = 0; i < 10; i++) {
      await page.click('#start-animation-button');
      await page.click('#stop-animation-button');
    }
    
    // Test data loading/clearing cycles
    for (let i = 0; i < 15; i++) {
      await page.click('#load-data-button');
      await page.click('#clear-data-button');
    }
    
    // Test memory-intensive operations
    for (let i = 0; i < 3; i++) {
      await page.click('#memory-intensive-button');
    }
    
    // Take final snapshot
    await memlab.takeSnapshot('performance-final');
    
    // Analyze for performance-related leaks
    const leakAnalysis = await memlab.analyzeLeaks('performance-initial', 'performance-final');
    
    // Assert no significant performance leaks
    expect(leakAnalysis.leakCount).toBeLessThan(3);
    expect(leakAnalysis.totalLeakedSize).toBeLessThan(10 * 1024 * 1024); // 10MB
    
    console.log(`Performance leak analysis: ${leakAnalysis.leakCount} leaks, ${Math.round(leakAnalysis.totalLeakedSize / 1024)}KB leaked`);
  });

  test('general memory leaks through repeated interactions', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take initial snapshot
    await memlab.takeSnapshot('general-initial');
    
    // Perform comprehensive interaction cycles
    const interactions = [
      () => page.click('#open-modal-button'),
      () => page.click('#test-modal .close'),
      () => page.click('#load-data-button'),
      () => page.click('#clear-data-button'),
      () => page.click('#create-objects-button'),
      () => page.click('#cleanup-objects-button'),
      () => page.click('#start-animation-button'),
      () => page.click('#stop-animation-button')
    ];
    
    // Execute interactions multiple rounds
    for (let round = 0; round < 3; round++) {
      console.log(`Performing interaction round ${round + 1}/3`);
      
      for (const interaction of interactions) {
        try {
          await interaction();
        } catch (error) {
          console.log(`Interaction failed: ${error.message}`);
        }
      }
      
      // Force garbage collection between rounds
      await memlab.forceGC();
    }
    
    // Take final snapshot
    await memlab.takeSnapshot('general-final');
    
    // Analyze for general memory leaks
    const leakAnalysis = await memlab.analyzeLeaks('general-initial', 'general-final');
    
    // Assert no significant general leaks
    expect(leakAnalysis.leakCount).toBeLessThan(5);
    expect(leakAnalysis.totalLeakedSize).toBeLessThan(MEMORY_THRESHOLDS.MEDIUM_APP);
    
    console.log(`General leak analysis: ${leakAnalysis.leakCount} leaks, ${Math.round(leakAnalysis.totalLeakedSize / 1024 / 1024)}MB leaked`);
  });

  test('stress test for memory leaks', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take initial snapshot
    await memlab.takeSnapshot('stress-initial');
    
    // Perform stress test with multiple operations
    const stressOperations = [
      () => page.click('#create-objects-button'),
      () => page.click('#create-listeners-button'),
      () => page.click('#create-timers-button'),
      () => page.click('#create-dom-nodes-button'),
      () => page.click('#start-animation-button'),
      () => page.click('#load-data-button'),
      () => page.click('#memory-intensive-button')
    ];
    
    // Execute stress operations multiple cycles
    for (let cycle = 0; cycle < 3; cycle++) {
      console.log(`Stress test cycle ${cycle + 1}/3`);
      
      for (const operation of stressOperations) {
        try {
          await operation();
        } catch (error) {
          console.log(`Stress operation failed: ${error.message}`);
        }
      }
      
      // Clean up between cycles
      await page.click('#cleanup-objects-button');
      await page.click('#cleanup-listeners-button');
      await page.click('#cleanup-timers-button');
      await page.click('#cleanup-dom-nodes-button');
      await page.click('#stop-animation-button');
      await page.click('#clear-data-button');
    }
    
    // Take final snapshot
    await memlab.takeSnapshot('stress-final');
    
    // Analyze for stress test leaks
    const leakAnalysis = await memlab.analyzeLeaks('stress-initial', 'stress-final');
    
    // Assert no significant stress test leaks
    expect(leakAnalysis.leakCount).toBeLessThan(5);
    expect(leakAnalysis.totalLeakedSize).toBeLessThan(MEMORY_THRESHOLDS.MEDIUM_APP);
    
    console.log(`Stress test leak analysis: ${leakAnalysis.leakCount} leaks, ${Math.round(leakAnalysis.totalLeakedSize / 1024 / 1024)}MB leaked`);
  });

  test('heap analysis with multiple detectors', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take snapshot for heap analysis
    await memlab.takeSnapshot('heap-analysis');
    
    // Perform heap analysis with all detectors
    const heapAnalysis = await memlab.analyzeHeap('heap-analysis', COMMON_DETECTORS);
    
    // Validate heap analysis structure
    expect(heapAnalysis).toBeDefined();
    expect(heapAnalysis.totalSize).toBeDefined();
    expect(heapAnalysis.detachedNodes).toBeDefined();
    expect(heapAnalysis.eventListeners).toBeDefined();
    expect(heapAnalysis.timers).toBeDefined();
    
    console.log('Heap analysis results:', {
      totalSize: heapAnalysis.totalSize,
      detachedNodes: heapAnalysis.detachedNodes,
      eventListeners: heapAnalysis.eventListeners,
      timers: heapAnalysis.timers
    });
  });

  test('memory monitoring over time', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Get initial memory stats
    const initialStats = await memlab.getMemoryStats();
    console.log('Initial memory stats:', initialStats);
    
    // Perform memory-intensive operations
    const operations = [
      () => page.click('#create-objects-button'),
      () => page.click('#load-data-button'),
      () => page.click('#start-animation-button')
    ];
    
    for (let i = 0; i < 3; i++) {
      console.log(`After operation ${i + 1}:`, await memlab.getMemoryStats());
      
      for (const operation of operations) {
        try {
          await operation();
        } catch (error) {
          console.log(`Operation failed: ${error.message}`);
        }
      }
    }
    
    // Get final memory stats
    const finalStats = await memlab.getMemoryStats();
    console.log('Final memory stats:', finalStats);
    
    // Verify memory usage is reasonable
    expect(finalStats.usedJSHeapSize).toBeGreaterThan(initialStats.usedJSHeapSize);
    expect(finalStats.usedJSHeapSize).toBeLessThan(100 * 1024 * 1024); // 100MB limit
  });

  test('memory leak regression testing', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take baseline snapshot
    await memlab.takeSnapshot('regression-baseline');
    
    // Perform operations that might cause leaks
    const operations = [
      () => page.click('#open-modal-button'),
      () => page.click('#test-modal .close'),
      () => page.click('#load-data-button'),
      () => page.click('#clear-data-button'),
      () => page.click('#start-animation-button'),
      () => page.click('#stop-animation-button')
    ];
    
    // Execute operations multiple times
    for (let round = 0; round < 2; round++) {
      for (const operation of operations) {
        try {
          await operation();
        } catch (error) {
          console.log(`Operation failed: ${error.message}`);
        }
      }
    }
    
    // Take final snapshot
    await memlab.takeSnapshot('regression-final');
    
    // Analyze for memory leaks
    const leakAnalysis = await memlab.analyzeLeaks('regression-baseline', 'regression-final');
    
    // Assert no significant memory leaks
    expect(leakAnalysis.leakCount).toBeLessThan(3);
    expect(leakAnalysis.totalLeakedSize).toBeLessThan(10 * 1024 * 1024); // 10MB limit
    
    console.log(`Memory leak regression analysis: ${leakAnalysis.leakCount} leaks, ${Math.round(leakAnalysis.totalLeakedSize / 1024 / 1024)}MB leaked`);
  });

  test('memory leak assertions', async ({ page, memlab }) => {
    await page.goto('/');
    
    // Take initial snapshot
    await memlab.takeSnapshot('assertion-before');
    
    // Perform operations that should not leak
    await page.click('#create-objects-button');
    await page.click('#cleanup-objects-button');
    
    // Take final snapshot
    await memlab.takeSnapshot('assertion-after');
    
    // Assert no memory leaks using MemLab assertions
    await memlab.assertNoMemoryLeaks('assertion-before', 'assertion-after', {
      maxLeaks: 2,
      maxLeakedSize: MEMORY_THRESHOLDS.SMALL_APP
    });
    
    console.log('Memory leak assertions passed');
  });
});
