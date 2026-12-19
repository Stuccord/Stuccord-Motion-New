import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Check, Loader2, Sparkles, Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { needsCode, sendPasswordReset, verifySignInCode } from "@/lib/account-security";
import logoDarkUrl from "@/assets/logo-black.svg";
import creatorPortraitGraded from "@/assets/creator-portrait-graded.jpg";

function safeRelativePath(candidate: string | undefined): string | null {
  if (!candidate) return null;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return null;
  return candidate;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({
    next: typeof s.next === "string" ? s.next : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Stuccord Motion" },
      { name: "description", content: "Sign in or create your Stuccord Motion studio." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const nextPath = safeRelativePath(next);
  // A path with its query (e.g. /billing?_ptxn=… from a Paddle email), so
  // navigate by href, which keeps the query.
  const redirectUrl = nextPath ?? "/dashboard";

  const [checkingSession, setCheckingSession] = useState(true);
  // signin / signup, "forgot" (send a reset link), "code" (two-factor step).
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "code">("signin");
  const [code, setCode] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);

  useEffect(() => {
    let isMounted = true;
    // Signed in already: go on, unless the two-factor code is still needed.
    supabase.auth.getSession().then(async ({ data }) => {
      if (!isMounted) return;
      if (data.session?.user) {
        if (await needsCode()) {
          setMode("code");
          setCheckingSession(false);
        } else {
          navigate({ href: redirectUrl, replace: true });
        }
      } else {
        setCheckingSession(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user || !isMounted) return;
      void needsCode().then((need) => {
        if (isMounted && !need) navigate({ href: redirectUrl, replace: true });
      });
    });

    return () => {
      isMounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [redirectUrl, navigate]);

  if (checkingSession) {
    return (
      <div className="theme-bright min-h-screen bg-white grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">Checking session…</p>
        </div>
      </div>
    );
  }

  const perks = [
    "5 free exports every month",
    "Word-by-word captions, music and B-roll",
    "A real timeline editor in your browser",
  ];

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("invalid login credentials")) {
          setErrorMessage("Invalid email or password. Please check your credentials.");
          toast.error("Invalid email or password");
        } else {
          setErrorMessage(error.message);
          toast.error(error.message);
        }
        return;
      }

      if (data.session) {
        // Two-factor on: one more step before the studio.
        if (await needsCode()) {
          setMode("code");
          setPassword("");
          return;
        }
        toast.success("Welcome back to Stuccord Motion!");
        navigate({ href: redirectUrl, replace: true });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to sign in. Please try again.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleCode(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    try {
      await verifySignInCode(code);
      toast.success("Welcome back to Stuccord Motion!");
      navigate({ href: redirectUrl, replace: true });
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "That code didn't work.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setResetSent(true);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Couldn't send the email. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          setErrorMessage("An account with this email already exists.");
          toast.error("Account already exists", {
            description: "Would you like to sign in instead?",
            action: {
              label: "Sign in",
              onClick: () => {
                setMode("signin");
                setErrorMessage(null);
              },
            },
          });
        } else {
          setErrorMessage(error.message);
          toast.error(error.message);
        }
        return;
      }

      if (data.session) {
        toast.success("Account created successfully!");
        navigate({ href: redirectUrl, replace: true });
      } else if (data.user) {
        setEmailConfirmationSent(true);
        toast.success("Account created! Check your email to confirm.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create account. Please try again.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="theme-bright min-h-screen overflow-x-clip bg-white antialiased lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Left: form */}
      <div className="relative flex flex-col min-h-screen lg:min-h-0">
        {/* Soft colour wash behind the form */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-40 -top-40 h-[420px] w-[420px] animate-blob-a rounded-full bg-[#ff8a4c] opacity-[0.16] blur-[100px]" />
          <div className="absolute -bottom-40 right-[-10%] h-[380px] w-[380px] animate-blob-b rounded-full bg-[#8b6bff] opacity-[0.12] blur-[100px]" />
        </div>

        <header className="relative px-5 lg:px-10 h-16 flex items-center justify-between">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <img src={logoDarkUrl} alt="" width={36} height={36} className="h-9 w-9" />
            <span className="whitespace-nowrap font-heading text-[17px] font-bold tracking-tight text-foreground">
              Stuccord <span className="text-primary">Motion</span>
            </span>
          </Link>
          <Link
            to="/"
            className="shrink-0 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-medium text-ink-soft hover:bg-surface-2 hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to site
          </Link>
        </header>

        <main className="relative flex-1 grid place-items-center px-5 lg:px-10 py-10">
          <div className="w-full max-w-[400px]">
            {/* Badge */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white/80 px-3 py-1 text-[12px] font-medium text-ink-soft shadow-sm backdrop-blur mb-6">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              {emailConfirmationSent
                ? "Verify your email"
                : mode === "code"
                ? "Two-factor sign-in"
                : mode === "forgot"
                ? "Reset your password"
                : mode === "signin"
                ? "Welcome back"
                : "Free to start"}
            </div>

            {emailConfirmationSent ? (
              /* Email confirmation notice */
              <div className="space-y-5 text-center">
                <div className="w-14 h-14 rounded-full bg-primary/10 text-primary grid place-items-center mx-auto">
                  <MailCheck className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-[30px] leading-[1.1] font-bold text-foreground">
                    Check your email
                  </h1>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    We sent a confirmation link to{" "}
                    <span className="font-semibold text-foreground">{email}</span>.
                    Click the link in your email to activate your account and start editing.
                  </p>
                </div>
                <div className="pt-2">
                  <Button
                    variant="outline"
                    className="w-full h-12 rounded-full"
                    onClick={() => {
                      setEmailConfirmationSent(false);
                      setMode("signin");
                      setPassword("");
                      setConfirmPassword("");
                      setErrorMessage(null);
                    }}
                  >
                    Back to Sign In
                  </Button>
                </div>
              </div>
            ) : mode === "code" ? (
              /* Two-factor: the code from the authenticator app */
              <div>
                <h1 className="text-[32px] leading-[1.1] font-bold text-foreground">
                  Enter your code
                </h1>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  Open your authenticator app and type the 6-digit code for Stuccord Motion.
                </p>
                {errorMessage && (
                  <div className="mt-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs leading-relaxed">
                    {errorMessage}
                  </div>
                )}
                <form onSubmit={handleCode} className="space-y-4 mt-6">
                  <Input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    placeholder="123456"
                    maxLength={7}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="h-14 rounded-xl bg-white text-center text-xl tracking-[0.4em] font-mono"
                    aria-label="6-digit code"
                    disabled={loading}
                  />
                  <Button type="submit" className="w-full h-12 rounded-full font-semibold shadow-[0_14px_36px_-14px_rgba(255,90,31,0.75)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-14px_rgba(255,90,31,0.85)]" disabled={loading}>
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Continue"}
                  </Button>
                </form>
                <p className="mt-6 text-sm text-muted-foreground text-center">
                  Not you?{" "}
                  <button
                    type="button"
                    className="text-primary font-semibold hover:underline underline-offset-4"
                    onClick={async () => {
                      await supabase.auth.signOut();
                      setMode("signin");
                      setCode("");
                      setErrorMessage(null);
                    }}
                  >
                    Sign in with another account
                  </button>
                </p>
              </div>
            ) : mode === "forgot" ? (
              /* Forgot password: email a reset link */
              <div>
                <h1 className="text-[32px] leading-[1.1] font-bold text-foreground">
                  Reset your password
                </h1>
                {resetSent ? (
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                    If there&apos;s an account for{" "}
                    <span className="font-semibold text-foreground">{email}</span>, we&apos;ve
                    sent it a link to set a new password. It can take a minute to arrive; check
                    your spam folder too.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                      We&apos;ll email you a link to set a new one.
                    </p>
                    {errorMessage && (
                      <div className="mt-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs leading-relaxed">
                        {errorMessage}
                      </div>
                    )}
                    <form onSubmit={handleForgot} className="space-y-4 mt-6">
                      <div className="space-y-1.5">
                        <Label htmlFor="reset-email" className="text-[13px] font-medium text-foreground">
                          Email
                        </Label>
                        <Input
                          id="reset-email"
                          type="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="h-12 rounded-xl bg-white"
                          disabled={loading}
                        />
                      </div>
                      <Button type="submit" className="w-full h-12 rounded-full font-semibold shadow-[0_14px_36px_-14px_rgba(255,90,31,0.75)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-14px_rgba(255,90,31,0.85)]" disabled={loading}>
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send reset link"}
                      </Button>
                    </form>
                  </>
                )}
                <p className="mt-6 text-sm text-muted-foreground text-center">
                  <button
                    type="button"
                    className="text-primary font-semibold hover:underline underline-offset-4"
                    onClick={() => {
                      setMode("signin");
                      setResetSent(false);
                      setErrorMessage(null);
                    }}
                  >
                    Back to sign in
                  </button>
                </p>
              </div>
            ) : (
              /* Sign In / Sign Up Form */
              <>
                <h1 className="text-[32px] leading-[1.1] font-bold text-foreground">
                  {mode === "signin" ? "Sign in to your studio" : "Create your studio"}
                </h1>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  {mode === "signin"
                    ? "Pick up where you left off."
                    : "Ship your first cinematic short in under 5 minutes."}
                </p>

                {errorMessage && (
                  <div className="mt-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs leading-relaxed">
                    {errorMessage}
                  </div>
                )}

                <form onSubmit={mode === "signin" ? handleSignIn : handleSignUp} className="space-y-4 mt-6">
                  {/* Email */}
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-[13px] font-medium text-foreground">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 rounded-xl bg-white"
                      disabled={loading}
                    />
                  </div>

                  {/* Password */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className="text-[13px] font-medium text-foreground">
                        Password
                      </Label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          className="text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            setMode("forgot");
                            setErrorMessage(null);
                          }}
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPw ? "text" : "password"}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
                        required
                        minLength={mode === "signup" ? 8 : undefined}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-12 rounded-xl bg-white pr-10"
                        disabled={loading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        tabIndex={-1}
                        aria-label={showPw ? "Hide password" : "Show password"}
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password (Sign up only) */}
                  {mode === "signup" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="confirmPassword" className="text-[13px] font-medium text-foreground">
                        Confirm password
                      </Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPw ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Re-enter your password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="h-12 rounded-xl bg-white pr-10"
                          disabled={loading}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPw((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          tabIndex={-1}
                          aria-label={showConfirmPw ? "Hide password" : "Show password"}
                        >
                          {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Submit button */}
                  <Button
                    type="submit"
                    className="w-full h-12 rounded-full font-semibold shadow-[0_14px_36px_-14px_rgba(255,90,31,0.75)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-14px_rgba(255,90,31,0.85)] cursor-pointer"
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : mode === "signin" ? (
                      "Sign in"
                    ) : (
                      "Create free account"
                    )}
                  </Button>
                </form>

                {/* Mode toggle */}
                <p className="mt-6 text-sm text-muted-foreground text-center">
                  {mode === "signin" ? "New to Stuccord?" : "Already have an account?"}{" "}
                  <button
                    type="button"
                    className="text-primary font-semibold hover:underline underline-offset-4 transition-colors cursor-pointer"
                    onClick={() => {
                      setMode(mode === "signin" ? "signup" : "signin");
                      setErrorMessage(null);
                      setPassword("");
                      setConfirmPassword("");
                    }}
                  >
                    {mode === "signin" ? "Create free account" : "Sign in"}
                  </button>
                </p>

                <p className="mt-8 text-[11px] leading-relaxed text-muted-foreground text-center">
                  By continuing you agree to our{" "}
                  <Link to="/terms" className="underline underline-offset-2 text-foreground hover:text-primary">Terms</Link> and{" "}
                  <Link to="/privacy" className="underline underline-offset-2 text-foreground hover:text-primary">Privacy Policy</Link>.
                </p>
              </>
            )}
          </div>
        </main>
      </div>

      {/* Right: brand panel — gradient, drifting light, a finished short */}
      <div className="hidden lg:block p-3">
        <div className="relative h-full min-h-[640px] overflow-hidden rounded-[32px] bg-brand text-white">
          <div aria-hidden className="absolute inset-0">
            <div className="absolute -left-24 -top-24 h-96 w-96 animate-blob-a rounded-full bg-white/25 blur-3xl" />
            <div className="absolute -bottom-32 -right-16 h-[28rem] w-[28rem] animate-blob-b rounded-full bg-[#5ab8ff]/40 blur-3xl" />
            <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:22px_22px] opacity-40" />
          </div>

          <div className="relative h-full flex flex-col justify-between p-12">
            <div>
              <p className="font-heading text-[34px] leading-[1.1] font-bold tracking-[-0.035em] max-w-md">
                Raw footage in. A scroll-stopping edit out.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-white/85 max-w-sm">
                Drop in your clip and script. Captions, music, B-roll and motion
                graphics are cut in for you.
              </p>
            </div>

            {/* A phone showing a finished short, with floating chips */}
            <div className="relative mx-auto my-8 w-[230px]">
              <div className="animate-float rounded-[34px] bg-[#13131f] p-2 shadow-[0_40px_80px_-30px_rgba(19,19,31,0.7)]">
                <div className="relative aspect-[9/16] overflow-hidden rounded-[27px]">
                  <img src={creatorPortraitGraded} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
                  <p className="absolute inset-x-3 bottom-14 text-center font-heading text-[19px] font-extrabold leading-tight tracking-tight">
                    STOP EDITING <span className="text-[#ffd23f]">FOR HOURS</span>
                  </p>
                  <div className="absolute inset-x-3 bottom-5 h-1 rounded-full bg-white/25">
                    <span className="block h-full w-[62%] rounded-full bg-white" />
                  </div>
                </div>
              </div>
              <div className="absolute -left-20 top-12 rounded-2xl bg-white px-3.5 py-2.5 text-[12px] font-semibold text-foreground shadow-xl">
                <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-[#22c55e]" />
                Captions added
              </div>
              <div className="absolute -right-16 bottom-24 rounded-2xl bg-white px-3.5 py-2.5 text-[12px] font-semibold text-foreground shadow-xl [animation-delay:-3s] animate-float">
                <span className="mr-1.5 text-primary">♪</span> Music matched
              </div>
            </div>

            <ul className="grid gap-2.5">
              {perks.map((p) => (
                <li key={p} className="flex items-center gap-2.5 text-[14px] font-medium text-white/95">
                  <span className="w-5 h-5 rounded-full bg-white/25 grid place-items-center shrink-0">
                    <Check className="w-3 h-3 text-white" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
