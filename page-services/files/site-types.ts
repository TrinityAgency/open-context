// The website kit's shared vocabulary: only the declarations this template uses, copied word for word.
export const VOCAB_VERSION = 1;

export type LinkItem = { href: string; label: string };
export type NavItem = LinkItem & { children?: LinkItem[] };
export type ImageRef = { src: string; alt: string; width: number; height: number };
