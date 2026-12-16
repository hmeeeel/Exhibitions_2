import { paginationQuerySchema, submissionSchema } from '@app/shared';

export const createSubmissionSchemas = { body: submissionSchema };
export const mySubmissionsSchemas = { query: paginationQuerySchema };
