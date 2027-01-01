// This repo's own rules. `../anti-slop` is copied code.
import { defineRule, eslintCompatPlugin } from "../anti-slop/plugins.ts";

// The parts of an ESTree node that are read here, so the repo needs no package for its types.
type Syntax = {
  type: string;
  value?: string | number | boolean | RegExp | null;
  name?: string;
  left?: Syntax;
  right?: Syntax;
  property?: Syntax;
  arguments?: Array<Syntax>;
  quasis?: Array<{ value: { raw: string } }>;
};
type Call = { callee: Syntax; arguments: Array<Syntax> };
type RuleContext = { report: (found: { node: Call; messageId: "fetch" }) => void };

// `/api` and `/auth` are the Worker's, also behind an origin in a template, a sum, or a `new URL`.
const ourApi = /^\/(api|auth)\//;

function namesOurApi(url: Syntax | undefined): boolean {
  if (url?.type === "Literal") {
    return ourApi.test(String(url.value));
  }
  if (url?.type === "BinaryExpression") {
    return namesOurApi(url.left) || namesOurApi(url.right);
  }
  if (url?.type === "NewExpression") {
    return namesOurApi(url.arguments?.[0]);
  }
  return url?.quasis?.some((part) => ourApi.test(part.value.raw)) ?? false;
}

const noApiFetch = defineRule({
  meta: {
    type: "problem",
    docs: { description: "Call our API through the client derived from the contract." },
    messages: {
      fetch:
        "Do not write a fetch to our API. Call it through the client derived from packages/protocol.",
    },
  },
  createOnce(context: RuleContext) {
    return {
      CallExpression(node: Call) {
        const name =
          node.callee.type === "Identifier" ? node.callee.name : node.callee.property?.name;
        if (name === "fetch" && namesOurApi(node.arguments[0])) {
          context.report({ node, messageId: "fetch" });
        }
      },
    };
  },
});

export default eslintCompatPlugin({
  meta: { name: "laris" },
  rules: { "no-api-fetch": noApiFetch },
});
