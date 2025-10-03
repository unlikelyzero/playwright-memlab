# Playwright-MemLab Integration

A comprehensive example project demonstrating how to integrate Facebook's MemLab memory leak detection framework with Playwright/test.

## 🏗️ Project Structure

```
playwright-memlab/
├── tests/
│   ├── leak-scenarios/                    # Memory leak detection tests
│   │   └── consolidated-memory-leak-detection.spec.js
│   ├── framework/                          # MemLab integration validation
│   │   ├── memlab-api-validation.spec.js
│   │   └── memlab-integration-examples.spec.js
│   └── functional/                         # Standard web app testing
│       └── leak-scenario-coverage.spec.js
├── fixtures/
│   └── memlab-fixture.js                   # Comprehensive MemLab fixture
├── example-app/
│   └── index.html                          # Example application for testing
├── playwright.config.js                    # Playwright configuration
└── package.json                           # Project dependencies
```

## 🧪 Test Organization

The project is organized into **three distinct test categories**, each serving a specific purpose:

### 🔍 **Leak Scenarios** (`tests/leak-scenarios/`)
**Purpose**: Comprehensive memory leak detection covering all leak types
- **DOM-related memory leaks** - DOM nodes, event listeners, timers
- **Performance-related memory leaks** - Animations, data processing, memory-intensive operations
- **General memory leaks** - Repeated interactions, modal operations, object management
- **Stress testing** - Multiple operations under stress conditions
- **Heap analysis** - All MemLab detector types
- **Memory monitoring** - Memory usage tracking across operations
- **Memory assertions** - MemLab assertion-based leak detection

### 🔧 **Framework Tests** (`tests/framework/`)
**Purpose**: Validate MemLab integration and API functionality
- **API Validation** - MemLab API functionality verification
- **Integration Examples** - MemLab + Playwright integration patterns

### 🌐 **Functional Tests** (`tests/functional/`)
**Purpose**: Standard web application tests without memory focus

## 🚀 Quick Start

### Prerequisites

- **Node.js**: Latest LTS version (specified as `lts/*` in `.nvmrc`)
- **nvm**: Node Version Manager (recommended)

### Installation

```bash
# Clone and setup
git clone <repository-url>
cd playwright-memlab
nvm use
npm run setup
```

### Manual Setup

```bash
npm install
npm run install:playwright
```

## 🧪 Running Tests

### Test Categories

```bash
# Run all tests
npm run test:all

# Run specific test categories
npm run test:leak-scenarios    # Memory leak detection (8 tests)
npm run test:framework        # MemLab integration validation (16 tests)
npm run test:functional       # Standard web app tests (9 tests)
npm run test:functional:allbrowsers  # All browsers (27 tests)
```

### Test Modes

```bash
npm run test:headed          # Run tests in headed mode
npm run test:debug           # Run tests in debug mode
npm run test:ui              # Run tests with Playwright UI
npm run report               # Show HTML test report
```

### Development

```bash
npm run dev                  # Start example app server
npm run memlab:analyze       # Run MemLab analysis
```

## 💻 Usage Examples

### Basic Memory Leak Detection

```javascript
const { test, expect } = require('../../fixtures/memlab-fixture');

test('detect memory leaks', async ({ page, memlab }) => {
  await page.goto('/');
  
  // Take initial snapshot
  await memlab.takeSnapshot('initial');
  
  // Perform memory-intensive operations
  await page.click('#create-objects-button');
  await page.click('#cleanup-objects-button');
  
  // Take final snapshot
  await memlab.takeSnapshot('final');
  
  // Analyze for leaks
  const leakAnalysis = await memlab.analyzeLeaks('initial', 'final');
  
  // Assert no significant leaks
  expect(leakAnalysis.leakCount).toBeLessThan(5);
  expect(leakAnalysis.totalLeakedSize).toBeLessThan(10 * 1024 * 1024); // 10MB
});
```

### Advanced Heap Analysis

