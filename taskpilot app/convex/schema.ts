import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  tasks: defineTable({
    title: v.string(),
    completed: v.boolean(),
    date: v.string(), // Store as YYYY-MM-DD format
    time: v.optional(v.string()), // Store as HH:MM format
    reminderEnabled: v.optional(v.boolean()),
    notified: v.optional(v.boolean()), // Track if user has been notified
  }).index("by_date", ["date"])
   .index("by_date_and_time", ["date", "time"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
