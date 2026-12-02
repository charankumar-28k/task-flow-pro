import { useState, useMemo } from "react";
import {
  Sparkles,
  ExternalLink,
  Brain,
  Trophy,
  Target,
  Zap,
  TrendingUp,
  Filter,
} from "lucide-react";

type NewsItem = {
  title: string;
  description: string;
  url: string;
  source: string;
  tag: string;
};

const ALL_NEWS: NewsItem[] = [
  {
    title: "AI agents are reshaping productivity",
    description: "Autonomous agents now handle scheduling, research and code refactors end-to-end.",
    url: "#",
    source: "TechCrunch",
    tag: "AI",
  },
  {
    title: "WebGPU goes mainstream in browsers",
    description:
      "Rendering and ML inference get a major boost as WebGPU ships across major browsers.",
    url: "#",
    source: "The Verge",
    tag: "Tech",
  },
  {
    title: "React 19 stable release",
    description: "React 19 brings server actions, improved hydration and the new use() hook.",
    url: "#",
    source: "Dev.to",
    tag: "Dev",
  },
  {
    title: "Glassmorphism is back — done right",
    description: "Soft depth, real blur, and subtle motion are the new standard for premium UI.",
    url: "#",
    source: "CSS-Tricks",
    tag: "Web",
  },
  {
    title: "GitHub Copilot gets smarter",
    description:
      "GitHub's AI pair programmer now understands full repo context and multi-file edits.",
    url: "#",
    source: "GitHub Blog",
    tag: "Dev",
  },
  {
    title: "TypeScript 5.5 released",
    description: "Inferred type predicates and new config options land in TypeScript 5.5.",
    url: "#",
    source: "InfoQ",
    tag: "Dev",
  },
  {
    title: "Google launches Gemini 2.0 Flash",
    description: "Gemini 2.0 Flash brings multimodal reasoning at blazing speed to developers.",
    url: "#",
    source: "Google Blog",
    tag: "AI",
  },
  {
    title: "Tailwind CSS v4 is here",
    description:
      "Tailwind v4 rewrites the engine in Rust for 10x faster builds and a new config format.",
    url: "#",
    source: "Tailwind Blog",
    tag: "Web",
  },
  {
    title: "Node.js 22 LTS released",
    description: "Node.js 22 enters LTS with native fetch, improved ESM support and V8 12.4.",
    url: "#",
    source: "Node.js Blog",
    tag: "Dev",
  },
  {
    title: "AWS launches Bedrock Agents GA",
    description: "Amazon Bedrock Agents is now generally available with multi-agent orchestration.",
    url: "#",
    source: "AWS Blog",
    tag: "Cloud",
  },
  {
    title: "Zero-day in popular npm package",
    description:
      "A critical RCE vulnerability was found in a widely used npm package with 10M+ weekly downloads.",
    url: "#",
    source: "Snyk",
    tag: "Security",
  },
  {
    title: "Flutter 3.22 ships Impeller everywhere",
    description: "Flutter's new Impeller rendering engine is now the default on all platforms.",
    url: "#",
    source: "Flutter Blog",
    tag: "Mobile",
  },
  {
    title: "Vite 6 released with Rolldown",
    description:
      "Vite 6 ships with the Rolldown bundler for dramatically faster production builds.",
    url: "#",
    source: "Vite Blog",
    tag: "Dev",
  },
  {
    title: "OpenAI o3 model benchmarks leaked",
    description: "OpenAI's o3 reasoning model reportedly scores 87.5% on ARC-AGI benchmark.",
    url: "#",
    source: "The Register",
    tag: "AI",
  },
  {
    title: "Cloudflare Workers now supports Python",
    description: "Cloudflare Workers adds Python support, expanding the serverless edge runtime.",
    url: "#",
    source: "Cloudflare Blog",
    tag: "Cloud",
  },
  {
    title: "Android 15 developer preview drops",
    description:
      "Android 15 brings predictive back gestures, health permissions and satellite messaging.",
    url: "#",
    source: "Android Developers",
    tag: "Mobile",
  },
  {
    title: "Passkeys adoption hits 1 billion users",
    description:
      "Major platforms report over 1 billion passkey authentications, signaling the end of passwords.",
    url: "#",
    source: "FIDO Alliance",
    tag: "Security",
  },
  {
    title: "Bun 1.2 ships with S3 and SQL APIs",
    description: "Bun 1.2 adds built-in S3 client, SQL client and 30% faster startup time.",
    url: "#",
    source: "Bun Blog",
    tag: "Dev",
  },
];

