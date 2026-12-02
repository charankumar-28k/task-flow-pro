/**
 * ============================================================
 *  FIRESTORE QUERIES REFERENCE — TaskFlow
 *  Project: taskflow-20-mah
 *
 *  Full structure under:  users/{uid}/
 *    ├── tasks/          (subcollection)
 *    ├── activity/       (subcollection)
 *    └── meta/           (subcollection — fixed doc IDs)
 *         ├── profile
 *         ├── settings
 *         ├── streaks
 *         ├── portfolio
 *         ├── friends
 *         ├── teams
 *         └── dailyRepeat
 * ============================================================
 */

import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/integrations/firebase/client";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const userRef   = (uid: string) => doc(db, "users", uid);
const metaRef   = (uid: string, id: string) => doc(db, "users", uid, "meta", id);
const tasksCol  = (uid: string) => collection(db, "users", uid, "tasks");
const taskRef   = (uid: string, tid: string) => doc(db, "users", uid, "tasks", tid);
const actCol    = (uid: string) => collection(db, "users", uid, "activity");

// ─────────────────────────────────────────────
// 1. USER INIT  (useFirestoreInit)
//    Called once on first login — creates all meta docs
// ─────────────────────────────────────────────

// Check if already initialised
const profileSnap = await getDoc(metaRef(uid, "profile"));
if (profileSnap.exists()) return; // skip

// meta/profile
await setDoc(metaRef(uid, "profile"), {
  name:      "Display Name",
  email:     "user@example.com",
  createdAt: serverTimestamp(),
});

// meta/settings
await setDoc(metaRef(uid, "settings"), {
  theme:          "light",       // "light" | "dark"
  displayName:    "Display Name",
  emailNotif:     true,
  dailyReminder:  true,
});

// meta/streaks
await setDoc(metaRef(uid, "streaks"), {
  days: [],                      // string[] — ISO dates "YYYY-MM-DD"
});

// meta/portfolio
await setDoc(metaRef(uid, "portfolio"), {
  name:         "Display Name",
  title:        "",
  bio:          "",
  location:     "",
  websites:     [],              // string[]
  github:       "",
  linkedin:     "",
  skills:       [],              // { name: string; level: number }[]
  experience:   [],              // { role: string; company: string; time: string }[]
  projects:     [],              // { name: string; role: string; tag: string }[]
  achievements: [],              // { name: string }[]
});

// meta/friends
await setDoc(metaRef(uid, "friends"), {
  list: [],                      // { id, name, email, sharedTasks: string[] }[]
});

// meta/teams
await setDoc(metaRef(uid, "teams"), {
  list: [],                      // { id, name, members: string[], tasks: TeamTask[] }[]
});

// meta/dailyRepeat
await setDoc(metaRef(uid, "dailyRepeat"), {
  templates: [],                 // { title, category, priority }[]
  lastRun:   "",                 // ISO date "YYYY-MM-DD"
});

// activity/init  (first-ever log entry)
await setDoc(doc(actCol(uid), "init"), {
  kind:  "account_created",
  email: "user@example.com",
  ts:    serverTimestamp(),
});


// ─────────────────────────────────────────────
// 2. TASKS  (Dashboard.tsx)
// ─────────────────────────────────────────────

// 2a. Real-time listener — all tasks for user (sorted client-side)
const unsubTasks = onSnapshot(tasksCol(uid), (snap) => {
  const tasks = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  tasks.sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
});

// 2b. Create a task
await addDoc(tasksCol(uid), {
  title:    "Task title",
  category: "Work",             // "Work" | "Personal" | "Health"
  priority: "Medium",           // "High" | "Medium" | "Low"
  status:   "Pending",          // "Pending" | "In Progress" | "Completed" | "Overdue"
  due_date: "2025-07-01",       // string | null
  user_id:  uid,
});

// 2c. Toggle task status (complete / un-complete)
await updateDoc(taskRef(uid, taskId), { status: "Completed" });

// 2d. Delete a task
await deleteDoc(taskRef(uid, taskId));

// 2e. Filter queries (use with composite indexes in firestore.indexes.json)
//     — by status
const byStatus = query(tasksCol(uid), where("status", "==", "In Progress"), orderBy("due_date"));

//     — by priority
const byPriority = query(tasksCol(uid), where("priority", "==", "High"), orderBy("due_date"));

//     — by category
const byCategory = query(tasksCol(uid), where("category", "==", "Work"), orderBy("due_date"));

//     — overdue tasks only
const overdueTasks = query(tasksCol(uid), where("status", "==", "Overdue"), orderBy("due_date"));

//     — upcoming (not completed), next 10
const upcoming = query(
  tasksCol(uid),
  where("status", "!=", "Completed"),
  orderBy("status"),
  orderBy("due_date"),
  limit(10)
);

// One-time fetch (no listener)
const snap = await getDocs(tasksCol(uid));
const allTasks = snap.docs.map(d => ({ id: d.id, ...d.data() }));


// ─────────────────────────────────────────────
// 3. SETTINGS  (SettingsView)
// ─────────────────────────────────────────────

