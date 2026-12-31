import { getDefaultTenantId, graphQlRequest } from "@/lib/graphql-client";
import { isObject, validateResponse } from "@/lib/validate-response";
import {
  mapGraphQlLibraryToCurriculumTree,
  mapGraphQlLibraryToResources,
  mapGraphQlLibraryToStudioBootstrap,
  mapGraphQlLibraryToTaxonomies,
  stringParam,
} from "@/features/lms/learning-resources/api/learning-resource-authoring-library-mapper";
import { compactObject } from "@/features/lms/learning-resources/api/learning-resource-authoring-utils";
import type {
  LearningResourceLibraryGraphQl,
  LearningResourceLibraryGraphQlData,
  LearningResourceLibraryGraphQlInput,
} from "@/features/lms/learning-resources/api/learning-resource-authoring-transport-types";

const STUDIO_PAGE_SIZE = 50;

const LearningResourceLibraryDocument = `
query LmsLearningResourceAuthoringLibrary($input: LearningResourceLibraryInput) {
  lms {
    learningResourceLibrary(input: $input) {
      tenantId
      educationUnitId
      taxonomyTruncated
      taxonomyTree {
        id
        kind
        label
        slug
        parentId
        subjectId
        categoryId
        sortOrder
        status
        description
        childCount
        resourceCount
      }
      resources {
        items {
          id
          subjectId
          gradeId
          categoryId
          sectionId
          topicId
          title
          slug
          subtitle
          thumbnailUrl
          visibility
          status
          publishedAt
          updatedAt
        }
        page
        size
        totalItems
        totalPages
        hasNext
        hasPrevious
      }
    }
  }
}
`;

export async function loadLearningResourceLibraryGraphQl(
  input: Partial<LearningResourceLibraryGraphQlInput> = {},
  signal?: AbortSignal,
): Promise<LearningResourceLibraryGraphQl> {
  const page = Number(input.page ?? 0);
  const size = Number(input.size ?? 100);
  const variables = {
    input: compactObject({
      tenantId: input.tenantId ?? getDefaultTenantId(),
      educationUnitId: input.educationUnitId,
      academicYear: input.academicYear,
      subjectId: input.subjectId,
      gradeId: input.gradeId,
      categoryId: input.categoryId,
      sectionId: input.sectionId,
      topicId: input.topicId,
      // No default filter: backend returns every status to content managers (draft subjects included) and only active ones to others.
      status: input.status,
      visibility: input.visibility,
      page: Number.isFinite(page) && page >= 0 ? page : 0,
      size: Number.isFinite(size) && size > 0 ? size : 100,
    }),
  };
  const data = await graphQlRequest<LearningResourceLibraryGraphQlData, typeof variables>({
    operationName: "LmsLearningResourceAuthoringLibrary",
    portal: "lcms",
    query: LearningResourceLibraryDocument,
    signal,
    variables,
  });
  return validateResponse(
    data,
    isLearningResourceLibraryGraphQlData,
    "lcms.learning-resource-library",
  ).lms.learningResourceLibrary;
}

function isLearningResourceLibraryGraphQlData(
  value: unknown,
): value is { lms: { learningResourceLibrary: LearningResourceLibraryGraphQl } } {
  if (!isObject(value) || !isObject(value.lms) || !isObject(value.lms.learningResourceLibrary)) return false;
  const library = value.lms.learningResourceLibrary;
  return Array.isArray(library.taxonomyTree) && isObject(library.resources) &&
    Array.isArray(library.resources.items);
}

export function loadLearningResourceStudioBootstrap() {
  return loadLearningResourceLibraryGraphQl().then(mapGraphQlLibraryToStudioBootstrap);
}

export function loadLearningResourceCurriculumTree() {
  return loadLearningResourceLibraryGraphQl().then(mapGraphQlLibraryToCurriculumTree);
}

export async function loadLearningResourceTaxonomies() {
  const library = await loadLearningResourceLibraryGraphQl({ size: 1 });
  return mapGraphQlLibraryToTaxonomies(library);
}

export async function loadLearningResourceStudioWorkspaceData(limit = 2000, signal?: AbortSignal) {
  // Backend trả tối đa 50 bài mỗi trang dù xin bao nhiêu: tải hết các trang, nếu không cấu trúc môn học hiện thiếu bài.
  // shortcut: mỗi trang kéo lại cả cây taxonomy, tách query riêng khi số bài lên hàng nghìn.
  const library = await loadLearningResourceLibraryGraphQl({ size: STUDIO_PAGE_SIZE }, signal);
  const items = [...library.resources.items];
  // Page 0 says how many pages there are: ask for the rest at once. One after another, 5 pages cost 1.5 s on production.
  const totalPages = Math.floor(Number(library.resources.totalPages) || 0);
  const pageSize = library.resources.items.length;
  if (library.resources.hasNext && totalPages > 1 && pageSize > 0) {
    const lastPage = Math.min(totalPages, Math.ceil(limit / pageSize)) - 1;
    const rest = await Promise.all(
      Array.from({ length: lastPage }, (_, index) =>
        loadLearningResourceLibraryGraphQl({ size: STUDIO_PAGE_SIZE, page: index + 1 }, signal)),
    );
    for (const next of rest) items.push(...next.resources.items);
  } else {
    for (let page = 1; library.resources.hasNext && items.length < limit; page += 1) {
      const next = await loadLearningResourceLibraryGraphQl({ size: STUDIO_PAGE_SIZE, page }, signal);
      items.push(...next.resources.items);
      if (!next.resources.hasNext || !next.resources.items.length) break;
    }
  }
  library.resources = { ...library.resources, items };
  const taxonomy = mapGraphQlLibraryToTaxonomies(library);
  const resources = mapGraphQlLibraryToResources(library, { limit });

  return {
    taxonomy,
    subjects: taxonomy.subjects,
    resources,
  };
}

export async function listLearningResourceTaxonomies(kind: string) {
  const taxonomy = await loadLearningResourceTaxonomies();

  switch (kind) {
    case "subjects":
      return taxonomy.subjects;
    case "categories":
    case "groups":
      return taxonomy.categories;
    case "sections":
    case "lessons":
      return taxonomy.sections;
    case "topics":
      return taxonomy.topics;
    case "book-series":
    case "bookSeries":
      return taxonomy.bookSeries;
    default:
      return [];
  }
}

export function listLearningResourceSubjects() {
  return listLearningResourceTaxonomies("subjects");
}

export async function listLearningResourceResources(params: Record<string, string | number | undefined> = {}) {
  const limit = Number(params.limit ?? 100);
  const library = await loadLearningResourceLibraryGraphQl({
    subjectId: stringParam(params.subjectId),
    categoryId: stringParam(params.categoryId || params.levelId),
    sectionId: stringParam(params.sectionId),
    topicId: stringParam(params.topicId || params.sectionId),
    size: Number.isFinite(limit) && limit > 0 ? limit : 100,
  });
  return mapGraphQlLibraryToResources(library, params);
}
