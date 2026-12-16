import type { Doc, Options } from "prettier";
import { doc } from "prettier";
import type { WrappedNode } from "../types.js";
import { TokenType } from "../lexer/types.js";
import { isScriptLikeTag } from "../node-predicates.js";
import { getEchoSpacingMode } from "./blade-options.js";
import { replaceEndOfLine } from "./doc-utils.js";
import {
  getEchoDelimiters,
  isEchoClosed,
  normalizeMultilineEchoIndentText,
} from "./echo-normalization.js";
import { fullText } from "./utils.js";

const { hardline } = doc.builders;

export function printEcho(node: WrappedNode, options: Options): Doc {
  if (!isEchoClosed(node)) {
    return trimTrailingWhitespace(fullText(node));
  }

  const spacing = getEchoSpacingMode(options);
  if (spacing === "preserve") {
    const raw = fullText(node);
    return shouldNormalizeMultilineEchoIndent(node, options)
      ? replaceEndOfLine(normalizeMultilineEchoIndentText(node, raw, options), hardline)
      : raw;
  }

  const content = getEchoContent(node);
  if (content === null) {
    return fullText(node);
  }

  const trimmed = content.trim();
  const { open, close } = getEchoDelimiters(node) ?? { open: "{{", close: "}}" };

  if (trimmed.length === 0) {
    return spacing === "tight" ? `${open}${close}` : `${open} ${close}`;
  }

  if (trimmed.includes("\n")) {
    const raw = `${open}\n${trimmed}\n${close}`;
    return shouldNormalizeMultilineEchoIndent(node, options)
      ? replaceEndOfLine(normalizeMultilineEchoIndentText(node, raw, options), hardline)
      : raw;
  }

  if (spacing === "tight") {
    return `${open}${trimmed}${close}`;
  }

  return `${open} ${trimmed} ${close}`;
}

function getEchoContent(node: WrappedNode): string | null {
  const start = node.flat.tokenStart;
  const end = start + node.flat.tokenCount;
  const tokens = node.buildResult.tokens;
  const parts: string[] = [];

  for (let i = start; i < end; i++) {
    const token = tokens[i];
    if (token.type === TokenType.EchoContent) {
      parts.push(node.source.slice(token.start, token.end));
    }
  }

  if (parts.length === 0) return null;
  return parts.join("");
}

function shouldNormalizeMultilineEchoIndent(node: WrappedNode, options: Options): boolean {
  const raw = fullText(node);
  return (
    !!node.parent &&
    isScriptLikeTag(node.parent, options) &&
    (raw.includes("\n") || raw.includes("\r"))
  );
}

function trimTrailingWhitespace(value: string): string {
  return value.replace(/\s+$/u, "");
}
