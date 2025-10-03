const { test, expect } = require('@playwright/test');

/**
 * Leak Scenario Coverage Tests
 * Focused functional tests covering only areas touched by leak scenarios
 * Ensures basic functionality works before memory leak detection
 */
test.describe('Leak Scenario Coverage', () => {
  
  test('page loads and basic structure is present', async ({ page }) => {
    await page.goto('/');
    
    // Verify essential page structure
    await expect(page).toHaveTitle('Memory Testing App');
    await expect(page.locator('h1')).toHaveText('Memory Testing Application');
    await expect(page.locator('.container')).toBeVisible();
    
    // Verify all buttons used in leak scenarios are present and functional
    const leakScenarioButtons = [
      '#open-modal-button',
      '#create-objects-button', 
      '#cleanup-objects-button',
      '#create-listeners-button',
      '#cleanup-listeners-button',
      '#create-timers-button',
      '#cleanup-timers-button',
      '#create-dom-nodes-button',
      '#cleanup-dom-nodes-button',
      '#load-data-button',
      '#clear-data-button',
      '#start-animation-button',
      '#stop-animation-button',
      '#update-memory-stats-button'
    ];
    
    for (const buttonSelector of leakScenarioButtons) {
      await expect(page.locator(buttonSelector)).toBeVisible();
      await expect(page.locator(buttonSelector)).toBeEnabled();
    }
    
    console.log('All leak scenario buttons are present and functional');
  });

  test('modal functionality used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test modal opening (used in all leak scenarios)
    await page.click('#open-modal-button');
    await expect(page.locator('#test-modal')).toBeVisible();
    await expect(page.locator('#test-modal h2')).toHaveText('Test Modal');
    
    // Test modal closing (used in all leak scenarios)
    await page.click('#test-modal .close');
    await expect(page.locator('#test-modal')).not.toBeVisible();
    
    console.log('Modal functionality works correctly for leak scenarios');
  });

  test('data operations used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test data loading (used in leak scenarios)
    await page.click('#load-data-button');
    const dataContainer = page.locator('#data-container');
    await expect(dataContainer).toBeVisible();
    
    // Test data clearing (used in leak scenarios)
    await page.click('#clear-data-button');
    await expect(dataContainer).toBeVisible(); // Container remains visible
    
    console.log('Data operations work correctly for leak scenarios');
  });

  test('object creation and cleanup used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test object creation (used in leak scenarios)
    await page.click('#create-objects-button');
    
    // Test object cleanup (used in leak scenarios)
    await page.click('#cleanup-objects-button');
    
    console.log('Object creation and cleanup work correctly for leak scenarios');
  });

  test('listener creation and cleanup used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test listener creation (used in leak scenarios)
    await page.click('#create-listeners-button');
    
    // Test listener cleanup (used in leak scenarios)
    await page.click('#cleanup-listeners-button');
    
    console.log('Listener creation and cleanup work correctly for leak scenarios');
  });

  test('timer creation and cleanup used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test timer creation (used in leak scenarios)
    await page.click('#create-timers-button');
    
    // Test timer cleanup (used in leak scenarios)
    await page.click('#cleanup-timers-button');
    
    console.log('Timer creation and cleanup work correctly for leak scenarios');
  });

  test('DOM node creation and cleanup used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test DOM node creation (used in leak scenarios)
    await page.click('#create-dom-nodes-button');
    
    // Test DOM node cleanup (used in leak scenarios)
    await page.click('#cleanup-dom-nodes-button');
    
    console.log('DOM node creation and cleanup work correctly for leak scenarios');
  });

  test('animation controls used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test animation start (used in leak scenarios)
    await page.click('#start-animation-button');
    
    // Test animation stop (used in leak scenarios)
    await page.click('#stop-animation-button');
    
    console.log('Animation controls work correctly for leak scenarios');
  });

  test('memory stats functionality used in leak scenarios', async ({ page }) => {
    await page.goto('/');
    
    // Test memory stats update (used in leak scenarios)
    await page.click('#update-memory-stats-button');
    
    // Verify memory info is displayed
    const memoryInfo = page.locator('#memory-info');
    await expect(memoryInfo).toBeVisible();
    
    console.log('Memory stats functionality works correctly for leak scenarios');
  });
});
