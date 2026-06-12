import { useState } from "react";
import { auth } from "@/firebase/config";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile, // 👈 Imported this to update the user's name
} from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [displayName, setDisplayName] = useState(""); // 👈 New state for the user's name
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Secure Google Sign-In Integration Pipeline
  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Google Auth Error:", err);
      setError(err.message || "Failed to establish a connection with Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        // 1. Create the user
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );

        // 2. Attach the display name to their new profile
        if (userCredential.user) {
          await updateProfile(userCredential.user, {
            displayName: displayName.trim() || "Athlete",
          });
          // Force a quick reload so the AuthContext immediately picks up the newly attached name
          window.location.reload();
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      console.error("Email Auth Error:", err);
      setError(
        err.message?.replace("Firebase:", "") ||
          "Authentication handshake failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary selection:text-primary-foreground transition-colors duration-300">
      {/* Structural Minimalist Top Navigation Header Bar */}
      <header className="max-w-6xl w-full mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Increased from text-2xl to text-3xl, and text-4xl on medium/larger screens */}
          <span className="pt-15 text-3xl md:text-4xl font-black tracking-tighter text-primary drop-shadow-sm cursor-default hover:scale-105 transition-transform duration-300">
            ⚡ FLEXTRACK
          </span>
        </div>
      </header>

      {/* Main Responsive Split Landing Grid Section Frame */}
      <main className="max-w-6xl w-full mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center my-auto py-8">
        {/* Left Grid Content Column: Hero Branding Copy Deck */}
        <div className="lg:col-span-7 space-y-6 text-left">
          <div className="inline-flex items-center gap-2 bg-muted border border-border text-primary font-mono text-[11px] uppercase tracking-widest px-3 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Eat. Sleep. Work. Repeat.
          </div>
          <h1 className="text-5xl sm:text-7xl font-black tracking-tighter uppercase leading-none">
            Don't Guess Your{" "}
            <span className="text-primary block sm:inline">Progression.</span>
          </h1>
          <p className="text-muted-foreground max-w-lg text-base sm:text-lg font-medium leading-relaxed">
            Your one stop solution to tracking, planning and progressing with
            workouts. Work Hard, Stay Hungry
          </p>

          {/* Social Proof Stats Matrix Row */}
          <div className="pt-4 grid grid-cols-3 gap-4 border-t border-border max-w-md">
            <div>
              <p className="text-xl font-extrabold font-mono text-primary">
                100%
              </p>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                User Isolation
              </p>
            </div>
            <div>
              <p className="text-xl font-extrabold font-mono text-primary">
                0.0s
              </p>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                Timer Jitter
              </p>
            </div>
            <div>
              <p className="text-xl font-extrabold font-mono text-primary">
                Live
              </p>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">
                PR Tracking
              </p>
            </div>
          </div>
        </div>

        {/* Right Grid Content Column: Authentication Interface Card Block */}
        <div className="lg:col-span-5 w-full flex justify-end">
          <Card className="w-full max-w-md bg-card/90 border-border text-card-foreground shadow-2xl backdrop-blur-sm">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl font-black uppercase tracking-tight">
                {isSignUp ? "Create Account" : "Welcome Back"}
              </CardTitle>
              <CardDescription className="text-muted-foreground text-xs">
                {isSignUp
                  ? "Sign up to begin deploying custom training parameters"
                  : "Provide credentials or authenticate via Google"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Google OAuth Execution Button Hub */}
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full h-11 bg-background text-foreground border border-border hover:!bg-primary hover:!text-primary-foreground hover:!border-primary font-bold transition-all duration-300 flex items-center justify-center gap-2"
              >
                <svg
                  className="h-4 w-4 mr-1"
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Continue with Google
              </Button>

              {/* High Contrast Divider Layout Segment */}
              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-border"></div>
                <span className="flex-shrink mx-4 text-[10px] uppercase font-mono tracking-widest text-muted-foreground font-bold">
                  OR VIA EMAIL
                </span>
                <div className="flex-grow border-t border-border"></div>
              </div>

              {/* Standard Email Authentication Form Block */}
              <form onSubmit={handleEmailAuth} className="space-y-3.5">
                {/* 👈 DYNAMIC FIELD: Only shows if the user is signing up */}
                {isSignUp && (
                  <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground font-mono">
                      Display Name
                    </label>
                    <Input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required={isSignUp}
                      className="h-10 bg-background border-input text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary transition-all rounded-md"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground font-mono">
                    Email Address
                  </label>
                  <Input
                    type="email"
                    placeholder="name@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="h-10 bg-background border-input text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary transition-all rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-bold text-muted-foreground font-mono">
                    Password
                  </label>
                  <Input
                    type="password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-10 bg-background border-input text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary transition-all rounded-md"
                  />
                </div>

                {error && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md text-xs text-destructive font-medium leading-relaxed">
                    ⚠️ {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-primary text-primary-foreground font-extrabold uppercase tracking-wider transition-all duration-300 mt-2 rounded-md hover:!bg-black hover:!text-primary border border-transparent hover:!border-primary"
                >
                  {loading
                    ? "Processing..."
                    : isSignUp
                    ? "Deploy Profile"
                    : "Access Console"}
                </Button>
              </form>

              {/* Mode Toggle Selection Action Interface Footer Link */}
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-xs text-muted-foreground hover:text-primary font-medium transition-colors"
                >
                  {isSignUp
                    ? "Already structured? Return to Access Console"
                    : "New User? Click Here to Sign Up"}
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Landing UI Footer Base Frame */}
      <footer className="max-w-6xl w-full mx-auto px-6 h-16 flex items-center justify-between border-t border-border text-[11px] text-muted-foreground font-mono font-medium">
        <span>© 2026 FLEXTRACK INC.</span>
      </footer>
    </div>
  );
}
