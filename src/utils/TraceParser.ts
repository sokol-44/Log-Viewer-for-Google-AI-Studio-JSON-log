/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import { LogEntry } from '../types';

/**
 * TraceParser
 * A utility class designed for loading, processing, and parsing Google AI Studio 
 * agent raw session dumps and conversation traces into structured LogEntry records.
 */
export class TraceParser {
  /**
   * Helper to convert the timestamp array from the conversation trace structure to an ISO 8601 string.
   */
  private static convertTimestamp(tsArray: any): string {
    if (Array.isArray(tsArray) && tsArray.length >= 1) {
      const sec = parseInt(tsArray[0], 10);
      const nano = tsArray[1] ? parseInt(tsArray[1], 10) : 0;
      if (!isNaN(sec)) {
        const ms = sec * 1000 + Math.floor(nano / 1000000);
        return new Date(ms).toISOString();
      }
    }
    return new Date().toISOString();
  }

  /**
   * Standard Log Entry List Fallback.
   * If the raw data is already a list of parsed logs, formats IDs and returns them.
   */
  private static parseStandardLogEntries(rawData: any[]): LogEntry[] {
    const seenIds = new Set<string>();
    return rawData.map((log: any, idx: number) => {
      let startMs = new Date(log.timestamp).getTime();
      if (isNaN(startMs)) {
        startMs = Date.now() + idx;
      }
      let entryId = `${(startMs / 1000).toFixed(3)}`;
      if (seenIds.has(entryId)) {
        entryId = `${entryId}-${idx}`;
      }
      seenIds.add(entryId);
      return {
        ...log,
        id: entryId,
        elementIndex: log.elementIndex || idx + 1
      };
    });
  }

  /**
   * Helper to compute the unix timestamp in seconds (with decimals for milliseconds) for a turn's start time.
   */
  private static calculateTurnStartSeconds(turn: any, index: number): number {
    let startSec = 0;
    if (Array.isArray(turn[6])) {
      const secStart = parseInt(turn[6][0], 10);
      const nanoStart = turn[6][1] ? parseInt(turn[6][1], 10) : 0;
      if (!isNaN(secStart)) {
        startSec = secStart + Math.floor(nanoStart / 1000000) / 1000;
      }
    }
    return startSec || ((Date.now() + index) / 1000);
  }

  /**
   * Helper to compute execution duration of a turn in milliseconds.
   */
  private static calculateTurnDuration(turn: any): number {
    let durationMs = 0;
    if (Array.isArray(turn[6]) && Array.isArray(turn[7])) {
      const secStart = parseInt(turn[6][0], 10);
      const nanoStart = turn[6][1] ? parseInt(turn[6][1], 10) : 0;
      const secEnd = parseInt(turn[7][0], 10);
      const nanoEnd = turn[7][1] ? parseInt(turn[7][1], 10) : 0;
      if (!isNaN(secStart) && !isNaN(secEnd)) {
        const startMsVal = secStart * 1000 + nanoStart / 1000000;
        const endMs = secEnd * 1000 + nanoEnd / 1000000;
        durationMs = Math.max(0, Math.round(endMs - startMsVal));
      }
    }
    return durationMs;
  }

  /**
   * Parses tool call details from turn[9] array structure if present.
   */
  private static parseToolTurnFromIndex9(
    turn: any,
    turnId: string,
    timestamp: string,
    durationMs: number,
    elementIndex: number,
    index: number,
    totalParsedCount: number
  ): LogEntry | null {
    if (turn[9] === null || !Array.isArray(turn[9])) return null;

    const toolCall = turn[9];
    const toolName = toolCall[15] || "execute_tool";
    const toolDetail = toolCall[16] || "Executing agent tool";
    const toolArgs = toolCall[1] ? JSON.stringify(toolCall[1]) : "";
    
    return {
      id: `${turnId}-tool-${index}-${totalParsedCount}`,
      timestamp,
      apiMethod: `tool.${toolName}`,
      model: 'agent-tool',
      durationMs,
      promptText: `Tool Arguments:\n${toolArgs}`,
      responseText: toolDetail,
      tokensUsage: { promptTokens: 0, candidatesTokens: 0, totalTokens: 0 },
      role: 'tool',
      rawTurnData: turn,
      elementIndex
    };
  }

