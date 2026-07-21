import assert from "node:assert/strict";
import JSZip from "jszip";
import { exportObsidianVault, generateObsidianMarkdown, getObsidianFilename, isExportAllowed } from "../../src/obsidianExport";
import { StudyLog } from "../../src/types";

const ready: StudyLog = {
  id: "ready",
  date: "2026-07-10",
  title: "DPO: Loss / Derivation",
  category: "LLM 微调与对齐",
  content: "DPO derivation notes",
  latexCode: "\\mathcal{L}_{DPO}",
  summary: "Preference optimization summary.",
  studyHours: 2,
  isLeetcode: false,
  logicCheckPassed: true,
  exportStatus: "export_ready",
};
const draft: StudyLog = { ...ready, id: "draft", title: "Private Draft", exportStatus: "ai_draft", logicCheckPassed: false };

assert.equal(isExportAllowed("export_ready"), true);
assert.equal(isExportAllowed("ai_draft"), false);
assert.equal(getObsidianFilename(ready), "DPO-Loss-Derivation.md");
const markdown = generateObsidianMarkdown(ready);
assert.ok(markdown.startsWith("---\n"));
assert.ok(markdown.includes("has_latex: true"));

const blob = await exportObsidianVault([ready, draft], "Smoke-Vault");
const zip = await JSZip.loadAsync(await blob.arrayBuffer());
const paths = Object.keys(zip.files);
assert.ok(paths.some((path) => path.endsWith("DPO-Loss-Derivation.md")));
assert.ok(!paths.some((path) => path.includes("Private-Draft")), "draft notes must not be exported");

console.log("obsidian-export.eval passed");
