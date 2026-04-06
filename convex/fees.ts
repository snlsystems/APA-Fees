import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const recordFeePayment = mutation({
  args: {
    playerId: v.id("players"),
    seasonId: v.id("seasons"),
    amount: v.number(),
    paidDate: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    // Verify access through player -> team ownership
    const player = await ctx.db.get(args.playerId);
    if (!player) {
      throw new Error("Player not found");
    }

    const team = await ctx.db.get(player.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Access denied");
    }

    const season = await ctx.db.get(args.seasonId);
    if (!season) {
      throw new Error("Season not found");
    }

    return await ctx.db.insert("feeRecords", {
      playerId: args.playerId,
      seasonId: args.seasonId,
      amount: args.amount,
      paidDate: args.paidDate,
      notes: args.notes,
    });
  },
});

export const updateFeePayment = mutation({
  args: {
    recordId: v.id("feeRecords"),
    amount: v.number(),
    paidDate: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const record = await ctx.db.get(args.recordId);
    if (!record) {
      throw new Error("Record not found");
    }

    // Verify access through player -> team ownership
    const player = await ctx.db.get(record.playerId);
    if (!player) {
      throw new Error("Player not found");
    }

    const team = await ctx.db.get(player.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Access denied");
    }

    return await ctx.db.patch(args.recordId, {
      amount: args.amount,
      paidDate: args.paidDate,
      notes: args.notes,
    });
  },
});

export const getPlayerFeesSummary = query({
  args: { 
    teamId: v.id("teams"),
    seasonId: v.id("seasons"),
  },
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

    const season = await ctx.db.get(args.seasonId);
    if (!season) {
      return [];
    }

    const players = await ctx.db
      .query("players")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    const summary = [];

    for (const player of players) {
      const feeRecords = await ctx.db
        .query("feeRecords")
        .withIndex("by_player_season", (q) => 
          q.eq("playerId", player._id).eq("seasonId", args.seasonId)
        )
        .collect();

      const totalPaid = feeRecords.reduce((sum, record) => sum + record.amount, 0);
      const chargeableWeeks = season.totalWeeks - (season.byeWeeks?.length || 0);
      const totalSeasonCost = chargeableWeeks * season.feePerWeek;
      const totalOwed = totalSeasonCost / players.length;
      const balance = totalOwed - totalPaid;

      summary.push({
        player,
        totalPaid,
        totalOwed,
        balance,
        chargeableWeeks,
        feeRecords: feeRecords.sort((a, b) => new Date(a.paidDate).getTime() - new Date(b.paidDate).getTime()),
      });
    }

    return summary.sort((a, b) => a.player.name.localeCompare(b.player.name));
  },
});

export const deleteFeeRecord = mutation({
  args: { recordId: v.id("feeRecords") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const record = await ctx.db.get(args.recordId);
    if (!record) {
      throw new Error("Record not found");
    }

    // Verify access through player -> team ownership
    const player = await ctx.db.get(record.playerId);
    if (!player) {
      throw new Error("Player not found");
    }

    const team = await ctx.db.get(player.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Access denied");
    }

    await ctx.db.delete(args.recordId);
  },
});
