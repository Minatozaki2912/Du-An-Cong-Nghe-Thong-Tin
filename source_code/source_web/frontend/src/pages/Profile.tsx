import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, History, Loader2, LogOut, Mail, Calendar, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { RequireAuth } from "@/components/common/RequireAuth";
import { Container, PageHeader } from "@/components/common/States";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/services/api";
import { userService } from "@/services/userService";
import type { User } from "@/types";
import { formatDate, initials } from "@/utils/format";

function ProfileContent({ user }: { user: User }) {
  const { setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user.name);

  const save = useMutation({
    mutationFn: () => userService.updateProfile(user, { name }),
    onSuccess: (u) => {
      setUser(u);
      toast.success("Profile updated");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Please enter a name with at least 2 characters.");
      return;
    }
    save.mutate();
  };

  return (
    <Container className="grid gap-8 py-10 lg:grid-cols-[340px_1fr]">
      <aside className="h-fit rounded-3xl border border-border bg-card p-8 text-center shadow-card">
        <Avatar className="mx-auto h-28 w-28 border-4 border-gold/60">
          {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={`Profile picture of ${user.name}`} />}
          <AvatarFallback className="bg-navy font-display text-3xl text-navy-foreground">
            {initials(user.name)}
          </AvatarFallback>
        </Avatar>
        <h2 className="mt-5 text-2xl font-semibold text-navy">{user.name}</h2>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          <Mail className="h-4 w-4" aria-hidden /> {user.email}
        </p>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" aria-hidden /> Member since {formatDate(user.createdAt)}
        </p>
        <div className="mt-6 grid gap-2">
          <Button asChild variant="secondary">
            <Link to="/for-you"><Sparkles /> My picks</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/favorites"><Heart /> Favorites</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/history"><History /> History</Link>
          </Button>
        </div>
      </aside>

      <div className="space-y-6">
        <section className="rounded-3xl border border-border bg-card p-6 shadow-card sm:p-8">
          <h2 className="font-sans text-lg font-semibold text-navy">Account settings</h2>
          <p className="text-sm text-muted-foreground">Update how your name appears on CineMatch.</p>
          <form onSubmit={submit} className="mt-6 grid max-w-md gap-5">
            <div className="grid gap-2">
              <Label htmlFor="profile-name">Display name</Label>
              <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="profile-email">Email</Label>
              <Input id="profile-email" value={user.email} disabled />
              <p className="text-xs text-muted-foreground">Your email is used to log in and can't be changed here.</p>
            </div>
            <Button type="submit" variant="cta" className="w-fit" disabled={save.isPending || name.trim() === user.name}>
              {save.isPending && <Loader2 className="animate-spin" />} Save changes
            </Button>
          </form>
        </section>

        <section className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <h2 className="font-sans text-lg font-semibold text-navy">Log out</h2>
            <p className="text-sm text-muted-foreground">You can log back in at any time.</p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              logout();
              toast.success("You've been logged out");
              navigate({ to: "/" });
            }}
          >
            <LogOut /> Log out
          </Button>
        </section>
      </div>
    </Container>
  );
}

export default function Profile() {
  return (
    <>
      <PageHeader eyebrow="Your account" title="Profile" />
      <RequireAuth title="Log in to see your profile">{(user) => <ProfileContent user={user} />}</RequireAuth>
    </>
  );
}
