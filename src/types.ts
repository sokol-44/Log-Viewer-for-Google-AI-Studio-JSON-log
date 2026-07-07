/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

/**
 * @file types.ts
 * @description Global TypeScript definitions and interfaces for the Google AI Studio Log Viewer.
 */

/**
 * Represents the token usage breakdown returned by Gemini API calls.
 */
export interface TokensUsage {
  promptTokens: number;
  candidatesTokens: number;
  totalTokens: number;
}

/**
 * Represents a single parsed agent step/turn entry from Google AI Studio session trace.
 */
export interface LogEntry {
  id: string;
  timestamp: string; // ISO 8601 string
  apiMethod: string; // e.g., 'user.message', 'models.generateContent', 'tool.view_file'
  model: string; // e.g., 'models/gemini-3.5-flash', 'user', 'agent-tool'
  durationMs: number; // execution latency in milliseconds
  promptText: string; // plaintext prompt or input arguments
  responseText: string; // model response text or tool outcomes
  tokensUsage: TokensUsage; // Token metrics for this turn
  role: 'user' | 'model' | 'tool'; // Conversational role
  reasoning?: string; // Model's internal thought process text
  attachedFiles?: Array<{ name: string; mimeType: string; path: string }>; // Attached files metadata
  rawTurnData?: any; // Full raw array data of this turn from trace
  elementIndex: number; // 1-based index of the turn/element in the trace session
}

/**
 * Represents the state structure for active filtering options supporting multiple choices.
 */
export interface LogFiltersState {
  search: string; // Fuzzy text search on prompt, response, or model
  roles: ('user' | 'model' | 'tool')[]; // Multiple selected conversational roles (empty means all)
  apiMethods: string[]; // Selected API methods (empty means all)
  models: string[]; // Selected models (empty means all)
  minDuration: number; // Minimum execution time in ms
  maxDuration: number; // Maximum execution time in ms
  startDate: string; // Filter starting timestamp (YYYY-MM-DD), or ''
  endDate: string; // Filter ending timestamp (YYYY-MM-DD), or ''
}

/**
 * Represents summarized statistics computed from loaded logs.
 */
export interface DashboardStatsState {
  totalTurns: number;
  avgLatencyMs: number;
  totalTokens: number;
  userTurnsCount: number;
  modelTurnsCount: number;
  toolTurnsCount: number;
}
