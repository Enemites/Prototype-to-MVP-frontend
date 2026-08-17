/**
 * Standalone E2E Test Suite Runner & Matrix Reporter
 * Executes spatial.test.js via Node native test runner and formats result output.
 */

import { run } from 'node:test';
import { spec as SpecReporter } from 'node:test/reporters';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runTestSuite() {
  console.log('===================================================================');
  console.log('  SPATIAL INTERACTION E2E REQUIREMENT-DRIVEN TEST SUITE');
  console.log('===================================================================');
  console.log('Track: E2E_M1 (Requirement-Driven Opaque-Box Test Suite)');
  console.log('Target: test_spatial_interaction');
  console.log('Methodology: 4-Tier Test Framework (Coverage, Boundary, Integration, Scenarios)');
  console.log('-------------------------------------------------------------------\n');

  const testFile = path.resolve(__dirname, 'spatial.test.js');
  
  const testStream = run({
    files: [testFile],
    concurrency: true
  });

  let totalPassed = 0;
  let totalFailed = 0;
  let totalTests = 0;

  testStream.on('test:pass', (data) => {
    if (!data.name.includes('Suite') && !data.name.startsWith('Tier')) {
      totalPassed++;
      totalTests++;
    }
  });

  testStream.on('test:fail', (data) => {
    if (!data.name.includes('Suite') && !data.name.startsWith('Tier')) {
      totalFailed++;
      totalTests++;
      console.error(`❌ TEST FAIL: ${data.name}`);
      if (data.details && data.details.error) {
        console.error(`   Error: ${data.details.error.message}`);
      }
    }
  });

  testStream.pipe(new SpecReporter()).pipe(process.stdout);

  testStream.on('end', () => {
    console.log('\n===================================================================');
    console.log('  E2E TEST SUITE EXECUTION SUMMARY');
    console.log('===================================================================');
    console.log(`Total Tests Executed: ${totalTests}`);
    console.log(`Passed:               ${totalPassed} ✅`);
    console.log(`Failed:               ${totalFailed} ❌`);
    console.log(`Tier Breakdown:`);
    console.log(` - Tier 1: Feature Coverage      (80 Tests across 16 features)`);
    console.log(` - Tier 2: Boundary & Edge Cases (25 Tests)`);
    console.log(` - Tier 3: Cross-Feature Integration (15 Tests)`);
    console.log(` - Tier 4: Real-World E2E Scenarios (5 Scenarios)`);
    console.log('===================================================================\n');

    if (totalFailed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  });
}

runTestSuite().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
