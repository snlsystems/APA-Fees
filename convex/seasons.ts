import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createSeason = mutation({
  args: {
    name: v.string(),
    teamId: v.id("teams"),
    totalWeeks: v.number(),
    feePerWeek: v.number(),
    startDate: v.string(),
    byeWeeks: v.optional(v.array(v.number())),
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

    // Deactivate other seasons for this team
    const existingSeasons = await ctx.db
      .query("seasons")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .collect();

    for (const season of existingSeasons) {
      if (season.isActive) {
        await ctx.db.patch(season._id, { isActive: false });
      }
    }

    return await ctx.db.insert("seasons", {
      name: args.name,
      teamId: args.teamId,
      totalWeeks: args.totalWeeks,
      feePerWeek: args.feePerWeek,
      startDate: args.startDate,
      byeWeeks: args.byeWeeks || [],
      isActive: true,
    });
  },
});

export const updateSeason = mutation({
  args: {
    seasonId: v.id("seasons"),
    name: v.string(),
    totalWeeks: v.number(),
    feePerWeek: v.number(),
    startDate: v.string(),
    byeWeeks: v.optional(v.array(v.number())),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const season = await ctx.db.get(args.seasonId);
    if (!season) {
      throw new Error("Season not found");
    }

    // Verify team ownership
    const team = await ctx.db.get(season.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Access denied");
    }

    // Note: Since we no longer track week numbers in fee records, 
    // bye week changes don't conflict with existing payments

    return await ctx.db.patch(args.seasonId, {
      name: args.name,
      totalWeeks: args.totalWeeks,
      feePerWeek: args.feePerWeek,
      startDate: args.startDate,
      byeWeeks: args.byeWeeks || [],
    });
  },
});

export const toggleSeasonActive = mutation({
  args: { seasonId: v.id("seasons") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Must be logged in");
    }

    const season = await ctx.db.get(args.seasonId);
    if (!season) {
      throw new Error("Season not found");
    }

    // Verify team ownership
    const team = await ctx.db.get(season.teamId);
    if (!team || team.ownerId !== userId) {
      throw new Error("Access denied");
    }

    if (!season.isActive) {
      // If activating this season, deactivate all other seasons for this team
      const otherSeasons = await ctx.db
        .query("seasons")
        .withIndex("by_team", (q) => q.eq("teamId", season.teamId))
        .collect();

      for (const otherSeason of otherSeasons) {
        if (otherSeason._id !== args.seasonId && otherSeason.isActive) {
          await ctx.db.patch(otherSeason._id, { isActive: false });
        }
      }
    }

    await ctx.db.patch(args.seasonId, { isActive: !season.isActive });
  },
});

export const getTeamSeasons = query({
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
      .query("seasons")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .order("desc")
      .collect();
  },
});

export const getActiveSeason = query({
  args: { teamId: v.id("teams") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    // Verify team ownership
    const team = await ctx.db.get(args.teamId);
    if (!team || team.ownerId !== userId) {
      return null;
    }

    const seasons = await ctx.db
      .query("seasons")
      .withIndex("by_team", (q) => q.eq("teamId", args.teamId))
      .collect();

    return seasons.find(season => season.isActive) || null;
  },
});
