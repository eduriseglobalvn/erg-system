import { encodeApiPathSegment, type ContractPath } from "@/lib/api/contract-types";

// Apart from API_ENDPOINTS so these stay in the chunks of their screens: the registry ships in the app shell, which is at its size budget.
const learningOutcomesRoot = "/api/v1/learning-outcomes";

export const LEARNING_OUTCOMES_ENDPOINTS = {
  attainments: "/api/v1/learning-outcomes/attainments" satisfies ContractPath,
  certificates: "/api/v1/learning-outcomes/certificates" satisfies ContractPath,
  revokeCertificate: (certificateId: string) => `${learningOutcomesRoot}/certificates/${encodeApiPathSegment(certificateId)}/revoke` as ContractPath,
  verifyCertificate: (verificationId: string) => `${learningOutcomesRoot}/certificates/verify/${encodeApiPathSegment(verificationId)}` as ContractPath,
  competencies: "/api/v1/learning-outcomes/competencies" satisfies ContractPath,
  competency: (competencyId: string) => `${learningOutcomesRoot}/competencies/${encodeApiPathSegment(competencyId)}` as ContractPath,
  learnerAttainments: (learnerId: string) => `${learningOutcomesRoot}/learners/${encodeApiPathSegment(learnerId)}/attainments` as ContractPath,
  learnerCertificates: (learnerId: string) => `${learningOutcomesRoot}/learners/${encodeApiPathSegment(learnerId)}/certificates` as ContractPath,
  learnerCompletions: (learnerId: string) => `${learningOutcomesRoot}/learners/${encodeApiPathSegment(learnerId)}/completions` as ContractPath,
  paths: "/api/v1/learning-outcomes/paths" satisfies ContractPath,
  path: (pathId: string) => `${learningOutcomesRoot}/paths/${encodeApiPathSegment(pathId)}` as ContractPath,
  completion: (pathId: string) => `${learningOutcomesRoot}/paths/${encodeApiPathSegment(pathId)}/completion` as ContractPath,
  nodes: (pathId: string) => `${learningOutcomesRoot}/paths/${encodeApiPathSegment(pathId)}/nodes` as ContractPath,
  publishPath: (pathId: string) => `${learningOutcomesRoot}/paths/${encodeApiPathSegment(pathId)}/publish` as ContractPath,
} as const;

export const LEARNING_STANDARDS_ENDPOINTS = {
  packages: "/api/v1/learning-standards/packages" satisfies ContractPath,
  package: (packageId: string) => `/api/v1/learning-standards/packages/${encodeApiPathSegment(packageId)}` as ContractPath,
  launchPackage: (packageId: string) => `/api/v1/learning-standards/packages/${encodeApiPathSegment(packageId)}/launch` as ContractPath,
  validatePackage: (packageId: string) => `/api/v1/learning-standards/packages/${encodeApiPathSegment(packageId)}/validate` as ContractPath,
  ltiRegistrations: "/api/v1/learning-standards/lti/registrations" satisfies ContractPath,
  ltiLaunch: (registrationId: string) => `/api/v1/learning-standards/lti/registrations/${encodeApiPathSegment(registrationId)}/launch` as ContractPath,
  xapiStatements: "/api/v1/learning-standards/xapi/statements" satisfies ContractPath,
} as const;
