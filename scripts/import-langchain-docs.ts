import fs from "fs";
import path from "path";
import { KnowledgeChunk } from "../src/types";

const urls = [
  "https://docs.langchain.com/oss/python/langchain/overview",
  "https://docs.langchain.com/oss/python/langchain/agents",
  "https://docs.langchain.com/oss/python/langchain/tools",
  "https://docs.langchain.com/oss/python/langchain/structured-output",
  "https://docs.langchain.com/oss/python/langchain/retrieval",
  "https://docs.langchain.com/oss/python/langchain/memory",
];

const outputFile = process.argv[2] || "server/knowledge/langchainDocs.imported.json";

const stripHtml = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const main = async () => {
  const chunks: KnowledgeChunk[] = [];
  for (const url of urls) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
    const text = stripHtml(await response.text());
    const title = url.split("/").filter(Boolean).pop() || "langchain-doc";
    const paragraphs = text.match(/.{300,1000}(?=\s|$)/g) || [text.slice(0, 1000)];
    paragraphs.slice(0, 4).forEach((content, index) => {
      chunks.push({
        id: `langchain-${slugify(title)}-${index + 1}`,
        sourceId: "langchain_docs",
        documentId: `langchain-${slugify(title)}`,
        title: `LangChain ${title}`,
        section: `Imported section ${index + 1}`,
        content,
        tags: ["LangChain", title],
        track: "agent_engineering",
        sourceUrl: url,
        sourceType: "official_docs",
        trustLevel: 5,
        verified: true,
        checkedAt: new Date().toISOString().slice(0, 10),
        contentVersion: "langchain-live-import-v1",
        updatedAt: new Date().toISOString().slice(0, 10),
      });
    });
  }

  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, JSON.stringify(chunks, null, 2), "utf-8");
  console.log(`Imported ${chunks.length} chunks to ${outputFile}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
