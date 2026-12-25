type PracticeTopic = { title: string | null; topicName: string | null; topicNumber: number | null };

/** The name alone, for comparing: without "Chủ đề 5: ". */
const bareName = (name: string) => name.trim().toLowerCase().replace(/^chủ đề\s*\d+\s*:\s*/u, "");

/** "Chủ đề 5: An toàn và bảo mật", exactly as the backend names an assignment of the topic (AssignmentReassignNaming.topicTitle). */
export function practiceTopicLabel({ topicName, topicNumber }: Pick<PracticeTopic, "topicName" | "topicNumber">): string {
  const name = topicName?.trim();
  if (!name) return "Khác";
  return topicNumber && !/^chủ đề\s*\d/iu.test(name) ? `Chủ đề ${topicNumber}: ${name}` : name;
}

/** The quiz's own name, or null when it only repeats the topic. */
export function practiceQuizTitle(quiz: PracticeTopic): string | null {
  const title = quiz.title?.trim() || "Bài ôn";
  return bareName(title) === bareName(quiz.topicName ?? "") ? null : title;
}
