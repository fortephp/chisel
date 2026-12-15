import { describe, expect, it } from "vitest";
import { formatWithPasses } from "../helpers.js";

// Browsers ignore one newline right after <pre>, <textarea> and <listing>. The
// formatter strips it and prints it back. With a Blade directive in the opening
// tag, the strip looked at the directive instead of the content, so every pass
// added another newline, and the second one renders as a blank line.
describe("html/ignorable-first-lf-opening-tag-directives", () => {
  it("keeps one leading newline in <pre> with an attribute directive", async () => {
    const input = `<pre @class(["code", "highlighted" => $highlight])>
function example() {
    return 42;
}
</pre>
`;

    const expected = `<pre @class (["code", "highlighted" => $highlight])>
function example() {
    return 42;
}
</pre>
`;

    const output = await formatWithPasses(input, {}, { passes: 4, assertIdempotent: true });

    expect(output).toBe(expected);
  });

  it("keeps one leading newline in <textarea> and nested <pre>", async () => {
    const cases = [
      [
        `<textarea @class(["a" => $b])>\nline one\n</textarea>\n`,
        `<textarea @class (["a" => $b])>\nline one\n</textarea>\n`,
      ],
      [
        `<div>\n    <pre @style(["color: red" => $r])>\nline one\n</pre>\n</div>\n`,
        `<div>\n  <pre @style (["color: red" => $r])>\nline one\n</pre\n  >\n</div>\n`,
      ],
    ];

    for (const [input, expected] of cases) {
      const output = await formatWithPasses(input, {}, { passes: 4, assertIdempotent: true });

      expect(output).toBe(expected);
    }
  });

  it("formats <pre> with an attribute directive like <pre> with a plain attribute", async () => {
    const content = "line one\nline two</pre>\n";

    const withDirective = await formatWithPasses(
      `<pre @class(["a" => $b])>${content}`,
      {},
      {
        passes: 4,
        assertIdempotent: true,
      },
    );
    const withAttribute = await formatWithPasses(
      `<pre class="x">${content}`,
      {},
      {
        passes: 4,
        assertIdempotent: true,
      },
    );

    expect(withDirective.replace('@class (["a" => $b])', 'class="x"')).toBe(withAttribute);
  });
});
