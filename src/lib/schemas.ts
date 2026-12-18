import { z } from "zod";

export const RoleSchema = z.enum(["creator", "reviewer"]);
export type Role = z.infer<typeof RoleSchema>;

export const RequestStatusSchema = z.enum([
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
]);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

export const ExtractedDataSchema = z.object({
  category: z.string().default("General"),
  priority: z.enum(["Low", "Medium", "High"]).default("Medium"),
  estimatedBudget: z.string().nullable().default(null),
  neededBy: z.string().nullable().default(null),
  missingInfo: z.array(z.string()).default([]),
});
export type ExtractedData = z.infer<typeof ExtractedDataSchema>;

export const ExtractedRequestSchema = ExtractedDataSchema.extend({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
});
export type ExtractedRequest = z.infer<typeof ExtractedRequestSchema>;

export const ReviewBriefSchema = z.object({
  summary: z.string(),
  riskLevel: z.enum(["low", "medium", "high"]),
  completenessScore: z.number().min(0).max(100),
  policyFlags: z.array(z.string()),
  recommendedDecision: z.enum(["approve", "reject", "needs_clarification"]),
  reasoning: z.string(),
});
export type ReviewBrief = z.infer<typeof ReviewBriefSchema>;

export const CreateRequestSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(5000),
  extracted_data: ExtractedDataSchema.optional().nullable(),
});

export const UpdateRequestSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  extracted_data: ExtractedDataSchema.optional().nullable(),
});

export const TransitionPayloadSchema = z.object({
  nextStatus: RequestStatusSchema,
});

export const ExtractTextSchema = z.object({
  rawText: z.string().trim().min(10, "Please enter at least 10 characters to extract from").max(4000),
});

export interface RequestRecord {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  created_by: string;
  extracted_data: ExtractedData | null;
  ai_review: ReviewBrief | null;
  created_at: string;
  updated_at: string;
  creator_email?: string;
}
