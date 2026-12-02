export type Entry = { path: string; title: string; desc: string; text: string };
export type Hit = Entry & { score: number; snippet: string };

const words = (s: string) => s.toLowerCase().match(/[a-z0-9]{2,}/g) ?? [];

const snippetOf = (text: string, terms: string[]) => {
  const flat = text.replace(/\s+/g, ' ');
  const at = Math.min(...terms.map((t) => flat.toLowerCase().indexOf(t)).filter((i) => i >= 0), flat.length);
  const from = Math.max(0, flat.lastIndexOf('. ', at) + 2 || 0);
  return flat.slice(from, from + 200).trim();
};

export function rank(entries: Entry[], query: string, limit = 5): Hit[] {
  const terms = [...new Set(words(query))];
  if (!terms.length) return [];
  return entries
    .map((e) => {
      const title = e.title.toLowerCase(), desc = e.desc.toLowerCase(), text = e.text.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (title.includes(t)) score += 5;
        if (desc.includes(t)) score += 3;
        if (e.path.includes(t)) score += 2;
        score += Math.min(5, text.split(t).length - 1);
      }
      return { ...e, score, snippet: score ? snippetOf(e.text, terms) : '' };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path))
    .slice(0, limit);
}

export function renderResults(query: string, hits: Hit[], origin: string) {
  const head = `# Search results for: ${query}\n\n`;
  if (!query) return `${head}Add a query: ${origin}/.well-known/search?q={query}\n`;
  if (!hits.length) return `${head}No pages matched. Every page is listed at ${origin}/llms.txt\n`;
  return head + hits.map((h, i) => `${i + 1}. [${h.title.replace(/ \| a6n$/, '')}](${origin}${h.path}index.md)\n   ${h.desc}\n   ${h.snippet}\n`).join('\n');
}
