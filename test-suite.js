#!/usr/bin/env node

/**
 * VR Healing Protocol - Comprehensive Test Suite
 * Tests all major functionality of the application
 */

import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const __dirname = dirname(fileURLToPath(import.meta.url));

// Color codes for output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m'
};

// Test results storage
const results = {
    passed: 0,
    failed: 0,
    skipped: 0,
    tests: []
};

// Helper functions
function log(message, color = '') {
    console.log(`${color}${message}${colors.reset}`);
}

function logTest(name, status, details = '') {
    const statusIcon = status === 'pass' ? '✅' : status === 'fail' ? '❌' : '⏭️';
    const color = status === 'pass' ? colors.green : status === 'fail' ? colors.red : colors.yellow;

    log(`${statusIcon} ${name}`, color);
    if (details) {
        console.log(`   ${details}`);
    }

    results.tests.push({ name, status, details });
    if (status === 'pass') results.passed++;
    else if (status === 'fail') results.failed++;
    else results.skipped++;
}

async function testFileExists(filePath, testName) {
    try {
        await fs.access(join(__dirname, filePath));
        logTest(testName, 'pass', `File exists: ${filePath}`);
        return true;
    } catch {
        logTest(testName, 'fail', `File not found: ${filePath}`);
        return false;
    }
}

async function testModuleImport(modulePath, testName) {
    try {
        const module = await import(join(__dirname, modulePath));
        logTest(testName, 'pass', `Module loaded: ${Object.keys(module).length} exports`);
        return module;
    } catch (error) {
        logTest(testName, 'fail', `Import error: ${error.message}`);
        return null;
    }
}

// Test Categories
async function testCoreFiles() {
    log('\n📁 Testing Core Files...', colors.cyan);

    await testFileExists('index.html', 'Main HTML file');
    await testFileExists('package.json', 'Package configuration');
    await testFileExists('vercel.json', 'Vercel configuration');
    await testFileExists('config/vite.config.js', 'Vite config');
    await testFileExists('config/vite.config.optimized.js', 'Optimized Vite config');
    await testFileExists('src/index.js', 'Entry point');
    await testFileExists('src/VRHealingApp.js', 'Main app class');
}

async function testSourceModules() {
    log('\n🧩 Testing Source Modules...', colors.cyan);

    await testModuleImport('src/index.js', 'Entry module');
    await testModuleImport('src/VRHealingApp.js', 'VRHealingApp module');
    await testModuleImport('src/scenes/VRScene.js', 'VRScene module');
    await testModuleImport('src/systems/ParticleSystem.js', 'ParticleSystem module');
    await testModuleImport('src/geometry/SacredGeometry.js', 'SacredGeometry module');
    await testModuleImport('src/audio/SpatialAudio.js', 'SpatialAudio module');
    await testModuleImport('src/physics/PhysicsWorld.js', 'PhysicsWorld module');
    await testModuleImport('src/systems/FallbackControls.js', 'FallbackControls module');
}

async function testHTMLPages() {
    log('\n📄 Testing HTML Pages...', colors.cyan);

    await testFileExists('collaborative-hub.html', 'Collaborative Hub page');
    await testFileExists('curated-tools-resources.html', 'Tools & Resources page');
    await testFileExists('scripts-gallery.html', 'Scripts Gallery page');
    await testFileExists('webxr-test-suite.html', 'WebXR Test Suite page');
    await testFileExists('test-simple.html', 'Simple test page');
}

async function testBuildOutput() {
    log('\n🏗️ Testing Build Output...', colors.cyan);

    const distExists = await testFileExists('dist/index.html', 'Built HTML file');

    if (distExists) {
        try {
            const files = await fs.readdir(join(__dirname, 'dist'));
            const jsFiles = files.filter(f => f.endsWith('.js'));
            const cssFiles = files.filter(f => f.endsWith('.css'));

            logTest('JavaScript bundles', 'pass', `${jsFiles.length} JS files built`);
            logTest('CSS files', cssFiles.length > 0 ? 'pass' : 'skip', `${cssFiles.length} CSS files`);

            // Check bundle sizes
            let totalSize = 0;
            for (const file of jsFiles) {
                const stats = await fs.stat(join(__dirname, 'dist', file));
                totalSize += stats.size;
            }

            const sizeMB = (totalSize / 1024 / 1024).toFixed(2);
            logTest('Bundle size', totalSize < 5 * 1024 * 1024 ? 'pass' : 'fail',
                    `Total: ${sizeMB}MB ${totalSize < 5 * 1024 * 1024 ? '(under 5MB ✓)' : '(exceeds 5MB)'}`);
        } catch (error) {
            logTest('Build analysis', 'fail', error.message);
        }
    }
}