```javascript
test('heap analysis with detectors', async ({ page, memlab }) => {
  await page.goto('/');
  
  // Take snapshot for analysis
  await memlab.takeSnapshot('heap-analysis');
  
  // Analyze heap with specific detectors
  const heapAnalysis = await memlab.analyzeHeap('heap-analysis', [
    'detached-dom-nodes',
    'event-listeners',
    'timers',
    'closures',
    'circular-references',
    'large-objects'
  ]);
  
  // Validate results
  expect(heapAnalysis.detachedNodes).toBeDefined();
  expect(heapAnalysis.eventListeners).toBeDefined();
  expect(heapAnalysis.timers).toBeDefined();
});
```

### Memory Monitoring

```javascript
test('memory monitoring over time', async ({ page, memlab }) => {
  await page.goto('/');
  
  // Get initial memory stats
  const initialStats = await memlab.getMemoryStats();
  
  // Perform operations
  await page.click('#create-objects-button');
  await page.click('#load-data-button');
  
  // Get final memory stats
  const finalStats = await memlab.getMemoryStats();
  
  // Verify memory usage is reasonable
  expect(finalStats.usedJSHeapSize).toBeGreaterThan(initialStats.usedJSHeapSize);
  expect(finalStats.usedJSHeapSize).toBeLessThan(100 * 1024 * 1024); // 100MB limit
});
```

## ⚙️ Configuration

### MemLab Configuration

The MemLab configuration is integrated directly into the `memlab-fixture.js` file:

```javascript
const MEMLAB_CONFIG = {
  baseURL: 'http://localhost:3000',
  workDir: './memlab-work',
  leakDetection: {
    minLeakSize: 10,
    maxLeakReports: 5,
    snapshotTimeout: 30000,
    forceGC: true
  },
  playwrightIntegration: {
    usePlaywrightBrowser: true,
    memoryTestingContext: {
      permissions: ['memory'],
      bypassCSP: true
    }
  }
};
```

### Browser Configuration

The project is configured with optimized browser arguments for memory testing:

```javascript
// playwright.config.js
launchOptions: {
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-accelerated-2d-canvas',
    '--no-first-run',
    '--no-zygote',
    '--disable-gpu',
    '--disable-web-security',
    '--disable-features=VizDisplayCompositor',
    '--enable-precise-memory-info',
    '--js-flags=--expose-gc'
  ]
}
```

## 📊 Memory Thresholds

The project includes predefined memory thresholds:

```javascript
const MEMORY_THRESHOLDS = {
  SMALL_APP: 10 * 1024 * 1024,      // 10MB
  MEDIUM_APP: 50 * 1024 * 1024,     // 50MB
  LARGE_APP: 100 * 1024 * 1024,     // 100MB
  MAX_HEAP_SIZE: 500 * 1024 * 1024  // 500MB
};
```

## 🔍 Common Detectors

The project includes common memory leak detectors:

```javascript
const COMMON_DETECTORS = [
  'detached-dom-nodes',
  'event-listeners',
  'timers',
  'closures',
  'circular-references',
  'large-objects'
];
```

## 🛠️ Best Practices

1. **Take Snapshots at Key Points**: Before and after memory-intensive operations
2. **Use Descriptive Names**: Meaningful snapshot names for easier debugging
3. **Force Garbage Collection**: Use `forceGC()` between operations for accurate measurements
4. **Set Appropriate Thresholds**: Adjust memory thresholds based on your application
5. **Avoid Conditional Logic**: Use explicit assertions instead of conditional statements

## 🔧 Troubleshooting

- **Snapshot Timeout**: Increase `snapshotTimeout` in MemLab configuration
- **Memory Thresholds**: Adjust based on your application's memory usage patterns
- **Browser Compatibility**: Use Chromium-based browser for heap snapshots

## 📖 Resources

- [MemLab Documentation](https://facebook.github.io/memlab/)
- [Playwright Documentation](https://playwright.dev/)
- [MemLab GitHub](https://github.com/facebook/memlab)
- [Playwright GitHub](https://github.com/microsoft/playwright)

## 📄 License

MIT License - see LICENSE file for details.