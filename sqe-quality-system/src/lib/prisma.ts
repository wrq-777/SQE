import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const createPrismaClient = () => {
  const url = process.env.DATABASE_URL;
  // 初次连接时打印，方便确认 Next.js 进程里读到的是什么
  if (typeof window === 'undefined' && !globalForPrisma.prisma) {
    console.log('[Prisma] DATABASE_URL:', url);
  }
  return new PrismaClient({
    datasourceUrl: url,
  });
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
