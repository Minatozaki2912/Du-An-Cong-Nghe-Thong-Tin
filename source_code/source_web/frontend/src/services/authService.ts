import { mockStore } from "@/data/mockStore";
import type { AuthResponse, LoginRequest, RegisterRequest, User } from "@/types";

import { ApiError, USE_MOCK, apiRequest, mockDelay, tokenStorage } from "./api";

function stripPassword(u: User & { password?: string }): User {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password, ...user } = u;
  return user;
}

export const authService = {
  async login(req: LoginRequest): Promise<User> {
    if (USE_MOCK) {
      await mockDelay(500);
      const found = mockStore.findUserByEmail(req.email);
      if (!found || found.password !== req.password) {
        throw new ApiError("That email and password don't match. Please try again.", 401);
      }
      tokenStorage.set(`mock:${found.id}`);
      return stripPassword(found);
    }
    const res = await apiRequest<AuthResponse>("/auth/login", { method: "POST", body: req });
    tokenStorage.set(res.token);
    return res.user;
  },

  async register(req: RegisterRequest): Promise<User> {
    if (USE_MOCK) {
      await mockDelay(600);
      if (mockStore.findUserByEmail(req.email)) {
        throw new ApiError("An account with this email already exists.", 409);
      }
      const user: User = {
        id: `u-${Date.now()}`,
        name: req.name.trim(),
        email: req.email.trim(),
        profileId: mockStore.nextProfileId(),
        createdAt: new Date().toISOString(),
      };
      mockStore.addUser({ ...user, password: req.password });
      tokenStorage.set(`mock:${user.id}`);
      return user;
    }
    const res = await apiRequest<AuthResponse>("/auth/register", { method: "POST", body: req });
    tokenStorage.set(res.token);
    return res.user;
  },

  async getCurrentUser(): Promise<User | null> {
    const token = tokenStorage.get();
    if (!token) return null;
    if (USE_MOCK) {
      const id = token.replace(/^mock:/, "");
      const found = mockStore.findUserById(id);
      return found ? stripPassword(found) : null;
    }
    try {
      return await apiRequest<User>("/auth/me", { auth: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) tokenStorage.clear();
      return null;
    }
  },

  async requestPasswordReset(email: string): Promise<void> {
    if (USE_MOCK) {
      await mockDelay(500);
      return;
    }
    await apiRequest("/auth/forgot-password", { method: "POST", body: { email } });
  },

  logout() {
    tokenStorage.clear();
  },
};
