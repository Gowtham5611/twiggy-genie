import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Twiggy Genie — The Kitchen Pass',
    short_name: 'Twiggy Genie',
    description:
      'Safe AI food ordering over remote MCP with code-enforced diet, allergen, budget, and injection guardrails.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f1e5',
    theme_color: '#1b1917',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
