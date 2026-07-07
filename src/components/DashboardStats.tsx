/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://github.com/sokol-44)
 */

import React from 'react';
import { Activity, Clock, Database, User, Bot, Cpu, Leaf } from 'lucide-react';
import { LogEntry } from '../types';

/**
 * Props for the DashboardStats component.
 */
interface DashboardStatsProps {
  /** The list of logs currently visible after applying filters */
  filteredLogs: LogEntry[];
  /** The complete, unfiltered list of loaded logs */
  totalLogs: LogEntry[];
}

/**
 * Computes and displays aggregated high-level KPIs based on the session trace.
 * Organizes stats into a responsive grid forming exactly two rows on desktop screens.
 */
export const DashboardStats: React.FC<DashboardStatsProps> = ({ filteredLogs, totalLogs }) => {
  const stats = React.useMemo(() => {
    const totalTurns = filteredLogs.length;
    let totalLatency = 0;
    let totalTokens = 0;
    let userTurnsCount = 0;
    let modelTurnsCount = 0;
    let toolTurnsCount = 0;

    let minLatency = Infinity;
    let maxLatency = -Infinity;

    let sumMinCarbonG = 0;
    let sumMaxCarbonG = 0;

    // Aggregate properties over the current filtered list
    for (let i = 0; i < filteredLogs.length; i++) {
      const log = filteredLogs[i];
      totalLatency += log.durationMs;
      const tokens = log.tokensUsage?.totalTokens || 0;
      totalTokens += tokens;
      
      if (log.role === 'user') {
        userTurnsCount++;
      } else if (log.role === 'model') {
        modelTurnsCount++;
      } else if (log.role === 'tool') {
        toolTurnsCount++;
      }

      // Latency statistics
      if (log.durationMs > 0) {
        if (log.durationMs < minLatency) {
          minLatency = log.durationMs;
        }
      }
      if (log.durationMs > maxLatency) {
        maxLatency = log.durationMs;
      }

      // Carbon footprint calculation (contemporary server/GPU power metrics in grams of CO2e)
      // Standard estimation: 0.00001g to 0.00004g per millisecond of GPU time
      // Standard estimation: 0.000002g to 0.000008g per token processed/generated
      const logMinCarbon = (log.durationMs * 0.00001) + (tokens * 0.000002);
      const logMaxCarbon = (log.durationMs * 0.00004) + (tokens * 0.000008);
      
      sumMinCarbonG += logMinCarbon;
      sumMaxCarbonG += logMaxCarbon;
    }

    const avgLatencyMs = totalTurns > 0 ? totalLatency / totalTurns : 0;
    const finalMinLatency = minLatency === Infinity ? 0 : minLatency;
    const finalMaxLatency = maxLatency === -Infinity ? 0 : maxLatency;

    return {
      totalTurns,
      avgLatencyMs,
      totalTokens,
      userTurnsCount,
      modelTurnsCount,
      toolTurnsCount,
      minLatency: finalMinLatency,
      maxLatency: finalMaxLatency,
      minCarbonG: sumMinCarbonG,
      maxCarbonG: sumMaxCarbonG,
    };
  }, [filteredLogs]);

  const overallCount = totalLogs.length;

  // Format carbon footprint range beautifully
  const formatCarbonFootprint = (minG: number, maxG: number): string => {
    if (minG === 0 && maxG === 0) return '0.00 g CO2e';
    
    if (maxG < 1) {
      return `${minG.toFixed(3)} - ${maxG.toFixed(3)} g CO2e`;
    } else if (maxG < 1000) {
      return `${minG.toFixed(2)} - ${maxG.toFixed(2)} g CO2e`;
    } else {
      const minKg = minG / 1000;
      const maxKg = maxG / 1000;
      return `${minKg.toFixed(3)} - ${maxKg.toFixed(3)} kg CO2e`;
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      
      {/* ROW 1: TURN METRICS */}

      {/* KPI Card 1: Total Turns */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-[#66FCF1] border-y border-r border-[#45A29E]/20 hover:border-[#66FCF1]/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#45A29E]">Total Turns</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-[#66FCF1]">
            <Activity size={13} />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-black tracking-tight text-[#66FCF1]">{stats.totalTurns}</h3>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            showing of {overallCount} total
          </p>
        </div>
      </div>

      {/* KPI Card 2: User Messages */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-amber-500 border-y border-r border-[#45A29E]/20 hover:border-amber-500/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">User Turns</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-amber-500">
            <User size={13} />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-black tracking-tight text-amber-400">{stats.userTurnsCount}</h3>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            User input prompts
          </p>
        </div>
      </div>

      {/* KPI Card 3: Model Responses */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-indigo-500 border-y border-r border-[#45A29E]/20 hover:border-indigo-500/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Model Responses</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-indigo-400">
            <Bot size={13} />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-black tracking-tight text-indigo-300">{stats.modelTurnsCount}</h3>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            AI agent generations
          </p>
        </div>
      </div>

      {/* KPI Card 4: Tool Executions */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-emerald-500 border-y border-r border-[#45A29E]/20 hover:border-emerald-500/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Tool Calls</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-emerald-400">
            <Cpu size={13} />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-black tracking-tight text-emerald-300">{stats.toolTurnsCount}</h3>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            Executing agent tools
          </p>
        </div>
      </div>

      {/* ROW 2: LATENCY, RESOURCES & SOURCE CODE */}

      {/* KPI Card 5: Grouped Latency Benchmarks */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-teal-500 border-y border-r border-[#45A29E]/20 hover:border-teal-500/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">Latency Benchmarks</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-teal-400">
            <Clock size={13} />
          </div>
        </div>
        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-[10px] font-bold uppercase text-[#C5C6C7]/50">Avg</span>
            <span className="text-xl font-black tracking-tight text-[#66FCF1]">
              {stats.avgLatencyMs.toFixed(0)}<span className="text-xs font-normal text-[#C5C6C7]/70"> ms</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 pt-1.5 border-t border-[#45A29E]/10 font-mono text-[9px]">
            <div>
              <span className="text-[#45A29E] font-bold block uppercase tracking-tight">Min Latency</span>
              <span className="text-teal-300 font-bold">{stats.minLatency} ms</span>
            </div>
            <div>
              <span className="text-[#45A29E] font-bold block uppercase tracking-tight">Max Latency</span>
              <span className="text-teal-300 font-bold">{stats.maxLatency} ms</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Card 6: Total Tokens */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-[#66FCF1] border-y border-r border-[#45A29E]/20 hover:border-[#66FCF1]/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#45A29E]">Total Tokens</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-[#66FCF1]">
            <Database size={13} />
          </div>
        </div>
        <div>
          <h3 className="text-xl font-black tracking-tight text-[#66FCF1]">{stats.totalTokens.toLocaleString()}</h3>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            cumulative token count
          </p>
        </div>
      </div>

      {/* KPI Card 7: Carbon Footprint */}
      <div className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-green-500 border-y border-r border-[#45A29E]/20 hover:border-green-500/50 transition-all flex flex-col justify-between shadow-md relative overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-green-400">CO2 Footprint</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-green-400">
            <Leaf size={13} />
          </div>
        </div>
        <div>
          <h4 className="text-[11px] font-black tracking-tight text-green-300 leading-tight">
            {formatCarbonFootprint(stats.minCarbonG, stats.maxCarbonG)}
          </h4>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            estimated range CO2e
          </p>
        </div>
      </div>

      {/* KPI Card 8: GitHub Repository */}
      <a 
        href="https://github.com/sokol-44/Log-Viewer-for-Google-AI-Studio-JSON-log"
        target="_blank"
        rel="noopener noreferrer"
        className="p-4 rounded-none bg-[#1F2833] border-l-4 border-l-sky-500 border-y border-r border-[#45A29E]/20 hover:border-[#66FCF1] transition-all flex flex-col justify-between shadow-md relative overflow-hidden group cursor-pointer"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 group-hover:text-[#66FCF1] transition-colors">GitHub Repository</span>
          <div className="p-1 rounded-none bg-[#0B0C10] text-[#45A29E] group-hover:text-[#66FCF1] transition-all">
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.166 6.839 9.489.5.092.682-.217.682-.483 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.464-1.11-1.464-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.579.688.481C19.138 20.161 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
            </svg>
          </div>
        </div>
        <div>
          <h3 className="text-xs font-black tracking-tight text-[#C5C6C7] group-hover:text-[#66FCF1] transition-colors truncate">
            sokol-44/Log-Viewer-for-Google-AI-Studio-JSON-log
          </h3>
          <p className="text-[9px] text-[#C5C6C7]/60 mt-1 uppercase font-bold tracking-tight">
            Open App Source Code
          </p>
        </div>
      </a>

    </div>
  );
};
