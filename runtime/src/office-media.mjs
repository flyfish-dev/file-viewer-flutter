// This module replaces the full preset only in the offline Office build.
// Explicit registrations also reach archive children through context.options.
export { mountViewer } from '@file-viewer/web';
import { wordRenderer } from '@file-viewer/renderer-word';
import { spreadsheetRenderer } from '@file-viewer/renderer-spreadsheet';
import { presentationRenderer } from '@file-viewer/renderer-presentation';
import { archiveRenderer } from '@file-viewer/renderer-archive';
import { mediaRenderer } from '@file-viewer/renderer-media';
import { textRenderer } from '@file-viewer/renderer-text';
import '@file-viewer/capability-pptx-charts';
import '@file-viewer/capability-rtf';
import '@file-viewer/capability-midi';
import '@file-viewer/capability-streaming-media';
import '@file-viewer/capability-text-tools';
import { createFullAssetOptions } from 'file-viewer-profile:asset-options';

const preset = {
  id: 'file-viewer-flutter-office-media',
  renderers: [wordRenderer, spreadsheetRenderer, presentationRenderer,
    mediaRenderer, textRenderer, archiveRenderer],
};

// Keep the same adapter interface as web-full, but do not import its registry.
export function withFullViewerOptions(input, base) {
  const defaults = createFullAssetOptions(base);
  const options = { ...input, preset, presets: [], rendererMode: 'replace', autoRenderers: false };
  for (const key of ['archive', 'docx', 'presentation', 'spreadsheet']) {
    options[key] = { ...defaults[key], ...input[key] };
  }
  return options;
}
