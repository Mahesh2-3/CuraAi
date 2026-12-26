/**
 * Normalizes AI-returned Markdown strings before passing them to react-markdown.
 * Handles double-escaped newlines/quotes from JSON LLM responses and accidental
 * outer markdown code fences.
 */
export function normalizeMarkdown(raw) {
  if (typeof raw !== "string") return "";

  let text = raw.trim();

  // Strip an outer ```markdown ... ``` or ``` ... ``` wrapper if the entire reply is fenced
  const fencedMatch = text.match(/^```(?:markdown|md)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  if (fencedMatch) {
    text = fencedMatch[1].trim();
  }

  // Convert literal escaped newline sequences (\\n) emitted by JSON LLM responses
  if (text.includes("\\n")) {
    text = text.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
  }

  // Convert literal escaped tabs and quotes if present
  if (text.includes("\\t")) {
    text = text.replace(/\\t/g, "\t");
  }
  if (text.includes('\\"')) {
    text = text.replace(/\\"/g, '"');
  }

  // Unescape markdown punctuation such as \*, \#, \_, etc.
  text = text.replace(/\\([#*_\-`>![\]()])/g, "$1");

  return text;
}
