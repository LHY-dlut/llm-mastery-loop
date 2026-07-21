export interface MatchableTask {
  id: string;
  title: string;
}

export function findBestMatchingTask<T extends MatchableTask>(tasks: T[], topic: string): T | undefined {
  const normalizedTopic = topic.trim();
  if (!normalizedTopic || /综合复习|错题本综合抽查/.test(normalizedTopic)) return undefined;
  const exact = tasks.find((task) => task.title === normalizedTopic);
  if (exact) return exact;
  const contained = tasks
    .filter((task) => normalizedTopic.includes(task.title))
    .sort((a, b) => b.title.length - a.title.length);
  if (contained.length > 0) return contained[0];
  return tasks
    .filter((task) => task.title.includes(normalizedTopic))
    .sort((a, b) => a.title.length - b.title.length)[0];
}
