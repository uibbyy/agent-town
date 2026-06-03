import { v } from 'convex/values';
import { mutation } from '../../_generated/server';

export default mutation({
  args: {
    agentId: v.string(),
    delta: v.number(),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const wallet = await ctx.db
      .query('agentWallets')
      .withIndex('agentId', (q) => q.eq('agentId', args.agentId))
      .unique();

    const now = Date.now();

    if (wallet) {
      const newBalance = wallet.balance + args.delta;
      if (newBalance < 0) {
        return { success: false, reason: `调整后余额不能为负：当前 ${wallet.balance}，调整 ${args.delta}` };
      }
      await ctx.db.patch(wallet._id, {
        balance: newBalance,
        lastUpdated: now,
      });
      return { success: true, balance: newBalance };
    }

    // Lazy-init: create wallet with 100 + delta
    const initialBalance = 100 + args.delta;
    if (initialBalance < 0) {
      return { success: false, reason: `调整后余额不能为负` };
    }
    await ctx.db.insert('agentWallets', {
      agentId: args.agentId,
      balance: initialBalance,
      lastUpdated: now,
    });
    return { success: true, balance: initialBalance };
  },
});
