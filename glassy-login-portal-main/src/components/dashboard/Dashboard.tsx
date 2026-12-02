import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Home,
  CheckSquare,
  Calendar as CalIcon,
  FolderKanban,
  Bell,
  BarChart3,
  Settings,
  Search,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Clock,
  LogOut,
  Flame,
  User as UserIcon,
  ArrowLeft,
  Mail,
  MapPin,
  Github,
  Linkedin,
  Globe,
  Award,
  BellRing,
  AlarmClock,
  Sparkles,
  Brain,
  Users,
  UserPlus,
  Briefcase,
  Check,
  X,
  Menu,
  Trophy,
  Code2,
  Rocket,
  Star,
  Calendar as CalendarIcon2,
  FileText,
  Layers,
  ShieldCheck,
  Zap,
  Smartphone,
  Database,
  Terminal,
  GitBranch,
  Package,
  Eye,
  EyeOff,
  Wifi,
  WifiOff,
  Radio,
  Activity,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  useRealtimeTasks,
  type RealtimeStatus,
  type ActivityEvent,
} from "@/hooks/use-realtime-tasks";
import { markOverdueTasks } from "@/lib/api/tasks.functions";
import { DashboardSkeleton, ErrorState, EmptyState } from "@/components/ui/data-states";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type Task = import("@/hooks/use-realtime-tasks").Task;

type Section =
  | "dashboard"
  | "tasks"
  | "calendar"
  | "categories"
  | "notifications"
  | "statistics"
  | "settings"
  | "profile"
  | "tasks-all"
  | "schedule-all"
  | "portfolio"
  | "highlights"
  | "quiz"
  | "friends"
  | "teams"
  | "architecture";

const navItems: { id: Section; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "calendar", label: "Calendar", icon: CalIcon },
  { id: "categories", label: "Categories", icon: FolderKanban },
  { id: "portfolio", label: "Portfolio", icon: Briefcase },
  { id: "highlights", label: "Highlights", icon: Sparkles },
  { id: "quiz", label: "Quiz", icon: Brain },
  { id: "friends", label: "Friends", icon: UserPlus },
  { id: "teams", label: "Teams", icon: Users },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "statistics", label: "Statistics", icon: BarChart3 },
  { id: "architecture", label: "Architecture", icon: Layers },
  { id: "settings", label: "Settings", icon: Settings },
];

type Range = "week" | "month" | "year";

