import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("tasks").withIndex("by_date").collect();
  },
});

export const add = mutation({
  args: {
    title: v.string(),
    date: v.string(),
    time: v.optional(v.string()),
    reminderEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("tasks", {
      title: args.title,
      completed: false,
      date: args.date,
      time: args.time,
      reminderEnabled: args.reminderEnabled || false,
      notified: false,
    });
  },
});

export const toggle = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const task = await ctx.db.get(args.id);
    if (!task) {
      throw new Error("Task not found");
    }
    return await ctx.db.patch(args.id, {
      completed: !task.completed,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("tasks"),
    title: v.string(),
    time: v.optional(v.string()),
    reminderEnabled: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      title: args.title,
      time: args.time,
      reminderEnabled: args.reminderEnabled,
    });
  },
});

export const remove = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.delete(args.id);
  },
});

export const markNotified = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.patch(args.id, {
      notified: true,
    });
  },
});

export const getDueTasksForReminder = query({
  args: {},
  handler: async (ctx) => {
    const now = new Date();
    const currentDate = now.toISOString().split("T")[0];
    const currentTime = now.toTimeString().slice(0, 5);
    
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_date", (q) => q.eq("date", currentDate))
      .collect();
    
    return tasks.filter(task => 
      !task.completed && 
      !task.notified && 
      task.reminderEnabled && 
      task.time && 
      task.time <= currentTime
    );
  },
});
