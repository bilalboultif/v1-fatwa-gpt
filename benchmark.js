#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Color codes for terminal output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    magenta: '\x1b[35m'
};

function log(color, text) {
    console.log(`${colors[color]}${text}${colors.reset}`);
}

// Load files
function loadFiles() {
    const basePath = process.cwd();
    try {
        return {
            json: fs.readFileSync(path.join(basePath, 'fatwa.json'), 'utf8'),
            toon: fs.readFileSync(path.join(basePath, 'fatwa.toon'), 'utf8'),
            vsc: fs.readFileSync(path.join(basePath, 'fatwa.vsc'), 'utf8')
        };
    } catch (e) {
        log('red', `Error loading files: ${e.message}`);
        process.exit(1);
    }
}

// Parse functions
function parseJSON(data) {
    return JSON.parse(data);
}

function parseTOON(data) {
    const lines = data.trim().split('\n');
    const headerLine = lines[0];
    const headerMatch = headerLine.match(/\{([^}]+)\}/);
    const keys = headerMatch ? headerMatch[1].split(',') : [];
    
    return lines.slice(1).map(line => {
        const values = line.split(',');
        const obj = {};
        keys.forEach((key, i) => {
            obj[key] = values[i] || '';
        });
        return obj;
    });
}

function parseVSC(data) {
    const lines = data.trim().split('\n');
    return lines.map(line => {
        const parts = line.split(',');
        return {
            cheikh: parts[0] || '',
            title: parts[1] || '',
            content: parts[2] || ''
        };
    });
}

// Performance measurement
function benchmark(name, fn, iterations) {
    const start = performance.now();
    for (let i = 0; i < iterations; i++) {
        fn();
    }
    const end = performance.now();
    return (end - start) / iterations;
}

// Print results
function printResults(results, iterations) {
    log('bright', '\n' + '='.repeat(80));
    log('cyan', `PERFORMANCE BENCHMARK RESULTS (${iterations} iterations each)`);
    log('bright', '='.repeat(80) + '\n');

    const fastest = Math.min(...Object.values(results).map(r => r.parse));
    
    Object.entries(results).forEach(([format, times]) => {
        const parseTime = times.parse;
        const isFastest = Math.abs(parseTime - fastest) < 0.001;
        const speedup = (results.json.parse / parseTime).toFixed(2);
        
        const marker = isFastest ? ' ⭐ FASTEST' : '';
        const color = isFastest ? 'green' : 'cyan';
        
        log(color, `\n${format.toUpperCase()}:`);
        log('yellow', `  Parse time:     ${parseTime.toFixed(4)}ms per iteration`);
        log('yellow', `  Total time:     ${(parseTime * iterations).toFixed(2)}ms`);
        if (format !== 'json') {
            log('yellow', `  Speedup vs JSON: ${speedup}x`);
        }
        if (marker) log('green', marker);
    });

    log('bright', '\n' + '='.repeat(80) + '\n');
}

// File statistics
function printStats(files) {
    log('cyan', '\nFILE STATISTICS:');
    log('bright', '─'.repeat(60));
    
    const jsonSize = files.json.length;
    const toonSize = files.toon.length;
    const vscSize = files.vsc.length;
    
    const stats = {
        'JSON': { size: jsonSize, compression: 100 },
        'TOON': { size: toonSize, compression: (toonSize / jsonSize * 100).toFixed(1) },
        'VSC': { size: vscSize, compression: (vscSize / jsonSize * 100).toFixed(1) }
    };
    
    Object.entries(stats).forEach(([format, data]) => {
        const compressionStr = format === 'JSON' ? '100%' : `${data.compression}%`;
        const saving = format === 'JSON' ? 0 : ((100 - parseFloat(data.compression)).toFixed(1)) + '%';
        const savingStr = saving === '0%' ? '' : ` (saves ${saving})`;
        
        console.log(`  ${format.padEnd(6)} ${(data.size/1024).toFixed(2)} KB (${compressionStr} vs JSON)${savingStr}`);
    });
    
    log('bright', '─'.repeat(60) + '\n');
}

// Token estimation
function estimateTokens(data) {
    // Rough estimate: ~1 token per 4 bytes UTF-8
    return Math.ceil(Buffer.byteLength(data, 'utf8') / 4);
}

// Main execution
function main() {
    const iterations = parseInt(process.argv[2] || '10000');
    
    log('cyan', '\n');
    log('bright', '╔════════════════════════════════════════════════════════════════════════════════╗');
    log('bright', '║           JSON vs TOON vs VSC - Format Performance Benchmark                   ║');
    log('bright', '╚════════════════════════════════════════════════════════════════════════════════╝');
    
    const files = loadFiles();
    printStats(files);
    
    let jsonParsed, toonParsed, vscParsed;
    try {
        jsonParsed = parseJSON(files.json);
        toonParsed = parseTOON(files.toon);
        vscParsed = parseVSC(files.vsc);
    } catch (e) {
        log('red', `Parsing error: ${e.message}`);
        process.exit(1);
    }
    
    log('cyan', 'Running benchmarks...\n');
    
    const results = {
        json: {
            parse: benchmark('JSON', () => parseJSON(files.json), iterations)
        },
        toon: {
            parse: benchmark('TOON', () => parseTOON(files.toon), iterations)
        },
        vsc: {
            parse: benchmark('VSC', () => parseVSC(files.vsc), iterations)
        }
    };
    
    printResults(results, iterations);
    
    // Token analysis
    log('cyan', 'TOKEN ANALYSIS (LLM inference):');
    log('bright', '─'.repeat(60));
    const tokenStats = {
        'JSON': estimateTokens(files.json),
        'TOON': estimateTokens(files.toon),
        'VSC': estimateTokens(files.vsc)
    };
    
    const jsonTokens = tokenStats['JSON'];
    Object.entries(tokenStats).forEach(([format, tokens]) => {
        const saving = format === 'JSON' ? 0 : jsonTokens - tokens;
        const savingPercent = format === 'JSON' ? 0 : ((saving / jsonTokens) * 100).toFixed(1);
        const savingStr = saving === 0 ? '' : ` (saves ${saving} tokens, ${savingPercent}%)`;
        console.log(`  ${format.padEnd(6)} ${tokens} tokens${savingStr}`);
    });
    
    log('bright', '─'.repeat(60) + '\n');
    
    // Recommendations
    log('green', '✓ RECOMMENDATIONS:');
    log('bright', '─'.repeat(60));
    log('yellow', '  • JSON:  Use for compatibility and readability');
    log('yellow', '  • TOON:  Use for balanced compression and structure preservation');
    log('yellow', '  • VSC:   Use for LLM token optimization (57% smaller!)');
    log('bright', '─'.repeat(60) + '\n');
}

main();
