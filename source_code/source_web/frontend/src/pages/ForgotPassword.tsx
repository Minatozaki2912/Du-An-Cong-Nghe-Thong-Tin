import { Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AuthLayout, FormError } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/services/api";
import { authService } from "@/services/authService";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email address.");
    setError(null);
    setPending(true);
    try {
      await authService.requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a reset link.">
      {sent ? (
        <div role="status" className="rounded-2xl bg-gold-soft/60 p-6">
          <CheckCircle2 className="h-8 w-8 text-success" aria-hidden />
          <p className="mt-3 font-semibold text-navy">Check your inbox</p>
          <p className="mt-1 text-sm text-foreground/80">
            If an account exists for {email}, a password reset link is on its way.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-5" noValidate>
          <FormError message={error} />
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" variant="cta" size="lg" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />} Send reset link
          </Button>
        </form>
      )}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link to="/login" search={{ redirect: undefined }} className="font-semibold text-burgundy hover:underline">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}
