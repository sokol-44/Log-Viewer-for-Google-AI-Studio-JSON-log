/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

/**
 * Props for the SyntaxHighlighter component.
 */
interface SyntaxHighlighterProps {
  /** The data to format and highlight - can be a string or any JSON serializable value */
  data: any;
  /** Optional custom max height CSS class */
  maxHeightClass?: string;
}

/**
 * Tokenizes a formatted JSON string into colored HTML segments.
 * 
 * Design Decision: Standard decorator pattern styled with tailwind CSS.
 * This function uses a robust regular expression to find JSON tokens (keys, strings, numbers, booleans, nulls)
 * and wraps them in CSS-classed spans rather than using heavy external tokenizers.
 *
 * @param jsonStr A string containing formatted JSON code
 * @returns Array of highlighted React nodes
 */
function highlightJson(jsonStr: string): React.ReactNode {
  if (!jsonStr) return null;

  // Regular expression to identify strings, numbers, booleans, nulls, and object keys
  const jsonRegex = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  // Reset regex lastIndex just in case
  jsonRegex.lastIndex = 0;

  let keyCounter = 0;

  // Loop through all token matches
  while ((match = jsonRegex.exec(jsonStr)) !== null) {
    const token = match[0];
    const matchIndex = match.index;

    // Add plain text before match (such as brackets, braces, commas, spaces)
    if (matchIndex > lastIndex) {
      parts.push(jsonStr.substring(lastIndex, matchIndex));
    }

    // Determine the type of token to apply the correct Tailwind color class
    let colorClass = 'text-[#C5C6C7]'; // Default text color

    if (token.startsWith('"')) {
      if (token.endsWith(':')) {
        // JSON Object Key
        colorClass = 'text-[#66FCF1] font-bold';
      } else {
        // String value
        colorClass = 'text-amber-200';
      }
    } else if (/true|false/.test(token)) {
      // Boolean values
      colorClass = 'text-teal-300 font-bold';
    } else if (/null/.test(token)) {
      // Null values
      colorClass = 'text-neutral-500 italic';
    } else {
      // Number values
      colorClass = 'text-[#66FCF1] font-bold';
    }

    parts.push(
      <span key={`tok-${keyCounter++}`} className={colorClass}>
        {token}
      </span>
    );

    lastIndex = jsonRegex.lastIndex;
  }

  // Add remaining text after the last match
  if (lastIndex < jsonStr.length) {
    parts.push(jsonStr.substring(lastIndex));
  }

  return <>{parts}</>;
}

/**
 * SyntaxHighlighter Component - formats and highlights JSON code with an integrated copy button.
 */
export const SyntaxHighlighter: React.FC<SyntaxHighlighterProps> = ({
  data,
  maxHeightClass = 'max-h-[350px]',
}) => {
  const [copied, setCopied] = useState(false);

  // Parse or stringify target content appropriately
  const formattedContent = React.useMemo(() => {
    if (typeof data === 'string') {
      try {
        // Attempt to parse string to confirm it's JSON
        const parsed = JSON.parse(data);
        return JSON.stringify(parsed, null, 2);
      } catch (e) {
        // catch block - if it's not valid JSON, return as-is
        return data;
      }
    }
    // If it's already an object, format with 2 spaces
    return JSON.stringify(data, null, 2);
  }, [data]);

  /**
   * Copy the raw formatted content to the clipboard safely.
   */
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // catch block - handle any permission or platform copy blocks gracefully
      console.error('Failed to copy text to clipboard:', err);
    }
  };

  const highlighted = React.useMemo(() => {
    // If the content is valid JSON (starts with { or [), syntax highlight it
    const trimmed = formattedContent.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      return highlightJson(formattedContent);
    }
    return formattedContent;
  }, [formattedContent]);

  return (
    <div className="relative group rounded-none bg-[#0B0C10] border border-[#45A29E]/25 overflow-hidden font-mono text-xs select-text shadow-inner">
      {/* Action Header bar with copy utility */}
      <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={handleCopy}
          id="copy-payload-btn"
          className="flex items-center gap-1.5 px-3 py-1 bg-[#1F2833] border border-[#45A29E]/40 hover:border-[#66FCF1] hover:bg-[#0B0C10] text-[#C5C6C7] hover:text-[#66FCF1] transition-all cursor-pointer rounded-none font-bold uppercase"
          title="Copy payload to clipboard"
        >
          {copied ? (
            <>
              <Check size={11} className="text-[#66FCF1]" />
              <span className="text-[9px] font-bold text-[#66FCF1]">COPIED</span>
            </>
          ) : (
            <>
              <Copy size={11} />
              <span className="text-[9px] font-bold">COPY JSON</span>
            </>
          )}
        </button>
      </div>

      {/* Code Container */}
      <pre className={`p-4 overflow-auto ${maxHeightClass} leading-relaxed scrollbar-thin scrollbar-thumb-[#45A29E]`}>
        <code className="block whitespace-pre text-[#C5C6C7]">
          {highlighted}
        </code>
      </pre>
    </div>
  );
};
