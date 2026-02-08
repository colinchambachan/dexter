import { writeFileSync } from 'fs';
import { join } from 'path';
import { mdToPdf } from 'md-to-pdf';
import type { HistoryItem } from '../components/HistoryItemView.js';
import type { TokenUsage } from '../agent/types.js';

// ============================================================================
// Types
// ============================================================================

export type ExportFormat = 'markdown' | 'pdf' | 'both';

interface ExportEntry {
  query: string;
  toolsUsed: Array<{ name: string; args: Record<string, unknown> }>;
  answer: string;
  durationMs?: number;
  tokenUsage?: TokenUsage;
}

interface ExportData {
  title: string;
  date: string;
  model: string;
  entries: ExportEntry[];
}

// ============================================================================
// Data Builder
// ============================================================================

/**
 * Build format-agnostic export data from conversation history.
 * Filters to only completed items with answers.
 */
function buildExportData(history: HistoryItem[], model: string): ExportData {
  const date = new Date().toISOString().slice(0, 10);
  return {
    title: `Dexter Research — ${date}`,
    date,
    model,
    entries: history
      .filter((item) => item.status === 'complete' && item.answer)
      .map((item) => ({
        query: item.query,
        toolsUsed: item.events
          .filter((e) => e.event.type === 'tool_start')
          .map((e) => {
            const event = e.event as { type: 'tool_start'; tool: string; args: Record<string, unknown> };
            return { name: event.tool, args: event.args };
          }),
        answer: item.answer,
        durationMs: item.duration,
        tokenUsage: item.tokenUsage,
      })),
  };
}

// ============================================================================
// Markdown Content Builder
// ============================================================================

/**
 * Build the markdown string from export data.
 * Shared between markdown file export and PDF generation.
 */
function buildMarkdownContent(data: ExportData): string {
  const lines: string[] = [
    `# ${data.title}`,
    '',
    `*Model: ${data.model}*`,
    '',
  ];

  for (const entry of data.entries) {
    lines.push(`## ${entry.query}`, '');

    if (entry.toolsUsed.length > 0) {
      lines.push('### Tools Used', '');
      for (const tool of entry.toolsUsed) {
        lines.push(`- **${tool.name}**: \`${JSON.stringify(tool.args)}\``);
      }
      lines.push('');
    }

    lines.push('### Analysis', '', entry.answer, '');

    if (entry.durationMs) {
      const seconds = (entry.durationMs / 1000).toFixed(1);
      const tokenInfo = entry.tokenUsage
        ? ` · ${entry.tokenUsage.totalTokens.toLocaleString()} tokens`
        : '';
      lines.push(`*Completed in ${seconds}s${tokenInfo}*`, '');
    }

    lines.push('---', '');
  }

  return lines.join('\n');
}

// ============================================================================
// Formatters
// ============================================================================

/** Generate a timestamped filename for export. */
function makeFilename(date: string, ext: string): string {
  return `dexter-research-${date}-${Date.now()}.${ext}`;
}

/** Export research as a markdown file. */
function exportAsMarkdown(data: ExportData, dir: string): string {
  const filename = makeFilename(data.date, 'md');
  const filepath = join(dir, filename);
  const content = buildMarkdownContent(data);
  writeFileSync(filepath, content, 'utf-8');
  return filepath;
}

/** Export research as a PDF via md-to-pdf. */
async function exportAsPdf(data: ExportData, dir: string): Promise<string> {
  const filename = makeFilename(data.date, 'pdf');
  const filepath = join(dir, filename);
  const content = buildMarkdownContent(data);

  await mdToPdf(
    { content },
    {
      dest: filepath,
      pdf_options: {
        format: 'A4',
        margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' },
        printBackground: true,
      },
    },
  );

  return filepath;
}

// ============================================================================
// Public API
// ============================================================================

/**
 * Export research history to the specified format(s).
 *
 * @param history - Conversation history items
 * @param model - Model name used during the session
 * @param format - Export format: 'markdown', 'pdf', or 'both'
 * @param outputDir - Directory to write files to (defaults to cwd)
 * @returns Array of file paths that were created
 */
export async function exportResearch(
  history: HistoryItem[],
  model: string,
  format: ExportFormat,
  outputDir?: string,
): Promise<string[]> {
  const data = buildExportData(history, model);
  const dir = outputDir ?? process.cwd();

  if (data.entries.length === 0) {
    throw new Error('No completed research to export.');
  }

  const paths: string[] = [];

  if (format === 'markdown' || format === 'both') {
    paths.push(exportAsMarkdown(data, dir));
  }

  if (format === 'pdf' || format === 'both') {
    paths.push(await exportAsPdf(data, dir));
  }

  return paths;
}
