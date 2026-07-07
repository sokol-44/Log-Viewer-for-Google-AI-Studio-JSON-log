/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import React, { useState, useMemo } from 'react';
import { AlertCircle, ChevronRight, Clock, Cpu, HelpCircle, Layers, Terminal, ArrowUpDown, Tag, User, Bot } from 'lucide-react';
import { LogEntry } from '../types';

/**
 * Props for the LogList component.
 */
interface LogListProps {
  /** The logs to display after applying search, dates, and role filters */
  logs: LogEntry[];
  /** The currently selected log's ID */
  selectedLogId: string | null;
  /** Callback triggered when the user clicks/selects a log card */
  onSelectLog: (log: LogEntry) => void;
}

/**
 * LogList - renders a scrollable list of filtered Google AI Studio API logs with sorting and detailed attributes.
 */
export const LogList: React.FC<LogListProps> = ({ logs, selectedLogId, onSelectLog }) => {
  // Sort order: 'asc' for chronological (oldest first), 'desc' for reverse chronological (newest first)
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('asc');

  /**
   * Helper function to format the ISO timestamp to a full, readable date and time.
   */
  const formatFullDateTime = (isoStr: string): string => {
    try {
      const date = new Date(isoStr);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    } catch (e) {
      return isoStr;
    }
  };

  /**
   * Helper function to determine badge styling for conversation roles.
   */
  const getRoleBadgeStyles = (role: 'user' | 'model' | 'tool') => {
    switch (role) {
      case 'user':
        return 'bg-amber-950/60 text-amber-400 border-amber-800/60';
      case 'model':
        return 'bg-indigo-950/60 text-indigo-300 border-indigo-800/60';
      case 'tool':
        return 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60';
      default:
        return 'bg-[#0B0C10] text-[#C5C6C7] border-neutral-800';
    }
  };

  /**
   * Helper function to retrieve a visual icon corresponding to the API method.
   */
  const getMethodIcon = (apiMethod: string) => {
    if (apiMethod.startsWith('tool.')) {
      return <Cpu size={12} className="text-[#66FCF1]" />;
    }
    switch (apiMethod) {
      case 'user.message':
        return <User size={12} className="text-amber-400" />;
      case 'models.generateContent':
      case 'models.streamGenerateContent':
        return <Bot size={12} className="text-indigo-300" />;
      case 'models.countTokens':
        return <Layers size={12} className="text-[#45A29E]" />;
      default:
        return <HelpCircle size={12} className="text-neutral-500" />;
    }
  };

  // Sort the logs array according to user selection
  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });
  }, [logs, sortOrder]);

  // If no logs are returned, display a highly polished empty state block.
  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 rounded-none bg-[#1F2833] border border-[#45A29E]/30 text-center space-y-4">
        <div className="p-3 rounded-none bg-[#0B0C10] text-[#45A29E]">
          <AlertCircle size={32} />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-bold uppercase tracking-wider text-[#66FCF1]">No matching logs found</h4>
          <p className="text-xs text-[#C5C6C7]/75 max-w-sm">
            Try adjusting your search query, multiple-choice filters, latency duration, or the timestamps in your filters.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Feed Control Bar */}
      <div className="p-2.5 bg-[#0B0C10] border border-[#45A29E]/20 flex items-center justify-between text-xs rounded-none">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#66FCF1]" />
          <span className="text-neutral-400 font-sans font-medium">
            Showing <strong className="text-[#66FCF1] font-mono">{logs.length}</strong> turns
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-bold">Sort:</span>
          <button
            onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
            id="toggle-sort-order-btn"
            className="px-2.5 py-1 bg-[#1F2833] hover:bg-[#45A29E]/30 text-[#66FCF1] border border-[#45A29E]/30 text-[10px] font-bold uppercase tracking-wide flex items-center gap-1 cursor-pointer rounded-none transition-colors"
            title={sortOrder === 'desc' ? 'Sorted newest to oldest. Click to reverse.' : 'Sorted oldest to newest. Click to reverse.'}
          >
            <ArrowUpDown size={11} />
            {sortOrder === 'desc' ? 'Reverse Order' : 'Chronologically'}
          </button>
        </div>
      </div>

      {/* Logs Card List */}
      <div className="space-y-3 max-h-[700px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-[#45A29E] scrollbar-track-transparent">
        {sortedLogs.map((log) => {
          const isSelected = log.id === selectedLogId;
          const apiShortName = log.apiMethod.startsWith('models.') 
            ? log.apiMethod.substring(7) 
            : log.apiMethod.startsWith('tool.')
            ? log.apiMethod.substring(5)
            : log.apiMethod;

          // Check if we should omit showing prompt preview (i.e. model placeholder request prompt)
          const shouldHidePromptPreview = 
            log.promptText === 'Model Content Generation Request' || 
            !log.promptText;

          return (
            <div
              key={log.id}
              id={`log-card-${log.id}`}
              onClick={() => onSelectLog(log)}
              className={`group p-4 rounded-none border transition-all duration-200 cursor-pointer text-left select-none relative overflow-hidden ${
                isSelected
                  ? 'bg-[#1F2833] border-[#66FCF1] shadow-xl ring-1 ring-[#66FCF1]/40'
                  : 'bg-[#1F2833]/30 border-[#45A29E]/15 hover:bg-[#1F2833]/60 hover:border-[#45A29E]/40 hover:shadow-md'
              }`}
            >
              {/* Thicker Selection indicator left bar */}
              {isSelected && (
                <div className="absolute top-0 bottom-0 left-0 w-2.5 bg-[#66FCF1]" />
              )}

              {/* Selection status badge inside selected card */}
              {isSelected && (
                <div className="absolute top-0 right-0 bg-[#66FCF1] text-[#0B0C10] text-[8px] font-black uppercase px-2 py-0.5 tracking-widest font-mono">
                  ACTIVE INSPECTION
                </div>
              )}

              {/* Header block: Name & Full Time */}
              <div className="flex items-center justify-between gap-2 mb-3 border-b border-[#45A29E]/10 pb-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {getMethodIcon(log.apiMethod)}
                  <span className="font-mono text-[11px] font-bold text-[#66FCF1] truncate uppercase" title={log.apiMethod}>
                    {apiShortName}
                  </span>
                </div>
                
                <span className="text-[10px] text-neutral-400 font-mono font-bold shrink-0">
                  {formatFullDateTime(log.timestamp)}
                </span>
              </div>

              {/* Labeled Structural Fields requested in b) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3 bg-[#0B0C10]/40 p-2.5 border border-[#45A29E]/10 font-sans text-[11px] leading-tight">
                <div className="space-y-0.5">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-[#45A29E] block">API Method / Tool</span>
                  <span className="font-mono font-semibold text-[#C5C6C7] truncate block" title={log.apiMethod}>
                    {log.apiMethod}
                  </span>
                </div>
                
                <div className="space-y-0.5">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-[#45A29E] block">Model / Actor</span>
                  <span className="font-mono font-semibold text-[#66FCF1] truncate block" title={log.model}>
                    {log.model}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <span className="text-[8px] font-bold uppercase tracking-wider text-[#45A29E] block">Conversation Role</span>
                  <span className={`px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase inline-block border rounded-none text-center ${getRoleBadgeStyles(log.role)}`}>
                    {log.role}
                  </span>
                </div>
              </div>

              {/* Inner details / Metrics row */}
              <div className="flex flex-wrap items-center gap-2 mb-3 text-[10px] text-neutral-400 font-mono">
                <span className="flex items-center gap-1 font-mono font-semibold">
                  <Clock size={10} className="text-[#45A29E]" />
                  {log.durationMs}ms latency
                </span>
                {log.tokensUsage && log.tokensUsage.totalTokens > 0 && (
                  <span className="text-[#45A29E] font-bold font-mono">
                    • {log.tokensUsage.totalTokens} cumulative tokens
                  </span>
                )}
              </div>

              {/* Prompt snippet preview (hidden if matches Model content generate request) */}
              {!shouldHidePromptPreview && (
                <div className="text-xs text-[#C5C6C7]/80 group-hover:text-neutral-200 line-clamp-2 leading-relaxed bg-[#0B0C10]/60 p-2.5 rounded-none border border-[#45A29E]/10 font-mono text-[11px]">
                  {log.promptText}
                </div>
              )}

              {/* Desktop pointer indicator */}
              <div className="absolute right-2.5 bottom-3.5 opacity-0 group-hover:opacity-100 transform translate-x-1 group-hover:translate-x-0 transition-all duration-200 text-[#66FCF1] hidden md:block">
                <ChevronRight size={14} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
