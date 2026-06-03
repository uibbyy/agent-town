import { v } from 'convex/values';
import { mutation } from '../../_generated/server';

// Seeds agentWallets rows for every active agent that doesn't have one yet.
// Idempotent — skips agents with an existing wallet. Called once after
// the currency system is deployed, or anytime new agents join.
export default mutation({
  args: {
    worldId: v.id('worlds'),
    initialBalance: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const INITIAL_BALANCE = args.initialBalance ?? 100;

    const world = await ctx.db.get(args.worldId);
    if (!world) throw new Error(`World ${args.worldId} not found`);

    const seedResults: { agentId: string; created: boolean; balance: number }[] = [];

    for (const agent of world.agents) {
      const existing = await ctx.db
        .query('agentWallets')
        .withIndex('agentId', (q) => q.eq('agentId', agent.id))
        .unique();

      if (existing) {
        seedResults.push({ agentId: agent.id, created: false, balance: existing.balance });
        continue;
      }

      await ctx.db.insert('agentWallets', {
        agentId: agent.id,
        balance: INITIAL_BALANCE,
        lastUpdated: Date.now(),
      });
      seedResults.push({ agentId: agent.id, created: true, balance: INITIAL_BALANCE });
    }

    return {
      total: seedResults.length,
      created: seedResults.filter((r) => r.created).length,
      skipped: seedResults.filter((r) => !r.created).length,
      results: seedResults,
    };
  },
});
