import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { useState, useEffect, useCallback } from "react";
import { Toaster, toast } from "sonner";
import { Id } from "../convex/_generated/dataModel";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";

type Task = {
  _id: Id<"tasks">;
  title: string;
  completed: boolean;
  date: string;
  time?: string;
  reminderEnabled?: boolean;
  notified?: boolean;
  _creationTime: number;
};

export default function App() {
  const user = useQuery(api.auth.loggedInUser);
  const tasks = useQuery(api.tasks.list) || [];
  const dueTasksForReminder = useQuery(api.tasks.getDueTasksForReminder) || [];
  const addTask = useMutation(api.tasks.add);
  const toggleTask = useMutation(api.tasks.toggle);
  const updateTask = useMutation(api.tasks.update);
  const removeTask = useMutation(api.tasks.remove);
  const markNotified = useMutation(api.tasks.markNotified);

  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [selectedTime, setSelectedTime] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [editingTask, setEditingTask] = useState<Id<"tasks"> | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editReminder, setEditReminder] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");

  // Request notification permission on app load
  useEffect(() => {
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
      if (Notification.permission === "default") {
        Notification.requestPermission().then((permission) => {
          setNotificationPermission(permission);
        });
      }
    }
  }, []);

  // Check for due tasks and show notifications
  const showNotifications = useCallback(async () => {
    if (dueTasksForReminder.length > 0 && notificationPermission === "granted") {
      for (const task of dueTasksForReminder) {
        // Show browser notification
        new Notification(`TaskPilot Reminder: ${task.title}`, {
          body: `Task scheduled for ${task.time} is due now!`,
          icon: "/favicon.ico",
          tag: task._id,
        });

        // Show toast notification
        toast.error(`⏰ Task Due: ${task.title}`, {
          description: `Scheduled for ${task.time}`,
          duration: 10000,
          action: {
            label: "Mark Complete",
            onClick: () => toggleTask({ id: task._id }),
          },
        });

        // Mark as notified
        await markNotified({ id: task._id });
      }
    }
  }, [dueTasksForReminder, notificationPermission, markNotified, toggleTask]);

  useEffect(() => {
    showNotifications();
  }, [showNotifications]);

  // Check for due tasks every minute
  useEffect(() => {
    const interval = setInterval(() => {
      showNotifications();
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [showNotifications]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    await addTask({
      title: newTaskTitle.trim(),
      date: selectedDate,
      time: selectedTime || undefined,
      reminderEnabled: reminderEnabled && !!selectedTime,
    });
    setNewTaskTitle("");
    setSelectedTime("");
    setReminderEnabled(false);
    
    // Success animation
    toast.success("✨ Task added successfully!", {
      description: "Your task has been added to the list",
      duration: 3000,
    });
  };

  const handleToggleTask = async (taskId: Id<"tasks">) => {
    const task = tasks.find(t => t._id === taskId);
    await toggleTask({ id: taskId });
    
    if (task && !task.completed) {
      toast.success("🎉 Task completed!", {
        description: "Great job on finishing your task!",
        duration: 3000,
      });
    }
  };

  const handleUpdateTask = async (taskId: Id<"tasks">) => {
    if (!editTitle.trim()) return;
    await updateTask({ 
      id: taskId, 
      title: editTitle.trim(),
      time: editTime || undefined,
      reminderEnabled: editReminder && !!editTime,
    });
    setEditingTask(null);
    setEditTitle("");
    setEditTime("");
    setEditReminder(false);
    
    toast.success("📝 Task updated!", {
      description: "Your changes have been saved",
      duration: 3000,
    });
  };

  const handleDeleteTask = async (taskId: Id<"tasks">) => {
    await removeTask({ id: taskId });
    toast.success("🗑️ Task deleted", {
      description: "Task has been removed from your list",
      duration: 3000,
    });
  };

  const startEditing = (task: Task) => {
    setEditingTask(task._id);
    setEditTitle(task.title);
    setEditTime(task.time || "");
    setEditReminder(task.reminderEnabled || false);
  };

  const cancelEditing = () => {
    setEditingTask(null);
    setEditTitle("");
    setEditTime("");
    setEditReminder(false);
  };

  // Filter tasks
  const filteredTasks = tasks.filter((task) => {
    if (filter === "pending") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  // Group tasks by date
  const groupedTasks = filteredTasks.reduce((groups, task) => {
    const date = task.date;
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(task);
    return groups;
  }, {} as Record<string, Task[]>);

  // Sort dates and tasks within each date
  const sortedDates = Object.keys(groupedTasks).sort();
  
  // Sort tasks within each date by time
  sortedDates.forEach(date => {
    groupedTasks[date].sort((a, b) => {
      if (!a.time && !b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    });
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + "T00:00:00");
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const isToday = date.toDateString() === today.toDateString();
    const isYesterday = date.toDateString() === yesterday.toDateString();
    const isTomorrow = date.toDateString() === tomorrow.toDateString();

    if (isToday) return "Today";
    if (isYesterday) return "Yesterday";
    if (isTomorrow) return "Tomorrow";

    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return "";
    const [hours, minutes] = timeString.split(":");
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const isTaskOverdue = (task: Task) => {
    if (!task.time || task.completed) return false;
    const now = new Date();
    const taskDate = new Date(task.date + "T" + task.time);
    return taskDate < now;
  };

  const getTaskStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter(t => isTaskOverdue(t)).length;
    return { total, completed, pending, overdue };
  };

  const stats = getTaskStats();

  return (
    <div className="min-h-screen relative">
      {/* Animated Background */}
      <div className="animated-bg"></div>
      
      <div className="relative z-10 max-w-4xl mx-auto py-8 px-4">
        {/* Header Section */}
        <div className="text-center mb-8 slide-in-up">
          <div className="inline-block p-4 rounded-full glass mb-6 float">
            <div className="text-6xl icon-bounce">✨</div>
          </div>
          <h1 className="text-6xl font-bold gradient-text mb-4">TaskPilot</h1>
          <p className="text-xl text-white/80 mb-6">Navigate your productivity with style</p>
          
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="glass rounded-2xl p-4 hover-lift">
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
              <div className="text-sm text-gray-600">Total Tasks</div>
            </div>
            <div className="glass rounded-2xl p-4 hover-lift">
              <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
            <div className="glass rounded-2xl p-4 hover-lift">
              <div className="text-2xl font-bold text-orange-600">{stats.pending}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </div>
            <div className="glass rounded-2xl p-4 hover-lift">
              <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
              <div className="text-sm text-gray-600">Overdue</div>
            </div>
          </div>

          {notificationPermission !== "granted" && (
            <div className="glass rounded-2xl p-4 mb-6 border-l-4 border-yellow-400">
              <div className="flex items-center gap-3">
                <div className="text-2xl pulse-soft">🔔</div>
                <div className="text-left">
                  <p className="font-semibold text-gray-800">Enable Notifications</p>
                  <p className="text-sm text-gray-600">Get beautiful reminders for your tasks</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Container */}
        <div className="glass rounded-3xl overflow-hidden slide-in-up">
          {/* Add Task Form */}
          <div className="p-8 bg-gradient-to-r from-blue-50 to-purple-50">
            <form onSubmit={handleAddTask} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Task Title</label>
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="What needs to be done? ✨"
                    className="input-focus w-full px-6 py-4 rounded-2xl text-lg font-medium placeholder-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="input-focus w-full px-6 py-4 rounded-2xl text-lg"
                  />
                </div>
              </div>
              
              <div className="grid md:grid-cols-3 gap-4 items-end">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Time (Optional)</label>
                  <input
                    type="time"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className="input-focus w-full px-6 py-4 rounded-2xl text-lg"
                  />
                </div>
                <div className="flex items-center gap-3 p-4">
                  <input
                    type="checkbox"
                    id="reminder"
                    checked={reminderEnabled}
                    onChange={(e) => setReminderEnabled(e.target.checked)}
                    disabled={!selectedTime}
                    className="custom-checkbox"
                  />
                  <label htmlFor="reminder" className="text-sm font-semibold text-gray-700 cursor-pointer">
                    🔔 Enable Reminder
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={!newTaskTitle.trim()}
                  className="btn-gradient px-8 py-4 rounded-2xl text-white font-bold text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ✨ Add Task
                </button>
              </div>
            </form>
          </div>

          {/* Filter Buttons */}
          <div className="p-6 border-b border-gray-100">
            <div className="flex gap-3 justify-center">
              {[
                { key: "all", label: "All Tasks", icon: "📋" },
                { key: "pending", label: "Pending", icon: "⏳" },
                { key: "completed", label: "Completed", icon: "✅" }
              ].map(({ key, label, icon }) => (
                <button
                  key={key}
                  onClick={() => setFilter(key as any)}
                  className={`px-6 py-3 rounded-2xl font-semibold transition-all duration-300 ${
                    filter === key
                      ? "filter-active text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover-lift"
                  }`}
                >
                  <span className="mr-2">{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Tasks List */}
          <div className="p-8">
            {sortedDates.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-8xl mb-6 icon-bounce">🚀</div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">
                  {filter === "all" ? "Ready for takeoff!" : `No ${filter} tasks`}
                </h3>
                <p className="text-gray-600 text-lg">
                  {filter === "all"
                    ? "Add your first task and start your productivity journey!"
                    : `You don't have any ${filter} tasks right now.`}
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {sortedDates.map((date, dateIndex) => (
                  <div key={date} className="stagger-item" style={{ animationDelay: `${dateIndex * 0.1}s` }}>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent flex-1"></div>
                      <h3 className="text-2xl font-bold gradient-text px-6 py-2 glass rounded-full">
                        {formatDate(date)}
                      </h3>
                      <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent flex-1"></div>
                    </div>
                    
                    <div className="space-y-4">
                      {groupedTasks[date].map((task, taskIndex) => (
                        <div
                          key={task._id}
                          className={`group relative overflow-hidden rounded-2xl transition-all duration-300 hover-lift ${
                            isTaskOverdue(task)
                              ? "overdue-glow bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200"
                              : task.completed
                              ? "bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200"
                              : "glass border-2 border-transparent hover:border-blue-200"
                          }`}
                          style={{ animationDelay: `${taskIndex * 0.1}s` }}
                        >
                          <div className="flex items-center gap-4 p-6">
                            {/* Completion Button */}
                            <button
                              onClick={() => handleToggleTask(task._id)}
                              className={`relative w-8 h-8 rounded-full border-3 transition-all duration-300 hover:scale-110 ${
                                task.completed
                                  ? "btn-success border-green-400"
                                  : "border-gray-300 hover:border-blue-400 bg-white"
                              }`}
                            >
                              {task.completed && (
                                <div className="absolute inset-0 flex items-center justify-center text-white font-bold text-lg">
                                  ✓
                                </div>
                              )}
                            </button>

                            {/* Task Content */}
                            {editingTask === task._id ? (
                              <div className="flex-1 space-y-4">
                                <input
                                  type="text"
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  className="input-focus w-full px-4 py-3 rounded-xl text-lg font-medium"
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      handleUpdateTask(task._id);
                                    } else if (e.key === "Escape") {
                                      cancelEditing();
                                    }
                                  }}
                                  autoFocus
                                />
                                <div className="flex gap-4 items-center">
                                  <input
                                    type="time"
                                    value={editTime}
                                    onChange={(e) => setEditTime(e.target.value)}
                                    className="input-focus px-4 py-2 rounded-xl"
                                  />
                                  <label className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={editReminder}
                                      onChange={(e) => setEditReminder(e.target.checked)}
                                      disabled={!editTime}
                                      className="custom-checkbox"
                                    />
                                    <span className="text-sm font-medium">Reminder</span>
                                  </label>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleUpdateTask(task._id)}
                                      className="btn-success px-4 py-2 rounded-xl text-white font-semibold"
                                    >
                                      💾 Save
                                    </button>
                                    <button
                                      onClick={cancelEditing}
                                      className="px-4 py-2 bg-gray-500 text-white rounded-xl font-semibold hover:bg-gray-600 transition-colors"
                                    >
                                      ❌ Cancel
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <span
                                      className={`text-lg font-semibold transition-all duration-300 ${
                                        task.completed
                                          ? "line-through text-gray-500"
                                          : isTaskOverdue(task)
                                          ? "text-red-700"
                                          : "text-gray-800"
                                      }`}
                                    >
                                      {task.title}
                                    </span>
                                    {task.reminderEnabled && (
                                      <span className="text-2xl pulse-soft">🔔</span>
                                    )}
                                    {isTaskOverdue(task) && (
                                      <span className="px-3 py-1 bg-red-500 text-white text-xs font-bold rounded-full pulse-soft">
                                        OVERDUE
                                      </span>
                                    )}
                                  </div>
                                  {task.time && (
                                    <div className={`text-sm font-medium ${
                                      isTaskOverdue(task) ? "text-red-600" : "text-gray-500"
                                    }`}>
                                      🕐 {formatTime(task.time)}
                                    </div>
                                  )}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                  <button
                                    onClick={() => startEditing(task)}
                                    className="p-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors hover:scale-110"
                                    title="Edit task"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => handleDeleteTask(task._id)}
                                    className="p-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors hover:scale-110"
                                    title="Delete task"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      <Toaster 
        position="top-right" 
        toastOptions={{
          style: {
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: '16px',
            boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
          },
        }}
      />
    </div>
  );
}
