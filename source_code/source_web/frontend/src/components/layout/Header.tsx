import { Link, useNavigate } from "@tanstack/react-router";
import { Heart, History, LogOut, Menu, Search, User as UserIcon } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { initials } from "@/utils/format";

import { Logo } from "./Logo";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/explore", label: "Explore" },
  { to: "/for-you", label: "For You" },
  { to: "/favorites", label: "Favorites" },
] as const;

function SearchForm({ onDone, id }: { onDone?: () => void; id: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({ to: "/explore", search: { q: q.trim() || undefined } });
    onDone?.();
  };
  return (
    <form role="search" onSubmit={submit} className="relative w-full">
      <label htmlFor={id} className="sr-only">
        Search movies
      </label>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search movies…"
        className="h-10 w-full rounded-md border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
      />
    </form>
  );
}

export function Header() {
  const { user, logout, isReady } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const linkClass =
    "rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground";
  const activeClass = "bg-secondary text-navy font-semibold";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={linkClass}
              activeProps={{ className: activeClass }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto hidden w-full max-w-xs md:block">
          <SearchForm id="header-search" />
        </div>

        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {!isReady ? (
            <div className="h-10 w-24 animate-pulse rounded-full bg-secondary" aria-hidden />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="hidden rounded-full focus-visible:outline-2 focus-visible:outline-ring sm:block"
                  aria-label="Open profile menu"
                >
                  <Avatar className="h-10 w-10 border-2 border-gold/60">
                    <AvatarFallback className="bg-navy font-semibold text-navy-foreground">
                      {initials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl">
                <DropdownMenuLabel>
                  <p className="font-semibold">{user.name}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>
                  <UserIcon className="mr-2 h-4 w-4" /> Profile
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate({ to: "/favorites" })}>
                  <Heart className="mr-2 h-4 w-4" /> Favorites
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate({ to: "/history" })}>
                  <History className="mr-2 h-4 w-4" /> History
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    logout();
                    navigate({ to: "/" });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm">
                <Link to="/login" search={{ redirect: undefined }}>Log in</Link>
              </Button>
              <Button asChild variant="cta" size="sm">
                <Link to="/register">Register</Link>
              </Button>
            </div>
          )}

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[85%] max-w-sm flex-col gap-6 bg-background">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <SearchForm id="mobile-search" onDone={() => setOpen(false)} />
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {[...NAV, { to: "/history", label: "History" } as const, { to: "/profile", label: "Profile" } as const].map(
                  (item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className="rounded-xl px-4 py-3 text-base font-medium text-foreground hover:bg-secondary"
                      activeProps={{ className: "bg-secondary text-burgundy font-semibold" }}
                      activeOptions={{ exact: item.to === "/" }}
                    >
                      {item.label}
                    </Link>
                  ),
                )}
              </nav>
              <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
                {user ? (
                  <>
                    <p className="px-1 text-sm text-muted-foreground">
                      Signed in as <span className="font-semibold text-foreground">{user.name}</span>
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => {
                        logout();
                        setOpen(false);
                        navigate({ to: "/" });
                      }}
                    >
                      <LogOut /> Log out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="cta" onClick={() => setOpen(false)}>
                      <Link to="/register">Create free account</Link>
                    </Button>
                    <Button asChild variant="outline" onClick={() => setOpen(false)}>
                      <Link to="/login" search={{ redirect: undefined }}>Log in</Link>
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
