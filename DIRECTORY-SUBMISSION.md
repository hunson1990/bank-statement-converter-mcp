# Directory listing kit

- Name: Bank Statement Converter MCP
- Website: https://bankstatementconverter.work/mcp
- Remote endpoint: https://bankstatementconverter.work/api/mcp
- Tool: `convert_bank_statement`
- Categories: Finance, Accounting, Document processing, PDF
- Short description: Convert a digital PDF bank statement into an Excel workbook with one MCP tool.
- Description: Upload an authorized digital PDF bank statement through a local stdio adapter or an authenticated Streamable HTTP connection. The service extracts transactions and returns a temporary Excel download link. The local adapter reads only files within a configured directory. Source PDFs are processed in memory. This release supports files up to 5 MB and 25 pages, requires an API key, and does not provide OCR or guarantee all bank layouts.
- Adapter license: MIT (hosted conversion engine excluded)
- Logo: https://bankstatementconverter.work/logo.svg
- Demo PDF: https://bankstatementconverter.work/mcp-demo/statement.pdf
- Demo Excel: https://bankstatementconverter.work/mcp-demo/statement.xlsx
- Authentication: manual bearer API key; no OAuth discovery

## Release and submission checklist

1. Pass `pnpm exec tsx scripts/test-mcp.ts` against the local service.
2. Verify Cloudflare production build and runtime; confirm existing D1 API-key
   schema and CONVERSIONS R2 binding.
3. Configure only prefix `mcp-results/` for automatic deletion eligibility after
   one day. Do not change other bucket lifecycle rules. Lifecycle deletion is
   asynchronous; link authorization independently expires after 15 minutes.
4. Verify the deployed `/mcp` page, download archive, authenticated conversion,
   and an actual Excel download. Never submit a private account statement.
5. Publish ONLY this adapter folder in a public GitHub repository. Exclude all
   parent application files, secrets, fixture PDFs and conversion results.
6. Validate `server.json`, then authenticate `mcp-publisher` as `hunson1990`
   before publishing to the official registry. No listing has been submitted
   merely by including this file.
7. Submit the public adapter repository to Glama. Record the resulting URL and
   review status; do not claim an accepted listing before it exists.

## Current verification scope

The automated test uses the official MCP SDK's stdio client and HTTP client,
not a mock REST-only request. GUI clients have not been certified; their
support for local processes, environment variables and header configuration
must be checked individually. No npm package publication is implied.
