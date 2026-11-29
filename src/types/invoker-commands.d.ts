// Invoker commands (D-42): React 19.3's types don't know them yet. They're lowercase, so React passes them through as attributes.
import "react";

declare module "react" {
  // Declaration merging needs the same type parameter, even though these members don't use it.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ButtonHTMLAttributes<T> {
    command?: "show-modal" | "close" | "request-close" | undefined;
    commandfor?: string | undefined;
  }
}
