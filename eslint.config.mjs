import base  from '@reliquary/eslint-config';
import react from '@reliquary/eslint-config-react';

export default [
  // Vendored upstream code keeps its own style so it can be re-synced verbatim.
  { ignores: ['packages/agentic-lint/agentic-lint/src/anti-slop/**'] },
  ...base,
  ...react,
];
