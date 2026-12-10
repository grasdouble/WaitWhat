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

const frenchThemes: Record<string, string> = {
  'ai-harness': 'Environnements d’agents IA',
  'ai-models': 'Modèles d’IA',
  'ai-orchestration': 'Orchestration IA',
  'ai-tooling': 'Outils IA',
  'developer-tooling': 'Outils de développement',
  'testing-and-verification': 'Tests et vérification',
  'web-frameworks': 'Frameworks web',
};

export function humanizeTheme(theme: string, language: 'en' | 'fr' = 'en') {
  if (language === 'fr' && frenchThemes[theme]) return frenchThemes[theme];
  return theme
    .split(/[-_\s]+/)
    .map((part) => acronyms[part.toLowerCase()] ?? `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}
