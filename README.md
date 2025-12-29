# Node.js Network Inspection Gzip Bug Reproduction

Reproduction script for [nodejs/node#61222](https://github.com/nodejs/node/issues/61222)

## Bug Description

When using `--experimental-network-inspection` with gzip-encoded responses, Chrome DevTools shows garbled symbols instead of readable text in the response body. The response works correctly in code, but DevTools displays raw compressed bytes.

## Affected Versions

- Node.js v24.12.0 (and likely other versions with experimental network inspection)

## Steps to Reproduce

1. Run the reproduction script:

```bash
node --experimental-network-inspection --experimental-inspector-network-resource --inspect gzip-bug-repro.js
```

2. Open `chrome://inspect` in Chrome
3. Click "inspect" on the Node.js process
4. Go to the **Network** tab in DevTools
5. Observe the response body of the `/gzip` request

## Expected Behavior

DevTools should show the decompressed JSON response, readable and properly formatted.

## Actual Behavior

DevTools shows raw gzip bytes (garbled symbols like `�H�I�Q�RP...`). The code can read and decompress the response correctly, but DevTools displays the raw compressed data.

## Comparison

The script makes two requests for comparison:

| Endpoint | Accept-Encoding | DevTools Display |
|----------|-----------------|------------------|
| `/gzip`  | `gzip, deflate` | ❌ Garbled symbols |
| `/get`   | `identity`      | ✅ Readable JSON |

## Running in Docker/Container

If running in a container, expose the inspect port:

```bash
node --experimental-network-inspection --experimental-inspector-network-resource --inspect=0.0.0.0:9229 gzip-bug-repro.js
```

Then connect Chrome DevTools to the container's IP and port 9229.
