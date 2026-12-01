#!/usr/bin/env node
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

export function createAdapter({
  apiKey,
  pdfDirectory,
  endpoint = 'https://bankstatementconverter.work/api/mcp',
}) {
  if (!apiKey || !pdfDirectory)
    throw new Error('Set BANK_STATEMENT_API_KEY and BANK_STATEMENT_PDF_DIR.');
  const url = new URL(endpoint);
  if (
    url.username ||
    url.password ||
    (url.protocol !== 'https:' &&
      !(
        url.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      ))
  )
    throw new Error(
      'Use HTTPS for the MCP endpoint (HTTP is allowed only on localhost).'
    );
  const server = new McpServer({
    name: 'bank-statement-converter',
    version: '1.0.0',
  });
  server.registerTool(
    'convert_bank_statement',
    {
      title: 'PDF bank statement to Excel',
      description:
        'Upload the specified PDF to bankstatementconverter.work and return an Excel download link. Only files inside the configured PDF directory are readable. Digital PDFs only, up to 5 MB and 25 pages. Use only a file the user has authorized uploading.',
      inputSchema: {
        file_path: z
          .string()
          .min(1)
          .describe(
            'Absolute PDF path, or a path relative to BANK_STATEMENT_PDF_DIR.'
          ),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ file_path }) => {
      let client;
      try {
        const root = await realpath(pdfDirectory);
        if (root === path.parse(root).root)
          throw new Error(
            'Choose a dedicated PDF folder, not the filesystem root.'
          );
        const file = await realpath(path.resolve(root, file_path));
        const relative = path.relative(root, file);
        if (
          !relative ||
          relative.startsWith(`..${path.sep}`) ||
          relative === '..' ||
          path.isAbsolute(relative)
        )
          throw new Error('The file is outside BANK_STATEMENT_PDF_DIR.');
        const info = await stat(file);
        if (
          !info.isFile() ||
          !/\.pdf$/i.test(file) ||
          info.size === 0 ||
          info.size > 5 * 1024 * 1024
        )
          throw new Error(
            'Choose a PDF file of up to 5 MB inside the allowed folder.'
          );
        const bytes = await readFile(file);
        if (
          bytes.length > 5 * 1024 * 1024 ||
          !bytes.subarray(0, 1024).includes(Buffer.from('%PDF-'))
        )
          throw new Error('Invalid PDF or file exceeds 5 MB.');
        client = new Client({
          name: 'bank-statement-local-adapter',
          version: '1.0.0',
        });
        await client.connect(
          new StreamableHTTPClientTransport(url, {
            requestInit: { headers: { Authorization: `Bearer ${apiKey}` } },
          })
        );
        return await client.callTool(
          {
            name: 'convert_bank_statement',
            arguments: {
              filename: path.basename(file),
              pdf_base64: bytes.toString('base64'),
            },
          },
          undefined,
          { timeout: 180000 }
        );
      } catch (error) {
        return {
          isError: true,
          content: [
            {
              type: 'text',
              text:
                error instanceof Error ? error.message : 'Conversion failed.',
            },
          ],
        };
      } finally {
        await client?.close();
      }
    }
  );
  return server;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const server = createAdapter({
      apiKey: process.env.BANK_STATEMENT_API_KEY,
      pdfDirectory: process.env.BANK_STATEMENT_PDF_DIR,
      endpoint: process.env.BANK_STATEMENT_MCP_URL,
    });
    await server.connect(new StdioServerTransport());
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
