import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const addPlayer = mutation({
  args: {
    name: v.string(),
    email: v.optional(v.string()),
    teamId: v.id("teams"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    // Verify team ownership
    const team = await ctx.db.get(args.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Team not found or access denied");
    }

    return await ctx.db.insert("players", {
      name: args.name,
      email: args.email,
      teamId: args.teamId,
      isActive: true,
    });
  },
});

export const getTeamPlayers = query({
  args: { teamId: v.id("teams") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    // Verify team ownership
    const team = await ctx.db.get(args.teamId);
    if (!team || team.ownerId !== userId) {
      return [];
    }

    return await ctx.db
      .query("players")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

export const togglePlayerStatus = mutation({
  args: {
    playerId: v.id("players"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const player = await ctx.db.get(args.playerId);
    if (!player) {
      throw new Error("Player not found");
    }

    // Verify team ownership
    const team = await ctx.db.get(player.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Access denied");
    }

    await ctx.db.patch(args.playerId, {
      isActive: !player.isActive,
    });
  },
});