// 3a. Load settings
const settingsSnap = await getDoc(metaRef(uid, "settings"));
const settings = settingsSnap.data();
// { theme, displayName, emailNotif, dailyReminder }

// 3b. Save settings (merge keeps theme if only prefs changed)
await setDoc(metaRef(uid, "settings"), {
  displayName:   "New Name",
  emailNotif:    true,
  dailyReminder: false,
}, { merge: true });

// 3c. Save theme only
await setDoc(metaRef(uid, "settings"), { theme: "dark" }, { merge: true });


// ─────────────────────────────────────────────
// 4. STREAKS  (Dashboard.tsx)
// ─────────────────────────────────────────────

// 4a. Load streak days
const streakSnap = await getDoc(metaRef(uid, "streaks"));
const days: string[] = streakSnap.data()?.days ?? [];

// 4b. Add today to streak (overwrite full array)
const today = new Date().toISOString().slice(0, 10);
const updatedDays = [...new Set([...days, today])];
await setDoc(metaRef(uid, "streaks"), { days: updatedDays });


// ─────────────────────────────────────────────
// 5. PORTFOLIO  (ProfileView)
// ─────────────────────────────────────────────

// 5a. Load portfolio
const portfolioSnap = await getDoc(metaRef(uid, "portfolio"));
const portfolio = portfolioSnap.data();

// 5b. Save full portfolio (overwrite)
await setDoc(metaRef(uid, "portfolio"), {
  name:         "Charan Kumar",
  title:        "Full Stack Developer · Remote",
  bio:          "Passionate about clean, useful experiences.",
  location:     "Hyderabad, India",
  websites:     ["https://mysite.com"],
  github:       "https://github.com/username",
  linkedin:     "https://linkedin.com/in/username",
  skills:       [{ name: "React", level: 90 }, { name: "TypeScript", level: 85 }],
  experience:   [{ role: "Developer", company: "Acme Corp", time: "2023 — Present" }],
  projects:     [{ name: "TaskFlow", role: "Lead", tag: "Side Project" }],
  achievements: [{ name: "First Task Completed" }],
});


// ─────────────────────────────────────────────
// 6. FRIENDS  (FriendsView)
// ─────────────────────────────────────────────

// 6a. Real-time listener
const unsubFriends = onSnapshot(metaRef(uid, "friends"), (snap) => {
  const friends = snap.data()?.list ?? [];
});

// 6b. Add a friend
const currentFriends = (await getDoc(metaRef(uid, "friends"))).data()?.list ?? [];
await setDoc(metaRef(uid, "friends"), {
  list: [...currentFriends, {
    id:          crypto.randomUUID(),
    name:        "Sarah Lin",
    email:       "sarah@example.com",
    sharedTasks: [],
  }],
});

// 6c. Remove a friend
const filtered = currentFriends.filter((f: { id: string }) => f.id !== friendId);
await setDoc(metaRef(uid, "friends"), { list: filtered });

// 6d. Add a shared task to a friend
const withTask = currentFriends.map((f: { id: string; sharedTasks: string[] }) =>
  f.id === friendId ? { ...f, sharedTasks: [...f.sharedTasks, "New shared task"] } : f
);
await setDoc(metaRef(uid, "friends"), { list: withTask });


// ─────────────────────────────────────────────
// 7. TEAMS  (TeamsView)
// ─────────────────────────────────────────────

// 7a. Real-time listener
const unsubTeams = onSnapshot(metaRef(uid, "teams"), (snap) => {
  const teams = snap.data()?.list ?? [];
});

// 7b. Create a team
const currentTeams = (await getDoc(metaRef(uid, "teams"))).data()?.list ?? [];
await setDoc(metaRef(uid, "teams"), {
  list: [...currentTeams, {
    id:      crypto.randomUUID(),
    name:    "Design Squad",
    members: ["You"],
    tasks:   [],
  }],
});

// 7c. Add a task to a team
const withTeamTask = currentTeams.map((t: { id: string; tasks: any[] }) =>
  t.id === teamId ? {
    ...t,
    tasks: [...t.tasks, {
      id:       crypto.randomUUID(),
      title:    "New team task",
      assignee: "You",
      done:     false,
    }],
  } : t
);
await setDoc(metaRef(uid, "teams"), { list: withTeamTask });

// 7d. Toggle a team task done/undone
const toggled = currentTeams.map((t: { id: string; tasks: any[] }) =>
  t.id === teamId ? {
    ...t,
    tasks: t.tasks.map((x: { id: string; done: boolean }) =>
      x.id === taskId ? { ...x, done: !x.done } : x
    ),
  } : t
);
await setDoc(metaRef(uid, "teams"), { list: toggled });


// ─────────────────────────────────────────────
// 8. DAILY REPEAT TASKS  (AddTaskDialog)
// ─────────────────────────────────────────────

// 8a. Load templates and re-create today's tasks if not done yet
const repeatSnap = await getDoc(metaRef(uid, "dailyRepeat"));
const { templates = [], lastRun } = repeatSnap.data() ?? {};
const todayStr = new Date().toISOString().slice(0, 10);

