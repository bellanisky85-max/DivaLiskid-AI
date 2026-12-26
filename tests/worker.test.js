import test from "node:test";
import assert from "node:assert/strict";
import { classifyDivaTask, selectSelfImprovementFiles } from "../worker.js";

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
  ]), []);
  assert.deepEqual(selectSelfImprovementFiles(null), []);
});
