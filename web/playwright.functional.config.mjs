import { defineConfig } from '@playwright/test';
import base from './playwright.config.mjs';

export default defineConfig({
  ...base,
  outputDir: 'test-results/functional',
  testMatch: [
    'account-draft-isolation.spec.mjs',
    'brief-flow.spec.mjs',
    'brief-persistence.spec.mjs',
    'cloud-drafts.spec.mjs',
    'draft-recovery.spec.mjs',
    'editor-layout.spec.mjs',
    'editor-scroll.spec.mjs',
    'editor-tables.spec.mjs',
    'editor-tools.spec.mjs',
    'event-creation.spec.mjs',
    'firebase-access.spec.mjs',
    'inspiration.spec.mjs',
    'planner-stability.spec.mjs',
    'planner-table-editing.spec.mjs',
    'planning-entry.spec.mjs',
    'public-website.spec.mjs',
    'staff-access.spec.mjs',
    'submission-state.spec.mjs',
    'studio-quick-actions.spec.mjs',
    'workflows.spec.mjs',
  ],
});
