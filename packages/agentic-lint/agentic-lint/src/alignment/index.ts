import { eslintCompatPlugin } from '@oxlint/plugins';

import { alignValuesRule } from './align-values.ts';

const alignmentPlugin = eslintCompatPlugin({
  meta:  { name: 'agentic-lint' },
  rules: { 'align-values': alignValuesRule },
});

export default alignmentPlugin;
