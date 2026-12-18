import type { RequestStatus, Role } from "./schemas";

export type TransitionResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * Centralized status transition & RBAC validator.
 *
 * Rules:
 * - Draft -> Submitted: Creator only
 * - Submitted -> Approved | Rejected: Reviewer only
 * - Draft | Submitted | Rejected -> Cancelled: Creator only (never if Approved or already Cancelled)
 */
export function validateTransition(
  currentStatus: RequestStatus,
  nextStatus: RequestStatus,
  role: Role
): TransitionResult {
  if (currentStatus === nextStatus) {
    return {
      ok: false,
      status: 400,
      error: `Request is already in '${currentStatus}' status.`,
    };
  }

  if (nextStatus === "Submitted") {
    if (role !== "creator") {
      return { ok: false, status: 403, error: "Only Creators can submit requests." };
    }
    if (currentStatus !== "Draft") {
      return {
        ok: false,
        status: 409,
        error: `Cannot submit a request from '${currentStatus}' status. Only Draft requests can be submitted.`,
      };
    }
    return { ok: true };
  }

  if (nextStatus === "Approved" || nextStatus === "Rejected") {
    if (role !== "reviewer") {
      return {
        ok: false,
        status: 403,
        error: `Only Reviewers can mark a request as ${nextStatus}.`,
      };
    }
    if (currentStatus !== "Submitted") {
      return {
        ok: false,
        status: 409,
        error: `Only Submitted requests can be ${nextStatus.toLowerCase()}. Current status: '${currentStatus}'.`,
      };
    }
    return { ok: true };
  }

  if (nextStatus === "Cancelled") {
    if (role !== "creator") {
      return { ok: false, status: 403, error: "Only Creators can cancel requests." };
    }
    if (currentStatus === "Approved") {
      return {
        ok: false,
        status: 409,
        error: "Approved requests cannot be cancelled.",
      };
    }
    if (currentStatus === "Cancelled") {
      return { ok: false, status: 409, error: "Request is already cancelled." };
    }
    return { ok: true };
  }

  return {
    ok: false,
    status: 409,
    error: `Transition from '${currentStatus}' to '${nextStatus}' is not allowed.`,
  };
}
