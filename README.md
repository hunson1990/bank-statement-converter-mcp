# Bank Statement Converter MCP

One tool: upload a PDF bank statement and receive an Excel download link.

[Website and setup](https://bankstatementconverter.work/mcp)

## Install

Requires Node.js 20+, a site account and an API key created at
https://bankstatementconverter.work/settings/apikeys.

Download the adapter archive from the website, extract it into a dedicated
directory and run `npm install` in that directory. This package is not yet
published on npm; do not use an unverified same-name npm package.

Configure a stdio MCP client:

```json
{
  "mcpServers": {
    "bank-statement-converter": {
      "command": "node",
      "args": ["/absolute/path/to/bank-statement-mcp/index.mjs"],
      "env": {
        "BANK_STATEMENT_API_KEY": "YOUR_API_KEY",
        "BANK_STATEMENT_PDF_DIR": "/absolute/path/to/your/pdf-folder"
      }
    }
  }
}
```

Replace paths and key with your values. Only PDFs within the configured
directory are readable; symlinks pointing outside it are rejected.

Ask your assistant: “Convert statement.pdf from my PDF folder to Excel.”

## Tool

`convert_bank_statement({ "file_path": "statement.pdf" })`

Returns `download_url`, `filename`, `expires_at`, `transaction_count` and a
review notice. The assistant does not need to handle base64 file contents.
The tool uploads the PDF over HTTPS and awaits the conversion internally.

Digital/text PDFs only, maximum 5 MB and 25 pages. Password-protected PDFs,
scans and layouts failing quality checks may be rejected. No OCR fallback
or guaranteed bank coverage is claimed. Throttling targets five conversions
per account per minute per service location; it is not a billing quota.

## Remote transport

`https://bankstatementconverter.work/api/mcp` uses stateless Streamable HTTP
with `Authorization: Bearer YOUR_API_KEY`. This release uses manually supplied
API keys, not OAuth discovery. Use a client that supports bearer headers or
the supplied stdio adapter; do not assume compatibility with every client.

The remote tool has the same name and accepts `filename` plus `pdf_base64`.
The adapter encodes the local file, sends it directly to the service and
returns only the result. A remote server cannot read a local filesystem path.

## Data handling

The source PDF is parsed in server memory and is not saved by the MCP service.
Generated workbooks are stored privately. Download links expire after 15
minutes and act as credentials: anyone with the link can retrieve the result.
Expiry blocks access; physical deletion is a separate storage-cleanup process.
Production storage marks results eligible for automatic deletion after one day;
the storage provider performs deletion asynchronously. Do not put real statements, API keys or download tokens
in issues, demos, logs or directory submissions. The local adapter does not
modify the PDF. Always review exported values before accounting use.

## Development

`BANK_STATEMENT_MCP_URL` can override the endpoint for testing; HTTP is allowed
only for localhost. The adapter is MIT licensed. The hosted conversion engine
is separate and is not included in this repository.
