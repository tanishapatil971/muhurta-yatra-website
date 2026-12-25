import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, MailCheck } from "lucide-react";
import { supabase } from "@/config/supabase";
import { SeoHead } from "@/components/SeoHead";

const NEUTRAL_MESSAGE =
  "If an admin account exists for this email, a password reset link has been sent. Please check your inbox.";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!supabase) {
      setError("Authentication service is not configured.");
      return;
    }

    setIsSubmitting(true);
    try {
      await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
    } catch {
      // Intentionally ignore errors so the same message is shown whether or not the email exists
    } finally {
      setIsSubmitting(false);
      setSubmitted(true);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-muted/50 px-4 pt-24 pb-12">
      <SeoHead
        title="Forgot Password | Muhurta Yatra"
        description="Admin password recovery for Muhurta Yatra."
        path="/forgot-password"
        noIndex
      />
      <div className="glass-card w-full max-w-md p-8 animate-fade-up">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-4 uppercase tracking-widest">
            🔐 Admin Recovery
          </div>
          <h1 className="font-heading text-3xl font-bold text-foreground">
            Forgot Password
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Enter your admin email to receive a password reset link
          </p>
        </div>

        {submitted ? (
          <div className="space-y-6 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <MailCheck className="w-6 h-6" />
            </div>
            <p className="text-sm text-foreground bg-muted/70 border border-border rounded-xl px-4 py-3">
              {NEUTRAL_MESSAGE}
            </p>
            <Button variant="hero" className="w-full" asChild>
              <Link to="/login">Back to Admin Login</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
            <div className="space-y-2">
              <Label>Email Address</Label>
              <Input
                type="email"
                placeholder="admin@example.com"
                required
                className="bg-background"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                autoComplete="off"
              />
            </div>

            <Button type="submit" variant="hero" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending Reset Link...
                </>
              ) : (
                "Send Reset Link"
              )}
            </Button>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {error}
              </div>
            )}

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Admin Login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
