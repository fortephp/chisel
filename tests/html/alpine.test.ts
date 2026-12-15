import { describe, it } from "vitest";
import { formatEqual } from "../helpers.js";

describe("html/alpine", () => {
  it("formats multiline x-data object and alpine expressions", async () => {
    const input = `<div
    x-data="{
        search: '',
 
        items: ['foo', 'bar', 'baz'],
 
        get filteredItems() {
            return this.items.filter(
                i => i.startsWith(this.search)
            )
        }
    }"
>
    <input x-model="search" placeholder="Search...">
 
    <ul>
        <template x-for="item in filteredItems" :key="item">
            <li x-text="item"></li>
        </template>
    </ul>
</div>
`;

    const expected = `<div
  x-data="{
    search: '',

    items: ['foo', 'bar', 'baz'],

    get filteredItems() {
      return this.items.filter((i) => i.startsWith(this.search));
    },
  }"
>
  <input x-model="search" placeholder="Search..." />

  <ul>
    <template x-for="item in filteredItems" :key="item">
      <li x-text="item"></li>
    </template>
  </ul>
</div>
`;

    await formatEqual(input, expected);
  });

  it("formats alpine statement directives via statement parser", async () => {
    const input = `<button x-init="count = 0; setup()" x-on:click="count++; doThing(count)"></button>
`;

    const expected = `<button
  x-init="
    count = 0;
    setup();
  "
  x-on:click="
    count++;
    doThing(count);
  "
></button>
`;

    await formatEqual(input, expected);
  });

  it("keeps shorthand event attributes as attributes", async () => {
    const input = `<div class="relative max-lg:hidden" @mouseenter="openDocs()" @mouseleave="scheduleDocsClose()"></div>
`;

    const expected = `<div
  class="relative max-lg:hidden"
  @mouseenter="openDocs()"
  @mouseleave="scheduleDocsClose()"
></div>
`;

    await formatEqual(input, expected);
  });

  it("keeps structural Blade-looking Alpine event code stable", async () => {
    const input = `<button @click="@if($ready) submit(@json($payload)); @else fallback = \`literal @if\`; @endif"></button>
`;

    const expected = `<button
  @click="@if($ready) submit(@json($payload)); @else fallback = \`literal @if\`; @endif"
></button>
`;

    await formatEqual(input, expected, { bladePhpFormatting: "safe" });
  });

  it("skips Alpine directive formatting when value contains Blade raw echo", async () => {
    const input = `<div x-data="{!! $raw !!}"></div>\n`;

    await formatEqual(input, input);
  });

  it("keeps x-mask patterns as written", async () => {
    // Alpine reads x-mask as a literal pattern, not JavaScript: "9999-999" must not
    // become the subtraction "9999 - 999".
    for (const mask of ["9999-999", "99/99/9999", "aa-9999", "(999) 999-9999"]) {
      await formatEqual(`<input x-mask="${mask}" />\n`, `<input x-mask="${mask}" />\n`);
    }

    await formatEqual(
      `<input x-mask.fill="99/99/9999" />\n`,
      `<input x-mask.fill="99/99/9999" />\n`,
    );
  });

  it("still formats x-mask:dynamic as an expression", async () => {
    await formatEqual(
      `<input x-mask:dynamic="$input.startsWith('34')?'9999':'99'" />\n`,
      `<input x-mask:dynamic="$input.startsWith('34') ? '9999' : '99'" />\n`,
    );
  });
});
