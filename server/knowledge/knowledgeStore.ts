import fs from "fs";
import path from "path";
import MiniSearch from "minisearch";
import { KnowledgeChunk } from "../../src/types";
import { sourceRegistry } from "./sourceRegistry";

export const KNOWLEDGE_VERSION = "2026.07.11-github-sources-v1";

export interface KnowledgeSearchInput {
  query: string;
  sourceRefs?: string[];
  sourceId?: string;
  track?: string;
  tags?: string[];
  limit?: number;
  onlyBoundSources?: boolean;
}

const knowledgeFile = path.join(process.cwd(), "server", "knowledge", "knowledgeChunks.json");

const sourceDefaults: Record<string, { sourceType: NonNullable<KnowledgeChunk["sourceType"]>; trustLevel: NonNullable<KnowledgeChunk["trustLevel"]> }> = {
  official_paper: { sourceType: "paper", trustLevel: 5 },
  langchain_docs: { sourceType: "official_docs", trustLevel: 4 },
  llm_interview_note: { sourceType: "community_note", trustLevel: 3 },
  junvate_intern_guide: { sourceType: "community_note", trustLevel: 3 },
  junvate_feishu: { sourceType: "community_note", trustLevel: 2 },
  baititong: { sourceType: "structured_dataset", trustLevel: 3 },
  grandmaster_bootcamp: { sourceType: "course_outline", trustLevel: 2 },
  uploaded_ml_interview_outline: { sourceType: "course_outline", trustLevel: 1 },
  sklearn_docs: { sourceType: "official_docs", trustLevel: 4 },
  pytorch_official_tutorials: { sourceType: "official_code", trustLevel: 5 },
  happy_llm: { sourceType: "community_note", trustLevel: 3 },
  genai_for_beginners: { sourceType: "official_docs", trustLevel: 4 },
  prompt_engineering_guide: { sourceType: "community_note", trustLevel: 3 },
  rag_from_scratch: { sourceType: "official_docs", trustLevel: 4 },
  llama_index_official: { sourceType: "official_code", trustLevel: 5 },
  litellm: { sourceType: "official_code", trustLevel: 4 },
  gpu_puzzles: { sourceType: "community_note", trustLevel: 3 },
  langfuse: { sourceType: "official_code", trustLevel: 4 },
  owasp_llm_top10: { sourceType: "official_docs", trustLevel: 5 },
};

const normalizeChunk = (chunk: KnowledgeChunk): KnowledgeChunk => {
  const defaults = sourceDefaults[chunk.sourceId] || { sourceType: "community_note" as const, trustLevel: 2 as const };
  const registryEntry = sourceRegistry[chunk.sourceId as keyof typeof sourceRegistry];
  const registryRole = registryEntry && "sourceRole" in registryEntry ? registryEntry.sourceRole : undefined;
  return {
    ...chunk,
    sourceType: chunk.sourceType || defaults.sourceType,
    trustLevel: chunk.trustLevel || defaults.trustLevel,
    checkedAt: chunk.checkedAt || chunk.updatedAt || KNOWLEDGE_VERSION,
    contentVersion: chunk.contentVersion || `${chunk.documentId}:${chunk.updatedAt || KNOWLEDGE_VERSION}`,
    verifiedBy: chunk.verifiedBy || (chunk.verified ? [registryEntry?.name || chunk.sourceId] : []),
    sourceRole: chunk.sourceRole || registryRole,
    freshnessWeight: chunk.freshnessWeight || ("freshnessWeight" in (registryEntry || {}) ? (registryEntry as any).freshnessWeight : undefined),
  };
};

const loadKnowledgeChunks = (): KnowledgeChunk[] => {
  try {
    return (JSON.parse(fs.readFileSync(knowledgeFile, "utf-8")) as KnowledgeChunk[]).map(normalizeChunk);
  } catch (error) {
    console.error("Failed to load knowledge chunks:", error);
    return [];
  }
};

const chunks = loadKnowledgeChunks();
const chunkById = new Map(chunks.map((chunk) => [chunk.id, chunk]));

export const getKnowledgeChunksByIds = (ids: string[]) => ids
  .map((id) => chunkById.get(id))
  .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk));

const searchIndex = new MiniSearch<KnowledgeChunk>({
  fields: ["title", "section", "content", "tags"],
  storeFields: ["id"],
  searchOptions: {
    boost: {
      title: 5,
      tags: 4,
      section: 3,
      content: 1,
    },
    fuzzy: 0.2,
    prefix: true,
  },
});

searchIndex.addAll(chunks);

const uniqueById = (items: KnowledgeChunk[]) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

const filterChunk = (chunk: KnowledgeChunk, input: KnowledgeSearchInput) => {
  if (input.sourceId && chunk.sourceId !== input.sourceId) return false;
  if (input.track && chunk.track && chunk.track !== input.track) return false;
  return true;
};

export const searchKnowledgeChunks = (input: KnowledgeSearchInput): KnowledgeChunk[] => {
  const limit = input.limit ?? 6;
  const exactMatches = (input.sourceRefs || [])
    .map((id) => chunkById.get(id))
    .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk))
    .filter((chunk) => filterChunk(chunk, input));

  if (input.onlyBoundSources && exactMatches.length > 0) {
    return uniqueById(exactMatches).slice(0, limit);
  }

  const query = [input.query, ...(input.tags || [])].filter(Boolean).join(" ");
  const searchResults = query.trim() ? searchIndex.search(query).slice(0, Math.max(limit * 3, 12)) : [];
  const relevanceById = new Map(searchResults.map((result) => [result.id, result.score]));
  const searched = query.trim()
    ? searchResults
        .map((result) => chunkById.get(result.id))
        .filter((chunk): chunk is KnowledgeChunk => Boolean(chunk))
        .filter((chunk) => filterChunk(chunk, input))
    : [];

  const tagMatched = chunks.filter((chunk) => {
    if (!filterChunk(chunk, input)) return false;
    if (!input.tags?.length) return false;
    return input.tags.some((tag) => chunk.tags.some((chunkTag) => chunkTag.toLowerCase().includes(tag.toLowerCase()) || tag.toLowerCase().includes(chunkTag.toLowerCase())));
  });

  const exactIds = new Set(exactMatches.map((chunk) => chunk.id));
  return uniqueById([...exactMatches, ...searched, ...tagMatched])
    .sort((a, b) => {
      if (exactIds.has(a.id) !== exactIds.has(b.id)) return exactIds.has(a.id) ? -1 : 1;
      const scoreA = (relevanceById.get(a.id) || 0) + a.trustLevel * 0.2 + (a.verified ? 0.25 : 0) + (a.sourceRole === "interview_hotspot" ? (a.freshnessWeight || 0) * 0.05 : 0);
      const scoreB = (relevanceById.get(b.id) || 0) + b.trustLevel * 0.2 + (b.verified ? 0.25 : 0) + (b.sourceRole === "interview_hotspot" ? (b.freshnessWeight || 0) * 0.05 : 0);
      return scoreB - scoreA;
    })
    .slice(0, limit);
};

export const getKnowledgeStats = () => ({
  version: KNOWLEDGE_VERSION,
  chunkCount: chunks.length,
  sourceCounts: chunks.reduce((acc, chunk) => {
    acc[chunk.sourceId] = (acc[chunk.sourceId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  trustCounts: chunks.reduce((acc, chunk) => {
    const key = String(chunk.trustLevel || 0);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
});
