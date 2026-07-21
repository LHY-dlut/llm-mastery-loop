import React from "react";
import { StudyMaterial } from "../../types";
import AlgorithmLearningCard from "./AlgorithmLearningCard";
import LearningCardShell from "./LearningCardShell";
import ProjectLearningCard from "./ProjectLearningCard";
import TheoryLearningCard from "./TheoryLearningCard";

export default function LearningCardRenderer({ material, onInterview, onNote, onRegenerate, onClose }: { material: StudyMaterial; onInterview?: () => void; onNote: () => void; onRegenerate: () => void; onClose: () => void }) {
  const content = material.type === "algorithm"
    ? <AlgorithmLearningCard material={material} />
    : material.type === "project"
    ? <ProjectLearningCard material={material} />
    : <TheoryLearningCard material={material} />;
  return <LearningCardShell material={material} actions={{ onInterview, onNote, onRegenerate, onClose }}>{content}</LearningCardShell>;
}