  /**
   * Parses tool call details from turn[2] array structure if present.
   */
  private static parseToolTurnFromIndex2(
    turn: any,
    turnId: string,
    timestamp: string,
    durationMs: number,
    elementIndex: number,
    index: number,
    totalParsedCount: number
  ): LogEntry | null {
    if (turn[2] === null || !Array.isArray(turn[2])) return null;

    let toolName = "execute_tool";
    let toolArgs = "";
    try {
      if (turn[2][0]?.[0]?.[0]) {
        const toolDetails = turn[2][0][0][0];
        if (Array.isArray(toolDetails)) {
          toolName = typeof toolDetails[0] === 'string' ? toolDetails[0] : "edit_file";
          toolArgs = toolDetails.filter(x => x !== null && typeof x === 'string').join(', ');
        }
      }
    } catch (e) {}
    
    return {
      id: `${turnId}-tool-${index}-${totalParsedCount}`,
      timestamp,
      apiMethod: `tool.${toolName}`,
      model: 'agent-tool',
      durationMs,
      promptText: `Tool Arguments: ${toolArgs}`,
      responseText: `${toolName} completed successfully.`,
      tokensUsage: { promptTokens: 0, candidatesTokens: 0, totalTokens: 0 },
      role: 'tool',
      rawTurnData: turn,
      elementIndex
    };
  }

  /**
   * Parses content-bearing message entries (User and Model turns) from turn[0].
   */
  private static parseContentTurn(
    turn: any,
    turnId: string,
    timestamp: string,
    durationMs: number,
    elementIndex: number,
    index: number
  ): LogEntry | null {
    const messageObj = turn[0];
    if (!messageObj || !Array.isArray(messageObj)) return null;

    let role: 'user' | 'model' = 'user';
    let reasoning = '';
    let modelText = '';
    let files: Array<{ name: string; mimeType: string; path: string }> = [];
    
    try {
      const partsAndRole = messageObj[0];
      if (Array.isArray(partsAndRole)) {
        const parts = partsAndRole[0];
        const r = partsAndRole[1];
        if (typeof r === 'string' && (r === 'user' || r === 'model')) {
          role = r;
        }
        if (Array.isArray(parts)) {
          parts.forEach((part: any) => {
            if (Array.isArray(part)) {
              if (part[0] === null && typeof part[1] === 'string') {
                const textContent = part[1];
                // If reasoning text (index 11 of the text part is 1)
                if (part[11] === 1) {
                  reasoning += (reasoning ? '\n\n' : '') + textContent;
                } else {
                  modelText += (modelText ? '\n\n' : '') + textContent;
                }
              } else if (typeof part[0] === 'string' && typeof part[2] === 'string') {
                files.push({
                  mimeType: part[0],
                  path: part[1] || '',
                  name: part[2]
                });
              }
            }
          });
        }
      }
    } catch (e) {}
    
    if (role === 'user') {
      const fileNames = files.map(f => f.name).join(', ');
      return {
        id: `${turnId}-user-${index}`,
        timestamp,
        apiMethod: 'user.message',
        model: 'user',
        durationMs: 0,
        promptText: modelText || 'User prompt (empty text)',
        responseText: files.length > 0 ? `[Uploaded attachment]: ${fileNames}` : 'Message prompt sent.',
        tokensUsage: { promptTokens: 0, candidatesTokens: 0, totalTokens: 0 },
        role: 'user',
        attachedFiles: files,
        rawTurnData: turn,
        elementIndex
      };
    } else {
      // Model turn
      const promptTokens = turn[15]?.[0] ? parseInt(turn[15][0], 10) : 0;
      const candidatesTokens = turn[15]?.[1] ? parseInt(turn[15][1], 10) : 0;
      const totalTokens = promptTokens + candidatesTokens;
      
      return {
        id: `${turnId}-model-${index}`,
        timestamp,
        apiMethod: 'models.generateContent',
        model: turn[13] || 'models/gemini-3.5-flash',
        durationMs,
        promptText: '', // OMIT 'Model Content Generation Request' entirely per Request 2c!
        responseText: modelText || 'Model response (empty)',
        reasoning: reasoning || undefined,
        tokensUsage: {
          promptTokens,
          candidatesTokens,
          totalTokens
        },
        role: 'model',
        rawTurnData: turn,
        elementIndex
      };
    }
  }

