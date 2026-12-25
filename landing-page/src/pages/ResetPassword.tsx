import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, AlertTriangle } from "lucide-react";
import { supabase } from "@/config/supabase";
import { toast } from "sonner";
import { SeoHead } from "@/components/SeoHead";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isValidRecovery, setIsValidRecovery] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      setIsValidRecovery(false);
      return;
    }

    const hash = window.location.hash || "";
    const search = window.location.search || "";
    const searchParams = new URLSearchParams(search);
    const hashParams = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);

    const hasErrorParam = searchParams.has("error") || hashParams.has("error");
    const hasRecoveryUrlHint =
      hashParams.get("type") === "recovery" ||
      hashParams.has("access_token") ||
      searchParams.has("code") ||
      searchParams.get("type") === "recovery";

    if (hasErrorParam) {
      setIsValidRecovery(false);
      setChecking(false);
      return;
    }

    let mounted = true;

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        if (session.user?.app_metadata?.role === "admin") {
          setIsValidRecovery(true);
        } else {
          setIsValidRecovery(false);
        }
        setChecking(false);
      }
    });

    // Also handle case where Supabase already exchanged the recovery URL before mount
    const checkInitialRecovery = async () => {
      if (!hasRecoveryUrlHint) {
        if (mounted) {
          setIsValidRecovery(false);
          setChecking(false);
        }
        return;
      }

      // Give Supabase a brief moment to process URL tokens/code if needed
      await new Promise((r) => setTimeout(r, 300));
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;

      if (data.session && data.session.user?.app_metadata?.role === "admin") {
        setIsValidRecovery(true);
      } else {
        setIsValidRecovery(false);
      }
      setChecking(false);
    };

    checkInitialRecovery();

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!supabase || !isValidRecovery) {
      setError("Invalid or expired password reset link.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session || sessionData.session.user?.app_metadata?.role !== "admin") {
        throw new Error("Invalid or expired password reset link.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) {
        throw new Error(updateError.message || "Unable to reset password.");
      }

      await supabase.auth.signOut();
      localStorage.removeItem("auth_token");
      toast.success("Password updated. Please sign in with your new password.");
      navigate("/login", { replace: true });
    } catch (err: any) {
      setError(err.message || "Unable to reset password. Please request a new link.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-muted/50 px-4 pt-24 pb-12">
      <SeoHead
        title="Reset Password | Muhurta Yatra"
        description="Admin password reset for Muhurta Yatra."
        path="/reset-password"
        noIndex
      />
      <div className="glass-card w-full max-w-md p-8 animate-fade-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-4 uppercase tracking-widest">
            🔐 Reset Password
          </div>
          <h1 className="font-heading text-3xl font-bold text-foreground">
            Set New Password
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Enter your new admin password twice below
          </p>
        </div>

        {checking ? (
          <div className="flex flex-col items-center justify-center py-8 gap-3 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm">Verifying reset link...</p>
          </div>
        ) : !isValidRecovery ? (
          <div className="space-y-5 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              This password reset link is invalid or has expired.
            </p>
            <div className="flex flex-col gap-2">
              <Button variant="hero" className="w-full" asChild>
                <Link to="/forgot-password">Request New Reset Link</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link to="/login">Back to Admin Login</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
            <div className="space-y-2">
              <Label>New Password</Label>
              <Input
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                className="bg-background"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isSubmitting}
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-2">
              <Label>Confirm New Password</Label>
              <Input
                type="password"
                required
                minLength={8}
                placeholder="Re-enter new password"
                className="bg-background"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isSubmitting}
                autoComplete="new-password"
              />
            </div>

            <Button type="submit" variant="hero" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating Password...
                </>
              ) : (
                <>
                  <KeyRound className="mr-2 h-4 w-4" />
                  Reset Password
                </>
              )}
            </Button>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {error}
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
