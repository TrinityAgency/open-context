// The dashboard's settings: where it is served and where the blog it edits keeps its files (paths from the project's
// root, with `/`). A starter keeps one blog per language: set blogDir to content/blog/<locale> there.
export const LOCALE = 'en' as 'en' | 'de';

export const ADMIN = {
  base: '/admin/blog',
  blogDir: 'content/blog',
  imageDir: 'public/blog',
  imageBase: '/blog',
  siteName: 'Samplework Inc.',
};

// Every page of the dashboard: its title, and never in a search engine's index.
export const META: Record<'en' | 'de', { title: string; description: string; robots: { index: false; follow: false } }> = {
  en: { title: 'Blog admin', description: 'Write and edit the blog’s posts.', robots: { index: false, follow: false } },
  de: { title: 'Blog-Verwaltung', description: 'Beiträge des Blogs schreiben und bearbeiten.', robots: { index: false, follow: false } },
};
