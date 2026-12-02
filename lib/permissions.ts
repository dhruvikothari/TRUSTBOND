export type Action =
  | "acceptTask"
  | "cancelTask"
  | "expireTask"
  | "submitResult"
  | "approveResult"
  | "openDispute"
  | "claimWorkTimeout"
  | "claimReviewTimeout"
  | "resolveDispute"
  | "claimDisputeTimeout"
  | "rateTask";
type PermissionTask = {
  client: string;
  provider: string;
  reviewer: string;
  state: number;
  acceptanceDeadline: bigint;
  workDeadline: bigint;
  reviewDeadline: bigint;
  disputeOpenedAt: bigint;
  bondRequirement: bigint;
  rating: number;
};
export function actionsFor(
  task: PermissionTask,
  account: string | undefined,
  now: bigint,
  registered: boolean,
  available: bigint,
): Action[] {
  if (!account) return [];
  const is = (address: string) =>
    address.toLowerCase() === account.toLowerCase();
  switch (task.state) {
    case 0:
      return now > task.acceptanceDeadline
        ? ["expireTask"]
        : is(task.client)
          ? ["cancelTask"]
          : !is(task.reviewer) &&
              registered &&
              available >= task.bondRequirement
            ? ["acceptTask"]
            : [];
    case 1:
      return now > task.workDeadline
        ? ["claimWorkTimeout"]
        : is(task.provider)
          ? ["submitResult"]
          : [];
    case 2:
      return now > task.reviewDeadline
        ? ["claimReviewTimeout"]
        : is(task.client)
          ? ["approveResult", "openDispute"]
          : [];
    case 3:
      return now > task.disputeOpenedAt + 604800n
        ? ["claimDisputeTimeout"]
        : is(task.reviewer)
          ? ["resolveDispute"]
          : [];
    case 4:
      return is(task.client) && task.rating === 0 ? ["rateTask"] : [];
    default:
      return [];
  }
}
