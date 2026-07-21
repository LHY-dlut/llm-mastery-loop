import fs from "fs";
import path from "path";
import { KnowledgeChunk } from "../src/types";

const [, , inputDir, outputFile = "server/knowledge/knowledgeChunks.imported.json"] = process.argv;

if (!inputDir) {
  console.error("Usage: tsx scripts/import-llm-interview-note.ts <markdown-dir> [output-file]");
  process.exit(1);
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const collectMarkdownFiles = (dir: string): string[] => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return collectMarkdownFiles(fullPath);
    return entry.isFile() && /\.mdx?$/i.test(entry.name) ? [fullPath] : [];
  });
};

const splitMarkdown = (filePath: string): KnowledgeChunk[] => {
  const raw = fs.readFileSync(filePath, "utf-8");
  const lines = raw.split(/\r?\n/);
  const chunks: KnowledgeChunk[] = [];
  let currentTitle = path.basename(filePath, path.extname(filePath));
  let currentSection = "";
  let buffer: string[] = [];

  const flush = () => {
    const content = buffer.join("\n").replace(/```[\s\S]*?```/g, "").replace(/\s+/g, " ").trim();
    if (content.length < 80) {
      buffer = [];
      return;
    }
    chunks.push({
      id: `llm-note-${slugify(currentTitle)}-${slugify(currentSection || "section")}-${chunks.length + 1}`,
      sourceId: "llm_interview_note",
      documentId: slugify(path.basename(filePath, path.extname(filePath))),
      title: currentTitle,
      section: currentSection,
      content: content.slice(0, 1200),
      tags: [currentTitle, currentSection].filter(Boolean),
      sourceUrl: "https://github.com/wdndev/llm_interview_note",
      sourceType: "community_note",
      trustLevel: 2,
      verified: false,
      contentVersion: "llm-interview-note-import-v1",
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    buffer = [];
  };

  for (const line of lines) {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      if (heading[1].length === 1) currentTitle = heading[2].trim();
      else currentSection = heading[2].trim();
      continue;
    }
    buffer.push(line);
  }
  flush();
  return chunks;
};

const markdownFiles = collectMarkdownFiles(path.resolve(inputDir));
const chunks = markdownFiles.flatMap(splitMarkdown);
fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, JSON.stringify(chunks, null, 2), "utf-8");
console.log(`Imported ${chunks.length} chunks to ${outputFile}`);
