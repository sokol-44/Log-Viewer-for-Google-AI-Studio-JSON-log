/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import * as fs from 'fs';
import * as path from 'path';
import { TraceParser } from './utils/TraceParser';
import { MarkdownExporter } from './utils/MarkdownExporter';
import { LogEntry } from './types';

function printHelp() {
  console.log(`
Log Viewer for Google AI Studio JSON log - Command Line Interface (CLI)
========================================================================
Convert Google AI Studio and Gemini API raw trace JSONs directly to clean,
structured Markdown documents in your terminal.

Usage:
  npx tsx src/cli.ts [options] [source_file] [output_file]

Arguments:
  source_file    Path to raw JSON log file. If omitted, "-" or not provided,
                 the tool reads from standard input (stdin) / input pipe.
  output_file    Path where converted Markdown will be saved. If omitted,
                 "-" or not provided, writes to standard output (stdout).

Options:
  -s, --search <query>    Filter log entries matching a search query (case-insensitive).
                          Matches prompt texts, responses, models, or methods.
  -r, --roles <roles>     Filter entries by roles. Comma-separated list.
                          Allowed values: user, model, tool (e.g., --roles "user,model").
  -h, --help              Display this help message.

Examples:
  # Convert local log file to markdown file
  npx tsx src/cli.ts raw_log.json exported_report.md

  # Pipe raw log content through convert CLI directly into a markdown file
  cat raw_log.json | npx tsx src/cli.ts > report.md

  # Filter user and model messages containing "TypeScript" and save output
  npx tsx src/cli.ts -s "TypeScript" -r "user,model" input.json output.md
  `);
}

async function run() {
  const args = process.argv.slice(2);
  
  if (args.includes('-h') || args.includes('--help')) {
    printHelp();
    process.exit(0);
  }

  // Parse options
  let searchQuery: string | undefined;
  let filterRoles: string[] | undefined;
  let sourcePath: string | undefined;
  let outputPath: string | undefined;

  let i = 0;
  while (i < args.length) {
    const arg = args[i];
    if (arg === '-s' || arg === '--search') {
      searchQuery = args[i + 1];
      i += 2;
    } else if (arg === '-r' || arg === '--roles') {
      const rolesStr = args[i + 1];
      if (rolesStr) {
        filterRoles = rolesStr.split(',').map(r => r.trim().toLowerCase());
      }
      i += 2;
    } else {
      if (!sourcePath) {
        sourcePath = arg;
      } else if (!outputPath) {
        outputPath = arg;
      }
      i++;
    }
  }

  // Determine if reading from stdin
  const useStdin = !sourcePath || sourcePath === '-';
  const useStdout = !outputPath || outputPath === '-';

  try {
    let rawJsonText = '';

    if (useStdin) {
      // Read from stdin (input pipe)
      rawJsonText = await readFromStdin();
    } else {
      // Read from file
      const resolvedSource = path.resolve(sourcePath!);
      if (!fs.existsSync(resolvedSource)) {
        console.error(`Error: Source file does not exist at path: ${resolvedSource}`);
        process.exit(1);
      }
      rawJsonText = fs.readFileSync(resolvedSource, 'utf8');
    }

    if (!rawJsonText.trim()) {
      console.error('Error: Empty JSON payload received.');
      process.exit(1);
    }

    // Parse conversation trace logs
    let parsedLogs: LogEntry[] = [];
    try {
      parsedLogs = TraceParser.processRawJsonText(rawJsonText);
    } catch (parseErr: any) {
      console.error(`Error parsing JSON: ${parseErr.message}`);
      process.exit(1);
    }

    if (parsedLogs.length === 0) {
      console.error('Warning: No log entries parsed. Ensure the JSON format is a Google AI Studio session trace.');
    }

    // Apply filters
    let filteredLogs = parsedLogs;

    // Search query filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filteredLogs = filteredLogs.filter(log => {
        const matchPrompt = (log.promptText || '').toLowerCase().includes(query);
        const matchResponse = (log.responseText || '').toLowerCase().includes(query);
        const matchReasoning = (log.reasoning || '').toLowerCase().includes(query);
        const matchMethod = (log.apiMethod || '').toLowerCase().includes(query);
        const matchModel = (log.model || '').toLowerCase().includes(query);
        return matchPrompt || matchResponse || matchReasoning || matchMethod || matchModel;
      });
    }

    // Roles filter
    if (filterRoles && filterRoles.length > 0) {
      filteredLogs = filteredLogs.filter(log => filterRoles!.includes(log.role));
    }

    // Convert logs to beautiful Markdown
    const markdownContent = MarkdownExporter.generateMarkdown(filteredLogs);

    if (useStdout) {
      // Print to stdout
      process.stdout.write(markdownContent);
    } else {
      // Write to file
      const resolvedOutput = path.resolve(outputPath!);
      const parentDir = path.dirname(resolvedOutput);
      if (!fs.existsSync(parentDir)) {
        fs.mkdirSync(parentDir, { recursive: true });
      }
      fs.writeFileSync(resolvedOutput, markdownContent, 'utf8');
      console.error(`Success: Successfully converted and saved ${filteredLogs.length} turns to ${outputPath}`);
    }
  } catch (err: any) {
    console.error(`Unexpected Error: ${err.message}`);
    process.exit(1);
  }
}

function readFromStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    let inputData = '';
    process.stdin.setEncoding('utf8');
    
    process.stdin.on('data', (chunk) => {
      inputData += chunk;
    });

    process.stdin.on('end', () => {
      resolve(inputData);
    });

    process.stdin.on('error', (err) => {
      reject(err);
    });

    // Handle timeout in case of hanging stdin if run interactively by mistake
    setTimeout(() => {
      if (inputData === '' && process.stdin.isTTY) {
        reject(new Error('Reading from stdin timed out. Please provide source file or pipe input correctly.'));
      }
    }, 3000);
  });
}

run();
