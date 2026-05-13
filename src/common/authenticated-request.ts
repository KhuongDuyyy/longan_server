import type { Request } from "express";
import type { UserRole } from "@prisma/client";

export type AuthenticatedUser = {
  sub: string;
  email?: string | null;
  phone: string;
  role: UserRole;
};

export type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
};
