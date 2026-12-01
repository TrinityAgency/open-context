// The dashboard's own rules for a post body, run after the blog's (the blog-content part checks what a post may load).
// A post written in the repository is code its owner wrote; a body written through a form is not: MDX would run a
// `{ }` expression on the server (in the preview, and at the site's build), and a component the blog does not know
// would stop the build. So a body the dashboard saves or previews is Markdown and HTML elements with text attributes:
//
// - `{ }` may hold a comment only (`{/* a note */}`);
// - an element is an HTML element by name (lowercase letters, digits and hyphens), never a component (`<Callout>`,
//   `<Box.Item>`) nor a camelCase SVG element (`feImage` loads its href);
// - an attribute is text or bare (`hidden`), never an expression or a spread, never an event handler (`on…`), `style`
//   (React draws only an object there) or `dangerouslySetInnerHTML`.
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
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: BodyNode[];
  position?: { start: { line: number } };
  data?: { estree?: { body?: unknown[] } };
};

const ELEMENT = /^[a-z][a-z0-9-]*$/;
const REFUSED_ATTRIBUTE = /^(?:on.*|style|dangerouslysetinnerhtml)$/i;

/** The remark plugin: `[remarkBodyRules, { file }]` among compileMdx's remarkPlugins. */
export function remarkBodyRules({ file }: { file: string }) {
  return (tree: BodyNode) => {
    const refuse = (node: BodyNode, code: BodyCode, what: string): never => {
      throw new BodyRefusal(file, node.position?.start.line, code, what);
    };
    const walk = (node: BodyNode) => {
      if (node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression') {
        // A comment-only expression parses to a program without statements.
        const body = node.data?.estree?.body;
        if (!Array.isArray(body) || body.length > 0) refuse(node, 'bodyExpression', '{ } holds code, which the dashboard does not write');
      }
      if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        // A fragment (`<>…</>`) has no name.
        if (typeof node.name === 'string' && !ELEMENT.test(node.name)) refuse(node, 'bodyComponent', `<${node.name}> is not an HTML element`);
        for (const attribute of node.attributes ?? []) {
          const name = attribute.name ?? '';
          const text = attribute.value === null || attribute.value === undefined || typeof attribute.value === 'string';
          if (attribute.type !== 'mdxJsxAttribute' || !text || REFUSED_ATTRIBUTE.test(name)) {
            refuse(node, 'bodyAttribute', `${name || '{…}'}: an attribute is text, never code, an event handler or a style`);
          }
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
