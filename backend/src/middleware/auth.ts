import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { Organization, IOrganization } from "../models/Organization";

export const AUTH_COOKIE_NAME = "eventflow_token";

export interface AuthenticatedRequest extends Request {
  organization?: IOrganization;
  organizationId?: string;
}

interface TokenPayload {
  sub: string;
}

export function signOrgToken(organizationId: string): string {
  return jwt.sign({ sub: organizationId }, env.jwtSecret, { expiresIn: "7d" });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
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

    const decoded = jwt.verify(token, env.jwtSecret) as TokenPayload;
    if (!decoded?.sub) {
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
