// The dashboard's own rules for a post body, run after the blog's (the blog-content part checks what a post may load).
// A post written in the repository is code its owner wrote; a body written through a form is not: MDX would run a
// `{ }` expression on the server (in the preview, and at the site's build), and React writes most attributes as given
// (it checks `href`, `src`, `action` and `formAction` by those exact names only). So a body the dashboard saves or
// previews holds only what is listed here, and everything else is refused:
//
// - `{ }` may hold a comment only (`{/* a note */}`);
// - an element is one of the HTML elements a post needs (ELEMENTS) or a custom element (`<sample-box>`): never a
//   component (`<Callout>`, `<Box.Item>`), a form or its controls, a frame, SVG or MathML (their animations re-point
//   links and load files);
// - an attribute is one of ATTRIBUTES, `aria-…` or `data-…`, in lower case, written as text or bare (`hidden`):
//   never an expression, a spread, an event handler, `style`, or a name in another case (`HREF`);
// - a link (`href`, a Markdown link or link definition) goes to a page of the site (`/…`, `../…`), a part of one
//   (`#…`), another site (`http:`, `https:`), an email address (`mailto:`) or a phone number (`tel:`).
//
// Each refusal names its line in the body, as the editor's text area counts.
import { BlogContentError } from '../_parts/blog-content/front-matter';

export type BodyCode = 'bodyExpression' | 'bodyComponent' | 'bodyAttribute';

/** A body the dashboard will not write; `code` names the rule (labels.ts says it in the dashboard's language). */
export class BodyRefusal extends BlogContentError {
  readonly code: BodyCode;

  constructor(file: string, line: number | undefined, code: BodyCode, what: string) {
    super(file, line, what);
    this.name = 'BodyRefusal';
    this.code = code;
  }
}

// The few mdast fields the rules read (mdast types are not a peer of this template).
type BodyNode = {
  type: string;
  name?: string | null;
  url?: string;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: BodyNode[];
  position?: { start: { line: number } };
  data?: { estree?: { body?: unknown[] } };
};

/** The HTML elements a body written here may hold: text, lists, tables, quotes, details, pictures and media. */
export const ELEMENTS: ReadonlySet<string> = new Set([
  'a', 'abbr', 'address', 'article', 'aside', 'audio', 'b', 'bdi', 'bdo', 'blockquote', 'br', 'caption', 'cite',
  'code', 'col', 'colgroup', 'dd', 'del', 'details', 'dfn', 'div', 'dl', 'dt', 'em', 'figcaption', 'figure', 'footer',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'i', 'img', 'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'picture',
  'pre', 'q', 'rp', 'rt', 'ruby', 's', 'samp', 'section', 'small', 'source', 'span', 'strong', 'sub', 'summary', 'sup',
  'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'time', 'tr', 'track', 'u', 'ul', 'var', 'video', 'wbr',
]);

/** The attributes (in lower case) such an element may carry; none of them runs script or calls another host. */
export const ATTRIBUTES: ReadonlySet<string> = new Set([
  'abbr', 'alt', 'cite', 'class', 'colspan', 'controls', 'datetime', 'decoding', 'default', 'dir', 'headers', 'height',
  'hidden', 'href', 'hreflang', 'id', 'kind', 'label', 'lang', 'loading', 'loop', 'media', 'muted', 'open',
  'playsinline', 'poster', 'preload', 'rel', 'reversed', 'role', 'rowspan', 'scope', 'sizes', 'span', 'src', 'srclang',
  'srcset', 'start', 'target', 'title', 'translate', 'type', 'value', 'width',
]);

const CUSTOM_ELEMENT = /^[a-z][a-z0-9]*-[a-z0-9-]*$/;
const ARIA_OR_DATA = /^(?:aria|data)-[a-z0-9-]+$/;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const LINK_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

/**
 * Whether a link's address is one a body written here may hold. Browsers drop tabs and line breaks anywhere in an
 * address and spaces and control characters at its ends, so the scheme is read as they read it.
 */
export function isAllowedLink(address: string): boolean {
  const joined = address.replace(/[\t\n\r]/g, '');
  let start = 0;
  let end = joined.length;
  while (start < end && joined.charCodeAt(start) <= 0x20) start += 1;
  while (end > start && joined.charCodeAt(end - 1) <= 0x20) end -= 1;
  const scheme = SCHEME.exec(joined.slice(start, end))?.[1];
  return scheme === undefined || LINK_SCHEMES.has(scheme.toLowerCase());
}

/** The remark plugin: `[remarkBodyRules, { file }]` among compileMdx's remarkPlugins. */
export function remarkBodyRules({ file }: { file: string }) {
  return (tree: BodyNode) => {
    const refuse = (node: BodyNode, code: BodyCode, what: string): never => {
      throw new BodyRefusal(file, node.position?.start.line, code, what);
    };
    const link = (node: BodyNode, where: string, address: string) => {
      if (!isAllowedLink(address)) {
        refuse(node, 'bodyAttribute', `${where} ${address}: a link goes to a page, a part of one, another site (http:, https:), an email address (mailto:) or a phone number (tel:)`);
      }
    };
    const walk = (node: BodyNode) => {
      if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
        // A comment-only expression parses to a program without statements.
        const body = node.data?.estree?.body;
        if (!Array.isArray(body) || body.length > 0) refuse(node, 'bodyExpression', '{ } holds code, which the dashboard does not write');
      }
      if (node.type === 'link' || node.type === 'definition') link(node, node.type, node.url ?? '');
      if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        // A fragment (`<>…</>`) has no name.
        if (typeof node.name === 'string' && !ELEMENTS.has(node.name) && !CUSTOM_ELEMENT.test(node.name)) {
          refuse(node, 'bodyComponent', `<${node.name}> is not an element a post written here holds`);
        }
        for (const attribute of node.attributes ?? []) {
          const name = attribute.name ?? '';
          const text = attribute.value === null || attribute.value === undefined || typeof attribute.value === 'string';
          const listed = ATTRIBUTES.has(name) || ARIA_OR_DATA.test(name);
          if (attribute.type !== 'mdxJsxAttribute' || !text || !listed) {
            refuse(node, 'bodyAttribute', `${name || '{…}'}: an attribute is one of the usual ones, in lower case and as text, never code, an event handler or a style`);
          }
          if (name === 'href' && typeof attribute.value === 'string') link(node, 'href', attribute.value);
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
