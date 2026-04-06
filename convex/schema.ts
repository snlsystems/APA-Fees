import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  teams: defineTable({
    name: v.string(),
    ownerId: v.id("users"),
    description: v.optional(v.string()),
  }).index("by_owner", ["ownerId"]),

  seasons: defineTable({
    name: v.string(),
    teamId: v.id("teams"),
    totalWeeks: v.number(),
    feePerWeek: v.number(),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    isActive: v.boolean(),
    byeWeeks: v.optional(v.array(v.number())),
  }).index("by_team", ["teamId"]),

  players: defineTable({
    name: v.string(),
    email: v.optional(v.string()),
    teamId: v.id("teams"),
    isActive: v.boolean(),
  }).index("by_team", ["teamId"]),

  feeRecords: defineTable({
    playerId: v.id("players"),
    seasonId: v.id("seasons"),
    amount: v.number(),
    paidDate: v.string(),
    notes: v.optional(v.string()),
    weekNumber: v.optional(v.number()),
  })
    .index("by_player_season", ["playerId", "seasonId"])
    .index("by_season", ["seasonId"]),

  apaPayments: defineTable({
    teamId: v.id("teams"),
    seasonId: v.id("seasons"),
    amount: v.number(),
    paymentDate: v.string(),
    confirmationNumber: v.optional(v.string()),
    notes: v.optional(v.string()),
    isSent: v.boolean(),
  })
    .index("by_team", ["teamId"])
    .index("by_team_season", ["teamId", "seasonId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
