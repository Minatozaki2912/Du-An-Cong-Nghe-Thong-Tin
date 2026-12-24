import { Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthLayout, FormError } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/services/api";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) return setError("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError("Please enter a valid email address.");
    if (form.password.length < 8) return setError("Your password needs at least 8 characters.");
    if (form.password !== form.confirm) return setError("The two passwords don't match.");

    setPending(true);
    try {
      const user = await register({ name: form.name, email: form.email.trim(), password: form.password });
      toast.success(`Welcome to CineMatch, ${user.name.split(" ")[0]}!`);
      navigate({ to: "/for-you" });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="It's free, and it only takes a minute.">
      <form onSubmit={submit} className="grid gap-5" noValidate>
        <FormError message={error} />
        <div className="grid gap-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" autoComplete="name" value={form.name} onChange={set("name")} required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input id="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set("confirm")} required />
          </div>
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">Use at least 8 characters.</p>
        <Button type="submit" variant="cta" size="lg" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />} Create account
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" search={{ redirect: undefined }} className="font-semibold text-burgundy hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
