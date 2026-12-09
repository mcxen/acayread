import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const code = await readFile(path.join(root, "src/shared/ai.js"), "utf8");
const context = vm.createContext({ chrome: undefined, URL });
context.globalThis = context;
vm.runInContext(code, context);
const ACAY = context.ACAY;

test("normalizes common OpenAI-compatible endpoints", () => {
  assert.equal(
    ACAY.normalizeAiEndpoint("api.openai.com"),
    "https://api.openai.com/v1/chat/completions"
  );
  assert.equal(
    ACAY.normalizeAiEndpoint("https://api.deepseek.com/v1"),
    "https://api.deepseek.com/v1/chat/completions"
  );
  assert.equal(
    ACAY.normalizeAiEndpoint("http://127.0.0.1:11434/v1"),
    "http://127.0.0.1:11434/v1/chat/completions"
  );
  assert.equal(
    ACAY.normalizeAiEndpoint("https://example.com/custom/chat/completions"),
    "https://example.com/custom/chat/completions"
  );
});

test("builds a bounded TOC prompt and parses sections", () => {
  const messages = ACAY.buildAiTocMessages({
    title: "测试文章",
    description: "测试摘要",
    blocks: [
      { i: 0, tag: "p", text: "第一段" },
      { i: 1, tag: "h2", text: "第一节" },
      { i: 2, tag: "p", text: "第二段".repeat(200) }
    ],
    maxChars: 260
  });
  assert.equal(messages.length, 2);
  assert.match(messages[0].content, /sections/);
  assert.match(messages[1].content, /\[0\]/);
  assert.ok(messages[1].content.length < 600);

  const sections = ACAY.parseAiSections(`\`\`\`json
  {"sections":[
    {"title":"第一节","level":2,"index":0},
    {"title":"第二节","level":3,"index":1},
    {"title":"","level":2,"index":2},
    {"title":"越界","level":9,"index":99}
  ]}
  \`\`\``);
  assert.equal(sections.length, 3);
  assert.equal(sections[0].title, "第一节");
  assert.equal(sections[1].level, 3);
  assert.equal(sections[2].level, 4);
  assert.equal(ACAY.parseAiSections('{"sections":[{"title":"只有一个","index":0}]}'), null);
});

test("normalizes AI config and masks invalid origins", () => {
  const config = ACAY.normalizeAiConfig({
    enabled: 1,
    auto: false,
    endpoint: "https://api.deepseek.com/v1",
    model: " deepseek-chat ",
    apiKey: " sk-test ",
    maxChars: 999999
  });
  assert.equal(config.enabled, true);
  assert.equal(config.auto, false);
  assert.equal(config.model, "deepseek-chat");
  assert.equal(config.apiKey, "sk-test");
  assert.equal(config.maxChars, 20000);
  assert.equal(ACAY.aiEndpointOrigin(config.endpoint), "https://api.deepseek.com/*");
  assert.equal(ACAY.aiEndpointOrigin("not a url"), "https://api.openai.com/*");
});
