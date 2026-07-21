export type ExternalSourceId =
  | "baititong"
  | "llm_interview_note"
  | "langchain_docs";

export interface ExternalSourceMeta {
  id: ExternalSourceId;
  name: string;
  description: string;
  sourceUrl: string;
  usagePolicy: "metadata_only" | "curated_topics" | "user_open_link";
}

export const externalSources: ExternalSourceMeta[] = [
  {
    id: "llm_interview_note",
    name: "LLM Interview Note",
    description: "大模型理论与面试题训练源",
    sourceUrl: "https://github.com/wdndev/llm_interview_note",
    usagePolicy: "metadata_only",
  },
  {
    id: "langchain_docs",
    name: "LangChain Docs",
    description: "Agent / RAG 工程能力训练源",
    sourceUrl: "https://docs.langchain.com/oss/python/langchain/overview",
    usagePolicy: "curated_topics",
  },
];
