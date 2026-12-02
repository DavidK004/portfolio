export function formatTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    if (!Object.hasOwn(values, key)) {
      throw new Error(`Missing value for template placeholder {${key}}`);
    }
    return String(values[key]);
  });
}

export function splitAtPlaceholder(template: string, key: string): [before: string, after: string] {
  const parts = template.split(`{${key}}`);
  if (parts.length !== 2) {
    throw new Error(`Template must contain {${key}} exactly once`);
  }
  return [parts[0], parts[1]];
}
