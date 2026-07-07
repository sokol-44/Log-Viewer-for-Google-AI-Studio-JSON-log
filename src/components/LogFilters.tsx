/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Search, FilterX, Calendar, Clock, ChevronDown, Check, Info } from 'lucide-react';
import { LogEntry, LogFiltersState } from '../types';

/**
 * Props for the LogFilters component.
 */
interface LogFiltersProps {
  /** The current state of filters */
  filters: LogFiltersState;
  /** Callback to update filter state */
  onFiltersChange: (newFilters: LogFiltersState) => void;
  /** Raw complete logs used to dynamically calculate dropdown values */
  totalLogs: LogEntry[];
  /** Is currently running/filtering state indicator */
  isFiltering: boolean;
}

/**
 * LogFilters - beautiful dashboard search and filtering control component with support for multiple-choice selections.
 */
export const LogFilters: React.FC<LogFiltersProps> = ({
  filters,
  onFiltersChange,
  totalLogs,
  isFiltering,
}) => {
  // Dropdown open states
  const [apiDropdownOpen, setApiDropdownOpen] = useState(false);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  // Refs for closing on click outside
  const apiRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (apiRef.current && !apiRef.current.contains(event.target as Node)) {
        setApiDropdownOpen(false);
      }
      if (modelRef.current && !modelRef.current.contains(event.target as Node)) {
        setModelDropdownOpen(false);
      }
      if (roleRef.current && !roleRef.current.contains(event.target as Node)) {
        setRoleDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Extract unique API methods dynamically
  const availableApiMethods = useMemo(() => {
    const methods = new Set<string>();
    for (let i = 0; i < totalLogs.length; i++) {
      if (totalLogs[i].apiMethod) {
        methods.add(totalLogs[i].apiMethod);
      }
    }
    return Array.from(methods).sort();
  }, [totalLogs]);

  // Extract unique models dynamically
  const availableModels = useMemo(() => {
    const modelSet = new Set<string>();
    for (let i = 0; i < totalLogs.length; i++) {
      if (totalLogs[i].model) {
        modelSet.add(totalLogs[i].model);
      }
    }
    return Array.from(modelSet).sort();
  }, [totalLogs]);

  const availableRoles: ('user' | 'model' | 'tool')[] = ['user', 'model', 'tool'];

  // Find min and max timestamps across all loaded logs to set constraints on datetime-local inputs
  const { minTimestamp, maxTimestamp } = useMemo(() => {
    if (totalLogs.length === 0) {
      return { minTimestamp: '', maxTimestamp: '' };
    }
    let minMs = Infinity;
    let maxMs = -Infinity;
    for (let i = 0; i < totalLogs.length; i++) {
      const timeMs = new Date(totalLogs[i].timestamp).getTime();
      if (!isNaN(timeMs)) {
        if (timeMs < minMs) minMs = timeMs;
        if (timeMs > maxMs) maxMs = timeMs;
      }
    }
    
    // Format to YYYY-MM-DDTHH:mm format in local timezone
    const toLocalDatetimeString = (ms: number) => {
      const d = new Date(ms);
      if (isNaN(d.getTime())) return '';
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const hours = String(d.getHours()).padStart(2, '0');
      const minutes = String(d.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    return {
      minTimestamp: minMs !== Infinity ? toLocalDatetimeString(minMs) : '',
      maxTimestamp: maxMs !== -Infinity ? toLocalDatetimeString(maxMs) : ''
    };
  }, [totalLogs]);

  /**
   * Updates a single key in the filters state.
   */
  const handleUpdateFilter = <K extends keyof LogFiltersState>(key: K, value: LogFiltersState[K]) => {
    onFiltersChange({
      ...filters,
      [key]: value,
    });
  };

  /**
   * Helper to toggle selection in an array filter
   */
  const toggleSelection = (key: 'apiMethods' | 'models' | 'roles', value: any) => {
    const current = filters[key] as any[];
    if (current.includes(value)) {
      handleUpdateFilter(key, current.filter((item) => item !== value));
    } else {
      handleUpdateFilter(key, [...current, value]);
    }
  };

  /**
   * Resets all filters back to default values.
   */
  const handleReset = () => {
    onFiltersChange({
      search: '',
      roles: [],
      apiMethods: [],
      models: [],
      minDuration: 0,
      maxDuration: 15000,
      startDate: '',
      endDate: '',
    });
  };

  return (
    <div className="p-4 rounded-none bg-[#1F2833] border border-[#45A29E]/30 space-y-4 shadow-md relative">
      {/* Top Row: Search Input and Reset Button */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-3 flex items-center text-[#45A29E]">
            <Search size={14} />
          </span>
          <input
            type="text"
            id="search-filter-input"
            className={`w-full pl-9 ${isFiltering ? 'pr-28' : 'pr-4'} py-2 text-xs rounded-none bg-[#0B0C10] border border-[#45A29E]/40 focus:border-[#66FCF1] focus:ring-1 focus:ring-[#66FCF1] text-[#C5C6C7] placeholder-neutral-600 focus:outline-none transition-all`}
            placeholder="Search prompt, model, role, response payloads or tool actions..."
            value={filters.search}
            onChange={(e) => handleUpdateFilter('search', e.target.value)}
          />
          {/* Filters Execution Indicator */}
          {isFiltering && (
            <div className="absolute right-3 top-2 flex items-center gap-1.5 text-[10px] font-bold text-[#66FCF1] uppercase tracking-wider font-mono bg-[#0B0C10]/90 pl-2">
              <span className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-t-transparent border-[#66FCF1]"></span>
              <span>Filtering...</span>
            </div>
          )}
        </div>
        <button
          onClick={handleReset}
          id="reset-filters-btn"
          className="px-4 py-2 rounded-none border border-[#45A29E] text-[#66FCF1] hover:bg-[#45A29E]/10 bg-transparent text-xs font-bold uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          title="Reset filters to original values"
        >
          <FilterX size={13} />
          Clear Filters
        </button>
      </div>

      {/* Grid of multiple-choice filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
        {/* Dropdown: API Method / Tool */}
        <div ref={apiRef} className="relative">
          <label className="block text-[10px] font-bold text-[#45A29E] uppercase tracking-widest mb-1.5">
            API Method / Tool ({filters.apiMethods.length > 0 ? `${filters.apiMethods.length} active` : 'All'})
          </label>
          <button
            type="button"
            onClick={() => setApiDropdownOpen(!apiDropdownOpen)}
            id="method-multiselect-btn"
            className="w-full px-3 py-1.5 text-xs text-left rounded-none bg-[#0B0C10] border border-[#45A29E]/40 text-[#C5C6C7] flex items-center justify-between hover:border-[#66FCF1]/60 focus:outline-none transition-all cursor-pointer font-sans"
          >
            <span className="truncate">
              {filters.apiMethods.length === 0
                ? 'All API Methods / Tools'
                : `${filters.apiMethods.length} Selected`}
            </span>
            <ChevronDown size={14} className="text-[#45A29E]" />
          </button>
          
          {apiDropdownOpen && (
            <div className="absolute z-40 mt-1 w-full bg-[#0B0C10] border border-[#45A29E]/50 shadow-xl max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-[#45A29E] rounded-none">
              <div className="p-1 border-b border-[#45A29E]/20 flex items-center justify-between bg-[#1F2833]/30">
                <span className="text-[9px] uppercase font-bold text-[#45A29E] px-2">Select Options</span>
                {filters.apiMethods.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleUpdateFilter('apiMethods', [])}
                    className="text-[9px] text-[#66FCF1] hover:underline px-2 py-0.5 font-bold uppercase"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="py-1">
                {availableApiMethods.map((method) => {
                  const isChecked = filters.apiMethods.includes(method);
                  return (
                    <label
                      key={method}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#C5C6C7] hover:bg-[#1F2833] cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelection('apiMethods', method)}
                        className="rounded-none border-[#45A29E]/50 text-[#66FCF1] focus:ring-0 focus:ring-offset-0 bg-[#0B0C10] accent-[#66FCF1] h-3.5 w-3.5 cursor-pointer"
                      />
                      <span className="font-mono text-[11px] truncate flex-1">{method}</span>
                      {isChecked && <Check size={12} className="text-[#66FCF1] shrink-0" />}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dropdown: Model Name / Actor */}
        <div ref={modelRef} className="relative">
          <label className="block text-[10px] font-bold text-[#45A29E] uppercase tracking-widest mb-1.5">
            Model / Actor ({filters.models.length > 0 ? `${filters.models.length} active` : 'All'})
          </label>
          <button
            type="button"
            onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
            id="model-multiselect-btn"
            className="w-full px-3 py-1.5 text-xs text-left rounded-none bg-[#0B0C10] border border-[#45A29E]/40 text-[#C5C6C7] flex items-center justify-between hover:border-[#66FCF1]/60 focus:outline-none transition-all cursor-pointer font-sans"
          >
            <span className="truncate">
              {filters.models.length === 0
                ? 'All Models / Actors'
                : `${filters.models.length} Selected`}
            </span>
            <ChevronDown size={14} className="text-[#45A29E]" />
          </button>
          
          {modelDropdownOpen && (
            <div className="absolute z-40 mt-1 w-full bg-[#0B0C10] border border-[#45A29E]/50 shadow-xl max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-[#45A29E] rounded-none">
              <div className="p-1 border-b border-[#45A29E]/20 flex items-center justify-between bg-[#1F2833]/30">
                <span className="text-[9px] uppercase font-bold text-[#45A29E] px-2">Select Options</span>
                {filters.models.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleUpdateFilter('models', [])}
                    className="text-[9px] text-[#66FCF1] hover:underline px-2 py-0.5 font-bold uppercase"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="py-1">
                {availableModels.map((m) => {
                  const isChecked = filters.models.includes(m);
                  return (
                    <label
                      key={m}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#C5C6C7] hover:bg-[#1F2833] cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelection('models', m)}
                        className="rounded-none border-[#45A29E]/50 text-[#66FCF1] focus:ring-0 focus:ring-offset-0 bg-[#0B0C10] accent-[#66FCF1] h-3.5 w-3.5 cursor-pointer"
                      />
                      <span className="font-mono text-[11px] truncate flex-1">{m}</span>
                      {isChecked && <Check size={12} className="text-[#66FCF1] shrink-0" />}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dropdown: Conversation Role */}
        <div ref={roleRef} className="relative">
          <label className="block text-[10px] font-bold text-[#45A29E] uppercase tracking-widest mb-1.5">
            Conversation Role ({filters.roles.length > 0 ? `${filters.roles.length} active` : 'All'})
          </label>
          <button
            type="button"
            onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
            id="role-multiselect-btn"
            className="w-full px-3 py-1.5 text-xs text-left rounded-none bg-[#0B0C10] border border-[#45A29E]/40 text-[#C5C6C7] flex items-center justify-between hover:border-[#66FCF1]/60 focus:outline-none transition-all cursor-pointer font-sans"
          >
            <span className="truncate">
              {filters.roles.length === 0
                ? 'All Conversation Roles'
                : `${filters.roles.length} Selected`}
            </span>
            <ChevronDown size={14} className="text-[#45A29E]" />
          </button>
          
          {roleDropdownOpen && (
            <div className="absolute z-40 mt-1 w-full bg-[#0B0C10] border border-[#45A29E]/50 shadow-xl rounded-none">
              <div className="p-1 border-b border-[#45A29E]/20 flex items-center justify-between bg-[#1F2833]/30">
                <span className="text-[9px] uppercase font-bold text-[#45A29E] px-2">Select Options</span>
                {filters.roles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleUpdateFilter('roles', [])}
                    className="text-[9px] text-[#66FCF1] hover:underline px-2 py-0.5 font-bold uppercase"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="py-1">
                {availableRoles.map((role) => {
                  const isChecked = filters.roles.includes(role);
                  return (
                    <label
                      key={role}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-[#C5C6C7] hover:bg-[#1F2833] cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelection('roles', role)}
                        className="rounded-none border-[#45A29E]/50 text-[#66FCF1] focus:ring-0 focus:ring-offset-0 bg-[#0B0C10] accent-[#66FCF1] h-3.5 w-3.5 cursor-pointer"
                      />
                      <span className="font-mono text-[11px] truncate flex-1 uppercase">{role}</span>
                      {isChecked && <Check size={12} className="text-[#66FCF1] shrink-0" />}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Advanced Filters: Latency slider & Date Ranges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#45A29E]/20 pt-3 text-[#C5C6C7]">
        {/* Sliders: Latency duration limits */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 text-[#45A29E]">
              <Clock size={12} />
              Latency duration: <span className="font-mono text-[#66FCF1]">{filters.minDuration}ms - {filters.maxDuration === 15000 ? '15000ms+' : `${filters.maxDuration}ms`}</span>
            </label>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-mono font-bold text-[#C5C6C7]/60">0ms</span>
            <input
              type="range"
              min="0"
              max="15000"
              step="100"
              className="w-full accent-[#66FCF1] bg-[#0B0C10] h-1.5 cursor-pointer"
              value={filters.maxDuration}
              onChange={(e) => handleUpdateFilter('maxDuration', parseInt(e.target.value))}
            />
            <span className="text-[9px] font-mono font-bold text-[#C5C6C7]/60">15000ms+</span>
          </div>
        </div>

        {/* Date picking row */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 text-[#45A29E]">
            <Calendar size={12} />
            Timestamp Range
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="datetime-local"
              className="flex-1 px-3 py-1 bg-[#0B0C10] text-[#C5C6C7] border border-[#45A29E]/40 rounded-none text-xs focus:outline-none focus:border-[#66FCF1]"
              value={filters.startDate}
              min={minTimestamp}
              max={maxTimestamp}
              onChange={(e) => handleUpdateFilter('startDate', e.target.value)}
              placeholder="From Date & Time"
            />
            <span className="text-[#45A29E]/60 text-xs uppercase font-bold tracking-tighter text-center">to</span>
            <input
              type="datetime-local"
              className="flex-1 px-3 py-1 bg-[#0B0C10] text-[#C5C6C7] border border-[#45A29E]/40 rounded-none text-xs focus:outline-none focus:border-[#66FCF1]"
              value={filters.endDate}
              min={minTimestamp}
              max={maxTimestamp}
              onChange={(e) => handleUpdateFilter('endDate', e.target.value)}
              placeholder="To Date & Time"
            />
          </div>
          {minTimestamp && maxTimestamp && (
            <div className="text-[9px] text-neutral-500 font-mono mt-1 flex flex-wrap gap-x-2">
              <span>Dataset bounds:</span>
              <span className="text-[#66FCF1]">{minTimestamp.replace('T', ' ')}</span>
              <span className="text-neutral-600">to</span>
              <span className="text-[#66FCF1]">{maxTimestamp.replace('T', ' ')}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