if (lastRun !== todayStr && templates.length > 0) {
  for (const t of templates) {
    await addDoc(tasksCol(uid), {
      title:    t.title,
      category: t.category,
      priority: t.priority,
      status:   "Pending",
      due_date: todayStr,
      user_id:  uid,
    });
  }
  // Mark as run today
  await setDoc(metaRef(uid, "dailyRepeat"), { templates, lastRun: todayStr });
}

// 8b. Add a new repeat template
const existingTemplates = (await getDoc(metaRef(uid, "dailyRepeat"))).data()?.templates ?? [];
if (!existingTemplates.find((t: { title: string }) => t.title === "Morning Workout")) {
  await setDoc(metaRef(uid, "dailyRepeat"), {
    templates: [...existingTemplates, { title: "Morning Workout", category: "Health", priority: "Medium" }],
    lastRun:   todayStr,
  });
}

// 8c. Remove a template when its task is deleted
const withoutTemplate = existingTemplates.filter((t: { title: string }) => t.title !== deletedTaskTitle);
await setDoc(metaRef(uid, "dailyRepeat"), { templates: withoutTemplate }, { merge: true });


// ─────────────────────────────────────────────
// 9. ACTIVITY LOG  (useActivityLog)
// ─────────────────────────────────────────────

// 9a. Write a log entry
await addDoc(actCol(uid), {
  kind: "task_created",          // ActivityKind — see use-activity-log.ts
  title: "Task title",
  ts:   serverTimestamp(),
});

// 9b. Read last 20 activity entries (newest first)
const recentActivity = query(actCol(uid), orderBy("ts", "desc"), limit(20));
const actSnap = await getDocs(recentActivity);
const logs = actSnap.docs.map(d => ({ id: d.id, ...d.data() }));

// 9c. Filter by kind
const signIns = query(actCol(uid), where("kind", "==", "sign_in"), orderBy("ts", "desc"), limit(10));

// 9d. Real-time activity feed
const unsubActivity = onSnapshot(
  query(actCol(uid), orderBy("ts", "desc"), limit(50)),
  (snap) => {
    const feed = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
);


// ─────────────────────────────────────────────
// 10. SIGN OUT  (handleSignOut in Dashboard.tsx)
// ─────────────────────────────────────────────
// NOTE: Never await a Firestore write before signOut() —
//       a stalled write will block sign-out entirely.
//
// CORRECT pattern:
import { signOut } from "firebase/auth";
import { auth } from "@/integrations/firebase/client";

await signOut(auth);
// Auth state change triggers redirect automatically via auth.tsx


// ─────────────────────────────────────────────
// 11. FIRESTORE RULES SUMMARY
// ─────────────────────────────────────────────
/*
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      match /users/{uid}/{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == uid;
      }
    }
  }

  Deploy with:
    firebase deploy --only firestore
*/


// ─────────────────────────────────────────────
// 12. FULL DOCUMENT SCHEMAS (TypeScript)
// ─────────────────────────────────────────────

// users/{uid}/tasks/{taskId}
type TaskDoc = {
  title:    string;
  category: "Work" | "Personal" | "Health";
  priority: "High" | "Medium" | "Low";
  status:   "Pending" | "In Progress" | "Completed" | "Overdue";
  due_date: string | null;       // "YYYY-MM-DD"
  user_id:  string;
};

// users/{uid}/meta/profile
type ProfileDoc = {
  name:      string;
  email:     string;
  createdAt: Timestamp;
};

// users/{uid}/meta/settings
type SettingsDoc = {
  theme:          "light" | "dark";
  displayName:    string;
  emailNotif:     boolean;
  dailyReminder:  boolean;
};

// users/{uid}/meta/streaks
type StreaksDoc = {
  days: string[];                // ["2025-06-01", "2025-06-02", ...]
};

// users/{uid}/meta/portfolio
type PortfolioDoc = {
  name:         string;
  title:        string;
  bio:          string;
  location:     string;
  websites:     string[];
  github:       string;
  linkedin:     string;
  skills:       { name: string; level: number }[];
  experience:   { role: string; company: string; time: string }[];
  projects:     { name: string; role: string; tag: string }[];
  achievements: { name: string }[];
};

// users/{uid}/meta/friends
type FriendsDoc = {
  list: {
    id:          string;
    name:        string;
    email:       string;
    sharedTasks: string[];
  }[];
};

// users/{uid}/meta/teams
type TeamsDoc = {
  list: {
    id:      string;
    name:    string;
    members: string[];
    tasks:   { id: string; title: string; assignee: string; done: boolean }[];
  }[];
};

// users/{uid}/meta/dailyRepeat
type DailyRepeatDoc = {
  templates: { title: string; category: string; priority: string }[];
  lastRun:   string;             // "YYYY-MM-DD"
};

// users/{uid}/activity/{autoId}
type ActivityDoc = {
  kind: string;                  // ActivityKind
  ts:   Timestamp;
  [key: string]: unknown;        // extra detail fields per kind
};
