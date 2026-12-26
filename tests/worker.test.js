import test from "node:test";
import assert from "node:assert/strict";
import { classifyDivaTask, selectSelfImprovementFiles, applyDivaUnifiedDiff, isValidDivaRepositoryName, extractDivaNativeText, divaNativeModelName, DIVA_NATIVE_MODEL_DEFAULT } from "../worker.js";

test("Diva Core classifies coding work", () => {
  assert.equal(classifyDivaTask("Please debug this React API bug"), "coding");
});

test("Diva Core classifies research work", () => {
  assert.equal(classifyDivaTask("Compare evidence and investigate this topic"), "research");
});

test("Diva Core classifies creative generation requests", () => {
  assert.equal(classifyDivaTask("Create an image illustration"), "image_creation");
  assert.equal(classifyDivaTask("Make a short video animation"), "video_creation");
});

test("unknown requests use the general workflow", () => {
  assert.equal(classifyDivaTask("Hello there"), "general");
});

test("repository inspection selects only approved project files in stable order", () => {
  const tree = [
    { path: "worker.js", type: "blob" },
    { path: "package.json", type: "blob" },
    { path: "private.env", type: "blob" },
    { path: "src/App.jsx", type: "blob" },
    { path: "src/assets", type: "tree" }
  ];
  assert.deepEqual(selectSelfImprovementFiles(tree), [
    "package.json", "worker.js", "src/App.jsx"
  ]);
});

test("repository inspection ignores unexpected paths and malformed tree data", () => {
  assert.deepEqual(selectSelfImprovementFiles([
    { path: "../../secrets.txt", type: "blob" },
    { path: "src/unknown.jsx", type: "blob" }
  ]), ["src/unknown.jsx"]);
  assert.deepEqual(selectSelfImprovementFiles(null), []);
});


test("self-improvement diff applies only when context matches exactly", () => {
  const source = new Map([["worker.js", "line one\nold line\nline three\n"]]);
  const patch = [
    "--- a/worker.js",
    "+++ b/worker.js",
    "@@ -1,3 +1,3 @@",
    " line one",
    "-old line",
    "+new line",
    " line three"
  ].join("\n");
  const changed = applyDivaUnifiedDiff(source, patch, new Set(["worker.js"]));
  assert.equal(changed[0].content, "line one\nnew line\nline three\n");
});

test("self-improvement diff rejects stale context and unapproved paths", () => {
  const source = new Map([["worker.js", "actual source\n"]]);
  const stale = ["--- a/worker.js", "+++ b/worker.js", "@@ -1 +1 @@", "-different source", "+replacement"].join("\n");
  assert.throws(() => applyDivaUnifiedDiff(source, stale, new Set(["worker.js"])), /mismatch/);
  const unsafe = ["--- a/private.env", "+++ b/private.env", "@@ -1 +1 @@", "-secret", "+changed"].join("\n");
  assert.throws(() => applyDivaUnifiedDiff(source, unsafe, new Set(["worker.js"])), /Unsupported path/);
});

test("GitHub repository names must be owner/repository slugs", () => {
  assert.equal(isValidDivaRepositoryName("bellanisky85-max/DivaLiskid-AI"), true);
  assert.equal(isValidDivaRepositoryName("owner/repo.name"), true);
  assert.equal(isValidDivaRepositoryName("https://github.com/owner/repo"), false);
  assert.equal(isValidDivaRepositoryName("../other/repo"), false);
  assert.equal(isValidDivaRepositoryName("owner"), false);
});

test("repository inspection discovers common files in other project layouts", () => {
  const selected = selectSelfImprovementFiles([
    { path: "index.html", type: "blob", size: 1200 },
    { path: "style.css", type: "blob", size: 500 },
    { path: "script.js", type: "blob", size: 900 },
    { path: "src/main.jsx", type: "blob", size: 1000 },
    { path: "node_modules/react/index.js", type: "blob", size: 50 },
    { path: ".env", type: "blob", size: 20 },
    { path: "private-key.json", type: "blob", size: 20 }
  ]);
  assert.ok(selected.includes("index.html"));
  assert.ok(selected.includes("script.js"));
  assert.ok(!selected.includes("node_modules/react/index.js"));
  assert.ok(!selected.includes(".env"));
  assert.ok(!selected.includes("private-key.json"));
});

test("Diva Core recognizes identity questions before generic learning rules", () => {
  assert.equal(classifyDivaTask("Who are you?"), "self_description");
  assert.equal(classifyDivaTask("What model are you?"), "self_description");
  assert.equal(classifyDivaTask("Explain how photosynthesis works"), "learning");
});

test("Diva Native Engine extracts text from supported Workers AI response shapes", () => {
  assert.equal(extractDivaNativeText({ response: "Hello Diva" }), "Hello Diva");
  assert.equal(extractDivaNativeText({ choices: [{ message: { content: "Hello chat" } }] }), "Hello chat");
  assert.equal(extractDivaNativeText({ response: [{ text: "Hello " }, { text: "world" }] }), "Hello \\nworld");
  assert.equal(extractDivaNativeText({ response: "" }), "");
});

test("Diva Native Engine uses the default open-weight model and rejects unsafe model identifiers", () => {
  assert.equal(divaNativeModelName(""), DIVA_NATIVE_MODEL_DEFAULT);
  assert.equal(divaNativeModelName("@cf/google/gemma-4-26b-a4b-it"), DIVA_NATIVE_MODEL_DEFAULT);
  assert.equal(divaNativeModelName("https://attacker.example/model"), DIVA_NATIVE_MODEL_DEFAULT);
});