export default function Dashboard() {
  const { user, role, signOut, updateDisplayName, updatePassword } = useAuth();
  const navigate = useNavigate();
  const {
    tasks,
    isLoading,
    isError,
    fetchError,
    wsStatus,
    activity,
    reload: loadTasks,
    addTask,
    editTask,
    toggleTask,
    removeTask,
  } = useRealtimeTasks(user?.id);
  const [section, setSection] = useState<Section>("dashboard");
  const [navOpen, setNavOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [openAdd, setOpenAdd] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [streaks, setStreaks] = useState<Set<string>>(new Set());
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("taskflow.theme") === "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add("dark");
    else root.classList.remove("dark");
    localStorage.setItem("taskflow.theme", dark ? "dark" : "light");
  }, [dark]);

  const streakKey = user ? `taskflow.streaks.${user.id}` : "";

  // Mark overdue tasks once per session
  useEffect(() => {
    if (!user) return;
    markOverdueTasks({ data: { userId: user.id } }).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .single()
      .then(({ data }) =>
        setProfileName(data?.display_name ?? user.email?.split("@")[0] ?? "Friend"),
      );
    try {
      const raw = localStorage.getItem(`taskflow.streaks.${user.id}`);
      if (raw) setStreaks(new Set(JSON.parse(raw)));
    } catch {}
  }, [user]);

  function persistStreaks(next: Set<string>) {
    setStreaks(new Set(next));
    if (streakKey) localStorage.setItem(streakKey, JSON.stringify(Array.from(next)));
  }
  function toggleStreak(dateStr: string) {
    const next = new Set(streaks);
    if (next.has(dateStr)) next.delete(dateStr);
    else next.add(dateStr);
    persistStreaks(next);
  }

  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "Completed").length;
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const pending = tasks.filter((t) => t.status === "Pending").length;
  const overdue = tasks.filter((t) => t.status === "Overdue").length;
  const pct = (n: number) => (total ? ((n / total) * 100).toFixed(1) : "0.0");

  // Compute current streak (consecutive days up to today)
  const currentStreak = useMemo(() => {
    let n = 0;
    const d = new Date();
    while (true) {
      const k = d.toISOString().slice(0, 10);
      if (streaks.has(k)) {
        n++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return n;
  }, [streaks]);

  async function toggleComplete(t: Task) {
    await toggleTask(t);
  }
  async function deleteTask(id: string) {
    await removeTask(id);
  }
  async function updateTask(id: string, updates: Partial<Omit<Task, "id" | "user_id">>) {
    await editTask(id, updates);
  }

  async function handleSignOut() {
    await signOut();
    navigate({ to: "/auth" });
  }

  const schedule = [
    {
      title: "UI/UX Design for Website",
      time: "10:00 AM - 12:00 PM",
      color: "oklch(0.65 0.18 250)",
    },
    { title: "Project Presentation", time: "02:00 PM - 03:30 PM", color: "oklch(0.78 0.16 65)" },
    { title: "Team Meeting", time: "04:00 PM - 05:00 PM", color: "oklch(0.62 0.22 295)" },
    { title: "Code Review", time: "05:30 PM - 06:00 PM", color: "oklch(0.72 0.17 155)" },
    { title: "Daily Standup", time: "09:00 AM - 09:15 AM", color: "oklch(0.68 0.2 200)" },
  ];

  const notifications = [
    {
      id: 1,
      title: "Task due soon",
      body: "UI/UX Design for Website is due today",
      time: "2h ago",
      icon: AlarmClock,
      kind: "reminder",
    },
    {
      id: 2,
      title: "New comment",
      body: "Sarah commented on Project Presentation",
      time: "5h ago",
      icon: BellRing,
      kind: "notification",
    },
    {
      id: 3,
      title: "Reminder",
      body: "Daily standup in 15 minutes",
      time: "Today 8:45 AM",
      icon: AlarmClock,
      kind: "reminder",
    },
    {
      id: 4,
      title: "Task completed",
      body: "You completed Workout — keep the streak!",
      time: "Yesterday",
      icon: BellRing,
      kind: "notification",
    },
    {
      id: 5,
      title: "Weekly summary",
      body: "You completed 12 tasks this week 🎉",
      time: "Mon",
      icon: BellRing,
      kind: "notification",
    },
  ];

  // Bottom nav primary sections (mobile)
  const bottomNavItems: { id: Section; icon: any }[] = [
    { id: "dashboard", icon: Home },
    { id: "tasks", icon: CheckSquare },
    { id: "calendar", icon: CalIcon },
    { id: "statistics", icon: BarChart3 },
    { id: "settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen">
      {/* Mobile overlay */}
      {navOpen && (
        <button
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`glass-strong fixed z-40 top-3 bottom-3 left-3 flex w-64 flex-col rounded-3xl p-5 transition-transform duration-300 md:sticky md:top-0 md:m-3 md:h-[calc(100vh-1.5rem)] md:translate-x-0 ${
          navOpen ? "translate-x-0" : "-translate-x-[110%]"
        }`}
      >
        <div className="mb-6 flex items-center justify-between gap-3 px-2">
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <span className="text-xl font-bold text-gradient">TaskFlow</span>
          </div>
          <button
            onClick={() => setNavOpen(false)}
            className="md:hidden rounded-full p-1.5 hover:bg-white/40"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1 -mr-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  if (window.innerWidth < 768) setNavOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "gradient-primary text-white shadow-md"
                    : "text-foreground/70 hover:bg-white/30"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-4 space-y-3">
          <button
            onClick={() => setSection("profile")}
            className="glass w-full rounded-2xl p-3 flex items-center gap-3 hover:bg-white/40 transition"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-coral text-white font-semibold">
              {profileName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-semibold">{profileName}</p>
              <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              <span
                className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  role === "admin"
                    ? "bg-[oklch(0.7_0.2_320/0.3)] text-[oklch(0.4_0.22_320)]"
                    : role === "demo"
                      ? "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.5_0.18_65)]"
                      : "bg-[oklch(0.75_0.15_250/0.3)] text-[oklch(0.4_0.18_250)]"
                }`}
              >
                {role}
              </span>
            </div>
          </button>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-2xl glass-soft px-4 py-3 text-sm font-semibold hover:bg-white/50 transition"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 px-3 py-4 md:px-6 md:py-6 md:pr-3 main-with-bottom-nav">
        <header className="mb-4 md:mb-6 flex flex-wrap items-center gap-2 md:gap-3">
          {/* Hamburger — only on md+ (mobile uses bottom nav) */}
          <button
            onClick={() => setNavOpen((v) => !v)}
            className="glass rounded-full p-2.5 hover:bg-white/50 hidden md:flex"
            aria-label="Toggle menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Title block */}
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-3xl font-bold flex items-center gap-2 truncate">
              {sectionTitle(section, profileName)}
              {section === "dashboard" && (
                <Sun className="h-5 w-5 md:h-7 md:w-7 shrink-0 text-[oklch(0.8_0.16_75)]" />
              )}
            </h1>
            <p className="hidden sm:block text-sm text-muted-foreground">
              {sectionSubtitle(section)}
            </p>
          </div>

          {/* Search — full-width on its own row on mobile */}
          <div className="glass relative w-full sm:flex-1 sm:min-w-[180px] sm:max-w-xs rounded-2xl order-last sm:order-none">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="border-none bg-transparent pl-10 focus-visible:ring-0 h-10"
            />
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1.5">
            <WsStatusBadge status={wsStatus} />
            <button
              onClick={() => setDark(!dark)}
              title="Toggle theme"
              className="glass rounded-full p-2.5 hover:bg-white/50 touch-target"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setSection("notifications")}
              className="glass relative rounded-full p-2.5 hover:bg-white/50 touch-target"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[oklch(0.65_0.24_25)] text-[9px] font-bold text-white">
                {notifications.length}
              </span>
            </button>
            <button
              onClick={() => setSection("portfolio")}
              className="h-9 w-9 md:h-11 md:w-11 rounded-full gradient-coral flex items-center justify-center text-white font-semibold text-sm shrink-0"
            >
              {profileName.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>

        {/* Loading skeleton */}
        {isLoading && section === "dashboard" && <DashboardSkeleton />}

        {/* Fetch error */}
        {isError && (
          <ErrorState message={(fetchError as Error)?.message} onRetry={() => loadTasks()} />
        )}

        {!isLoading && !isError && section === "dashboard" && (
          <DashboardView
            tasks={tasks}
            search={search}
            total={total}
            completed={completed}
            inProgress={inProgress}
            pending={pending}
            overdue={overdue}
            pct={pct}
            currentStreak={currentStreak}
            streaks={streaks}
            toggleStreak={toggleStreak}
            schedule={schedule}
            openAdd={openAdd}
            setOpenAdd={setOpenAdd}
            userId={user?.id ?? ""}
            onCreated={loadTasks}
            onToggle={toggleComplete}
            onDelete={deleteTask}
            onUpdate={updateTask}
            onViewAllTasks={() => setSection("tasks-all")}
            onViewSchedule={() => setSection("schedule-all")}
            wsStatus={wsStatus}
            activity={activity}
          />
        )}

        {(section === "tasks" || section === "tasks-all") && (
          <FullTasksView
            tasks={tasks}
            search={search}
            onToggle={toggleComplete}
            onDelete={deleteTask}
            onUpdate={updateTask}
            openAdd={openAdd}
            setOpenAdd={setOpenAdd}
            userId={user?.id ?? ""}
            onCreated={loadTasks}
            back={section === "tasks-all" ? () => setSection("dashboard") : undefined}
          />
        )}

        {section === "calendar" && (
          <FullCalendarView streaks={streaks} toggleStreak={toggleStreak} tasks={tasks} />
        )}

        {section === "categories" && <CategoriesView tasks={tasks} />}

        {section === "notifications" && <NotificationsView items={notifications} />}

        {section === "statistics" && (
          <StatisticsView
            completed={completed}
            inProgress={inProgress}
            pending={pending}
            overdue={overdue}
            currentStreak={currentStreak}
            streaks={streaks}
          />
        )}

        {section === "settings" && (
          <SettingsView
            profileName={profileName}
            email={user?.email ?? ""}
            role={role}
            onUpdateName={async (name) => {
              await updateDisplayName(name);
              setProfileName(name);
              toast.success("Display name updated");
            }}
            onUpdatePassword={async (pwd) => {
              await updatePassword(pwd);
              toast.success("Password updated");
            }}
            onSignOut={async () => {
              await signOut();
              navigate({ to: "/auth" });
            }}
          />
        )}

        {(section === "profile" || section === "portfolio") && (
          <ProfileView
            profileName={profileName}
            email={user?.email ?? ""}
            completed={completed}
            total={total}
            currentStreak={currentStreak}
          />
        )}

        {section === "highlights" && <HighlightsView />}
        {section === "quiz" && <QuizView />}
        {section === "friends" && <FriendsView userId={user?.id ?? ""} />}
        {section === "teams" && <TeamsView userId={user?.id ?? ""} />}

        {section === "schedule-all" && (
          <FullScheduleView schedule={schedule} back={() => setSection("dashboard")} />
        )}

        {section === "architecture" && <ArchitectureView />}
      </main>

      {/* ── Bottom navigation bar (mobile only) ── */}
      <nav className="bottom-nav md:hidden">
        <div className="flex items-center justify-around px-2 pt-2 pb-1">
          {bottomNavItems.map(({ id, icon: Icon }) => {
            const active = section === id || (id === "tasks" && section === "tasks-all");
            return (
              <button
                key={id}
                onClick={() => setSection(id)}
                className={`flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 transition-all touch-target ${
                  active
                    ? "gradient-primary text-white shadow-md"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={id}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium capitalize">
                  {id === "tasks-all" ? "Tasks" : id}
                </span>
              </button>
            );
          })}
          {/* More button opens sidebar on mobile */}
          <button
            onClick={() => setNavOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-muted-foreground hover:text-foreground touch-target"
            aria-label="More"
          >
            <Menu className="h-5 w-5" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

function sectionTitle(s: Section, name: string) {
  switch (s) {
    case "dashboard":
      return `Good morning, ${name}!`;
    case "tasks":
    case "tasks-all":
      return "All Tasks";
    case "calendar":
      return "Calendar";
    case "categories":
      return "Categories";
    case "notifications":
      return "Notifications & Reminders";
    case "statistics":
      return "Statistics";
    case "settings":
      return "Settings";
    case "profile":
    case "portfolio":
      return "My Portfolio";
    case "highlights":
      return "Highlights";
    case "quiz":
      return "Daily GK Quiz";
    case "friends":
      return "Friends";
    case "teams":
      return "Teams";
    case "schedule-all":
      return "Full Schedule";
    case "architecture":
      return "Architecture";
  }
}
function sectionSubtitle(s: Section) {
  switch (s) {
    case "dashboard":
      return "Let's achieve your goals today.";
    case "tasks":
    case "tasks-all":
      return "Manage everything in one place.";
    case "calendar":
      return "Tap a date to mark your streak.";
    case "categories":
      return "Tasks grouped by category.";
    case "notifications":
      return "Your latest notifications and reminders.";
    case "statistics":
      return "Track progress over time.";
    case "settings":
      return "App and account preferences.";
    case "profile":
    case "portfolio":
      return "A showcase of your work, skills, and achievements.";
    case "highlights":
      return "Trending topics and curated insights.";
    case "quiz":
      return "Test your general knowledge.";
    case "friends":
      return "Connect and collaborate with friends.";
    case "teams":
      return "Manage shared tasks with your team.";
    case "schedule-all":
      return "Today's complete schedule.";
    case "architecture":
      return "How TaskFlow is built — tech stack, data flow, and structure.";
  }
}

/* ---------- Architecture View ---------- */
function ArchitectureView() {
  const archRows = [
    {
      icon: ShieldCheck,
      feature: "Auth",
      how: "Supabase Auth — login, signup, forgot password, demo user",
      tone: "primary",
    },
    {
      icon: ShieldCheck,
      feature: "Authorization",
      how: "Row Level Security (RLS) — users only see/edit their own tasks",
      tone: "success",
    },
    {
      icon: Zap,
      feature: "Real-time",
      how: "supabase.channel with postgres_changes subscription scoped to user_id",
      tone: "info",
    },
    {
      icon: Smartphone,
      feature: "Responsive",
      how: "Glassmorphic layout with mobile sidebar toggle (hamburger menu)",
      tone: "warning",
    },
    {
      icon: Database,
      feature: "CRUD",
      how: "Full create / read / update / delete via @supabase/supabase-js client",
      tone: "coral",
    },
  ];

  const techStack = [
    { icon: Code2, layer: "Frontend", tech: "React 19 + TanStack Start" },
    { icon: FileText, layer: "Language", tech: "TypeScript 5" },
    { icon: Sparkles, layer: "Styling", tech: "Tailwind CSS v4 + glassmorphism utilities" },
    { icon: Package, layer: "UI Components", tech: "Radix UI primitives + shadcn/ui" },
    { icon: Database, layer: "Backend / DB", tech: "Supabase (PostgreSQL + Auth + Realtime)" },
    { icon: Rocket, layer: "Build Tool", tech: "Vite 8" },
    { icon: Terminal, layer: "Package Manager", tech: "Bun (or npm)" },
    { icon: BarChart3, layer: "Charts", tech: "Recharts" },
  ];

  const dbSchema = [
    {
      table: "profiles",
      columns: [
        "id (UUID, PK)",
        "display_name (TEXT)",
        "avatar_url (TEXT)",
        "created_at",
        "updated_at",
      ],
    },
    {
      table: "tasks",
      columns: [
        "id (UUID, PK)",
        "user_id (UUID, FK)",
        "title (TEXT)",
        "description (TEXT)",
        "category",
        "priority",
        "status",
        "due_date (DATE)",
        "created_at",
        "updated_at",
      ],
    },
  ];

  const toneClasses: Record<string, string> = {
    primary:
      "bg-[oklch(0.7_0.2_320/0.2)] text-[oklch(0.45_0.22_320)] border-[oklch(0.7_0.2_320/0.4)]",
    success:
      "bg-[oklch(0.78_0.16_155/0.2)] text-[oklch(0.4_0.15_155)] border-[oklch(0.72_0.17_155/0.4)]",
    info: "bg-[oklch(0.75_0.15_250/0.2)] text-[oklch(0.4_0.18_250)] border-[oklch(0.65_0.18_250/0.4)]",
    warning:
      "bg-[oklch(0.82_0.16_65/0.2)] text-[oklch(0.5_0.18_65)] border-[oklch(0.78_0.16_65/0.4)]",
    coral: "bg-[oklch(0.78_0.18_25/0.2)] text-[oklch(0.5_0.2_25)] border-[oklch(0.78_0.18_25/0.4)]",
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Hero banner */}
      <div className="glass-strong rounded-3xl p-8 bg-gradient-to-br from-[oklch(0.7_0.2_320/0.18)] to-[oklch(0.62_0.22_295/0.12)]">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary text-white shadow-lg">
            <Layers className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gradient">TaskFlow Architecture</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Full-stack task management — React · Supabase · TypeScript
            </p>
          </div>
        </div>
        <p className="text-sm text-foreground/75 leading-relaxed max-w-3xl">
          TaskFlow is a full-stack web application built for creating, updating, and tracking tasks.
          It combines a reactive React frontend with a Supabase backend providing authentication, a
          PostgreSQL database, Row Level Security, and real-time WebSocket subscriptions.
        </p>
      </div>

      {/* Architecture table */}
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-5 text-lg font-semibold flex items-center gap-2">
          <GitBranch className="h-5 w-5 text-primary" /> Core Architecture
        </h3>
        <div className="space-y-3">
          {archRows.map((row, i) => {
            const Icon = row.icon;
            return (
              <div
                key={i}
                className={`flex items-start gap-4 rounded-2xl border p-4 animate-float-up ${toneClasses[row.tone]}`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/40">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{row.feature}</p>
                  <p className="text-xs mt-0.5 opacity-80">{row.how}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Real-time flow */}
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-5 text-lg font-semibold flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" /> Real-Time Data Flow
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {[
            { label: "User Action", sub: "Create / Update / Delete", color: "oklch(0.7_0.2_320)" },
            {
              label: "Supabase Client",
              sub: "insert / update / delete",
              color: "oklch(0.65_0.18_250)",
            },
            { label: "PostgreSQL", sub: "tasks table", color: "oklch(0.72_0.17_155)" },
            {
              label: "Supabase Realtime",
              sub: "postgres_changes broadcast",
              color: "oklch(0.78_0.16_65)",
            },
            {
              label: "All Clients",
              sub: "loadTasks() → UI re-render",
              color: "oklch(0.68_0.22_25)",
            },
          ].map((step, i, arr) => (
            <div key={i} className="flex items-center gap-2">
              <div className="glass rounded-2xl p-3 text-center min-w-[120px]">
                <div
                  className="h-2 w-2 rounded-full mx-auto mb-1.5"
                  style={{ background: `${step.color}` }}
                />
                <p className="font-semibold text-xs">{step.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{step.sub}</p>
              </div>
              {i < arr.length - 1 && (
                <span className="text-muted-foreground font-bold text-lg">→</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tech stack + DB schema side by side */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Tech stack */}
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" /> Tech Stack
          </h3>
          <div className="space-y-2.5">
            {techStack.map((t, i) => {
              const Icon = t.icon;
              return (
                <div key={i} className="glass flex items-center gap-3 rounded-2xl px-4 py-3">
                  <Icon className="h-4 w-4 shrink-0 text-primary" />
                  <span className="text-xs font-medium text-muted-foreground w-28 shrink-0">
                    {t.layer}
                  </span>
                  <span className="text-sm font-medium truncate">{t.tech}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* DB Schema */}
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" /> Database Schema
          </h3>
          <div className="space-y-4">
            {dbSchema.map((table) => (
              <div key={table.table} className="glass rounded-2xl p-4">
                <p className="font-mono text-sm font-bold text-primary mb-2">
                  public.{table.table}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {table.columns.map((col) => (
                    <span
                      key={col}
                      className="rounded-lg bg-white/40 px-2 py-1 font-mono text-[11px]"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <div className="glass rounded-2xl p-4">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Row Level Security</p>
              <p className="font-mono text-[11px] text-foreground/80">auth.uid() = user_id</p>
              <p className="text-[11px] text-muted-foreground mt-1">
                All task operations are restricted to the authenticated user's own rows.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Project structure */}
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
          <Terminal className="h-5 w-5 text-primary" /> Project Structure
        </h3>
        <pre className="glass rounded-2xl p-4 text-[12px] font-mono leading-relaxed overflow-x-auto text-foreground/80">{`src/
├── components/
│   ├── dashboard/
│   │   └── Dashboard.tsx       # Main app — all sections, CRUD, real-time
│   └── ui/                     # Radix UI / shadcn components
├── integrations/supabase/
│   ├── client.ts               # Supabase browser client
│   └── types.ts                # Auto-generated DB types
├── lib/
│   └── auth-context.tsx        # AuthProvider + useAuth hook
├── routes/
│   ├── __root.tsx              # App shell — QueryClient + AuthProvider
│   ├── index.tsx               # / — protected, renders Dashboard
│   ├── auth.tsx                # /auth — login / signup / forgot
│   └── reset-password.tsx      # /reset-password
└── styles.css                  # Tailwind + glassmorphism + animations

supabase/migrations/
├── ...profiles + tasks + RLS + triggers
└── ...add description column`}</pre>
      </div>

      {/* To Run */}
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
          <Rocket className="h-5 w-5 text-primary" /> To Run
        </h3>
        <div className="space-y-3">
          {[
            { step: "1", label: "Install dependencies", code: "npm install  # or: bun install" },
            {
              step: "2",
              label: "Set environment variables in .env",
              code: "VITE_SUPABASE_URL=https://<project>.supabase.co\nVITE_SUPABASE_ANON_KEY=<anon-key>",
            },
            {
              step: "3",
              label: "Apply DB migrations",
              code: "supabase db push  # or run SQL files manually",
            },
            {
              step: "4",
              label: "Start dev server",
              code: "npm run dev  # → http://localhost:5173",
            },
          ].map((s) => (
            <div key={s.step} className="glass rounded-2xl p-4">
              <div className="flex items-center gap-3 mb-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full gradient-primary text-white text-xs font-bold shrink-0">
                  {s.step}
                </span>
                <span className="text-sm font-semibold">{s.label}</span>
              </div>
              <pre className="font-mono text-[12px] text-foreground/80 bg-black/10 rounded-xl px-3 py-2 overflow-x-auto">
                {s.code}
              </pre>
            </div>
          ))}
        </div>
      </div>

      {/* Auth flows */}
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" /> Authentication Flows
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              flow: "Sign up",
              detail: "Email + password; confirmation email sent",
              tone: "success",
            },
            { flow: "Sign in", detail: "Email + password via Supabase Auth", tone: "info" },
            {
              flow: "Forgot password",
              detail: "Reset link sent to email → /reset-password",
              tone: "warning",
            },
            {
              flow: "Demo user",
              detail: "One-click sign in as demo@taskflow.app — auto-created on first use",
              tone: "primary",
            },
            {
              flow: "Sign out",
              detail: "Clears Supabase session, redirects to /auth",
              tone: "coral",
            },
            {
              flow: "RLS Guard",
              detail: "Every DB query is scoped to auth.uid() = user_id automatically",
              tone: "success",
            },
          ].map((f, i) => (
            <div key={i} className={`rounded-2xl border p-4 ${toneClasses[f.tone]}`}>
              <p className="font-semibold text-sm">{f.flow}</p>
              <p className="text-xs mt-1 opacity-80">{f.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Cube3D() {
  return (
    <div className="scene-3d flex items-center justify-center py-4">
      <div className="cube-3d">
        <div className="face f1">TF</div>
        <div className="face f2">
          <Flame className="h-10 w-10" />
        </div>
        <div className="face f3">
          <CheckSquare className="h-10 w-10" />
        </div>
        <div className="face f4">
          <Sparkles className="h-10 w-10" />
        </div>
        <div className="face f5">
          <Brain className="h-10 w-10" />
        </div>
        <div className="face f6">
          <Award className="h-10 w-10" />
        </div>
      </div>
    </div>
  );
}

function HighlightsView() {
  const items = [
    {
      tag: "Trending",
      title: "AI agents are reshaping productivity",
      body: "Autonomous agents now handle scheduling, research and code refactors end-to-end.",
      time: "2 min read",
    },
    {
      tag: "Tech",
      title: "WebGPU goes mainstream in browsers",
      body: "Rendering and ML inference get a major boost as WebGPU ships across major browsers.",
      time: "4 min read",
    },
    {
      tag: "Focus",
      title: "The 90-minute deep work cycle",
      body: "Why ultradian rhythms beat all-day grinding for high-output knowledge workers.",
      time: "3 min read",
    },
    {
      tag: "World",
      title: "Renewables overtake coal globally",
      body: "Solar and wind crossed a historic threshold in global generation share this year.",
      time: "5 min read",
    },
    {
      tag: "Design",
      title: "Glassmorphism is back — done right",
      body: "Soft depth, real blur, and subtle motion are the new standard for premium UI.",
      time: "3 min read",
    },
    {
      tag: "Health",
      title: "Walking breaks beat standing desks",
      body: "Short movement bursts every 30 minutes outperform full-day standing for focus.",
      time: "2 min read",
    },
  ];
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {items.map((h, i) => (
        <article
          key={i}
          className="glass-strong group rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-2xl animate-float-up"
          style={{ animationDelay: `${i * 60}ms` }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="rounded-full gradient-primary px-3 py-1 font-semibold text-white">
              {h.tag}
            </span>
            <span className="text-muted-foreground">{h.time}</span>
          </div>
          <h3 className="mt-4 text-lg font-bold leading-snug">{h.title}</h3>
          <p className="mt-2 text-sm text-muted-foreground">{h.body}</p>
          <button className="mt-4 text-sm font-semibold text-primary hover:underline">
            Read more →
          </button>
        </article>
      ))}
    </div>
  );
}

function QuizView() {
  const questions = useMemo(
    () => [
      {
        q: "Which planet has the most moons (as of 2024)?",
        opts: ["Jupiter", "Saturn", "Uranus", "Neptune"],
        a: 1,
      },
      {
        q: "Who painted the Mona Lisa?",
        opts: ["Michelangelo", "Raphael", "Leonardo da Vinci", "Donatello"],
        a: 2,
      },
      { q: "What is the chemical symbol for Gold?", opts: ["Go", "Gd", "Au", "Ag"], a: 2 },
      {
        q: "Which company developed ChatGPT?",
        opts: ["Google", "OpenAI", "Meta", "Microsoft"],
        a: 1,
      },
      {
        q: "The Great Wall is in which country?",
        opts: ["Japan", "China", "Mongolia", "India"],
        a: 1,
      },
      {
        q: "What language has the most native speakers?",
        opts: ["English", "Spanish", "Hindi", "Mandarin"],
        a: 3,
      },
      { q: "Bitcoin was launched in which year?", opts: ["2007", "2009", "2011", "2013"], a: 1 },
      {
        q: "Which is the smallest country by area?",
        opts: ["Monaco", "Vatican City", "Nauru", "San Marino"],
        a: 1,
      },
    ],
    [],
  );
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  function choose(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === questions[i].a) setScore(score + 1);
  }
  function next() {
    if (i + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setI(i + 1);
    setPicked(null);
  }
  function reset() {
    setI(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  }

  if (done) {
    return (
      <div className="glass-strong mx-auto max-w-xl rounded-3xl p-10 text-center animate-float-up">
        <Award className="mx-auto h-16 w-16 text-[oklch(0.7_0.2_320)]" />
        <h2 className="mt-4 text-3xl font-bold">
          You scored {score} / {questions.length}
        </h2>
        <p className="mt-2 text-muted-foreground">Come back tomorrow for more!</p>
        <Button onClick={reset} className="mt-6 gradient-primary text-white">
          Play Again
        </Button>
      </div>
    );
  }

  const q = questions[i];
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="glass-strong rounded-3xl p-6">
        <div className="mb-2 flex justify-between text-xs font-medium text-muted-foreground">
          <span>
            Question {i + 1} of {questions.length}
          </span>
          <span>Score: {score}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/30">
          <div
            className="h-full gradient-primary transition-all"
            style={{ width: `${(i / questions.length) * 100}%` }}
          />
        </div>
        <h3 className="mt-5 text-xl font-bold">{q.q}</h3>
        <div className="mt-5 grid gap-3">
          {q.opts.map((o, idx) => {
            const isPicked = picked === idx;
            const isCorrect = idx === q.a;
            const reveal = picked !== null;
            const style = reveal
              ? isCorrect
                ? "border-[oklch(0.65_0.2_155)] bg-[oklch(0.8_0.18_155/0.3)]"
                : isPicked
                  ? "border-[oklch(0.65_0.22_25)] bg-[oklch(0.82_0.2_25/0.3)]"
                  : "opacity-60"
              : "hover:bg-white/40";
            return (
              <button
                key={idx}
                onClick={() => choose(idx)}
                disabled={reveal}
                className={`glass flex items-center justify-between rounded-2xl border-2 border-transparent p-4 text-left text-sm font-medium transition ${style}`}
              >
                <span>{o}</span>
                {reveal && isCorrect && <Check className="h-5 w-5 text-[oklch(0.5_0.18_155)]" />}
                {reveal && isPicked && !isCorrect && (
                  <X className="h-5 w-5 text-[oklch(0.55_0.22_25)]" />
                )}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <Button onClick={next} className="mt-5 w-full gradient-primary text-white">
            {i + 1 >= questions.length ? "See Result" : "Next Question →"}
          </Button>
        )}
      </div>
    </div>
  );
}

function FriendsView({ userId }: { userId: string }) {
  type Friend = { id: string; name: string; email: string; sharedTasks: string[] };
  const key = `taskflow.friends.${userId}`;
  const [friends, setFriends] = useState<Friend[]>(() => {
    try {
      const r = localStorage.getItem(key);
      if (r) return JSON.parse(r);
    } catch {}
    return [
      {
        id: "1",
        name: "Sarah Lin",
        email: "sarah@taskflow.app",
        sharedTasks: ["Design review", "Sprint planning"],
      },
      { id: "2", name: "Mike Chen", email: "mike@taskflow.app", sharedTasks: ["API integration"] },
      { id: "3", name: "Priya Singh", email: "priya@taskflow.app", sharedTasks: [] },
    ];
  });
  const [email, setEmail] = useState("");
  function save(next: Friend[]) {
    setFriends(next);
    localStorage.setItem(key, JSON.stringify(next));
  }
  function add() {
    if (!email.trim()) return;
    const name = email
      .split("@")[0]
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    save([...friends, { id: crypto.randomUUID(), name, email: email.trim(), sharedTasks: [] }]);
    setEmail("");
    toast.success(`Friend request sent to ${name}`);
  }
  function combineTask(f: Friend) {
    const t = prompt(`Combine a task with ${f.name}:`);
    if (!t) return;
    save(friends.map((x) => (x.id === f.id ? { ...x, sharedTasks: [...x.sharedTasks, t] } : x)));
    toast.success("Task combined!");
  }
  function remove(id: string) {
    save(friends.filter((f) => f.id !== id));
  }

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-3 text-lg font-semibold">Add a friend</h3>
        <div className="flex gap-2">
          <Input
            className="glass-soft"
            placeholder="friend@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button onClick={add} className="gradient-primary text-white">
            <UserPlus className="mr-1 h-4 w-4" />
            Invite
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {friends.map((f, i) => (
          <div
            key={f.id}
            className="glass-strong rounded-3xl p-6 animate-float-up"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full gradient-coral text-white font-bold">
                {f.name[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate font-semibold">{f.name}</p>
                <p className="truncate text-xs text-muted-foreground">{f.email}</p>
              </div>
              <button onClick={() => remove(f.id)} className="rounded-lg p-1.5 hover:bg-white/40">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Combined tasks ({f.sharedTasks.length})
              </p>
              <div className="mt-2 space-y-1.5">
                {f.sharedTasks.length === 0 && (
                  <p className="text-xs text-muted-foreground">None yet.</p>
                )}
                {f.sharedTasks.map((t, j) => (
                  <div key={j} className="glass rounded-xl px-3 py-2 text-sm">
                    🤝 {t}
                  </div>
                ))}
              </div>
            </div>
            <Button
              onClick={() => combineTask(f)}
              variant="outline"
              className="mt-4 w-full glass-soft border-none"
            >
              <Plus className="mr-1 h-4 w-4" />
              Combine task
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TeamsView({ userId }: { userId: string }) {
  type TeamTask = { id: string; title: string; assignee: string; done: boolean };
  type Team = { id: string; name: string; members: string[]; tasks: TeamTask[] };
  const key = `taskflow.teams.${userId}`;
  const [teams, setTeams] = useState<Team[]>(() => {
    try {
      const r = localStorage.getItem(key);
      if (r) return JSON.parse(r);
    } catch {}
    return [
      {
        id: "1",
        name: "Design Squad",
        members: ["You", "Sarah", "Mike"],
        tasks: [
          { id: "a", title: "Landing page wireframes", assignee: "Sarah", done: true },
          { id: "b", title: "Onboarding flow review", assignee: "Mike", done: false },
        ],
      },
      {
        id: "2",
        name: "Launch Team",
        members: ["You", "Priya", "Alex", "Jordan"],
        tasks: [
          { id: "c", title: "Press kit", assignee: "Priya", done: false },
          { id: "d", title: "Email blast", assignee: "Jordan", done: false },
        ],
      },
    ];
  });
  const [newTeam, setNewTeam] = useState("");
  function save(next: Team[]) {
    setTeams(next);
    localStorage.setItem(key, JSON.stringify(next));
  }
  function addTeam() {
    if (!newTeam.trim()) return;
    save([
      ...teams,
      { id: crypto.randomUUID(), name: newTeam.trim(), members: ["You"], tasks: [] },
    ]);
    setNewTeam("");
    toast.success("Team created");
  }
  function addTask(team: Team) {
    const title = prompt("Team task title:");
    if (!title) return;
    const assignee = prompt("Assign to:", team.members[0] ?? "You") ?? "You";
    save(
      teams.map((t) =>
        t.id === team.id
          ? { ...t, tasks: [...t.tasks, { id: crypto.randomUUID(), title, assignee, done: false }] }
          : t,
      ),
    );
  }
  function toggle(team: Team, task: TeamTask) {
    save(
      teams.map((t) =>
        t.id === team.id
          ? { ...t, tasks: t.tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)) }
          : t,
      ),
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-3 text-lg font-semibold">Create a team</h3>
        <div className="flex gap-2">
          <Input
            className="glass-soft"
            placeholder="Team name"
            value={newTeam}
            onChange={(e) => setNewTeam(e.target.value)}
          />
          <Button onClick={addTeam} className="gradient-primary text-white">
            <Users className="mr-1 h-4 w-4" />
            Create
          </Button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {teams.map((team, i) => (
          <div
            key={team.id}
            className="glass-strong rounded-3xl p-6 animate-float-up"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">{team.name}</h3>
                <p className="text-xs text-muted-foreground">{team.members.length} members</p>
              </div>
              <div className="flex -space-x-2">
                {team.members.slice(0, 4).map((m, idx) => (
                  <div
                    key={idx}
                    className="flex h-8 w-8 items-center justify-center rounded-full gradient-coral text-xs font-bold text-white ring-2 ring-white/60"
                  >
                    {m[0]}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 space-y-2">
              {team.tasks.map((t) => (
                <div key={t.id} className="glass flex items-center gap-3 rounded-2xl p-3">
                  <Checkbox checked={t.done} onCheckedChange={() => toggle(team, t)} />
                  <div className="flex-1">
                    <p
                      className={`text-sm font-medium ${t.done ? "line-through text-muted-foreground" : ""}`}
                    >
                      {t.title}
                    </p>
                    <p className="text-xs text-muted-foreground">Assigned to {t.assignee}</p>
                  </div>
                </div>
              ))}
              {team.tasks.length === 0 && (
                <p className="text-sm text-muted-foreground">No team tasks yet.</p>
              )}
            </div>
            <Button
              onClick={() => addTask(team)}
              variant="outline"
              className="mt-4 w-full glass-soft border-none"
            >
              <Plus className="mr-1 h-4 w-4" />
              Add team task
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Dashboard view ---------- */
function DashboardView(props: {
  tasks: Task[];
  search: string;
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  pct: (n: number) => string;
  currentStreak: number;
  streaks: Set<string>;
  toggleStreak: (d: string) => void;
  schedule: { title: string; time: string; color: string }[];
  openAdd: boolean;
  setOpenAdd: (b: boolean) => void;
  userId: string;
  onCreated: () => void;
  onToggle: (t: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Omit<Task, "id" | "user_id">>) => void;
  onViewAllTasks: () => void;
  onViewSchedule: () => void;
  wsStatus: RealtimeStatus;
  activity: ActivityEvent[];
}) {
  const {
    tasks,
    search,
    total,
    completed,
    inProgress,
    pending,
    overdue,
    pct,
    currentStreak,
    streaks,
    toggleStreak,
    schedule,
    openAdd,
    setOpenAdd,
    userId,
    onCreated,
    onToggle,
    onDelete,
    onUpdate,
    onViewAllTasks,
    onViewSchedule,
    wsStatus,
    activity,
  } = props;

  const pieData = [
    { name: "Completed", value: completed, color: "oklch(0.72 0.17 155)" },
    { name: "In Progress", value: inProgress, color: "oklch(0.65 0.18 250)" },
    { name: "Pending", value: pending, color: "oklch(0.78 0.16 65)" },
    { name: "Overdue", value: overdue, color: "oklch(0.68 0.22 15)" },
  ].filter((d) => d.value > 0);

  const upcoming = tasks.filter((t) => t.status !== "Completed").slice(0, 3);
  const filtered = useMemo(
    () => tasks.filter((t) => !search || t.title.toLowerCase().includes(search.toLowerCase())),
    [tasks, search],
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 md:grid-cols-5">
          <StatCard
            label="Total"
            value={total}
            sub="tasks"
            tone="primary"
            icon={<CheckSquare className="h-5 w-5" />}
          />
          <StatCard
            label="Done"
            value={completed}
            sub={`${pct(completed)}%`}
            tone="success"
            icon={<CheckSquare className="h-5 w-5" />}
          />
          <StatCard
            label="Active"
            value={inProgress}
            sub={`${pct(inProgress)}%`}
            tone="info"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label="Pending"
            value={pending}
            sub={`${pct(pending)}%`}
            tone="warning"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label="Streak"
            value={currentStreak}
            sub={currentStreak === 1 ? "day" : "days"}
            tone="coral"
            icon={<Flame className="h-5 w-5" />}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-strong rounded-3xl p-6">
            <h3 className="mb-4 text-lg font-semibold">Tasks Overview</h3>
            <div className="flex items-center gap-4">
              <div className="h-44 w-44">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={
                        pieData.length
                          ? pieData
                          : [{ name: "Empty", value: 1, color: "oklch(0.9 0.02 280)" }]
                      }
                      innerRadius={45}
                      outerRadius={75}
                      dataKey="value"
                      stroke="none"
                    >
                      {(pieData.length ? pieData : [{ color: "oklch(0.9 0.02 280)" }]).map(
                        (e, i) => (
                          <Cell key={i} fill={e.color} />
                        ),
                      )}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2.5 text-sm">
                <LegendRow
                  color="oklch(0.72 0.17 155)"
                  label="Completed"
                  value={`${completed} (${pct(completed)}%)`}
                />
                <LegendRow
                  color="oklch(0.65 0.18 250)"
                  label="In Progress"
                  value={`${inProgress} (${pct(inProgress)}%)`}
                />
                <LegendRow
                  color="oklch(0.78 0.16 65)"
                  label="Pending"
                  value={`${pending} (${pct(pending)}%)`}
                />
                <LegendRow
                  color="oklch(0.68 0.22 15)"
                  label="Overdue"
                  value={`${overdue} (${pct(overdue)}%)`}
                />
              </div>
            </div>
          </div>

          <div className="glass-strong rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Upcoming Tasks</h3>
              <button
                onClick={onViewAllTasks}
                className="text-sm font-medium text-primary hover:underline"
              >
                View All
              </button>
            </div>
            <div className="space-y-3">
              {upcoming.length === 0 && (
                <p className="text-sm text-muted-foreground">No upcoming tasks.</p>
              )}
              {upcoming.map((t) => (
                <div key={t.id} className="glass flex items-center gap-3 rounded-2xl p-3">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: priorityColor(t.priority) }}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDue(t.due_date)}</p>
                  </div>
                  <PriorityBadge p={t.priority} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <TasksTable
          tasks={filtered}
          onToggle={onToggle}
          onDelete={onDelete}
          onUpdate={onUpdate}
          headerRight={
            <>
              <AddTaskDialog
                open={openAdd}
                setOpen={setOpenAdd}
                onCreated={onCreated}
                userId={userId}
              />
            </>
          }
          showFilters
          title="All Tasks"
        />
      </div>

      <aside className="space-y-6">
        <CalendarCard streaks={streaks} toggleStreak={toggleStreak} />

        <div className="glass-strong rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Today's Schedule</h3>
            <button onClick={onViewSchedule} className="text-sm text-primary hover:underline">
              View All
            </button>
          </div>
          <div className="space-y-3">
            {schedule.slice(0, 3).map((s) => (
              <div key={s.title} className="flex items-center gap-3">
                <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                <span className="flex-1 text-sm font-medium">{s.title}</span>
                <span className="text-xs text-muted-foreground">{s.time}</span>
              </div>
            ))}
          </div>
        </div>

        <ActivityFeed activity={activity} wsStatus={wsStatus} />
        <ProductivityCard />
      </aside>
    </div>
  );
}

/* ---------- Productivity Card with week/month/year ---------- */
function ProductivityCard() {
  const [range, setRange] = useState<Range>("week");
  const data = useMemo(() => {
    if (range === "week")
      return [
        { k: "Mon", v: 30 },
        { k: "Tue", v: 45 },
        { k: "Wed", v: 40 },
        { k: "Thu", v: 55 },
        { k: "Fri", v: 75 },
        { k: "Sat", v: 68 },
        { k: "Sun", v: 92 },
      ];
    if (range === "month")
      return Array.from({ length: 4 }, (_, i) => ({
        k: `W${i + 1}`,
        v: 40 + Math.round(Math.random() * 50),
      }));
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
      (m) => ({ k: m, v: 40 + Math.round(Math.random() * 55) }),
    );
  }, [range]);

  return (
    <div className="glass-strong rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Productivity Trend</h3>
        <div className="glass flex rounded-xl p-0.5 text-xs">
          {(["week", "month", "year"] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 rounded-lg capitalize transition ${range === r ? "gradient-primary text-white" : "hover:bg-white/40"}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="h-48">
        <ResponsiveContainer>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.62 0.22 295)" stopOpacity={0.55} />
                <stop offset="100%" stopColor="oklch(0.62 0.22 295)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="k" axisLine={false} tickLine={false} fontSize={11} />
            <YAxis axisLine={false} tickLine={false} fontSize={11} />
            <Tooltip
              contentStyle={{
                background: "rgba(255,255,255,0.85)",
                border: "none",
                borderRadius: 12,
                backdropFilter: "blur(10px)",
              }}
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke="oklch(0.62 0.22 295)"
              strokeWidth={2.5}
              fill="url(#g1)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ---------- Full Tasks View ---------- */
function FullTasksView({
  tasks,
  search,
  onToggle,
  onDelete,
  onUpdate,
  openAdd,
  setOpenAdd,
  userId,
  onCreated,
  back,
}: {
  tasks: Task[];
  search: string;
  onToggle: (t: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Omit<Task, "id" | "user_id">>) => void;
  openAdd: boolean;
  setOpenAdd: (b: boolean) => void;
  userId: string;
  onCreated: () => void;
  back?: () => void;
}) {
  const filtered = tasks.filter(
    (t) => !search || t.title.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-4">
      {back && (
        <button
          onClick={back}
          className="glass inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>
      )}
      <TasksTable
        tasks={filtered}
        onToggle={onToggle}
        onDelete={onDelete}
        onUpdate={onUpdate}
        title="All Tasks"
        showFilters
        headerRight={
          <AddTaskDialog
            open={openAdd}
            setOpen={setOpenAdd}
            onCreated={onCreated}
            userId={userId}
          />
        }
      />
    </div>
  );
}

function TasksTable({
  tasks,
  onToggle,
  onDelete,
  onUpdate,
  headerRight,
  title,
  showFilters,
}: {
  tasks: Task[];
  onToggle: (t: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Omit<Task, "id" | "user_id">>) => void;
  headerRight?: React.ReactNode;
  title: string;
  showFilters?: boolean;
}) {
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const filtered = tasks.filter(
    (t) =>
      (statusFilter === "all" || t.status === statusFilter) &&
      (priorityFilter === "all" || t.priority === priorityFilter) &&
      (categoryFilter === "all" || t.category === categoryFilter),
  );
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageTasks = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="glass-strong rounded-3xl p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h3 className="text-base md:text-lg font-semibold flex-1 min-w-0 truncate">{title}</h3>
        {showFilters && (
          <div className="flex flex-wrap gap-2">
            <FilterSelect
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              placeholder="Status"
              options={["In Progress", "Pending", "Completed", "Overdue"]}
            />
            <FilterSelect
              value={priorityFilter}
              onChange={(v) => {
                setPriorityFilter(v);
                setPage(1);
              }}
              placeholder="Priority"
              options={["High", "Medium", "Low"]}
            />
            <FilterSelect
              value={categoryFilter}
              onChange={(v) => {
                setCategoryFilter(v);
                setPage(1);
              }}
              placeholder="Category"
              options={["Work", "Personal", "Health"]}
            />
          </div>
        )}
        {headerRight}
      </div>

      {/* ── Mobile card list ── */}
      <div className="flex flex-col gap-3 sm:hidden">
        {pageTasks.length === 0 && tasks.length === 0 && (
          <div className="py-4">
            <EmptyState title="No tasks yet" body="Add your first task to get started." />
          </div>
        )}
        {pageTasks.length === 0 && tasks.length > 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No tasks match your filters.
          </p>
        )}
        {pageTasks.map((t) => (
          <div key={t.id} className="glass task-card animate-float-up">
            <div className="flex items-start gap-3">
              <Checkbox
                checked={t.status === "Completed"}
                onCheckedChange={() => onToggle(t)}
                className="mt-0.5 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium leading-snug ${
                    t.status === "Completed" ? "line-through text-muted-foreground" : ""
                  }`}
                >
                  {t.title}
                </p>
                {t.description && (
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                    {t.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setEditTask(t)}
                  className="rounded-lg p-1.5 hover:bg-white/40 text-muted-foreground touch-target"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDelete(t.id)}
                  className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500 touch-target"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pl-7">
              <Pill text={t.category} />
              <PriorityBadge p={t.priority} />
              <StatusBadge s={t.status} />
              {t.due_date && (
                <span className="text-[11px] text-muted-foreground">{formatDate(t.due_date)}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Desktop table ── */}
      <div className="hidden sm:block overflow-x-auto table-scroll">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="pb-3 pl-2">Task</th>
              <th className="pb-3">Category</th>
              <th className="pb-3">Priority</th>
              <th className="pb-3">Due Date</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 pr-2"></th>
            </tr>
          </thead>
          <tbody>
            {pageTasks.map((t) => (
              <tr key={t.id} className="border-t border-white/30">
                <td className="py-3 pl-2">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={t.status === "Completed"}
                      onCheckedChange={() => onToggle(t)}
                    />
                    <div className="min-w-0">
                      <span
                        className={
                          t.status === "Completed" ? "line-through text-muted-foreground" : ""
                        }
                      >
                        {t.title}
                      </span>
                      {t.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1 max-w-[240px]">
                          {t.description}
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <Pill text={t.category} />
                </td>
                <td>
                  <PriorityBadge p={t.priority} />
                </td>
                <td className="text-muted-foreground whitespace-nowrap">
                  {formatDate(t.due_date)}
                </td>
                <td>
                  <StatusBadge s={t.status} />
                </td>
                <td className="pr-2 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => setEditTask(t)}
                      className="rounded-lg p-2 hover:bg-white/40 text-muted-foreground hover:text-primary transition-colors"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onDelete(t.id)}
                      className="rounded-lg p-2 hover:bg-red-100/50 text-muted-foreground hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {pageTasks.length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 text-center">
                  {tasks.length === 0 ? (
                    <EmptyState title="No tasks yet" body="Add your first task to get started." />
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      No tasks match your filters.
                    </span>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editTask && (
        <EditTaskDialog
          task={editTask}
          open={!!editTask}
          setOpen={(o) => {
            if (!o) setEditTask(null);
          }}
          onUpdated={(updates) => {
            onUpdate(editTask.id, updates);
            setEditTask(null);
          }}
        />
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-xs text-muted-foreground">
          {filtered.length === 0
            ? "No results"
            : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length}`}
        </span>
        <div className="flex items-center gap-1">
          <PageBtn disabled={page === 1} onClick={() => setPage(page - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </PageBtn>
          {Array.from({ length: totalPages }, (_, i) => (
            <PageBtn key={i} active={page === i + 1} onClick={() => setPage(i + 1)}>
              {i + 1}
            </PageBtn>
          ))}
          <PageBtn disabled={page === totalPages} onClick={() => setPage(page + 1)}>
            <ChevronRight className="h-4 w-4" />
          </PageBtn>
        </div>
      </div>
    </div>
  );
}

/* ---------- Full Calendar View with streaks ---------- */
function FullCalendarView({
  streaks,
  toggleStreak,
  tasks,
}: {
  streaks: Set<string>;
  toggleStreak: (d: string) => void;
  tasks: Task[];
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = new Date();
  const firstDow = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const monthLabel = month.toLocaleString("en-US", { month: "long", year: "numeric" });

  function keyFor(day: number) {
    const d = new Date(month.getFullYear(), month.getMonth(), day);
    return d.toISOString().slice(0, 10);
  }
  function tasksOn(day: number) {
    const k = keyFor(day);
    return tasks.filter((t) => t.due_date === k);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="glass-strong rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-semibold">{monthLabel}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className="glass rounded-lg p-2 hover:bg-white/50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setMonth(new Date())}
              className="glass rounded-lg px-3 py-2 text-sm hover:bg-white/50"
            >
              Today
            </button>
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className="glass rounded-lg p-2 hover:bg-white/50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground">
          {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
            <div key={d} className="py-1 font-medium">
              {d}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-2 text-sm">
          {cells.map((c, i) => {
            if (!c) return <div key={i} className="h-20" />;
            const k = keyFor(c);
            const isToday =
              c === today.getDate() &&
              month.getMonth() === today.getMonth() &&
              month.getFullYear() === today.getFullYear();
            const onStreak = streaks.has(k);
            const has = tasksOn(c).length;
            return (
              <button
                key={i}
                onClick={() => toggleStreak(k)}
                className={`relative h-20 rounded-2xl p-2 text-left transition ${
                  onStreak
                    ? "gradient-coral text-white shadow-md"
                    : isToday
                      ? "gradient-primary text-white"
                      : "glass hover:bg-white/50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{c}</span>
                  {onStreak && <Flame className="h-4 w-4" />}
                </div>
                {has > 0 && (
                  <span
                    className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[10px] ${onStreak || isToday ? "bg-white/30" : "bg-white/60"}`}
                  >
                    {has} task{has > 1 ? "s" : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Tip: click any day to toggle a 🔥 streak mark.
        </p>
      </div>

      <div className="space-y-6">
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-3 text-lg font-semibold flex items-center gap-2">
            <Flame className="h-5 w-5 text-[oklch(0.68_0.22_25)]" /> Streak summary
          </h3>
          <p className="text-3xl font-bold">
            {streaks.size}{" "}
            <span className="text-sm font-normal text-muted-foreground">total days marked</span>
          </p>
        </div>
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-3 text-lg font-semibold">Legend</h3>
          <div className="space-y-2 text-sm">
            <LegendRow color="oklch(0.7 0.2 320)" label="Today" value="" />
            <LegendRow color="oklch(0.7 0.22 25)" label="Streak day" value="" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Categories View ---------- */
function CategoriesView({ tasks }: { tasks: Task[] }) {
  const cats = ["Work", "Personal", "Health"];
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {cats.map((c) => {
        const list = tasks.filter((t) => t.category === c);
        const done = list.filter((t) => t.status === "Completed").length;
        return (
          <div key={c} className="glass-strong rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{c}</h3>
              <Pill text={`${list.length} tasks`} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{done} completed</p>
            <div className="mt-4 space-y-2">
              {list.slice(0, 6).map((t) => (
                <div
                  key={t.id}
                  className="glass flex items-center justify-between rounded-2xl p-3 text-sm"
                >
                  <span
                    className={t.status === "Completed" ? "line-through text-muted-foreground" : ""}
                  >
                    {t.title}
                  </span>
                  <PriorityBadge p={t.priority} />
                </div>
              ))}
              {list.length === 0 && (
                <p className="text-sm text-muted-foreground">No tasks in this category.</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Notifications + Reminders ---------- */
function NotificationsView({
  items,
}: {
  items: { id: number; title: string; body: string; time: string; icon: any; kind: string }[];
}) {
  const reminders = items.filter((i) => i.kind === "reminder");
  const notifs = items.filter((i) => i.kind === "notification");
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="Reminders" icon={<AlarmClock className="h-5 w-5" />}>
        {reminders.map((n) => (
          <div key={n.id} className="glass flex items-start gap-3 rounded-2xl p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[oklch(0.85_0.16_65/0.5)] text-[oklch(0.45_0.18_60)]">
              <n.icon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{n.title}</p>
              <p className="text-xs text-muted-foreground">{n.body}</p>
            </div>
            <span className="text-xs text-muted-foreground">{n.time}</span>
          </div>
        ))}
      </Section>
      <Section title="Notifications" icon={<BellRing className="h-5 w-5" />}>
        {notifs.map((n) => (
          <div key={n.id} className="glass flex items-start gap-3 rounded-2xl p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[oklch(0.78_0.14_250/0.5)] text-[oklch(0.4_0.18_250)]">
              <n.icon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{n.title}</p>
              <p className="text-xs text-muted-foreground">{n.body}</p>
            </div>
            <span className="text-xs text-muted-foreground">{n.time}</span>
          </div>
        ))}
      </Section>
    </div>
  );
}
function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="glass-strong rounded-3xl p-6">
      <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
        {icon}
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

/* ---------- Statistics ---------- */
function StatisticsView({
  completed,
  inProgress,
  pending,
  overdue,
  currentStreak,
  streaks,
}: {
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  currentStreak: number;
  streaks: Set<string>;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Completed"
          value={completed}
          sub=""
          tone="success"
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatCard
          label="In Progress"
          value={inProgress}
          sub=""
          tone="info"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Pending"
          value={pending}
          sub=""
          tone="warning"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Overdue"
          value={overdue}
          sub=""
          tone="coral"
          icon={<Clock className="h-5 w-5" />}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ProductivityCard />
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-3 text-lg font-semibold flex items-center gap-2">
            <Flame className="h-5 w-5 text-[oklch(0.68_0.22_25)]" /> Streak
          </h3>
          <p className="text-4xl font-bold">
            {currentStreak}{" "}
            <span className="text-base font-normal text-muted-foreground">
              day{currentStreak === 1 ? "" : "s"} in a row
            </span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {streaks.size} total days marked overall.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Settings ---------- */
function SettingsView({
  profileName,
  email,
  role,
  onUpdateName,
  onUpdatePassword,
  onSignOut,
}: {
  profileName: string;
  email: string;
  role: string;
  onUpdateName: (name: string) => Promise<void>;
  onUpdatePassword: (pwd: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}) {
  const [name, setName] = useState(profileName);
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [emailNotif, setEmailNotif] = useState(true);
  const [dailyReminder, setDailyReminder] = useState(true);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingName(true);
    try {
      await onUpdateName(name.trim());
    } finally {
      setSavingName(false);
    }
  }

  async function handleSavePwd(e: React.FormEvent) {
    e.preventDefault();
    if (newPwd.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error("Passwords do not match");
      return;
    }
    setSavingPwd(true);
    try {
      await onUpdatePassword(newPwd);
      setNewPwd("");
      setConfirmPwd("");
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* Account info */}
      <div className="glass-strong rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Account</h3>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              role === "admin"
                ? "bg-[oklch(0.7_0.2_320/0.3)] text-[oklch(0.4_0.22_320)]"
                : role === "demo"
                  ? "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.5_0.18_65)]"
                  : "bg-[oklch(0.75_0.15_250/0.3)] text-[oklch(0.4_0.18_250)]"
            }`}
          >
            <ShieldCheck className="h-3 w-3" /> {role} role
          </span>
        </div>
        <form onSubmit={handleSaveName} className="space-y-3">
          <div>
            <Label>Display name</Label>
            <Input
              className="glass-soft mt-1"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div>
            <Label>Email</Label>
            <Input className="glass-soft mt-1" value={email} readOnly />
            <p className="mt-1 text-xs text-muted-foreground">Email cannot be changed here.</p>
          </div>
          <Button type="submit" disabled={savingName} className="gradient-primary text-white">
            {savingName ? "Saving..." : "Save name"}
          </Button>
        </form>
      </div>

      {/* Change password — hidden for demo role */}
      {role !== "demo" && (
        <div className="glass-strong rounded-3xl p-6 space-y-4">
          <h3 className="text-lg font-semibold">Change Password</h3>
          <form onSubmit={handleSavePwd} className="space-y-3">
            <div>
              <Label>New password</Label>
              <div className="relative mt-1">
                <Input
                  type={showPwd ? "text" : "password"}
                  className="glass-soft pr-10"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  placeholder="Min. 6 characters"
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label>Confirm new password</Label>
              <Input
                type="password"
                className="glass-soft mt-1"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Repeat password"
              />
              {confirmPwd && newPwd !== confirmPwd && (
                <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
              )}
            </div>
            <Button type="submit" disabled={savingPwd} className="gradient-primary text-white">
              {savingPwd ? "Updating..." : "Update password"}
            </Button>
          </form>
        </div>
      )}

      {/* Preferences */}
      <div className="glass-strong rounded-3xl p-6 space-y-3">
        <h3 className="text-lg font-semibold">Preferences</h3>
        <div className="glass flex items-center justify-between rounded-2xl p-4">
          <span className="text-sm">Email notifications</span>
          <Checkbox checked={emailNotif} onCheckedChange={(v) => setEmailNotif(!!v)} />
        </div>
        <div className="glass flex items-center justify-between rounded-2xl p-4">
          <span className="text-sm">Daily reminders</span>
          <Checkbox checked={dailyReminder} onCheckedChange={(v) => setDailyReminder(!!v)} />
        </div>
      </div>

      {/* Danger zone */}
      <div className="glass-strong rounded-3xl border border-red-400/30 p-6">
        <h3 className="mb-3 text-lg font-semibold text-red-500">Danger Zone</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Sign out of your account on this device.
        </p>
        <Button
          variant="outline"
          onClick={onSignOut}
          className="border-red-400/50 text-red-500 hover:bg-red-50/30"
        >
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );
}

/* ---------- Profile (portfolio-style) ---------- */
function ProfileView({
  profileName,
  email,
  completed,
  total,
  currentStreak,
}: {
  profileName: string;
  email: string;
  completed: number;
  total: number;
  currentStreak: number;
}) {
  const { user } = useAuth();
  const lsKey = `taskflow.profile.links.${email}`;
  const [links, setLinks] = useState(() => {
    try {
      const r = localStorage.getItem(`taskflow.profile.links.${email}`);
      if (r) return JSON.parse(r);
    } catch {}
    return {
      location: "Remote · EU",
      website: "taskflow.app",
      github: "github",
      linkedin: "linkedin",
    };
  });
  const [editingLinks, setEditingLinks] = useState(false);
  const [draft, setDraft] = useState(links);

  function saveLinks() {
    setLinks(draft);
    localStorage.setItem(lsKey, JSON.stringify(draft));
    setEditingLinks(false);
    toast.success("Profile links updated");
  }

  type Skill = { id: string; name: string; level: number; sort_order: number };
  const [skills, setSkills] = useState<Skill[]>([]);
  const [editingSkills, setEditingSkills] = useState(false);
  const [skillDraft, setSkillDraft] = useState<Skill[]>([]);
  const [savingSkills, setSavingSkills] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("skills")
      .select("*")
      .eq("user_id", user.id)
      .order("sort_order")
      .then(({ data }) => setSkills(data ?? []));
  }, [user]);

  function openSkillEdit() {
    setSkillDraft(
      skills.length
        ? [...skills]
        : [{ id: crypto.randomUUID(), name: "", level: 80, sort_order: 0 }],
    );
    setEditingSkills(true);
  }

  async function saveSkills() {
    if (!user) return;
    const valid = skillDraft.filter((s) => s.name.trim());
    if (!valid.length) return;
    setSavingSkills(true);
    const rows = valid.map((s, i) => ({
      id: s.id,
      user_id: user.id,
      name: s.name.trim(),
      level: s.level,
      sort_order: i,
    }));
    // delete removed skills
    const removedIds = skills.filter((s) => !valid.find((v) => v.id === s.id)).map((s) => s.id);
    if (removedIds.length) await supabase.from("skills").delete().in("id", removedIds);
    const { error } = await supabase.from("skills").upsert(rows, { onConflict: "id" });
    setSavingSkills(false);
    if (error) {
      toast.error("Failed to save skills");
      return;
    }
    setSkills(rows);
    setEditingSkills(false);
    toast.success("Skills saved");
  }
  const projects = [
    { name: "TaskFlow Redesign", role: "Lead Designer", tag: "Design System", icon: Rocket },
    { name: "Productivity Coach Bot", role: "Maintainer", tag: "AI · 2025", icon: Brain },
    { name: "Glass UI Library", role: "Contributor", tag: "Open Source", icon: Code2 },
    { name: "Focus Sprints App", role: "Founder", tag: "Side Project", icon: Sparkles },
  ];
  const experience = [
    { role: "Senior Product Designer", company: "Lumen Labs", time: "2023 — Present" },
    { role: "Product Designer", company: "Northwind Co.", time: "2020 — 2023" },
    { role: "UI Engineer", company: "Pixel & Co.", time: "2018 — 2020" },
  ];
  const achievements = [
    { name: "30-Day Streak", icon: Flame },
    { name: "Top Performer 2025", icon: Trophy },
    { name: "Mentor of the Year", icon: Star },
  ];
  return (
    <div className="space-y-6">
      <div className="glass-strong overflow-hidden rounded-3xl">
        {/* Banner */}
        <div className="relative h-44 gradient-primary overflow-hidden">
          <div className="absolute right-8 top-2 animate-float-y">
            <Cube3D />
          </div>
        </div>
        {/* Avatar row — sits below the banner, no negative margin overlap */}
        <div className="px-6 md:px-8 pt-4 pb-8">
          <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl gradient-coral text-3xl font-bold text-white shadow-lg ring-4 ring-white/60 animate-logo-glow">
              {profileName.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl md:text-3xl font-bold truncate">{profileName}</h2>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 shrink-0" /> Senior Product Designer · Remote
              </p>
            </div>
          </div>
          <p className="mt-5 max-w-2xl text-sm text-foreground/80 leading-relaxed">
            Hi! I'm {profileName} — a product builder passionate about shipping clean, useful
            experiences. I use TaskFlow to track my daily goals, build streaks, and stay focused on
            the work that matters most. Currently exploring AI-driven productivity, design systems,
            and team collaboration tools.
          </p>

          {/* Links row */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
              <Mail className="h-4 w-4 shrink-0" />
              {email}
            </span>
            <span className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
              <MapPin className="h-4 w-4 shrink-0" />
              {links.location}
            </span>
            <a
              href={links.website.startsWith("http") ? links.website : `https://${links.website}`}
              target="_blank"
              rel="noreferrer"
              className="glass flex items-center gap-2 rounded-full px-3 py-1.5 hover:bg-white/50"
            >
              <Globe className="h-4 w-4 shrink-0" />
              {links.website}
            </a>
            <a
              href={
                links.github.startsWith("http")
                  ? links.github
                  : `https://github.com/${links.github}`
              }
              target="_blank"
              rel="noreferrer"
              className="glass flex items-center gap-2 rounded-full px-3 py-1.5 hover:bg-white/50"
            >
              <Github className="h-4 w-4 shrink-0" />
              {links.github}
            </a>
            <a
              href={
                links.linkedin.startsWith("http")
                  ? links.linkedin
                  : `https://linkedin.com/in/${links.linkedin}`
              }
              target="_blank"
              rel="noreferrer"
              className="glass flex items-center gap-2 rounded-full px-3 py-1.5 hover:bg-white/50"
            >
              <Linkedin className="h-4 w-4 shrink-0" />
              {links.linkedin}
            </a>
            <button
              onClick={() => {
                setDraft(links);
                setEditingLinks(true);
              }}
              className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:bg-white/50 text-primary font-medium"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit links
            </button>
          </div>
        </div>
      </div>

      {/* Edit links dialog */}
      <Dialog open={editingLinks} onOpenChange={setEditingLinks}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Profile Links</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {(
              [
                { key: "location", label: "Location", icon: MapPin, placeholder: "Remote · EU" },
                { key: "website", label: "Website", icon: Globe, placeholder: "taskflow.app" },
                {
                  key: "github",
                  label: "GitHub",
                  icon: Github,
                  placeholder: "username or full URL",
                },
                {
                  key: "linkedin",
                  label: "LinkedIn",
                  icon: Linkedin,
                  placeholder: "username or full URL",
                },
              ] as const
            ).map(({ key, label, icon: Icon, placeholder }) => (
              <div key={key}>
                <Label className="flex items-center gap-1.5 mb-1">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Label>
                <Input
                  className="glass-soft"
                  placeholder={placeholder}
                  value={draft[key]}
                  onChange={(e) => setDraft((d: typeof draft) => ({ ...d, [key]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditingLinks(false)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button onClick={saveLinks} className="gradient-primary text-white">
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 md:gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tasks Completed"
          value={completed}
          sub={`of ${total}`}
          tone="success"
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatCard
          label="Current Streak"
          value={currentStreak}
          sub={currentStreak === 1 ? "day" : "days"}
          tone="coral"
          icon={<Flame className="h-5 w-5" />}
        />
        <StatCard
          label="Projects"
          value={projects.length}
          sub="shipped"
          tone="primary"
          icon={<Rocket className="h-5 w-5" />}
        />
        <StatCard
          label="Achievements"
          value={achievements.length}
          sub="badges earned"
          tone="warning"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-strong rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Skills
            </h3>
            <button
              onClick={openSkillEdit}
              className="glass flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium hover:bg-white/50 text-primary"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          </div>
          <div className="space-y-3">
            {skills.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No skills yet. Click Edit to add some.
              </p>
            )}
            {skills.map((s) => (
              <div key={s.id}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted-foreground">{s.level}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/30 overflow-hidden">
                  <div
                    className="h-full gradient-primary rounded-full transition-all"
                    style={{ width: `${s.level}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skills edit dialog */}
        <Dialog open={editingSkills} onOpenChange={setEditingSkills}>
          <DialogContent className="glass-strong border-white/40 sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Skills</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto pr-1">
              {skillDraft.map((s, i) => (
                <div key={s.id} className="glass rounded-2xl p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Input
                      className="glass-soft flex-1"
                      placeholder="Skill name"
                      value={s.name}
                      onChange={(e) =>
                        setSkillDraft((d) =>
                          d.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                        )
                      }
                    />
                    <button
                      onClick={() => setSkillDraft((d) => d.filter((_, j) => j !== i))}
                      className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={s.level}
                      onChange={(e) =>
                        setSkillDraft((d) =>
                          d.map((x, j) => (j === i ? { ...x, level: +e.target.value } : x)),
                        )
                      }
                      className="flex-1 accent-primary"
                    />
                    <span className="text-sm font-medium w-10 text-right">{s.level}%</span>
                  </div>
                </div>
              ))}
              <button
                onClick={() =>
                  setSkillDraft((d) => [
                    ...d,
                    { id: crypto.randomUUID(), name: "", level: 80, sort_order: d.length },
                  ])
                }
                className="glass flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-medium hover:bg-white/50 text-primary"
              >
                <Plus className="h-4 w-4" /> Add Skill
              </button>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditingSkills(false)}
                className="glass-soft border-none"
              >
                Cancel
              </Button>
              <Button
                onClick={saveSkills}
                disabled={savingSkills}
                className="gradient-primary text-white"
              >
                {savingSkills ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-primary" /> Experience
          </h3>
          <div className="relative space-y-4 border-l-2 border-white/40 pl-5">
            {experience.map((e) => (
              <div key={e.role} className="relative">
                <span className="absolute -left-[26px] top-1.5 h-3 w-3 rounded-full gradient-primary ring-4 ring-white/40" />
                <p className="font-semibold text-sm">{e.role}</p>
                <p className="text-xs text-muted-foreground">
                  {e.company} · {e.time}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
          <Rocket className="h-5 w-5 text-primary" /> Recent Projects
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {projects.map((p) => {
            const Icon = p.icon;
            return (
              <div
                key={p.name}
                className="glass flex items-center gap-3 rounded-2xl p-4 hover:bg-white/40 transition"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary text-white shrink-0">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.role} · {p.tag}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" /> Achievements
        </h3>
        <div className="flex flex-wrap gap-3">
          {achievements.map((a) => {
            const Icon = a.icon;
            return (
              <span
                key={a.name}
                className="glass flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
              >
                <Icon className="h-4 w-4 text-[oklch(0.78_0.18_25)]" /> {a.name}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- Full schedule ---------- */
function FullScheduleView({
  schedule,
  back,
}: {
  schedule: { title: string; time: string; color: string }[];
  back: () => void;
}) {
  return (
    <div className="space-y-4">
      <button
        onClick={back}
        className="glass inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/50"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </button>
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold">Today's full schedule</h3>
        <div className="space-y-3">
          {schedule.map((s) => (
            <div key={s.title} className="glass flex items-center gap-3 rounded-2xl p-4">
              <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />
              <span className="flex-1 text-sm font-medium">{s.title}</span>
              <span className="text-xs text-muted-foreground">{s.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Small UI bits ---------- */
function StatCard({
  label,
  value,
  sub,
  tone,
  icon,
}: {
  label: string;
  value: number;
  sub: string;
  tone: "primary" | "success" | "info" | "warning" | "coral";
  icon: React.ReactNode;
}) {
  const tones: Record<string, string> = {
    primary: "bg-[oklch(0.7_0.2_320/0.35)] text-[oklch(0.45_0.22_320)]",
    success: "bg-[oklch(0.78_0.16_155/0.35)] text-[oklch(0.4_0.15_155)]",
    info: "bg-[oklch(0.75_0.15_250/0.35)] text-[oklch(0.4_0.18_250)]",
    warning: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.5_0.18_65)]",
    coral: "bg-[oklch(0.78_0.18_25/0.4)] text-[oklch(0.5_0.2_25)]",
  };
  return (
    <div className="glass-strong rounded-3xl p-4 md:p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs md:text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl md:text-3xl font-bold">{value}</p>
          {sub && <p className="mt-0.5 text-[11px] md:text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div
          className={`flex h-9 w-9 md:h-11 md:w-11 items-center justify-center rounded-2xl ${tones[tone]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function LegendRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
        {label}
      </span>
      <span className="text-muted-foreground">{value}</span>
    </div>
  );
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: string[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="glass w-28 sm:w-36 border-none text-xs sm:text-sm h-9">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PriorityBadge({ p }: { p: Task["priority"] }) {
  const map = {
    High: "bg-[oklch(0.85_0.16_15/0.5)] text-[oklch(0.45_0.22_15)]",
    Medium: "bg-[oklch(0.85_0.14_65/0.5)] text-[oklch(0.45_0.18_60)]",
    Low: "bg-[oklch(0.85_0.14_155/0.5)] text-[oklch(0.4_0.15_155)]",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${map[p]}`}>{p}</span>
  );
}

function StatusBadge({ s }: { s: Task["status"] }) {
  const map: Record<string, string> = {
    "In Progress": "bg-[oklch(0.78_0.14_250/0.5)] text-[oklch(0.4_0.18_250)]",
    Pending: "bg-[oklch(0.85_0.14_65/0.5)] text-[oklch(0.45_0.18_60)]",
    Completed: "bg-[oklch(0.83_0.16_155/0.5)] text-[oklch(0.38_0.15_155)]",
    Overdue: "bg-[oklch(0.85_0.16_15/0.5)] text-[oklch(0.45_0.22_15)]",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${map[s]}`}>{s}</span>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <span className="inline-flex rounded-full bg-white/40 px-3 py-1 text-xs font-medium">
      {text}
    </span>
  );
}

function PageBtn({
  children,
  active,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm transition ${
        active ? "gradient-primary text-white" : "glass hover:bg-white/50"
      } disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

function CalendarCard({
  streaks,
  toggleStreak,
}: {
  streaks: Set<string>;
  toggleStreak: (d: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = new Date();
  const firstDow = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const monthLabel = month.toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="glass-strong rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Calendar</h3>
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            className="rounded-lg p-1 hover:bg-white/50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-medium">{monthLabel}</span>
          <button
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            className="rounded-lg p-1 hover:bg-white/50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
          <div key={d} className="py-1 font-medium">
            {d}
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1 text-center text-sm">
        {cells.map((c, i) => {
          if (!c) return <div key={i} className="h-8" />;
          const k = new Date(month.getFullYear(), month.getMonth(), c).toISOString().slice(0, 10);
          const isToday =
            c === today.getDate() &&
            month.getMonth() === today.getMonth() &&
            month.getFullYear() === today.getFullYear();
          const onStreak = streaks.has(k);
          return (
            <button
              key={i}
              onClick={() => toggleStreak(k)}
              className={`relative flex h-8 items-center justify-center rounded-lg transition ${
                onStreak
                  ? "gradient-coral text-white font-semibold"
                  : isToday
                    ? "gradient-primary text-white font-semibold"
                    : "hover:bg-white/40"
              }`}
            >
              {c}
              {onStreak && <Flame className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5" />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Tap a date to toggle a streak 🔥</p>
    </div>
  );
}

function TaskFormFields({
  title,
  setTitle,
  description,
  setDescription,
  category,
  setCategory,
  priority,
  setPriority,
  status,
  setStatus,
  dueDate,
  setDueDate,
}: {
  title: string;
  setTitle: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  priority: string;
  setPriority: (v: string) => void;
  status: string;
  setStatus: (v: string) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
}) {
  return (
    <div className="space-y-4 py-2">
      <div>
        <Label>Title</Label>
        <Input
          className="glass-soft mt-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
        />
      </div>
      <div>
        <Label className="flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5" />
          Description
        </Label>
        <textarea
          className="glass-soft mt-1 w-full rounded-xl border border-white/30 bg-white/25 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional task description..."
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="glass-soft mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Work", "Personal", "Health"].map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="glass-soft mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["High", "Medium", "Low"].map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="glass-soft mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Pending", "In Progress", "Completed", "Overdue"].map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Due date</Label>
          <Input
            type="date"
            className="glass-soft mt-1"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

function AddTaskDialog({
  open,
  setOpen,
  onCreated,
  userId,
}: {
  open: boolean;
  setOpen: (b: boolean) => void;
  onCreated: () => void;
  userId: string;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Work");
  const [priority, setPriority] = useState("Medium");
  const [status, setStatus] = useState("Pending");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!title.trim() || !userId) return;
    setBusy(true);
    const { error } = await supabase.from("tasks").insert({
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      status,
      due_date: dueDate || null,
      user_id: userId,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Task added");
    setTitle("");
    setDescription("");
    setDueDate("");
    setOpen(false);
    onCreated();
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-primary text-white">
          <Plus className="h-4 w-4 mr-1" /> Add Task
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/40 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
        </DialogHeader>
        <TaskFormFields
          title={title}
          setTitle={setTitle}
          description={description}
          setDescription={setDescription}
          category={category}
          setCategory={setCategory}
          priority={priority}
          setPriority={setPriority}
          status={status}
          setStatus={setStatus}
          dueDate={dueDate}
          setDueDate={setDueDate}
        />
        <DialogFooter>
          <Button onClick={submit} disabled={busy} className="gradient-primary text-white">
            {busy ? "Saving..." : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditTaskDialog({
  task,
  open,
  setOpen,
  onUpdated,
}: {
  task: Task;
  open: boolean;
  setOpen: (b: boolean) => void;
  onUpdated: (updates: Partial<Omit<Task, "id" | "user_id">>) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [category, setCategory] = useState(task.category);
  const [priority, setPriority] = useState<string>(task.priority);
  const [status, setStatus] = useState<string>(task.status);
  const [dueDate, setDueDate] = useState(task.due_date ?? "");
  const [busy, setBusy] = useState(false);

  function submit() {
    if (!title.trim()) return;
    setBusy(true);
    onUpdated({
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority: priority as Task["priority"],
      status: status as Task["status"],
      due_date: dueDate || null,
    });
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="glass-strong border-white/40 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
        </DialogHeader>
        <TaskFormFields
          title={title}
          setTitle={setTitle}
          description={description}
          setDescription={setDescription}
          category={category}
          setCategory={setCategory}
          priority={priority}
          setPriority={setPriority}
          status={status}
          setStatus={setStatus}
          dueDate={dueDate}
          setDueDate={setDueDate}
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            className="glass-soft border-none"
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy} className="gradient-primary text-white">
            {busy ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- WebSocket status badge ---------- */
function WsStatusBadge({ status }: { status: RealtimeStatus }) {
  const map: Record<RealtimeStatus, { icon: React.ReactNode; label: string; cls: string }> = {
    live: {
      icon: <Wifi className="h-3.5 w-3.5" />,
      label: "Live",
      cls: "bg-[oklch(0.78_0.16_155/0.4)] text-[oklch(0.35_0.15_155)]",
    },
    connecting: {
      icon: <Radio className="h-3.5 w-3.5 animate-pulse" />,
      label: "Connecting",
      cls: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.45_0.18_60)]",
    },
    offline: {
      icon: <WifiOff className="h-3.5 w-3.5" />,
      label: "Offline",
      cls: "bg-[oklch(0.85_0.16_15/0.4)] text-[oklch(0.45_0.22_15)]",
    },
  };
  const { icon, label, cls } = map[status];
  return (
    <div
      className={`glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${cls}`}
    >
      {icon} {label}
    </div>
  );
}

/* ---------- Live activity feed ---------- */
function ActivityFeed({
  activity,
  wsStatus,
}: {
  activity: ActivityEvent[];
  wsStatus: RealtimeStatus;
}) {
  const kindStyle: Record<ActivityEvent["kind"], { dot: string; label: string }> = {
    INSERT: { dot: "bg-[oklch(0.72_0.17_155)]", label: "Added" },
    UPDATE: { dot: "bg-[oklch(0.65_0.18_250)]", label: "Updated" },
    DELETE: { dot: "bg-[oklch(0.68_0.22_15)]", label: "Deleted" },
  };
  return (
    <div className="glass-strong rounded-3xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" /> Live Activity
        </h3>
        <WsStatusBadge status={wsStatus} />
      </div>
      {activity.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No changes yet. Create or edit a task to see live updates.
        </p>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {activity.map((e) => (
            <div
              key={e.id}
              className="glass flex items-start gap-2.5 rounded-xl p-2.5 animate-float-up"
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${kindStyle[e.kind].dot}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">{e.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {kindStyle[e.kind].label} ·{" "}
                  {e.at.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function priorityColor(p: Task["priority"]) {
  return p === "High"
    ? "oklch(0.68 0.22 15)"
    : p === "Medium"
      ? "oklch(0.78 0.16 65)"
      : "oklch(0.72 0.17 155)";
}
function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
function formatDue(d: string | null) {
  if (!d) return "No due date";
  const due = new Date(d);
  const now = new Date();
  const diff = Math.round((due.getTime() - now.getTime()) / 36e5);
  if (diff < 0) return "Overdue";
  if (diff < 24) return `Due in ${Math.max(1, diff)} hrs`;
  return `Due in ${Math.round(diff / 24)} day${diff >= 48 ? "s" : ""}`;
}
