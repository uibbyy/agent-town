import { v } from 'convex/values';
import { mutation } from '../../_generated/server';

export default mutation({
  args: {
    fromAgentId: v.string(),
    toAgentId: v.string(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    if (args.amount <= 0) {
      return { success: false, reason: '转账金额必须大于0' };
    }
    if (args.fromAgentId === args.toAgentId) {
      return { success: false, reason: '不能给自己转账' };
    }

    const fromWallet = await ctx.db
      .query('agentWallets')
      .withIndex('agentId', (q) => q.eq('agentId', args.fromAgentId))
      .unique();

    if (!fromWallet) {
      return { success: false, reason: '付款方钱包不存在' };
    }
    if (fromWallet.balance < args.amount) {
      return { success: false, reason: `余额不足：当前 ${fromWallet.balance} 币，需要 ${args.amount} 币` };
    }

    const toWallet = await ctx.db
      .query('agentWallets')
      .withIndex('agentId', (q) => q.eq('agentId', args.toAgentId))
      .unique();

    const now = Date.now();
    await ctx.db.patch(fromWallet._id, {
      balance: fromWallet.balance - args.amount,
      lastUpdated: now,
    });

    if (toWallet) {
      await ctx.db.patch(toWallet._id, {
        balance: toWallet.balance + args.amount,
        lastUpdated: now,
      });
    } else {
      await ctx.db.insert('agentWallets', {
        agentId: args.toAgentId,
        balance: 100 + args.amount,
        lastUpdated: now,
      });
    }

    return {
      success: true,
      fromBalance: fromWallet.balance - args.amount,
      toBalance: (toWallet?.balance ?? 100) + args.amount,
    };
  },
});
