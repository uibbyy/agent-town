import { defineTable } from 'convex/server';
import { v } from 'convex/values';

export const agentWallets = defineTable({
  agentId: v.string(),
  balance: v.number(),
  lastUpdated: v.number(),
}).index('agentId', ['agentId']);
