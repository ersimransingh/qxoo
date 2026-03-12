import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  pool: Pool | undefined
}

export const prisma = globalForPrisma.prisma ?? (() => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })
  const adapter = new PrismaPg(pool)
  const client = new PrismaClient({ adapter })
  globalForPrisma.pool = pool
  return client
})()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
