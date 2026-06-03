import { v } from 'convex/values';
import { query } from '../../_generated/server';

export const getAgentWallet = query({
  args: { agentId: v.string() },
  handler: async (ctx, args) => {
    const wallet = await ctx.db
      .query('agentWallets')
      .withIndex('agentId', (q) => q.eq('agentId', args.agentId))
      .unique();

    if (!wallet) {
      // Lazy-init: return default balance
      return { agentId: args.agentId, balance: 100, lastUpdated: Date.now() };
    }
    return { agentId: wallet.agentId, balance: wallet.balance, lastUpdated: wallet.lastUpdated };
  },
});

export const getAllAgentWallets = query({
  handler: async (ctx) => {
    const wallets = await ctx.db.query('agentWallets').collect();
    return wallets.map((w) => ({
      agentId: w.agentId,
      balance: w.balance,
      lastUpdated: w.lastUpdated,
    }));
  },
});
