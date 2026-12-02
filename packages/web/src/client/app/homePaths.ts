const homeDirectory = /(?<![^\s"'(])(?:\/Users\/[^/\s]+|\/home\/[^/\s]+|[A-Za-z]:\\Users\\[^\\\s]+)(?=[\\/\s.,)"']|$)/g;

export function withHomeShortened(text: string): string {
  return text.replace(homeDirectory, "~");
}
