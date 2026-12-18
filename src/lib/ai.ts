import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  ExtractedRequestSchema,
  ReviewBriefSchema,
  type ExtractedData,
  type ExtractedRequest,
  type ReviewBrief,
} from "./schemas";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

async function generateStructuredJson<T>(
  prompt: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>
): Promise<T> {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error("Empty response from Gemini API.");
  }

  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const parsed = JSON.parse(cleaned);
  return schema.parse(parsed);
}

export async function extractRequestFromText(
  rawText: string
): Promise<ExtractedRequest> {
  const prompt = `You are an assistant for an internal Request & Approval Management System.
Extract structured request fields from the user's unstructured text.

Return ONLY valid JSON matching this exact shape:
{
  "title": "concise 4-10 word request title",
  "description": "clear, professional description preserving all details from the input",
  "category": "one of: IT Hardware, Software, Travel, Reimbursement, Access, Hiring, Operations, General",
  "priority": "Low" | "Medium" | "High",
  "estimatedBudget": "budget string with currency if mentioned, else null",
  "neededBy": "target date/timeframe if mentioned, else null",
  "missingInfo": ["short list of important missing details a reviewer would want, e.g. 'Business justification' or 'Cost center'"]
}

User text:
"""
${rawText}
"""`;

  return generateStructuredJson(prompt, ExtractedRequestSchema);
}

export async function generateReviewBrief(input: {
  title: string;
  description: string;
  extracted_data?: ExtractedData | null;
}): Promise<ReviewBrief> {
  const prompt = `You are a concise risk & triage assistant for a Reviewer in a Request & Approval Management System.
Analyze the submitted request and return ONLY valid JSON matching this exact shape:
{
  "summary": "1-2 sentence executive summary",
  "riskLevel": "low" | "medium" | "high",
  "completenessScore": 0-100 integer,
  "policyFlags": ["short list of potential concerns, missing info, or budget/policy flags"],
  "recommendedDecision": "approve" | "reject" | "needs_clarification",
  "reasoning": "1-2 sentence rationale for the recommendation"
}

Request:
Title: ${input.title}
Description: ${input.description}
Metadata: ${JSON.stringify(input.extracted_data ?? {})}`;

  return generateStructuredJson(prompt, ReviewBriefSchema);
}