const TAGS = ["All", "AI", "Tech", "Dev", "Web", "Cloud", "Security", "Mobile"];

// Seeded daily shuffle so news order rotates every day
function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const j = Math.abs(s) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function getDailySeed() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

// Read quiz stats from localStorage (saved by QuizView)
function getQuizStats() {
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("taskflow.quiz.score."));
    if (!keys.length) return null;
    const sessions = keys.map((k) => JSON.parse(localStorage.getItem(k) || "null")).filter(Boolean);
    if (!sessions.length) return null;
    const totalSessions = sessions.length;
    const totalCorrect = sessions.reduce((a: number, s: any) => a + s.score, 0);
    const totalQs = sessions.reduce((a: number, s: any) => a + s.total, 0);
    const avgScore = Math.round(
      sessions.reduce((a: number, s: any) => a + (s.score / s.total) * 100, 0) / totalSessions,
    );
    const bestScore = Math.max(...sessions.map((s: any) => Math.round((s.score / s.total) * 100)));
    return { totalSessions, totalCorrect, totalQs, avgScore, bestScore };
  } catch {
    return null;
  }
}

export function HighlightsView() {
  const [activeTag, setActiveTag] = useState("All");
  const stats = useMemo(() => getQuizStats(), []);

  const dailyNews = useMemo(() => seededShuffle(ALL_NEWS, getDailySeed()), []);

  const filtered = useMemo(
    () => (activeTag === "All" ? dailyNews : dailyNews.filter((n) => n.tag === activeTag)),
    [activeTag, dailyNews],
  );

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="space-y-6">
      {/* Quiz stats — shown only if user has played */}
      {stats && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Brain className="h-4 w-4 text-primary" />
            <span>Your Quiz Activity</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Sessions", value: stats.totalSessions, icon: "🎯" },
              { label: "Avg Score", value: `${stats.avgScore}%`, icon: "📊" },
              { label: "Best Score", value: `${stats.bestScore}%`, icon: "🏆" },
              { label: "Correct", value: stats.totalCorrect, icon: "✅" },
            ].map((s) => (
              <div key={s.label} className="glass-strong rounded-2xl p-4 text-center">
                <p className="text-2xl">{s.icon}</p>
                <p className="text-xl font-bold mt-1">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                icon: <Trophy className="h-5 w-5" />,
                label: "Quizzes Completed",
                value: stats.totalSessions,
                color: "oklch(0.72 0.17 155)",
              },
              {
                icon: <Target className="h-5 w-5" />,
                label: "Questions Attempted",
                value: stats.totalQs,
                color: "oklch(0.65 0.18 250)",
              },
              {
                icon: <Zap className="h-5 w-5" />,
                label: "Correct Answers",
                value: stats.totalCorrect,
                color: "oklch(0.68 0.22 25)",
              },
            ].map((m) => (
              <div key={m.label} className="glass-strong rounded-2xl p-4 flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-white shrink-0"
                  style={{ background: m.color }}
                >
                  {m.icon}
                </div>
                <div>
                  <p className="text-xl font-bold">{m.value}</p>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* News header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="h-4 w-4 text-primary" />
          <span>Daily tech highlights · {todayLabel}</span>
        </div>
        {/* Tag filter */}
        <div className="flex flex-wrap gap-1.5">
          {TAGS.map((tag) => (
            <button
              key={tag}
              onClick={() => setActiveTag(tag)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                activeTag === tag
                  ? "gradient-primary text-white shadow-sm"
                  : "glass hover:bg-white/50 text-muted-foreground"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* News grid */}
      {filtered.length === 0 ? (
        <div className="glass-strong rounded-3xl p-10 text-center text-muted-foreground text-sm">
          No articles for this tag today.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((h, i) => (
            <article
              key={i}
              className="glass-strong group rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-2xl animate-float-up flex flex-col"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="rounded-full gradient-primary px-3 py-1 font-semibold text-white">
                  {h.tag}
                </span>
                <span className="text-muted-foreground">{h.source}</span>
              </div>
              <h3 className="text-base font-bold leading-snug flex-1">{h.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{h.description}</p>
              <a
                href={h.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
              >
                Read more <ExternalLink className="h-3 w-3" />
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
