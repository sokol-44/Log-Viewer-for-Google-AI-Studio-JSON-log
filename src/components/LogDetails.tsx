/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import React, { useState } from 'react';
import { Clock, Code, Copy, Check, Database, FileText, Info, Layers, Server, Terminal, Hash } from 'lucide-react';
import { LogEntry } from '../types';
import { MarkdownRenderer } from './MarkdownRenderer';
import { SyntaxHighlighter } from './SyntaxHighlighter';

/**
 * Props for the LogDetails component.
 */
interface LogDetailsProps {
  /** The currently selected log object to inspect, or null if nothing is active */
  log: LogEntry | null;
  /** Active loading indicator for loading details */
  isLoading?: boolean;
  /** Optional load error string */
  error?: string | null;
  /** Optional callback to retry loading details */
  onRetry?: () => void;
}

/**
 * LogDetails - provides detailed multi-tab analysis of a selected Google AI Studio log.
 */
export const LogDetails: React.FC<LogDetailsProps> = ({ log, isLoading = false, error = null, onRetry }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'payloads'>('overview');
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Error view with extensive diagnostics and tips (Request 2)
  if (error) {
    return (
      <div className="h-full min-h-[400px] flex flex-col justify-between p-6 rounded-none bg-rose-950/10 border border-rose-800/40 shadow-lg space-y-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-rose-400">
            <div className="p-2 bg-rose-950/40 border border-rose-800/30 rounded-none">
              <Terminal size={24} />
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider">Trace Details Load Failure</h3>
              <p className="text-[10px] text-neutral-500 font-mono">CODE: DET_LOAD_TIMEOUT_ERROR</p>
            </div>
          </div>

          <div className="p-4 bg-rose-950/20 border border-rose-900/30 font-mono text-xs text-rose-300 leading-relaxed rounded-none">
            {error}
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase text-[#66FCF1] tracking-wider">Troubleshooting Tips & Fixes:</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#1F2833]/30 border border-[#45A29E]/20 space-y-1">
                <span className="text-[#66FCF1] font-mono text-[10px] font-bold block uppercase">Option 1</span>
                <p className="text-[#C5C6C7]/70 leading-relaxed text-[11px]">
                  Refresh this webpage and re-import the untouched raw conversation dump JSON file from AI Studio.
                </p>
              </div>
              <div className="p-3 bg-[#1F2833]/30 border border-[#45A29E]/20 space-y-1">
                <span className="text-[#66FCF1] font-mono text-[10px] font-bold block uppercase">Option 2</span>
                <p className="text-[#C5C6C7]/70 leading-relaxed text-[11px]">
                  Break down your session log into smaller, individual conversation traces to avoid browser memory overhead.
                </p>
              </div>
            </div>
          </div>
        </div>

        {onRetry && (
          <div className="flex justify-end pt-4 border-t border-rose-950/30">
            <button
              onClick={onRetry}
              className="px-4 py-2 bg-rose-900/40 hover:bg-rose-900/60 text-rose-200 hover:text-white border border-rose-700/50 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer rounded-none"
            >
              Reset & Force Reload Details
            </button>
          </div>
        )}
      </div>
    );
  }

  // Loading Indicator for Details Panel
  if (isLoading) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center py-24 px-6 rounded-none bg-[#1F2833]/20 border border-[#66FCF1]/30 text-center space-y-4 shadow-lg">
        <div className="relative flex items-center justify-center h-16 w-16">
          {/* Animated pulsing outer ring */}
          <div className="absolute inset-0 rounded-full border-2 border-[#66FCF1]/20 animate-ping" />
          {/* Rotating loading spinner */}
          <div className="absolute h-12 w-12 rounded-full border-t-2 border-b-2 border-r-2 border-[#66FCF1] animate-spin" />
          <Layers size={22} className="text-[#66FCF1] animate-pulse" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-black uppercase tracking-widest text-[#66FCF1] animate-pulse">Analyzing Payload</h4>
          <p className="text-[10px] text-neutral-400 font-mono">Retrieving trace telemetry and line reference...</p>
        </div>
      </div>
    );
  }

  // If no log is active, display a descriptive centered placeholder block.
  if (!log) {
    return (
      <div className="h-full flex flex-col items-center justify-center py-24 px-6 rounded-none bg-[#1F2833]/10 border border-[#45A29E]/20 text-center space-y-4 shadow-inner">
        <div className="p-4 rounded-none bg-[#1F2833] border border-[#45A29E]/20 text-[#66FCF1] rotate-45 transform scale-90">
          <FileText size={32} className="-rotate-45" />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#66FCF1]">Select an Agent Turn</h4>
          <p className="text-xs text-[#C5C6C7]/75 leading-relaxed">
            Choose any message or tool execution from the left sidebar to analyze payloads, inspect model reasoning, review attachments, and view raw JSON traces.
          </p>
        </div>
      </div>
    );
  }

  /**
   * Generates a fully compiled Markdown summary of the entire API log.
   */
  const generateMarkdownSummary = (): string => {
    let summary = `### Google AI Studio Trace Turn Summary\n`;
    summary += `- **Turn ID**: \`${log.id}\`\n`;
    summary += `- **Trace Element**: \`#${log.elementIndex}\`\n`;
    summary += `- **Timestamp**: ${log.timestamp}\n`;
    summary += `- **Role**: \`${log.role.toUpperCase()}\`\n`;
    summary += `- **Action/Method**: \`${log.apiMethod}\`\n`;
    summary += `- **Model/Actor**: \`${log.model}\`\n`;
    summary += `- **Duration**: \`${log.durationMs}ms\`\n`;
    summary += `- **Tokens**: \`${log.tokensUsage?.totalTokens || 0}\` (Prompt: ${log.tokensUsage?.promptTokens || 0}, Response: ${log.tokensUsage?.candidatesTokens || 0})\n\n`;

    if (log.reasoning) {
      summary += `#### Thought Process / Reasoning\n${log.reasoning}\n\n`;
    }

    if (log.attachedFiles && log.attachedFiles.length > 0) {
      summary += `#### Attached Files\n`;
      log.attachedFiles.forEach((file) => {
        summary += `- **Name**: \`${file.name}\` (MIME: ${file.mimeType}, Path: \`${file.path}\`)\n`;
      });
      summary += `\n`;
    }

    summary += `#### Content Payload\n\`\`\`\n${log.promptText || '(None)'}\n\`\`\`\n\n`;
    if (log.responseText !== "Message prompt sent.") {
      summary += `#### Response / Output\n${log.responseText || '(None)'}\n`;
    }
    return summary;
  };

  /**
   * Copies the compiled Markdown summary of the log to clipboard.
   */
  const handleCopySummary = async () => {
    try {
      const summary = generateMarkdownSummary();
      await navigator.clipboard.writeText(summary);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch (err) {
      console.error('Failed to copy markdown log summary:', err);
    }
  };

  /**
   * Helper to return badge color depending on conversation roles.
   */
  const getRoleBadgeClass = (role: 'user' | 'model' | 'tool') => {
    switch (role) {
      case 'user':
        return 'bg-[#0B0C10] text-amber-400 border-amber-800/30';
      case 'model':
        return 'bg-[#0B0C10] text-indigo-300 border-indigo-800/30';
      case 'tool':
        return 'bg-[#0B0C10] text-emerald-300 border-emerald-800/30';
      default:
        return 'bg-[#0B0C10] text-[#66FCF1] border-[#66FCF1]/30';
    }
  };

  // Calculate token percentages for the graphical breakdown bar
  const promptTokens = log.tokensUsage?.promptTokens || 0;
  const responseTokens = log.tokensUsage?.candidatesTokens || 0;
  const totalTokens = log.tokensUsage?.totalTokens || 0;
  const promptPercent = totalTokens > 0 ? (promptTokens / totalTokens) * 100 : 0;
  const responsePercent = totalTokens > 0 ? (responseTokens / totalTokens) * 100 : 0;

  return (
    <div className="rounded-none border border-[#45A29E]/30 bg-[#1F2833] overflow-hidden flex flex-col h-full text-left shadow-lg">
      {/* Detail Panel Titlebar */}
      <div className="p-4 border-b border-[#45A29E]/30 bg-[#0B0C10] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#66FCF1] font-mono tracking-tight uppercase">
              {log.id}
            </h3>
            <span className={`px-2 py-0.5 text-[9px] font-bold tracking-widest border rounded-none uppercase ${getRoleBadgeClass(log.role)}`}>
              {log.role}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-neutral-500 font-mono">
            <span>{log.timestamp}</span>
            <span className="text-[#45A29E]">|</span>
            <span className="text-[#66FCF1] font-bold">Element #{log.elementIndex} in Trace</span>
          </div>
        </div>

        {/* Copy log summary button */}
        <button
          onClick={handleCopySummary}
          id="copy-summary-markdown-btn"
          className="px-4 py-1.5 bg-[#45A29E] hover:bg-[#66FCF1] text-[#0B0C10] font-bold text-xs uppercase transition-colors rounded-none border-none cursor-pointer flex items-center gap-1.5"
          title="Export this log summary as fully formatted Markdown file"
        >
          {copiedSummary ? (
            <>
              <Check size={12} />
              <span>COPIED SUMMARY</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>COPY MD SUMMARY</span>
            </>
          )}
        </button>
      </div>

      {/* Tabs navigation list */}
      <div className="flex border-b border-[#45A29E]/20 bg-[#0B0C10] px-2">
        <button
          onClick={() => setActiveTab('overview')}
          id="tab-overview-btn"
          className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer rounded-none ${
            activeTab === 'overview'
              ? 'border-[#66FCF1] text-[#66FCF1] bg-[#1F2833]'
              : 'border-transparent text-neutral-500 hover:text-neutral-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Info size={12} />
            Overview
          </div>
        </button>
        <button
          onClick={() => setActiveTab('payloads')}
          id="tab-payloads-btn"
          className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all cursor-pointer rounded-none ${
            activeTab === 'payloads'
              ? 'border-[#66FCF1] text-[#66FCF1] bg-[#1F2833]'
              : 'border-transparent text-neutral-500 hover:text-neutral-300'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <Code size={12} />
            Raw Trace JSON
          </div>
        </button>
      </div>

      {/* Main tab content container */}
      <div className="p-4 flex-1 overflow-y-auto max-h-[580px] scrollbar-thin scrollbar-thumb-[#45A29E]">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Metadata Summary Blocks - Four Grid columns with element number & latency */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {/* Box 1: API Method */}
              <div className="p-3 bg-[#0B0C10] border border-[#45A29E]/15 space-y-1 rounded-none col-span-2 sm:col-span-3">
                <span className="text-[9px] font-bold text-[#45A29E] uppercase tracking-wider block">Action / Method</span>
                <span className="font-mono text-xs text-[#C5C6C7] block truncate font-bold" title={log.apiMethod}>
                  {log.apiMethod}
                </span>
              </div>
              
              {/* Box 2: Element Number */}
              <div className="p-3 bg-[#0B0C10] border border-[#45A29E]/15 space-y-1 rounded-none col-span-1">
                <span className="text-[9px] font-bold text-amber-500 uppercase tracking-wider block flex items-center gap-1">
                  <Hash size={10} /> Element #
                </span>
                <span className="font-mono text-xs text-amber-400 block font-bold">
                  {log.elementIndex}
                </span>
              </div>

              {/* Box 4: Latency */}
              <div className="p-3 bg-[#0B0C10] border border-[#45A29E]/15 space-y-1 rounded-none col-span-1">
                <span className="text-[9px] font-bold text-[#45A29E] uppercase tracking-wider block">Latency</span>
                <span className="text-xs text-[#66FCF1] flex items-center gap-1 font-mono font-bold">
                  <Clock size={11} className="text-[#45A29E]" />
                  {log.durationMs} ms
                </span>
              </div>
            </div>

            {/* Graphic Token Breakdown Bar */}
            {totalTokens > 0 && (
              <div className="p-4 bg-[#0B0C10] border border-[#45A29E]/10 space-y-3 rounded-none">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#45A29E]">
                  <span className="flex items-center gap-1">
                    <Database size={12} />
                    Token breakdown
                  </span>
                  <span className="font-mono text-[#66FCF1] font-bold">{totalTokens.toLocaleString()} TOTAL</span>
                </div>
                
                {/* Visual bar container */}
                <div className="w-full h-3 rounded-none bg-[#1F2833] overflow-hidden flex border border-[#45A29E]/20">
                  <div
                    style={{ width: `${promptPercent}%` }}
                    className="bg-[#45A29E] hover:bg-[#66FCF1] transition-colors"
                    title={`Prompt Tokens: ${promptTokens} (${promptPercent.toFixed(1)}%)`}
                  />
                  <div
                    style={{ width: `${responsePercent}%` }}
                    className="bg-[#66FCF1] hover:bg-cyan-300 transition-colors"
                    title={`Candidates Tokens: ${responseTokens} (${responsePercent.toFixed(1)}%)`}
                  />
                </div>

                {/* Subtitle key/legend */}
                <div className="flex items-center gap-4 text-[9px] font-mono font-bold uppercase tracking-wide">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-none bg-[#45A29E]" />
                    <span className="text-[#C5C6C7]">Prompt:</span>
                    <span className="text-[#66FCF1]">{promptTokens.toLocaleString()} ({promptPercent.toFixed(0)}%)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-none bg-[#66FCF1]" />
                    <span className="text-[#C5C6C7]">Response:</span>
                    <span className="text-[#66FCF1]">{responseTokens.toLocaleString()} ({responsePercent.toFixed(0)}%)</span>
                  </div>
                </div>
              </div>
            )}

            {/* Split Section: PROMPT & RESPONSE payloads */}
            <div className="space-y-4">
              {/* Reasoning / Thinking block if present */}
              {log.reasoning && (
                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#66FCF1] flex items-center gap-1.5">
                    <Layers size={12} className="text-[#66FCF1]" />
                    Thought Process / Reasoning
                  </h4>
                  <div className="p-4 rounded-none bg-[#0B0C10]/80 border-l-2 border-[#66FCF1] border-y border-r border-[#45A29E]/25 text-xs text-[#C5C6C7]/90 leading-relaxed font-sans max-h-[220px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#45A29E]">
                    <MarkdownRenderer text={log.reasoning} />
                  </div>
                </div>
              )}

              {/* Attached files if present */}
              {log.attachedFiles && log.attachedFiles.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                    <FileText size={12} className="text-amber-400" />
                    Attached Files ({log.attachedFiles.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {log.attachedFiles.map((file, idx) => (
                      <div key={idx} className="p-2.5 bg-[#0B0C10] border border-[#45A29E]/20 flex flex-col justify-between rounded-none">
                        <span className="font-mono font-bold text-xs text-[#66FCF1] truncate block">{file.name}</span>
                        <div className="flex items-center justify-between mt-1 text-[10px] text-neutral-500 font-mono">
                          <span>{file.mimeType}</span>
                          {file.path && <span className="text-[#45A29E] select-all truncate max-w-[120px]">{file.path}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Prompt Block (only shown if it is not model placeholder content generation string) */}
              {log.promptText && log.promptText !== 'Model Content Generation Request' && (
                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#45A29E] flex items-center gap-1.5">
                    <Terminal size={12} className="text-[#45A29E]" />
                    Content Payload / Input Parameters
                  </h4>
                  <div className="p-3.5 rounded-none bg-[#0B0C10] border border-[#45A29E]/15 font-mono text-xs text-[#C5C6C7] whitespace-pre-wrap leading-relaxed max-h-[200px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#45A29E]">
                    {log.promptText}
                  </div>
                </div>
              )}

              {/* Response Block */}
              <div className="space-y-1.5">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#45A29E] flex items-center gap-1.5">
                  <Server size={12} className="text-[#45A29E]" />
                  Output Outcome
                </h4>
                <div className="p-4 rounded-none border bg-[#0B0C10] border-[#45A29E]/15">
                  <MarkdownRenderer text={log.responseText} />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'payloads' && (
          <div className="space-y-1.5 h-full">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#45A29E] mb-2">
              Raw Turn Trace JSON
            </h4>
            <SyntaxHighlighter data={log.rawTurnData || { message: 'No raw trace data recorded for this turn' }} />
          </div>
        )}
      </div>
    </div>
  );
};
