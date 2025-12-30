# Node.js Network Inspection Compression Bug Reproduction

Reproduction script for [nodejs/node#61222](https://github.com/nodejs/node/issues/61222)

## Bug Description

When using `--experimental-network-inspection` with compressed responses, Chrome DevTools shows garbled symbols instead of readable text in the response body. The response works correctly in code, but DevTools displays raw compressed bytes.

### Affected Compression Formats

- **gzip** - Most common HTTP compression
- **deflate** - zlib deflate compression
- **br (Brotli)** - Modern compression algorithm
- **zstd (Zstandard)** - High-performance compression (server support varies)

## Affected Versions

- Node.js v24.12.0 (and likely other versions with experimental network inspection)

## Steps to Reproduce

1. Run the reproduction script:

```bash
node --experimental-network-inspection --experimental-inspector-network-resource --inspect 61222-bug-repro.js
```

2. Open `chrome://inspect` in Chrome
3. Click "inspect" on the Node.js process
4. Go to the **Network** tab in DevTools
5. Observe the response body of each request (`/gzip`, `/deflate`, `/brotli`, `/get`)
6. Compare compressed responses (garbled) vs uncompressed (readable)

## Expected Behavior

DevTools should show the decompressed JSON response, readable and properly formatted.

## Actual Behavior

DevTools shows raw gzip bytes (garbled symbols like `�H�I�Q�RP...`). The code can read and decompress the response correctly, but DevTools displays the raw compressed data.

## Comparison

The script makes multiple requests to test various compression formats:

| Endpoint   | Accept-Encoding | DevTools Display           |
|------------|-----------------|----------------------------|
| `/gzip`    | `gzip`          | ❌ Garbled symbols         |
| `/deflate` | `deflate`       | ❌ Garbled symbols         |
| `/brotli`  | `br`            | ❌ Garbled symbols         |
| `/get`     | `zstd`          | ❌ Garbled (if supported)  |
| `/get`     | `identity`      | ✅ Readable JSON           |

## Running in Docker/Container

If running in a container, expose the inspect port:

```bash
node --experimental-network-inspection --experimental-inspector-network-resource --inspect=0.0.0.0:9229 61222-bug-repro.js
```

Then connect Chrome DevTools to the container's IP and port 9229.
