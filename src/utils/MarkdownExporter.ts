/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import { LogEntry } from '../types';

/**
 * MarkdownExporter
 * A utility class designed for generating structured Markdown documentation and summaries
 * of Google AI Studio session traces, and triggering automatic browser file downloads.
 */
export class MarkdownExporter {
  /**
   * Generates a fully formatted markdown document representing all given logs.
   * 
   * @param logs The array of LogEntry objects to export.
   */
  public static generateMarkdown(logs: LogEntry[]): string {
    if (logs.length === 0) {
      return '';
    }

    // 1. Build Document Headers and summaries
    let markdownContent = `# Log Viewer for Google AI Studio JSON log - Trace Export\n`;
    markdownContent += `*Generated on: ${new Date().toLocaleString()}*\n`;
    markdownContent += `*Total turns in export:* **${logs.length}**\n\n`;

    // Compute statistics for the exported batch
    let totalLatency = 0;
    let totalTokens = 0;
    let userTurns = 0;
    let modelTurns = 0;
    let toolTurns = 0;

    for (let i = 0; i < logs.length; i++) {
      const log = logs[i];
      totalLatency += log.durationMs;
      totalTokens += log.tokensUsage?.totalTokens || 0;
      if (log.role === 'user') userTurns++;
      else if (log.role === 'model') modelTurns++;
      else if (log.role === 'tool') toolTurns++;
    }

    markdownContent += `## Batch Statistics Summary\n`;
    markdownContent += `- **Total Turns**: \`${logs.length}\`\n`;
    markdownContent += `- **User Messages**: \`${userTurns}\`\n`;
    markdownContent += `- **Model Responses**: \`${modelTurns}\`\n`;
    markdownContent += `- **Tool Executions**: \`${toolTurns}\`\n`;
    markdownContent += `- **Average Latency**: \`${(logs.length > 0 ? totalLatency / logs.length : 0).toFixed(0)}ms\`\n`;
    markdownContent += `- **Total Cumulative Tokens**: \`${totalTokens.toLocaleString()}\`\n\n`;

    markdownContent += `----\n\n`;

    // 2. Append each Log item formatted perfectly
    for (let j = 0; j < logs.length; j++) {
      const log = logs[j];
      markdownContent += `### Turn Entry: ${log.id} [Role: ${log.role.toUpperCase()}]\n`;
      markdownContent += `- **Timestamp**: \`${log.timestamp}\`\n`;
      markdownContent += `- **Action/Method**: \`${log.apiMethod}\`\n`;
      markdownContent += `- **Model/Actor**: \`${log.model}\`\n`;
      markdownContent += `- **Duration**: \`${log.durationMs}ms\`\n`;
      markdownContent += `- **Tokens**: \`${log.tokensUsage?.totalTokens || 0}\` (Prompt: ${log.tokensUsage?.promptTokens || 0}, Candidate: ${log.tokensUsage?.candidatesTokens || 0})\n\n`;

      if (log.reasoning) {
        markdownContent += `#### Thought Process / Reasoning:\n`;
        markdownContent += `${log.reasoning}\n\n`;
      }

      if (log.attachedFiles && log.attachedFiles.length > 0) {
        markdownContent += `#### Attached Files:\n`;
        log.attachedFiles.forEach(f => {
          markdownContent += `- \`${f.name}\` (${f.mimeType})\n`;
        });
        markdownContent += `\n`;
      }

      markdownContent += `#### Input Payload / Arguments:\n`;
      markdownContent += `\`\`\`\n${log.promptText || '(No text content or parameters)'}\n\`\`\`\n\n`;

      if (log.responseText !== "Message prompt sent.") {
        markdownContent += `#### Output/Result:\n`;
        markdownContent += `${log.responseText || '(No outcome content)'}\n\n`;
      }

      markdownContent += `* * *\n\n`;
    }

    markdownContent += `*Exported using Log Viewer for Google AI Studio JSON log. Copyright (c) 2026 Michał Sokołowski. Licensed under the MIT License.*\n`;

    return markdownContent;
  }

  /**
   * Generates markdown and triggers an automatic browser download of the exported file.
   * 
   * @param logs The array of LogEntry objects to export.
   */
  public static exportToMarkdownFile(logs: LogEntry[]): void {
    const markdownContent = this.generateMarkdown(logs);
    if (!markdownContent) return;

    // Initiate client-side save file download
    const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8;' });
    const blobUrl = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = blobUrl;
    downloadAnchor.download = `ai_studio_api_logs_${Date.now()}.md`;
    
    // Mount, click, and clean-up anchor element safely
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
    URL.revokeObjectURL(blobUrl);
  }
}
