import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createApaPayment = mutation({
  args: {
    teamId: v.id("teams"),
    seasonId: v.id("seasons"),
    amount: v.number(),
    paymentDate: v.string(),
    confirmationNumber: v.optional(v.string()),
    notes: v.optional(v.string()),
    isSent: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Must be logged in");

    const team = await ctx.db.get(args.teamId);
    if (!team || team.ownerId !== userId) throw new Error("Access denied");

    const season = await ctx.db.get(args.seasonId);
    if (!season) throw new Error("Season not found");

    return await ctx.db.insert("apaPayments", {
      teamId: args.teamId,
      seasonId: args.seasonId,
      amount: args.amount,
      paymentDate: args.paymentDate,
      confirmationNumber: args.confirmationNumber,
      notes: args.notes,
      isSent: args.isSent,
    });
  },
});

export const updateApaPayment = mutation({
  args: {
    paymentId: v.id("apaPayments"),
    amount: v.number(),
    paymentDate: v.string(),
    confirmationNumber: v.optional(v.string()),
    notes: v.optional(v.string()),
    isSent: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Must be logged in");

    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Payment not found");

    const team = await ctx.db.get(payment.teamId);
    if (!team || team.ownerId !== userId) throw new Error("Access denied");

    return await ctx.db.patch(args.paymentId, {
      amount: args.amount,
      paymentDate: args.paymentDate,
      confirmationNumber: args.confirmationNumber,
      notes: args.notes,
      isSent: args.isSent,
    });
  },
});

export const toggleApaPaymentSent = mutation({
  args: { paymentId: v.id("apaPayments") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Must be logged in");

    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Payment not found");

    const team = await ctx.db.get(payment.teamId);
    if (!team || team.ownerId !== userId) throw new Error("Access denied");

    return await ctx.db.patch(args.paymentId, { isSent: !payment.isSent });
  },
});

export const deleteApaPayment = mutation({
  args: { paymentId: v.id("apaPayments") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Must be logged in");

    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Payment not found");

    const team = await ctx.db.get(payment.teamId);
    if (!team || team.ownerId !== userId) throw new Error("Access denied");

    await ctx.db.delete(args.paymentId);
  },
});

export const getApaPayments = query({
  args: {
    teamId: v.id("teams"),
    seasonId: v.id("seasons"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const team = await ctx.db.get(args.teamId);
    if (!team || team.ownerId !== userId) return [];

    return await ctx.db
      .query("apaPayments")
      .withIndex("by_team_season", (q) =>
        q.eq("teamId", args.teamId).eq("seasonId", args.seasonId)
      )
      .order("desc")
      .collect();
  },
});
