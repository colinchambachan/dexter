import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { colors } from '../theme.js';
import type { ExportFormat } from '../utils/export.js';

interface ExportOption {
  id: ExportFormat;
  displayName: string;
  description: string;
}

const EXPORT_OPTIONS: ExportOption[] = [
  { id: 'markdown', displayName: 'Markdown', description: '.md file' },
  { id: 'pdf', displayName: 'PDF', description: '.pdf file' },
  { id: 'both', displayName: 'Both', description: '.md + .pdf files' },
];

interface ExportSelectorProps {
  onSelect: (format: ExportFormat | null) => void;
}

/**
 * Interactive arrow-key selector for choosing an export format.
 * Follows the same UX pattern as ProviderSelector.
 */
export function ExportSelector({ onSelect }: ExportSelectorProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useInput((input, key) => {
    if (key.upArrow || input === 'k') {
      setSelectedIndex((prev) => Math.max(0, prev - 1));
    } else if (key.downArrow || input === 'j') {
      setSelectedIndex((prev) => Math.min(EXPORT_OPTIONS.length - 1, prev + 1));
    } else if (key.return) {
      onSelect(EXPORT_OPTIONS[selectedIndex].id);
    } else if (key.escape) {
      onSelect(null);
    }
  });

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color={colors.primary} bold>
        Export research
      </Text>
      <Text color={colors.muted}>
        Choose an export format for your research session.
      </Text>
      <Box marginTop={1} flexDirection="column">
        {EXPORT_OPTIONS.map((opt, idx) => {
          const isSelected = idx === selectedIndex;
          const prefix = isSelected ? '> ' : '  ';

          return (
            <Box key={opt.id}>
              <Text
                color={isSelected ? colors.primaryLight : colors.primary}
                bold={isSelected}
              >
                {prefix}
                {idx + 1}. {opt.displayName}
              </Text>
              <Text color={colors.muted}> — {opt.description}</Text>
            </Box>
          );
        })}
      </Box>
      <Box marginTop={1}>
        <Text color={colors.muted}>Enter to confirm · esc to cancel</Text>
      </Box>
    </Box>
  );
}
