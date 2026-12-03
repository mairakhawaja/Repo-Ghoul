import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '.vercel/**', 'coverage/**', '.kiro/skills/**'] },
  ...tseslint.configs.recommended,
);
