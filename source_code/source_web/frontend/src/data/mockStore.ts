/**
 * MOCK PERSISTENCE — browser localStorage stand-in for the FastAPI backend.
 * Only used when VITE_API_BASE_URL is not configured. Not secure; demo only.
 */
import type { InteractionType, User } from "@/types";

const KEY = "cinematch.mock.v1";

interface StoredEvent {
  id: string;
  movieId: string;
  type: InteractionType;
  timestamp: string;
  watchedPct?: number | undefined;
}

interface ProfileData {
  favorites: string[];
  history: StoredEvent[];
  notInterested: string[];
  likedMovieIds: string[];
  refreshCount: number;
  /** Favorite genres chosen during optional onboarding. */
  genrePreferences?: string[];
}

interface MockDb {
  users: Array<User & { password: string }>;
  profiles: Record<string, ProfileData>;
}

export const DEMO_ACCOUNT = {
  email: "demo@cinematch.app",
  password: "demo1234",
};

function seed(): MockDb {
  return {
    users: [
      {
        id: "u-demo",
        name: "Demo Viewer",
        email: DEMO_ACCOUNT.email,
        password: DEMO_ACCOUNT.password,
        profileId: "1",
        createdAt: new Date("2026-01-12").toISOString(),
      },
    ],
    profiles: {
      "1": {
        favorites: ["m2", "m28"],
        history: [
          { id: "e1", movieId: "m28", type: "favorite", timestamp: new Date(Date.now() - 864e5 * 3).toISOString() },
          { id: "e2", movieId: "m28", type: "click", timestamp: new Date(Date.now() - 864e5 * 3 - 6e5).toISOString() },
          { id: "e3", movieId: "m2", type: "favorite", timestamp: new Date(Date.now() - 864e5 * 6).toISOString() },
          { id: "e4", movieId: "m24", type: "click", timestamp: new Date(Date.now() - 864e5 * 8).toISOString() },
        ],
        notInterested: [],
        likedMovieIds: [],
        refreshCount: 0,
      },
    },
  };
}

function read(): MockDb {
  if (typeof window === "undefined") return seed();
  const raw = window.localStorage.getItem(KEY);
  if (!raw) {
    const db = seed();
    window.localStorage.setItem(KEY, JSON.stringify(db));
    return db;
  }
  try {
    return JSON.parse(raw) as MockDb;
  } catch {
    return seed();
  }
}

function write(db: MockDb) {
  window.localStorage.setItem(KEY, JSON.stringify(db));
}

export function emptyProfile(): ProfileData {
  return { favorites: [], history: [], notInterested: [], likedMovieIds: [], refreshCount: 0 };
}

export const mockStore = {
  findUserByEmail(email: string) {
    return read().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  },
  findUserById(id: string) {
    return read().users.find((u) => u.id === id);
  },
  addUser(user: User & { password: string }) {
    const db = read();
    db.users.push(user);
    db.profiles[user.profileId] = emptyProfile();
    write(db);
  },
  updateUser(id: string, patch: Partial<Pick<User, "name">>) {
    const db = read();
    const user = db.users.find((u) => u.id === id);
    if (user) Object.assign(user, patch);
    write(db);
    return user;
  },
  nextProfileId() {
    const ids = Object.keys(read().profiles).map(Number).filter(Number.isFinite);
    return String((ids.length ? Math.max(...ids) : 0) + 1);
  },
  getProfile(profileId: string): ProfileData {
    return read().profiles[profileId] ?? emptyProfile();
  },
  updateProfile(profileId: string, fn: (p: ProfileData) => void) {
    const db = read();
    const profile = db.profiles[profileId] ?? emptyProfile();
    fn(profile);
    db.profiles[profileId] = profile;
    write(db);
    return profile;
  },
  addEvent(profileId: string, movieId: string, type: InteractionType, viewing?: { watchedAt: string; watchedPct: number }) {
    mockStore.updateProfile(profileId, (p) => {
      p.history.unshift({
        id: `e${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
        movieId,
        type,
        timestamp: viewing?.watchedAt ?? new Date().toISOString(),
        watchedPct: viewing?.watchedPct,
      });
      p.history.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
      p.history = p.history.slice(0, 100);
    });
  },
};
