import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const restrictedServerOnly = {
  paths: [
    { name: 'fs', message: 'Server-only: do not import fs in client-reachable code.' },
    { name: 'node:fs', message: 'Server-only: do not import fs in client-reachable code.' },
    { name: 'yaml', message: 'YAML is read on the server only; pass typed props down.' },
  ],
  patterns: [
    { group: ['@/content/providers/*'], message: 'Use the ContentProvider from server code only.' },
  ],
};

const noAudio = [
  {
    selector: "JSXOpeningElement[name.name='audio']",
    message: 'No audio anywhere (foundations §1).',
  },
  {
    selector: "NewExpression[callee.name='Audio']",
    message: 'No audio anywhere (foundations §1).',
  },
  {
    selector: "NewExpression[callee.name='AudioContext']",
    message: 'No audio anywhere (foundations §1).',
  },
  { selector: "Identifier[name='AudioContext']", message: 'No audio anywhere (foundations §1).' },
  {
    selector: "Identifier[name='webkitAudioContext']",
    message: 'No audio anywhere (foundations §1).',
  },
];

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'next-env.d.ts',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...noAudio] },
  },
  {
    files: ['src/components/**/*.{ts,tsx}', 'src/scene/**/*.{ts,tsx}', '**/*.client.tsx'],
    rules: { 'no-restricted-imports': ['error', restrictedServerOnly] },
  },
];

export default eslintConfig;
