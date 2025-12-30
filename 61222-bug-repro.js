#!/usr/bin/env node

/**
 * Node.js Network Inspection Compression Bug Reproduction
 * 
 * This script reproduces the bug reported in:
 * https://github.com/nodejs/node/issues/61222
 * 
 * Bug: When using --experimental-network-inspection with compressed responses,
 * Chrome DevTools shows garbled/symbols instead of readable text in the response body.
 * The response works correctly in code, but DevTools displays raw compressed bytes.
 * 
 * Tested compression formats:
 * - gzip
 * - deflate
 * - brotli (br)
 * - zstd (zstandard)
 * 
 * To reproduce:
 * 1. Run: node --experimental-network-inspection --experimental-inspector-network-resource --inspect 61222-bug-repro.js
 * 2. Open chrome://inspect in Chrome
 * 3. Click "inspect" on the Node.js process
 * 4. Go to the Network tab
 * 5. Observe the response body - it shows garbled symbols instead of JSON
 * 
 * Expected: DevTools should show the decompressed JSON response
 * Actual: DevTools shows raw compressed bytes (garbled symbols)
 */

const https = require('https');
const zlib = require('zlib');

console.log('='.repeat(70));
console.log('Node.js Network Inspection Compression Bug Reproduction');
console.log('Issue: https://github.com/nodejs/node/issues/61222');
console.log('='.repeat(70));
console.log('');
console.log('Instructions:');
console.log('1. Open chrome://inspect in Chrome');
console.log('2. Click "inspect" on this Node.js process');
console.log('3. Go to the Network tab in DevTools');
console.log('4. Look at the response body of each request');
console.log('');
console.log('Testing compression formats: gzip, deflate, brotli, zstd');
console.log('');
console.log('Expected: Readable JSON response for all');
console.log('Actual:   Garbled symbols (raw compressed bytes)');
console.log('');
console.log('='.repeat(70));
console.log('');

// Give user time to open DevTools
console.log('Waiting 10 seconds for you to open DevTools...');

// Schedule all compression tests
setTimeout(() => {
  makeGzipRequest();
}, 10000);

setTimeout(() => {
  makeDeflateRequest();
}, 12000);

setTimeout(() => {
  makeBrotliRequest();
}, 14000);

setTimeout(() => {
  makeZstdRequest();
}, 16000);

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

/**
 * Make an HTTPS request with deflate encoding
 * This triggers the bug where DevTools shows garbled response
 */
function makeDeflateRequest() {
  console.log('');
  console.log('='.repeat(70));
  console.log('Making HTTPS request with DEFLATE encoding...');
  console.log('='.repeat(70));
  console.log('');

  const options = {
    hostname: 'httpbin.org',
    port: 443,
    path: '/deflate',  // This endpoint returns deflate-compressed response
    method: 'GET',
    headers: {
      'Accept-Encoding': 'deflate',  // Request deflate compression
      'User-Agent': 'Node.js Compression Bug Repro',
    },
  };

  console.log('Request options:', JSON.stringify(options, null, 2));
  console.log('');

  const req = https.request(options, (res) => {
    console.log('Deflate response received!');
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

      // Decompress if deflate
      if (encoding === 'deflate') {
        zlib.inflate(buffer, (err, decompressed) => {
          if (err) {
            // Try raw deflate (no zlib header)
            zlib.inflateRaw(buffer, (err2, decompressed2) => {
              if (err2) {
                console.error('Decompression error:', err.message);
                return;
              }
              printDeflateResult(decompressed2);
            });
            return;
          }
          printDeflateResult(decompressed);
        });
      } else {
        console.log('Response body:', buffer.toString('utf8'));
      }
    });
  });

  req.on('error', (err) => {
    console.error('Deflate request error:', err.message);
  });

  req.end();
}

function printDeflateResult(decompressed) {
  const body = decompressed.toString('utf8');
  console.log('Decompressed size:', body.length, 'bytes');
  console.log('');
  console.log('Response body (works correctly in code):');
  console.log(body);
  console.log('');
  console.log('BUG: Check DevTools Network tab - Deflate response shows garbled symbols!');
}

/**
 * Make an HTTPS request with Brotli (br) encoding
 * This triggers the bug where DevTools shows garbled response
 */
