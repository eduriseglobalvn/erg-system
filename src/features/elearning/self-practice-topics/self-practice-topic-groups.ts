import { foldSearchText } from "@/domain/formatters/search-text";
import type { SelfPracticeTopic } from "./api/self-practice-topics-api";

export interface TopicGroup {
  id: string;
  name: string;
  topics: SelfPracticeTopic[];
}

export interface SubjectGroup extends TopicGroup {
  modules: TopicGroup[];
}

/** Subjects, then their modules (levels), in the order the backend sends them. */
export function groupSelfPracticeTopics(topics: readonly SelfPracticeTopic[]): SubjectGroup[] {
  const subjects = new Map<string, SubjectGroup>();
  for (const topic of topics) {
    const subjectId = topic.subjectId;
    let subject = subjects.get(subjectId);
    if (!subject) {
      subject = { id: subjectId, modules: [], name: topic.subjectName || "Chưa có môn", topics: [] };
      subjects.set(subjectId, subject);
    }
    subject.topics.push(topic);
    const levelId = topic.levelId;
    let module = subject.modules.find((item) => item.id === levelId);
    if (!module) {
      module = { id: levelId, name: topic.levelName || "Chưa có module", topics: [] };
      subject.modules.push(module);
    }
    module.topics.push(topic);
  }
  return [...subjects.values()];
}

export function visibleCount(topics: readonly SelfPracticeTopic[]) {
  return topics.filter((topic) => topic.visible).length;
}

/** Topics whose name contains the search text; an empty search keeps them all. */
export function filterSelfPracticeTopics(topics: readonly SelfPracticeTopic[], search: string) {
  const needle = foldSearchText(search);
  return needle ? topics.filter((topic) => foldSearchText(topic.topicName ?? "").includes(needle)) : topics;
}
