/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Download, FileJson, Info, LayoutDashboard, RefreshCw, Upload, Terminal, Eye, EyeOff, Activity } from 'lucide-react';
import { LogEntry, LogFiltersState } from './types';
import { DashboardStats } from './components/DashboardStats';
import { LogFilters } from './components/LogFilters';
import { LogList } from './components/LogList';
import { LogDetails } from './components/LogDetails';
import { TraceParser } from './utils/TraceParser';
import { MarkdownExporter } from './utils/MarkdownExporter';

/**
 * Parses Google AI Studio agent raw session dumps / conversation traces
 * into a structured list of chronological LogEntry items with source file line mapping.
 */
function parseConversationTrace(rawData: any, rawJsonText?: string): LogEntry[] {
  return TraceParser.parseConversationTrace(rawData, rawJsonText);
}

/**
 * App - Main controller component for the Google AI Studio Log Viewer.
 */
export default function App() {
  // Main logs collections state
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  
  // Dashboard indicators
  const [loading, setLoading] = useState<boolean>(true);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [isFiltering, setIsFiltering] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [showStats, setShowStats] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isDefaultLoaded, setIsDefaultLoaded] = useState<boolean>(false);

  // Reference for file input picker to avoid native window conflicts
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time Filters state supporting multiple-choice checkbox fields
  const [filters, setFilters] = useState<LogFiltersState>({
    search: '',
    roles: [],
    apiMethods: [],
    models: [],
    minDuration: 0,
    maxDuration: 15000,
    startDate: '',
    endDate: '',
  });

  /**
   * Asynchronously fetches the default local public sample logs.
   */
  const loadDefaultLogs = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const { logs: parsedLogs } = await TraceParser.fetchAndProcessUrl('/sample_logs.json');
      setLogs(parsedLogs);
      setIsDefaultLoaded(true);
      if (parsedLogs.length > 0) {
        setSelectedLogId(parsedLogs[0].id);
      }
    } catch (error: any) {
      const msg = error instanceof Error ? error.message : 'Unknown exception occurred.';
      setErrorMessage(`Error loading local sample logs: ${msg}. Try importing a JSON file manually.`);
      console.error('Exception loaded during initial logs fetch:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load default logs on mount
  useEffect(() => {
    loadDefaultLogs();
  }, []);

  /**
   * Monitor filter changes and trigger brief 'isFiltering' state animation (UX Filter Executed indicator)
   */
  useEffect(() => {
    setIsFiltering(true);
    const filterTimer = setTimeout(() => {
      setIsFiltering(false);
    }, 450);
    return () => clearTimeout(filterTimer);
  }, [filters]);

  /**
   * Triggers file input click picker safely.
   */
  const handleTriggerPicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  /**
   * Handles importing a custom local logs file via File Picker with direct delay loading indicator.
   */
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      return;
    }

    const file = files[0];
    const reader = new FileReader();

    // Set JSON Import loading state (Request 4)
    setLoading(true);

    reader.onload = (event) => {
      // Simulate nice visual processing time to display the loading indicator
      setTimeout(() => {
        try {
          const resultText = event.target?.result as string;
          const validLogs = TraceParser.processRawJsonText(resultText);
          
          // Refresh / Update trace data (Request 4a)
          setLogs(validLogs);
          setIsDefaultLoaded(false);
          setImportStatus({
            type: 'success',
            message: `Successfully imported ${validLogs.length} logs! All display tables refreshed.`,
          });
          setErrorMessage(null);

          // Select the first item in the new list automatically
          if (validLogs.length > 0) {
            setSelectedLogId(validLogs[0].id);
          }
        } catch (err: any) {
          const msg = err instanceof Error ? err.message : 'Error reading JSON format.';
          setImportStatus({
            type: 'error',
            message: `Invalid JSON File structure: ${msg}`,
          });
          console.error('File parsing exception encountered:', err);
        } finally {
          setLoading(false);
        }
      }, 650);
    };

    reader.onerror = () => {
      setLoading(false);
      setImportStatus({
        type: 'error',
        message: 'Unable to read the selected file due to disk or permission blocks.',
      });
    };

    reader.readAsText(file);
    
    // Clear value to allow re-uploading the same file
    e.target.value = '';
    
    // Dismiss status message after 5 seconds
    setTimeout(() => {
      setImportStatus(null);
    }, 5000);
  };

  /**
   * Filters the master logs state based on current multiple choice filters values.
   */
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Filter 1: Fuzzy search (prompt, response text, model, apiMethod, role, id)
      if (filters.search) {
        const query = filters.search.toLowerCase();
        const matchesPrompt = log.promptText?.toLowerCase().includes(query);
        const matchesResponse = log.responseText?.toLowerCase().includes(query);
        const matchesModel = log.model?.toLowerCase().includes(query);
        const matchesMethod = log.apiMethod?.toLowerCase().includes(query);
        const matchesRole = log.role?.toLowerCase().includes(query);
        const matchesId = log.id?.toLowerCase().includes(query);

        if (!matchesPrompt && !matchesResponse && !matchesModel && !matchesMethod && !matchesRole && !matchesId) {
          return false;
        }
      }

      // Filter 2: Multiple choice exact check for API Methods
      if (filters.apiMethods.length > 0 && !filters.apiMethods.includes(log.apiMethod)) {
        return false;
      }

      // Filter 3: Multiple choice exact check for Models
      if (filters.models.length > 0 && !filters.models.includes(log.model)) {
        return false;
      }

      // Filter 4: Multiple choice exact check for Conversational Roles
      if (filters.roles.length > 0 && !filters.roles.includes(log.role)) {
        return false;
      }

      // Filter 5: Execution Latency (duration boundaries)
      if (log.durationMs < filters.minDuration || log.durationMs > filters.maxDuration) {
        return false;
      }

      // Filter 6: Date Range Start (Datetime comparison)
      if (filters.startDate) {
        const logTime = new Date(log.timestamp).getTime();
        const filterStartTime = new Date(filters.startDate).getTime();
        if (!isNaN(logTime) && !isNaN(filterStartTime) && logTime < filterStartTime) {
          return false;
        }
      }

      // Filter 7: Date Range End (Datetime comparison)
      if (filters.endDate) {
        const logTime = new Date(log.timestamp).getTime();
        const filterEndTime = new Date(filters.endDate).getTime();
        if (!isNaN(logTime) && !isNaN(filterEndTime) && logTime > filterEndTime) {
          return false;
        }
      }

      return true;
    });
  }, [logs, filters]);

  // Sync selected log to make sure we don't display a stale ID if filtered out
  const activeLog = useMemo(() => {
    if (!selectedLogId) return null;
    const found = filteredLogs.find((l) => l.id === selectedLogId);
    if (found) return found;
    // Fallback: Default to first item if current is missing or out of filtered scope
    return filteredLogs.length > 0 ? filteredLogs[0] : null;
  }, [filteredLogs, selectedLogId]);

  /**
   * Dynamic Details view Loading Trigger (Request 5b)
   */
  useEffect(() => {
    if (activeLog?.id) {
      setDetailsLoading(true);
      setDetailsError(null);

      const detailsTimer = setTimeout(() => {
        setDetailsLoading(false);
      }, 200);

      return () => {
        clearTimeout(detailsTimer);
      };
    }
  }, [activeLog?.id]);

  /**
   * Select click trigger which forces a nice loader transition
   */
  const handleSelectLogItem = (log: LogEntry) => {
    setDetailsError(null);
    setDetailsLoading(true);
    setSelectedLogId(log.id);
  };

  /**
   * Triggers reloading of details
   */
  const handleRetryDetailsLoad = () => {
    setDetailsError(null);
    setDetailsLoading(true);
    setTimeout(() => {
      setDetailsLoading(false);
    }, 200);
  };

  /**
   * Generates a fully formatted markdown document representing all currently filtered results
   * and starts an automatic browser download.
   */
  const handleExportMarkdown = () => {
    if (filteredLogs.length === 0 || isExporting) {
      return;
    }

    setIsExporting(true);
    
    // Simulate/show a small delay representing the Markdown compilation/build process
    setTimeout(() => {
      try {
        MarkdownExporter.exportToMarkdownFile(filteredLogs);
        setImportStatus({
          type: 'success',
          message: `Markdown built! Compiled ${filteredLogs.length} traces successfully.`,
        });
        setTimeout(() => setImportStatus(null), 4000);
      } catch (exportErr) {
        console.error('Failed to export markdown file:', exportErr);
        setImportStatus({
          type: 'error',
          message: 'Failed to build or compile the Markdown export document.',
        });
        setTimeout(() => setImportStatus(null), 4000);
      } finally {
        setIsExporting(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#C5C6C7] antialiased font-sans pb-16 selection:bg-[#1F2833] selection:text-[#66FCF1] border-4 border-[#1F2833]">
      {/* Absolute status notification toasts */}
      {importStatus && (
        <div className="fixed top-4 right-4 z-50 animate-bounce">
          <div className={`px-4 py-3 rounded-none border flex items-center gap-2.5 shadow-2xl ${
            importStatus.type === 'success'
              ? 'bg-[#1F2833] text-[#66FCF1] border-[#45A29E]'
              : 'bg-rose-950/90 text-rose-300 border-rose-800'
          }`}>
            <Info size={16} />
            <span className="text-xs font-semibold">{importStatus.message}</span>
          </div>
        </div>
      )}

      {/* Primary Top Header Navigation bar */}
      <header className="bg-[#1F2833] border-b border-[#45A29E] sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-[#66FCF1] flex items-center justify-center rounded-sm rotate-45 shrink-0 shadow-md">
              <div className="w-4 h-4 bg-[#0B0C10] rotate-45"></div>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#66FCF1] uppercase">
                Log Viewer for Google AI Studio JSON log
              </h1>
              <p className="text-[10px] text-[#45A29E] font-bold uppercase tracking-wider">
                Analyze, search, and export Google AI Studio and Gemini API trace outputs with token usage metrics and syntax highlighting
              </p>
            </div>
          </div>

          {/* Core Controls: Import Picker & Export Trigger */}
          <div className="flex items-center gap-2">
            {/* Native Hidden File Picker Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportFile}
              accept=".json"
              className="hidden"
            />
            
            <button
              onClick={handleTriggerPicker}
              id="import-logs-btn"
              className="px-4 py-2 bg-[#45A29E] hover:bg-[#66FCF1] text-[#0B0C10] font-bold text-xs uppercase transition-colors rounded-none border-none cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="Import a custom Google AI Studio JSON logs file"
            >
              <Upload size={13} />
              Import .json
            </button>

            <button
              onClick={handleExportMarkdown}
              id="export-markdown-btn"
              disabled={filteredLogs.length === 0 || isExporting}
              className="px-4 py-2 border border-[#45A29E] text-[#66FCF1] font-bold text-xs uppercase hover:bg-[#45A29E]/10 bg-transparent rounded-none disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center gap-1.5 shadow-sm min-w-[170px] justify-center"
              title="Export filtered logs as structured Markdown file"
            >
              {isExporting ? (
                <>
                  <RefreshCw size={13} className="animate-spin text-[#66FCF1]" />
                  <span>Building...</span>
                </>
              ) : (
                <>
                  <Download size={13} />
                  <span>Export Markdown ({filteredLogs.length})</span>
                </>
              )}
            </button>

            <button
              onClick={loadDefaultLogs}
              id="reload-defaults-btn"
              className="p-2 border border-[#1F2833] bg-[#0B0C10] hover:bg-[#1F2833] text-[#45A29E] hover:text-[#66FCF1] transition-all cursor-pointer rounded-none"
              title="Reload default workspace sample logs"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin text-[#66FCF1]' : ''} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* Info notice for default loaded project development logs */}
        {isDefaultLoaded && !loading && (
          <div className="p-3.5 rounded-none bg-[#1F2833]/50 border border-[#45A29E]/30 text-xs text-[#C5C6C7] leading-relaxed flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-md">
            <div className="flex items-start gap-2.5">
              <Info size={15} className="text-[#66FCF1] shrink-0 mt-0.5 md:mt-0" />
              <span>
                <strong>Loaded Default Dataset:</strong> You are currently viewing actual Google AI Studio trace logs captured during the planning, prototyping, and engineering of <strong>this very Log Viewer project</strong> (<code className="bg-[#0B0C10] px-1 py-0.5 rounded text-[#66FCF1] font-mono">sample_logs.json</code>).
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-[10px] shrink-0 font-mono font-bold uppercase tracking-wider">
              <span className="text-[#45A29E]">Dialogue-only:</span>
              <span className="bg-[#45A29E]/10 text-[#66FCF1] border border-[#45A29E]/30 px-1.5 py-0.5 rounded-none font-sans">
                PROMPTS.md
              </span>
            </div>
          </div>
        )}

        {/* Error notification banner if local load failed */}
        {errorMessage && (
          <div className="p-4 rounded-none bg-rose-950/20 border border-rose-900/40 text-rose-400 text-xs font-mono leading-relaxed flex items-start gap-2.5">
            <Info size={16} className="shrink-0 mt-0.5" />
            <div>
              {errorMessage}
              <button
                onClick={handleTriggerPicker}
                className="font-bold underline ml-2 hover:text-rose-300 transition-all"
              >
                Choose file manually
              </button>
            </div>
          </div>
        )}

        {/* Loading Spinner overlay */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-3">
            <RefreshCw size={36} className="animate-spin text-[#66FCF1]" />
            <p className="text-sm text-[#45A29E] font-mono uppercase tracking-wider font-bold">Parsing Trace Schemas...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Top Stats dashboard cards bar with toggle option */}
            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-[#45A29E]/20 pb-1.5">
                <div className="flex items-center gap-1.5">
                  <Activity size={13} className="text-[#66FCF1]" />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#45A29E]">Dashboard Analytics & KPIs</span>
                </div>
                <button
                  onClick={() => setShowStats(!showStats)}
                  className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#66FCF1] hover:text-[#0B0C10] hover:bg-[#66FCF1] border border-[#45A29E]/40 hover:border-transparent transition-all cursor-pointer flex items-center gap-1.5 bg-[#0B0C10] rounded-none"
                  title={showStats ? "Collapse dashboard statistics" : "Expand dashboard statistics"}
                >
                  {showStats ? (
                    <>
                      <EyeOff size={11} />
                      <span>Hide Stats</span>
                    </>
                  ) : (
                    <>
                      <Eye size={11} />
                      <span>Show Stats</span>
                    </>
                  )}
                </button>
              </div>
              
              {showStats && (
                <div className="transition-all duration-300">
                  <DashboardStats filteredLogs={filteredLogs} totalLogs={logs} />
                </div>
              )}
            </div>

            {/* Middle Row: Multiple Choice Filters */}
            <LogFilters
              filters={filters}
              onFiltersChange={setFilters}
              totalLogs={logs}
              isFiltering={isFiltering}
            />

            {/* Bottom Section: Split Screen responsive list and active viewer details */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Scrollable log lists cards (5/12 grid span) */}
              <div className="lg:col-span-5 space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-[10px] font-bold uppercase tracking-widest text-[#45A29E] flex items-center gap-1.5">
                    <LayoutDashboard size={12} />
                    Logs Feed ({filteredLogs.length})
                  </h2>
                </div>
                
                <LogList
                  logs={filteredLogs}
                  selectedLogId={activeLog?.id || null}
                  onSelectLog={handleSelectLogItem}
                />
              </div>

              {/* Right Column: Selected Log Detail Panel (7/12 grid span) */}
              <div className="lg:col-span-7 h-full space-y-4">
                <LogDetails 
                  log={activeLog} 
                  isLoading={detailsLoading} 
                  error={detailsError}
                  onRetry={handleRetryDetailsLoad}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Narrow Footer Operational Status Bar */}
      <footer className="fixed bottom-0 left-0 right-0 h-8 bg-[#1F2833] border-t border-[#45A29E] flex items-center px-6 justify-between text-[10px] font-bold text-[#C5C6C7] z-30 select-none">
        <div className="flex gap-4 items-center">
          <span className="uppercase text-[#45A29E]">Payload Source: <u>sample_logs.json</u></span>
          <span className="text-[#C5C6C7]/30">|</span>
          <span className="uppercase text-[#45A29E]">
            Author: <a href="https://msokolow.waw.pl/" target="_blank" rel="noopener noreferrer" className="text-[#66FCF1] hover:underline">Michał Sokołowski</a>
          </span>
        </div>
        
        <div className="hidden lg:block text-[#C5C6C7]/45 text-[9px] font-normal font-sans italic truncate max-w-xs xl:max-w-lg">
          Google, AI Studio, and Gemini are trademarks of Google LLC. Built with Google AI Studio. This app is an independent, unofficial developer tool.
        </div>

        <div className="text-[#66FCF1] uppercase tracking-wider tabular-nums">
          Trace Entries: {filteredLogs.length} / {logs.length}
        </div>
      </footer>
    </div>
  );
}
