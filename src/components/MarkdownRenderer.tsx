/*
 * Copyright (c) 2026 Michał Sokołowski.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 * Author: Michał Sokołowski (https://msokolow.waw.pl/)
 */

import React from 'react';

/**
 * Props for the MarkdownRenderer component.
 */
interface MarkdownRendererProps {
  /** The markdown string to render */
  text: string;
}

/**
 * Custom light-weight markdown parsing helper.
 * 
 * Design Decision: We implement a lightweight bespoke Interpreter pattern to parse common markdown structures.
 * This ensures no external library bloating, full styling control using Tailwind, and custom handling
 * of newline and code-block entities.
 *
 * @param text The markdown text to parse
 * @returns Array of structured block elements
 */
function parseMarkdownToBlocks(text: string) {
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const blocks: Array<{
    type: 'header' | 'code' | 'list-item' | 'paragraph';
    level?: number;
    language?: string;
    content: string;
  }> = [];

  let inCodeBlock = false;
  let codeBlockLang = '';
  let codeBlockLines: string[] = [];

  // Loop through lines to separate into blocks
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check if line toggles a code block
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // Ending current code block
        blocks.push({
          type: 'code',
          language: codeBlockLang,
          content: codeBlockLines.join('\n'),
        });
        inCodeBlock = false;
        codeBlockLang = '';
        codeBlockLines = [];
      } else {
        // Starting new code block
        inCodeBlock = true;
        codeBlockLang = line.trim().substring(3).trim();
      }
      continue;
    }

    // Accumulate code lines if inside code block
    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    const trimmedLine = line.trim();

    // Check for Headers
    if (trimmedLine.startsWith('#')) {
      const match = trimmedLine.match(/^(#{1,6})\s+(.*)$/);
      if (match) {
        blocks.push({
          type: 'header',
          level: match[1].length,
          content: match[2],
        });
        continue;
      }
    }

    // Check for List Items
    if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
      blocks.push({
        type: 'list-item',
        content: trimmedLine.substring(2),
      });
      continue;
    }

    // Plain line - check if empty or paragraph text
    if (trimmedLine === '') {
      // Empty line serves as paragraph break separator
      continue;
    }

    // Regular paragraph content
    blocks.push({
      type: 'paragraph',
      content: line,
    });
  }

  // Handle case where code block is not closed at the end of the file
  if (inCodeBlock && codeBlockLines.length > 0) {
    // catch block equivalent for unclosed structures
    blocks.push({
      type: 'code',
      language: codeBlockLang,
      content: codeBlockLines.join('\n'),
    });
  }

  return blocks;
}

/**
 * Formats inline markdown structures like bold (**text**), code (`code`), or lists.
 *
 * @param content Plaintext block content containing inline styling
 * @returns React elements containing structured inline nodes
 */
function renderInlineMarkdown(content: string): React.ReactNode {
  // Simple regex parser to extract bold, code, and plain parts sequentially
  const parts: React.ReactNode[] = [];
  let index = 0;

  // Pattern matching **bold** or `inline_code`
  const regex = /(\*\*.*?\*\*|`.*?`)/g;
  const matches = content.split(regex);

  for (let j = 0; j < matches.length; j++) {
    const segment = matches[j];
    if (segment.startsWith('**') && segment.endsWith('**')) {
      // Bold Text
      parts.push(
        <strong key={j} className="font-bold text-[#66FCF1]">
          {segment.slice(2, -2)}
        </strong>
      );
    } else if (segment.startsWith('`') && segment.endsWith('`')) {
      // Inline Code
      parts.push(
        <code key={j} className="px-1.5 py-0.5 rounded-none text-xs bg-[#0B0C10] text-[#66FCF1] font-mono border border-[#45A29E]/20">
          {segment.slice(1, -1)}
        </code>
      );
    } else {
      // Plain Text
      parts.push(<React.Fragment key={j}>{segment}</React.Fragment>);
    }
  }

  return <>{parts}</>;
}

/**
 * MarkdownRenderer - bespoke robust React component to render Markdown content securely
 * and beautifully styled with tailwind CSS.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ text }) => {
  const blocks = React.useMemo(() => parseMarkdownToBlocks(text), [text]);

  return (
    <div className="space-y-3 text-[#C5C6C7] text-sm leading-relaxed font-sans select-text">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'header': {
            const sizeClass = 
              block.level === 1 ? 'text-base font-bold text-[#66FCF1] uppercase border-b border-[#45A29E]/30 pb-1 mt-3 tracking-wider' :
              block.level === 2 ? 'text-sm font-bold text-[#66FCF1] mt-2' :
              'text-xs font-bold text-[#C5C6C7] mt-1';
            return (
              <h4 key={idx} className={`${sizeClass} leading-snug tracking-tight`}>
                {renderInlineMarkdown(block.content)}
              </h4>
            );
          }
          case 'code': {
            return (
              <pre key={idx} className="p-3 rounded-none bg-[#0B0C10] border border-[#45A29E]/20 font-mono text-xs text-[#C5C6C7] overflow-x-auto my-2 shadow-inner">
                <code className="block whitespace-pre">{block.content}</code>
              </pre>
            );
          }
          case 'list-item': {
            return (
              <ul key={idx} className="list-disc pl-5 space-y-1">
                <li className="text-[#C5C6C7] marker:text-[#66FCF1]">
                  {renderInlineMarkdown(block.content)}
                </li>
              </ul>
            );
          }
          case 'paragraph':
          default: {
            return (
              <p key={idx} className="my-1.5">
                {renderInlineMarkdown(block.content)}
              </p>
            );
          }
        }
      })}
    </div>
  );
};
