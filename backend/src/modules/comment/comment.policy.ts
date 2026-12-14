import type { Prisma } from "../../generated/prisma/client.js";

export function visibleTo(viewerId: string): Prisma.PostWhereInput {
  return {
    deletedAt: null,
    author: {
      deletedAt: null,
      // Blocks hide content in both directions.
      blocking: { none: { blockedId: viewerId } },
      blockedBy: { none: { blockerId: viewerId } },
    },
    OR: [
      { authorId: viewerId },
      { visibility: "PUBLIC" },
      {
        visibility: "FOLLOWERS",
        author: { followers: { some: { followerId: viewerId, status: "ACTIVE" } } },
      },
    ],
  };
}
