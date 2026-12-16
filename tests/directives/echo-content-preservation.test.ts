import { describe, expect, it } from "vitest";
import * as phpPlugin from "@prettier/plugin-php";
import bladePlugin from "../../src/index.js";
import { format } from "../helpers.js";

const withPhp = { plugins: [phpPlugin, bladePlugin], bladePhpFormatting: "safe" };

describe("directives/echo-content-preservation", () => {
  it.each([
    `{{ @l10n("x") }}`,
    `{!! @l10n("x") !!}`,
    `{{{ @l10n("x") }}}`,
    `{{ @if("x") }}`,
    `{{ @php("x") }}`,
    `{{ @verbatim("x") }}`,
  ])("keeps %s and the surrounding document unchanged", async (echo) => {
    const input = `<title>${echo}</title>
<div class="${echo}">a</div>
<div ${echo}>a</div>
<div data-${echo}="a">a</div>
<div title=${echo}>a</div>
@if ($a)
  ${echo}
@endif
<script>
  foo(${echo});
</script>
<p>${echo}</p>
{{-- prettier-ignore-start --}}
<p   class = "a" >b</p>
{{-- prettier-ignore-end --}}
<p>last</p>
`;

    expect(await format(input, { bladeEchoSpacing: "space" })).toBe(input);
    expect(await format(input, { ...withPhp, bladeEchoSpacing: "space" })).toBe(input);
  });

  it.each([
    ["{{ $x\n", "{{ $x\n"],
    ["{!! $x\n", "{!! $x\n"],
    ["{{ $x\n@if($y)\n<p>a</p>\n@endif\n", "{{ $x\n@if ($y)\n  <p>a</p>\n@endif\n"],
    [
      "{{ $x\n<?php echo 1; ?>\n<div><p>a</p></div>\n",
      "{{ $x\n<?php echo 1; ?>\n<div><p>a</p></div>\n",
    ],
  ])("does not close an unclosed echo and formats what follows: %j", async (input, expected) => {
    expect(await format(input, { bladeEchoSpacing: "space" })).toBe(expected);
    expect(await format(input, { ...withPhp, bladeEchoSpacing: "space" })).toBe(expected);
  });

  it.each([
    [
      `<div {{ e(@foo("x")) id="a">text</div>\n<p>{{ $y }}</p>\n<p>last</p>\n`,
      `<div {{ e(@foo ("x")) id="a">text</div>\n<p>{{ $y }}</p>\n<p>last</p>\n`,
    ],
    [
      `<div data-{{ @foo("x")="v" class="a">text</div>\n`,
      `<div data-{{ @foo ("x")="v" class="a">text</div>\n`,
    ],
    [
      `<div title="{{ $x {{{$y}}}" class="a">text</div>\n`,
      `<div title="{{ $x {{{ $y }}}" class="a">text</div>\n`,
    ],
  ])("keeps a tag with an unclosed echo intact: %j", async (input, expected) => {
    expect(await format(input, { bladeEchoSpacing: "space" })).toBe(expected);
  });
});
