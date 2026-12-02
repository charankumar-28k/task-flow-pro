import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import {
  Mail,
  Lock,
  User as UserIcon,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in to TaskFlow" },
      {
        name: "description",
        content: "Sign in or create your TaskFlow account to manage your tasks.",
      },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "forgot";

function passwordStrength(p: string): { score: number; label: string; color: string } {
  let score = 0;
  if (p.length >= 8) score++;
  if (p.length >= 12) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  const levels = [
    { label: "Too short", color: "bg-red-400" },
    { label: "Weak", color: "bg-orange-400" },
    { label: "Fair", color: "bg-yellow-400" },
    { label: "Good", color: "bg-blue-400" },
    { label: "Strong", color: "bg-green-400" },
    { label: "Very strong", color: "bg-emerald-500" },
  ];
  return { score, ...levels[Math.min(score, levels.length - 1)] };
}

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [showLogo, setShowLogo] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const pwStrength = mode === "signup" ? passwordStrength(password) : null;

  useEffect(() => {
    const t = setTimeout(() => setShowLogo(true), 80);
    return () => clearTimeout(t);
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/" />;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (error.message.toLowerCase().includes("email not confirmed")) {
            await supabase.auth.resend({ type: "signup", email });
            toast.error(
              "Email not confirmed. A new confirmation link has been sent to your inbox.",
            );
            setBusy(false);
            return;
          }
          throw error;
        }
        await supabase.from("sign_in_logs").insert({
          user_id: data.user?.id ?? null,
          email,
          user_agent: navigator.userAgent,
        });
        toast.success("Welcome back!");
        navigate({ to: "/" });
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { display_name: name || email.split("@")[0] },
          },
        });
        if (error) throw error;
        toast.success("Check your inbox to verify your email.");
        setMode("login");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Password reset email sent.");
        setMode("login");
      }
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/* animated blobs */}
      <div className="pointer-events-none absolute -top-20 -left-20 h-96 w-96 rounded-full bg-[oklch(0.78_0.2_320/0.55)] blur-3xl animate-blob" />
      <div
        className="pointer-events-none absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full bg-[oklch(0.7_0.22_265/0.5)] blur-3xl animate-blob"
        style={{ animationDelay: "3s" }}
      />
      <div
        className="pointer-events-none absolute top-1/3 right-1/4 h-72 w-72 rounded-full bg-[oklch(0.8_0.16_25/0.45)] blur-3xl animate-blob"
        style={{ animationDelay: "6s" }}
      />

      {/* 3D rotating carousel — background flair */}
      <div className="pointer-events-none absolute inset-0 hidden md:flex items-center justify-center opacity-60">
        <div className="scene-carousel">
          <div className="carousel-3d">
            {[
              { label: "Focus", t: "rotateY(0deg) translateZ(340px)" },
              { label: "Flow", t: "rotateY(60deg) translateZ(340px)" },
              { label: "Plan", t: "rotateY(120deg) translateZ(340px)" },
              { label: "Ship", t: "rotateY(180deg) translateZ(340px)" },
              { label: "Grow", t: "rotateY(240deg) translateZ(340px)" },
              { label: "Win", t: "rotateY(300deg) translateZ(340px)" },
            ].map((c) => (
              <div key={c.label} className="card-face" style={{ transform: c.t }}>
                {c.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          {showLogo && <Logo size={80} animated />}
          <h1
            className="mt-5 text-3xl font-bold tracking-tight animate-float-up"
            style={{ animationDelay: "0.4s" }}
          >
            <span className="text-gradient">TaskFlow</span>
          </h1>
          <p
            className="mt-2 text-sm text-muted-foreground animate-float-up"
            style={{ animationDelay: "0.55s" }}
          >
            {mode === "login" && "Welcome back. Sign in to continue."}
            {mode === "signup" && "Create your account to get started."}
            {mode === "forgot" && "Enter your email to reset your password."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-strong rounded-3xl p-7 shadow-xl animate-float-up"
          style={{ animationDelay: "0.7s" }}
        >
          {mode === "signup" && (
            <div className="mb-4">
              <Label htmlFor="name" className="text-foreground/80">
                Name
              </Label>
              <div className="relative mt-1.5">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Johnson"
                  className="glass-soft pl-9"
                />
              </div>
            </div>
          )}

          <div className="mb-4">
            <Label htmlFor="email" className="text-foreground/80">
              Email
            </Label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="glass-soft pl-9"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div className="mb-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-foreground/80">
                  Password
                </Label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-soft pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === "signup" && pwStrength && password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-all ${
                          i < pwStrength.score ? pwStrength.color : "bg-white/30"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{pwStrength.label}</p>
                </div>
              )}
            </div>
          )}

          <Button
            type="submit"
            disabled={busy}
            className="mt-2 w-full gradient-primary text-white hover:opacity-90"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "login" && "Sign in"}
                {mode === "signup" && "Create account"}
                {mode === "forgot" && "Send reset link"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>

          {mode === "login" && (
            <>
              <div className="mt-3 flex items-center justify-center gap-1.5 rounded-2xl glass-soft py-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Secured by Supabase Auth · Row Level Security enabled
              </div>
            </>
          )}

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "login" && (
              <>
                Don't have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("signup")}
                  className="font-medium text-primary hover:underline"
                >
                  Sign up
                </button>
              </>
            )}
            {mode === "signup" && (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="font-medium text-primary hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-medium text-primary hover:underline"
              >
                Back to sign in
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