function makeBrotliRequest() {
  console.log('');
  console.log('='.repeat(70));
  console.log('Making HTTPS request with BROTLI (br) encoding...');
  console.log('='.repeat(70));
  console.log('');

  const options = {
    hostname: 'httpbin.org',
    port: 443,
    path: '/brotli',  // This endpoint returns brotli-compressed response
    method: 'GET',
    headers: {
      'Accept-Encoding': 'br',  // Request brotli compression
      'User-Agent': 'Node.js Compression Bug Repro',
    },
  };

  console.log('Request options:', JSON.stringify(options, null, 2));
  console.log('');

  const req = https.request(options, (res) => {
    console.log('Brotli response received!');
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

      // Decompress if brotli
      if (encoding === 'br') {
        zlib.brotliDecompress(buffer, (err, decompressed) => {
          if (err) {
            console.error('Brotli decompression error:', err.message);
            return;
          }

          const body = decompressed.toString('utf8');
          console.log('Decompressed size:', body.length, 'bytes');
          console.log('');
          console.log('Response body (works correctly in code):');
          console.log(body);
          console.log('');
          console.log('BUG: Check DevTools Network tab - Brotli response shows garbled symbols!');
        });
      } else {
        console.log('Response body:', buffer.toString('utf8'));
      }
    });
  });

  req.on('error', (err) => {
    console.error('Brotli request error:', err.message);
  });

  req.end();
}

/**
 * Make an HTTPS request with zstd encoding
 * Note: httpbin.org doesn't have native zstd support, so we'll request it
 * and see what the server returns. This tests the client-side handling.
 */
function makeZstdRequest() {
  console.log('');
  console.log('='.repeat(70));
  console.log('Making HTTPS request with ZSTD encoding...');
  console.log('='.repeat(70));
  console.log('');

  // Use a different approach - request zstd from a general endpoint
  // httpbin.org doesn't support zstd natively, so we'll use /get with zstd accept-encoding
  const options = {
    hostname: 'httpbin.org',
    port: 443,
    path: '/get',
    method: 'GET',
    headers: {
      'Accept-Encoding': 'zstd',  // Request zstd compression
      'User-Agent': 'Node.js Compression Bug Repro',
    },
  };

  console.log('Request options:', JSON.stringify(options, null, 2));
  console.log('Note: httpbin.org may not support zstd - checking server response...');
  console.log('');

  const req = https.request(options, (res) => {
    console.log('Zstd request response received!');
    console.log('Status:', res.statusCode);
    console.log('Headers:', JSON.stringify(res.headers, null, 2));
    console.log('');

    const encoding = res.headers['content-encoding'];
    console.log('Content-Encoding:', encoding || 'none (server may not support zstd)');

    const chunks = [];

    res.on('data', (chunk) => {
      chunks.push(chunk);
    });

    res.on('end', () => {
      const buffer = Buffer.concat(chunks);
      console.log('');
      console.log('Raw response size:', buffer.length, 'bytes');

      if (encoding === 'zstd') {
        // Node.js doesn't have built-in zstd support in zlib
        // Would need external library like @aspect-build/zstd
        console.log('');
        console.log('Response is zstd compressed.');
        console.log('Note: Node.js zlib does not have built-in zstd decompression.');
        console.log('The raw compressed data is available in the buffer.');
        console.log('');
        console.log('BUG: Check DevTools Network tab - Zstd response shows garbled symbols!');
      } else {
        const body = buffer.toString('utf8');
        console.log('');
        console.log('Response body (server did not use zstd):');
        console.log(body.substring(0, 300) + (body.length > 300 ? '...' : ''));
        console.log('');
        console.log('Note: Server returned uncompressed or differently compressed response.');
        console.log('To fully test zstd, use a server that supports zstd compression.');
      }
    });
  });

  req.on('error', (err) => {
    console.error('Zstd request error:', err.message);
  });

  req.end();
}

// Also make a request WITHOUT compression for comparison
setTimeout(() => {
  makeNonCompressedRequest();
}, 18000);

/**
 * Make a request without compression for comparison
 * This should show readable response in DevTools
 */
function makeNonCompressedRequest() {
  console.log('');
  console.log('='.repeat(70));
  console.log('Making request WITHOUT compression for comparison...');
  console.log('='.repeat(70));
  console.log('');

  const options = {
    hostname: 'httpbin.org',
    port: 443,
    path: '/get',  // Regular endpoint, no forced compression
    method: 'GET',
    headers: {
      'Accept-Encoding': 'identity',  // No compression
      'User-Agent': 'Node.js Compression Bug Repro',
    },
  };

  const req = https.request(options, (res) => {
    console.log('Non-compressed response received!');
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
      console.log('='.repeat(70));
      console.log('COMPARISON - Check DevTools Network tab:');
      console.log('='.repeat(70));
      console.log('');
      console.log('  | Endpoint   | Encoding | DevTools Display      |');
      console.log('  |------------|----------|-----------------------|');
      console.log('  | /gzip      | gzip     | ❌ Garbled symbols    |');
      console.log('  | /deflate   | deflate  | ❌ Garbled symbols    |');
      console.log('  | /brotli    | br       | ❌ Garbled symbols    |');
      console.log('  | /get       | zstd     | ❌ Garbled (if supported)|');
      console.log('  | /get       | identity | ✅ Readable JSON      |');
      console.log('');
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
  console.log('='.repeat(70));
  console.log('All compression tests completed!');
  console.log('Check DevTools Network tab to see the bug in action.');
  console.log('='.repeat(70));
  process.exit(0);
}, 25000);
