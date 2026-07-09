import { PrismaClient } from "@prisma/client";

// Reuse the Prisma client across warm Lambda invocations instead of
// reconnecting on every request (RDS connection churn is expensive/slow).
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
