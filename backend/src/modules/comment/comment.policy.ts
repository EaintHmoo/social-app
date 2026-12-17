import type { Prisma } from "../../generated/prisma/client.js";

export function visibleTo(viewerId: string): Prisma.CommentWhereInput {
  return {
    deletedAt: null,
    author: {
      deletedAt: null,
      // Blocks hide content in both directions.
      blocking: { none: { blockedId: viewerId } },
      blockedBy: { none: { blockerId: viewerId } },
    }
  };
}
