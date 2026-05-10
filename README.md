# jwt-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/jwt-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/jwt-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)

MCP server: decode a JWT to inspect its header and claims. **No
verification.** This is for debugging — never use the decoded body for
auth decisions.

## Tool: `decode`

```json
{ "token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature" }
```

→

```json
{
  "header": { "alg": "HS256" },
  "payload": { "sub": "123" },
  "signature": "signature",
  "expired": null
}
```

`expired` is `true`/`false` if the payload has an `exp` claim, otherwise `null`.

MIT.
