export function queryNameError(name: string): string | undefined {
  if (!name.trim()) return 'Enter a name.';
  if (name.trim().length > 100) return 'Use up to 100 characters.';
}
