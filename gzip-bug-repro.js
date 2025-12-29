#!/usr/bin/env node

/**
 * Node.js Network Inspection Gzip Bug Reproduction
 * 
 * This script reproduces the bug reported in:
 * https://github.com/nodejs/node/issues/61222
 * 
 * Bug: When using --experimental-network-inspection with gzip-encoded responses,
 * Chrome DevTools shows garbled/symbols instead of readable text in the response body.
 * The response works correctly in code, but DevTools displays raw compressed bytes.
 * 
 * To reproduce:
 * 1. Run: node --experimental-network-inspection --experimental-inspector-network-resource --inspect gzip-bug-repro.js
 * 2. Open chrome://inspect in Chrome
 * 3. Click "inspect" on the Node.js process
 * 4. Go to the Network tab
 * 5. Observe the response body - it shows garbled symbols instead of JSON
 * 
 * Expected: DevTools should show the decompressed JSON response
 * Actual: DevTools shows raw gzip bytes (garbled symbols)
 */

const https = require('https');
const zlib = require('zlib');

console.log('='.repeat(70));
console.log('Node.js Network Inspection Gzip Bug Reproduction');
console.log('Issue: https://github.com/nodejs/node/issues/61222');
console.log('='.repeat(70));
console.log('');
console.log('Instructions:');
console.log('1. Open chrome://inspect in Chrome');
console.log('2. Click "inspect" on this Node.js process');
console.log('3. Go to the Network tab in DevTools');
console.log('4. Look at the response body of the request');
console.log('');
console.log('Expected: Readable JSON response');
console.log('Actual:   Garbled symbols (raw gzip bytes)');
console.log('');
console.log('='.repeat(70));
console.log('');

// Give user time to open DevTools
console.log('Waiting 10 seconds for you to open DevTools...');

setTimeout(() => {
  makeGzipRequest();
}, 10000);

/**
 * Make an HTTPS request with Accept-Encoding: gzip
 * This triggers the bug where DevTools shows garbled response
 */
function makeGzipRequest() {
  console.log('Making HTTPS request with gzip encoding...');
  console.log('');

  const options = {
    hostname: 'httpbin.org',
    port: 443,
    path: '/gzip',  // This endpoint returns gzip-compressed response
    method: 'GET',
    headers: {
      'Accept-Encoding': 'gzip, deflate',  // Request gzip compression
      'User-Agent': 'Node.js Gzip Bug Repro',
    },
  };

  console.log('Request options:', JSON.stringify(options, null, 2));
  console.log('');

  const req = https.request(options, (res) => {
    console.log('Response received!');
    console.log('Status:', res.statusCode);
    console.log('Headers:', JSON.stringify(res.headers, null, 2));
    console.log('');

    const encoding = res.headers['content-encoding'];
    console.log('Content-Encoding:', encoding);

    const chunks = [];

    res.on('data', (chunk) => {
      chunks.push(chunk);
    });

    res.on('end', () => {
      const buffer = Buffer.concat(chunks);
      console.log('');
      console.log('Raw response size:', buffer.length, 'bytes');

      // Decompress if gzip
      if (encoding === 'gzip') {
        zlib.gunzip(buffer, (err, decompressed) => {
          if (err) {
            console.error('Decompression error:', err.message);
            return;
          }

          const body = decompressed.toString('utf8');
          console.log('Decompressed size:', body.length, 'bytes');
          console.log('');
          console.log('Response body (works correctly in code):');
          console.log(body);
          console.log('');
          console.log('='.repeat(70));
          console.log('BUG: Check DevTools Network tab - Response shows garbled symbols!');
          console.log('The code can read it fine, but DevTools shows raw gzip bytes.');
          console.log('='.repeat(70));
        });
      } else {
        console.log('Response body:', buffer.toString('utf8'));
      }
    });
  });

  req.on('error', (err) => {
    console.error('Request error:', err.message);
  });

  req.end();
}

// Also make a request WITHOUT gzip for comparison
setTimeout(() => {
  makeNonGzipRequest();
}, 8000);

/**
 * Make a request without gzip for comparison
 * This should show readable response in DevTools
 */
function makeNonGzipRequest() {
  console.log('');
  console.log('='.repeat(70));
  console.log('Making request WITHOUT gzip for comparison...');
  console.log('='.repeat(70));
  console.log('');

  const options = {
    hostname: 'httpbin.org',
    port: 443,
    path: '/get',  // Regular endpoint, no forced gzip
    method: 'GET',
    headers: {
      'Accept-Encoding': 'identity',  // No compression
      'User-Agent': 'Node.js Gzip Bug Repro',
    },
  };

  const req = https.request(options, (res) => {
    console.log('Non-gzip response received!');
    console.log('Status:', res.statusCode);
    console.log('Content-Encoding:', res.headers['content-encoding'] || 'none');

    const chunks = [];

    res.on('data', (chunk) => {
      chunks.push(chunk);
    });

    res.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      console.log('');
      console.log('Response body (should be readable in DevTools too):');
      console.log(body.substring(0, 200) + '...');
      console.log('');
      console.log('Compare both requests in DevTools Network tab:');
      console.log('- /gzip request: Shows garbled symbols (BUG)');
      console.log('- /get request: Shows readable JSON (correct)');
    });
  });

  req.on('error', (err) => {
    console.error('Request error:', err.message);
  });

  req.end();
}

// Keep the process running for inspection
setTimeout(() => {
  console.log('');
  console.log('Script completed. Check DevTools for results.');
  process.exit(0);
}, 15000);
