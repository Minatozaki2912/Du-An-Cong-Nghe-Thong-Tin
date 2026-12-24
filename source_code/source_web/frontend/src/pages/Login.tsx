import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2, PlayCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthLayout, FormError } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { DEMO_ACCOUNT } from "@/data/mockStore";
import { USE_MOCK, getErrorMessage } from "@/services/api";

export default function Login({ redirect }: { redirect?: string | undefined }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const doLogin = async (creds: { email: string; password: string }) => {
    setError(null);
    setPending(true);
    try {
      const user = await login(creds);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      const target = redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/for-you";
      navigate({ href: target });
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setPending(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    doLogin({ email: email.trim(), password });
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to see your personal movie picks.">
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <FormError message={error} />
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-sm font-medium text-burgundy hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" variant="cta" size="lg" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Log in
        </Button>
      </form>

      {USE_MOCK && (
        <div className="mt-6 rounded-2xl bg-gold-soft/60 p-4">
          <p className="text-sm text-foreground/80">Just looking around? Try the demo account.</p>
          <Button variant="outline" className="mt-3 w-full" disabled={pending} onClick={() => doLogin(DEMO_ACCOUNT)}>
            <PlayCircle /> Continue with demo account
          </Button>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to CineMatch?{" "}
        <Link to="/register" className="font-semibold text-burgundy hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
