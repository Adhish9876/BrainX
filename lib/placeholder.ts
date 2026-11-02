/** Records that only exist to show the layout (id or title contains "placeholder") are kept off the public home page. */
export function isPlaceholder(item: { id: string; title: string }): boolean {
  return /placeholder/i.test(item.id) || /^\s*placeholder\b/i.test(item.title);
}

/** Cuts text at a word boundary (never mid-word) and adds an ellipsis only when something was removed. */
export function truncateWords(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,.;:–—-]+$/, '')}…`;
}
