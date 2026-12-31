/** The backend checks the same rule. */
export function databaseNameError(name: string): string | undefined {
  if (!name.trim()) return 'Enter a name.';
  if (!/^[A-Za-z_]\w{0,39}$/.test(name.trim())) {
    return 'Use up to 40 letters, numbers and underscores, and start with a letter.';
  }
}