async function testDependencies() {
    log('\n📦 Testing Dependencies...', colors.cyan);

    try {
        const packageJson = JSON.parse(await fs.readFile(join(__dirname, 'package.json'), 'utf8'));

        const deps = Object.keys(packageJson.dependencies || {});
        logTest('Production dependencies', 'pass', `${deps.length} dependencies`);

        // Check critical dependencies
        const critical = ['three', 'cannon-es', 'tone'];
        for (const dep of critical) {
            if (deps.includes(dep)) {
                logTest(`Critical dependency: ${dep}`, 'pass', packageJson.dependencies[dep]);
            } else {
                logTest(`Critical dependency: ${dep}`, 'fail', 'Not found');
            }
        }
    } catch (error) {
        logTest('Package.json parsing', 'fail', error.message);
    }
}

async function testWebXRSupport() {
    log('\n🥽 Testing WebXR Configuration...', colors.cyan);

    try {
        const htmlContent = await fs.readFile(join(__dirname, 'index.html'), 'utf8');

        // Check for WebXR related code
        const hasWebXRCheck = htmlContent.includes('navigator.xr');
        logTest('WebXR detection code', hasWebXRCheck ? 'pass' : 'fail',
                hasWebXRCheck ? 'Found WebXR checks' : 'Missing WebXR detection');

        const hasFallback = htmlContent.includes('FallbackControls') || htmlContent.includes('fallback');
        logTest('Fallback controls', hasFallback ? 'pass' : 'fail',
                hasFallback ? 'Fallback system present' : 'No fallback detected');

        const hasVRButton = htmlContent.includes('vr-button') || htmlContent.includes('Enter VR');
        logTest('VR entry button', hasVRButton ? 'pass' : 'skip',
                hasVRButton ? 'VR button found' : 'VR button not in HTML');
    } catch (error) {
        logTest('HTML analysis', 'fail', error.message);
    }
}

async function testPerformanceConfig() {
    log('\n⚡ Testing Performance Optimizations...', colors.cyan);

    try {
        const viteConfig = await fs.readFile(join(__dirname, 'config/vite.config.optimized.js'), 'utf8');

        const hasChunkSplit = viteConfig.includes('manualChunks');
        logTest('Code splitting', hasChunkSplit ? 'pass' : 'fail',
                hasChunkSplit ? 'Manual chunks configured' : 'No chunk configuration');

        const hasMinification = viteConfig.includes('minify') || viteConfig.includes('terser');
        logTest('Minification', hasMinification ? 'pass' : 'skip',
                hasMinification ? 'Minification enabled' : 'Default minification');

        const hasCompression = viteConfig.includes('compression') || viteConfig.includes('gzip');
        logTest('Compression', hasCompression ? 'pass' : 'skip',
                hasCompression ? 'Compression configured' : 'Using default compression');
    } catch (error) {
        logTest('Vite config analysis', 'fail', error.message);
    }
}

async function testScripts() {
    log('\n📜 Testing NPM Scripts...', colors.cyan);

    try {
        const packageJson = JSON.parse(await fs.readFile(join(__dirname, 'package.json'), 'utf8'));
        const scripts = Object.keys(packageJson.scripts || {});

        const requiredScripts = ['dev', 'build', 'preview'];
        for (const script of requiredScripts) {
            if (scripts.includes(script)) {
                logTest(`Script: npm run ${script}`, 'pass', packageJson.scripts[script]);
            } else {
                logTest(`Script: npm run ${script}`, 'fail', 'Not defined');
            }
        }
    } catch (error) {
        logTest('Scripts verification', 'fail', error.message);
    }
}

// Run all tests
async function runTestSuite() {
    log(`\n${colors.bright}🔮 VR Healing Protocol - Test Suite${colors.reset}`);
    log('=' .repeat(50));

    const startTime = Date.now();

    await testCoreFiles();
    await testSourceModules();
    await testHTMLPages();
    await testBuildOutput();
    await testDependencies();
    await testWebXRSupport();
    await testPerformanceConfig();
    await testScripts();

    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    // Summary
    log('\n' + '=' .repeat(50));
    log(`${colors.bright}📊 Test Summary${colors.reset}`);
    log(`${colors.green}✅ Passed: ${results.passed}${colors.reset}`);
    log(`${colors.red}❌ Failed: ${results.failed}${colors.reset}`);
    log(`${colors.yellow}⏭️  Skipped: ${results.skipped}${colors.reset}`);
    log(`⏱️  Duration: ${duration}s`);

    // Overall status
    const totalTests = results.passed + results.failed + results.skipped;
    const successRate = ((results.passed / totalTests) * 100).toFixed(1);

    if (results.failed === 0) {
        log(`\n${colors.green}${colors.bright}🎉 All tests passed! (${successRate}% success rate)${colors.reset}`);
    } else if (results.failed < 5) {
        log(`\n${colors.yellow}⚠️  Some tests failed (${successRate}% success rate)${colors.reset}`);
    } else {
        log(`\n${colors.red}❌ Multiple failures detected (${successRate}% success rate)${colors.reset}`);
    }

    // Exit with appropriate code
    process.exit(results.failed > 0 ? 1 : 0);
}

// Run the test suite
runTestSuite().catch(error => {
    log(`\n${colors.red}Fatal error: ${error.message}${colors.reset}`);
    process.exit(1);
});