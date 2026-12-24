import { describe, expect, test } from "bun:test";
import { parseSync } from "vite";

// Text for players belongs in messages/id.json. This looks at JSX: text, strings rendered
// as children, the attributes a player sees or hears, and any other prop of a component
// whose string reads like text: a capital first letter or a space.
// shortcut: a string kept in a const and rendered by name passes. Move to a data flow
// check if one ever slips through.
const TEXT_ATTRIBUTES = new Set([
  "alt",
  "title",
  "placeholder",
  "label",
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "aria-valuetext",
]);
const STYLE_ATTRIBUTES = new Set(["class", "style"]);
const HAS_LETTER = /\p{L}/u;
// Tells text from an identifier such as "bag" or "wrong".
const READS_AS_TEXT = /^\s*\p{Lu}|\S\s+\S/u;

interface Node {
  type: string;
  [key: string]: unknown;
}

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value;

const childNodes = (node: Node): Array<Node> => Object.values(node).flat().filter(isNode);

const isString = (value: unknown): value is string => typeof value === "string";

/** The strings an expression can put on screen. */
function rendered(node: Node): Array<string> {
  // These strings are compared or passed on, never shown. Nested JSX is checked by visit().
  if (/^(BinaryExpression|CallExpression|MemberExpression|JSX)/.test(node.type)) {
    return [];
  }
  if (node.type === "ConditionalExpression") {
    return [node.consequent, node.alternate].filter(isNode).flatMap(rendered);
  }
  if (node.type === "Literal") {
    return isString(node.value) ? [node.value] : [];
  }
  if (node.type === "TemplateElement") {
    const { raw } = node.value as { raw: string };
    return [raw];
  }
  return childNodes(node).flatMap(rendered);
}

function visit(node: Node): Array<string> {
  const found: Array<string> = [];
  if (node.type === "JSXText") {
    found.push(String(node.value));
  }
  if (node.type === "JSXOpeningElement") {
    found.push(...attributeText(node));
  }
  if (node.type === "JSXElement" || node.type === "JSXFragment") {
    for (const child of childNodes(node)) {
      if (child.type === "JSXExpressionContainer") {
        found.push(...rendered(contents(child)));
      }
    }
  }
  return [...found, ...childNodes(node).flatMap(visit)];
}

const contents = (container: Node) => container.expression as Node;

function attributeText(element: Node): Array<string> {
  // A capital or a dot makes the tag a component: <Dialog>, <Menu.Item>.
  const tag = element.name as Node;
  const component = tag.type === "JSXMemberExpression" || /^\p{Lu}/u.test(String(tag.name));
  return (element.attributes as Array<Node>).flatMap((attribute) => {
    const { value } = attribute;
    if (attribute.type !== "JSXAttribute" || !isNode(value)) {
      return [];
    }
    const name = String((attribute.name as Node).name);
    const strings = rendered(value.type === "Literal" ? value : contents(value));
    if (TEXT_ATTRIBUTES.has(name)) {
      return strings;
    }
    if (!component || STYLE_ATTRIBUTES.has(name)) {
      return [];
    }
    return strings.filter((text) => READS_AS_TEXT.test(text));
  });
}

function playerText(filename: string, code: string): Array<string> {
  const { program, errors } = parseSync(filename, code);
  if (errors.length > 0) {
    throw new Error(`Cannot parse ${filename}: ${errors[0]?.message}`);
  }
  return visit(program as unknown as Node)
    .map((text) => text.trim())
    .filter((text) => HAS_LETTER.test(text));
}

test("no message calls a child wrong", async () => {
  const messages = `${import.meta.dir}/../messages`;
  const files = [...new Bun.Glob("*.json").scanSync(messages)];
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    expect(await Bun.file(`${messages}/${file}`).text()).not.toMatch(/salah|gagal/i);
  }
});

describe("player text", () => {
  test("finds hard-coded text", () => {
    const code = `const A = (p) => (
      <div class="box" role="img" aria-label="Jeda">
        Jumlah
        <span>{p.key === "del" ? "Hapus" : p.key}</span>
        <b title={\`Sisa \${p.n}\`}>{p.ok && "Oke"}</b>
        <Dialog action="Lanjut" body={p.ok ? "besok lagi" : p.body} />
      </div>
    );`;
    expect(playerText("a.tsx", code).sort()).toEqual([
      "Hapus",
      "Jeda",
      "Jumlah",
      "Lanjut",
      "Oke",
      "Sisa",
      "besok lagi",
    ]);
  });

  test("allows messages, numbers and symbols", () => {
    const code = `const A = (p) => (
      <div class={["a", { b: p.x === "c" }]} aria-label={m.pause()}>
        {p.price ?? "?"} + {m.hello({ name: "Bimo" })} = 12
        <StatusPill icon="bag" state={p.ok ? "wrong" : "right"} class="Big one" style="top: 0" />
      </div>
    );`;
    expect(playerText("a.tsx", code)).toEqual([]);
  });

  test("no component outside src/dev has text for players", async () => {
    const found: Array<string> = [];
    let files = 0;
    for await (const file of new Bun.Glob("**/*.tsx").scan(import.meta.dir)) {
      if (file.startsWith("dev/") || file.startsWith("paraglide/") || file.includes(".test.")) {
        continue;
      }
      files++;
      const code = await Bun.file(`${import.meta.dir}/${file}`).text();
      found.push(...playerText(file, code).map((text) => `${file}: ${text}`));
    }
    expect(files).toBeGreaterThan(0);
    expect(found).toEqual([]);
  });
});