  /**
   * Parses Google AI Studio agent raw session dumps / conversation traces
   * into a structured list of chronological LogEntry items with source file line mapping.
   * 
   * @param rawData The parsed JSON object/array from the trace file.
   * @param rawJsonText Optional original string representation of the JSON to calculate line numbers.
   */
  public static parseConversationTrace(rawData: any, rawJsonText?: string): LogEntry[] {
    if (!Array.isArray(rawData)) return [];
    
    // If it's already a standard list of LogEntry objects, return as is
    if (rawData.length > 0 && rawData[0] !== null && typeof rawData[0] === 'object' && 'timestamp' in rawData[0]) {
      return this.parseStandardLogEntries(rawData);
    }
    
    // If it's the conversation trace format: [null, [turn_1, turn_2, ...]]
    const turns = rawData[1];
    if (!Array.isArray(turns)) return [];
    
    const parsedLogs: LogEntry[] = [];

    turns.forEach((turn: any, index: number) => {
      if (!Array.isArray(turn)) return;
      
      const startSec = this.calculateTurnStartSeconds(turn, index);
      const turnId = startSec.toFixed(3);
      const durationMs = this.calculateTurnDuration(turn);
      const timestamp = this.convertTimestamp(turn[6]);
      const elementIndex = index + 1;
      
      // Case 1: Tool execution details from turn[9]
      const tool9Log = this.parseToolTurnFromIndex9(
        turn,
        turnId,
        timestamp,
        durationMs,
        elementIndex,
        index,
        parsedLogs.length
      );
      if (tool9Log) {
        parsedLogs.push(tool9Log);
        return;
      }
      
      // Case 2: Tool execution details from turn[2]
      const tool2Log = this.parseToolTurnFromIndex2(
        turn,
        turnId,
        timestamp,
        durationMs,
        elementIndex,
        index,
        parsedLogs.length
      );
      if (tool2Log) {
        parsedLogs.push(tool2Log);
        return;
      }
      
      // Case 3: Content messages (User or Model) from turn[0]
      const contentLog = this.parseContentTurn(
        turn,
        turnId,
        timestamp,
        durationMs,
        elementIndex,
        index
      );
      if (contentLog) {
        parsedLogs.push(contentLog);
      }
    });
    
    return parsedLogs;
  }

  /**
   * Asynchronously fetches logs from a target URL, processes the response, 
   * and returns the parsed structured LogEntry records.
   * 
   * @param url The relative or absolute URL to fetch the raw JSON from.
   */
  public static async fetchAndProcessUrl(url: string): Promise<{ logs: LogEntry[]; rawJsonText: string }> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to retrieve logs from ${url}. HTTP status: ${response.status}`);
    }
    const rawJsonText = await response.text();
    const rawData = JSON.parse(rawJsonText);
    const logs = this.parseConversationTrace(rawData, rawJsonText);
    return { logs, rawJsonText };
  }

  /**
   * Processes a loaded local raw JSON text string and returns the parsed LogEntry records.
   * 
   * @param rawJsonText The raw string representation of the JSON data.
   */
  public static processRawJsonText(rawJsonText: string): LogEntry[] {
    const rawData = JSON.parse(rawJsonText);
    return this.parseConversationTrace(rawData, rawJsonText);
  }
}
