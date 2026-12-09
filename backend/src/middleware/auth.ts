import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { Organization, IOrganization } from "../models/Organization";

export const AUTH_COOKIE_NAME = "eventflow_token";
export const ADMIN_COOKIE_NAME = "eventflow_admin_token";

export interface AuthenticatedRequest extends Request {
  organization?: IOrganization;
  organizationId?: string;
}

export interface AdminAuthenticatedRequest extends Request {
  adminEmail?: string;
}

interface OrgTokenPayload {
  sub: string;
  role?: string;
}

interface AdminTokenPayload {
  role: "admin";
  email: string;
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: (env.isProduction ? "none" : "lax") as "none" | "lax",
  secure: env.isProduction,
  path: "/",
};

export function signOrgToken(organizationId: string): string {
  return jwt.sign({ sub: organizationId, role: "org" }, env.jwtSecret, {
    expiresIn: "7d",
  });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, COOKIE_OPTIONS);
}

export function signAdminToken(email: string): string {
  return jwt.sign({ role: "admin", email }, env.jwtSecret, { expiresIn: "1d" });
}

export function setAdminCookie(res: Response, token: string): void {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    ...COOKIE_OPTIONS,
    maxAge: 24 * 60 * 60 * 1000,
  });
}

export function clearAdminCookie(res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME, COOKIE_OPTIONS);
}

export function serializeOrganization(org: IOrganization) {
  return {
    id: String(org._id),
    name: org.name,
    email: org.email,
    phone: org.phone,
    logoUrl: org.logoUrl || "",
    description: org.description,
    createdAt: org.createdAt,
  };
}

export async function requireOrgAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      return res.status(401).json({ error: "Authentication required. Please log in." });
    }

    const decoded = jwt.verify(token, env.jwtSecret) as OrgTokenPayload;
    if (!decoded?.sub || decoded.role === "admin") {
      return res.status(401).json({ error: "Invalid authentication token." });
    }

    const organization = await Organization.findById(decoded.sub).select("-passwordHash");
    if (!organization) {
      return res.status(401).json({ error: "Organization account not found." });
    }

    if (!organization.isActive) {
      return res.status(403).json({ error: "This organization account is deactivated." });
    }

    req.organization = organization;
    req.organizationId = String(organization._id);
    next();
  } catch {
    return res.status(401).json({ error: "Session expired or invalid. Please log in again." });
  }
}

export function requireAdminAuth(
  req: AdminAuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.cookies?.[ADMIN_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: "Admin authentication required." });
    }

    const decoded = jwt.verify(token, env.jwtSecret) as AdminTokenPayload;
    if (decoded?.role !== "admin" || !decoded.email) {
      return res.status(403).json({ error: "Forbidden: admin access required." });
    }

    req.adminEmail = decoded.email;
    next();
  } catch {
    return res.status(401).json({ error: "Admin session expired or invalid." });
  }
}
