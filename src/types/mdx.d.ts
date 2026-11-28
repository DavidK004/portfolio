declare module "*.mdx" {
  import type { MDXContent } from "mdx/types";

  export const frontmatter: unknown;
  const content: MDXContent;
  export default content;
}
