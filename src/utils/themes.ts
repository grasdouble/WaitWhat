const acronyms: Record<string, string> = {
  ai: 'AI',
  api: 'API',
  cli: 'CLI',
  http: 'HTTP',
  llm: 'LLM',
  mcp: 'MCP',
  ssr: 'SSR',
  ui: 'UI',
  url: 'URL',
};

export function humanizeTheme(theme: string) {
  return theme
    .split(/[-_\s]+/)
    .map((part) => acronyms[part.toLowerCase()] ?? `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}
