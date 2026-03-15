#!/usr/bin/env node

const fs = require('fs')
const path = require('path')
const readline = require('readline')
const { randomUUID } = require('crypto')
const { Pool } = require('pg')

const DEFAULT_CSV_PATH =
  '/Users/simransingh/Downloads/5c2f62fe-5afa-4119-a499-fec9d604d5bd.csv'
const BATCH_SIZE = 1000

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) {
    return
  }

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)

  for (const line of lines) {
    const trimmed = line.trim()

    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }

    const separatorIndex = trimmed.indexOf('=')

    if (separatorIndex === -1) {
      continue
    }

    const key = trimmed.slice(0, separatorIndex).trim()
    let value = trimmed.slice(separatorIndex + 1).trim()

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (!(key in process.env)) {
      process.env[key] = value
    }
  }
}

function parseArgs() {
  const csvPath = process.argv[2] ?? DEFAULT_CSV_PATH

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV file not found: ${csvPath}`)
  }

  return { csvPath }
}

function parseCsvLine(line) {
  const values = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      values.push(current)
      current = ''
      continue
    }

    current += char
  }

  values.push(current)

  return values.map((value) => value.trim())
}

function normalizeOfficeName(name) {
  return name
    .replace(/\s+(B\.?O\.?|S\.?O\.?|H\.?O\.?)$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function normalizeDeliveryStatus(value) {
  if (!value) {
    return ''
  }

  return value.replace(/^Non Delivery$/i, 'Non-Delivery').trim()
}

function normalizeBranchType(value) {
  const normalized = value.trim().toUpperCase()

  if (normalized === 'BO') {
    return 'Branch Post Office'
  }

  if (normalized === 'HO') {
    return 'Head Post Office'
  }

  if (normalized === 'PO') {
    return 'Sub Post Office'
  }

  return normalized
}

function stripSuffix(value, suffix) {
  if (!value) {
    return ''
  }

  const pattern = new RegExp(`\\s+${suffix}$`, 'i')
  return value.replace(pattern, '').trim()
}

function normalizeRow(row) {
  return {
    pincode: row.pincode.trim(),
    name: normalizeOfficeName(row.officename.trim()),
    branchType: normalizeBranchType(row.officetype),
    deliveryStatus: normalizeDeliveryStatus(row.delivery),
    circle: stripSuffix(row.circlename.trim(), 'Circle'),
    district: row.district.trim(),
    division: stripSuffix(row.divisionname.trim(), 'Division'),
    region: stripSuffix(row.regionname.trim(), 'Region'),
    block: null,
    state: row.statename.trim(),
  }
}

function isValidRow(record) {
  return Boolean(
    /^\d{6}$/.test(record.pincode) &&
      record.name &&
      record.branchType &&
      record.deliveryStatus &&
      record.circle &&
      record.district &&
      record.division &&
      record.region &&
      record.state
  )
}

async function checkDatabase(pool) {
  await pool.query('SELECT 1')
}

async function ensureTable(pool) {
  await pool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto')
  await pool.query('CREATE EXTENSION IF NOT EXISTS pg_trgm')

  await pool.query(`
    CREATE TABLE IF NOT EXISTS postal_offices (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      pincode VARCHAR(6) NOT NULL,
      name VARCHAR(150) NOT NULL,
      branch_type VARCHAR(50) NOT NULL,
      delivery_status VARCHAR(30) NOT NULL,
      circle VARCHAR(100) NOT NULL,
      district VARCHAR(100) NOT NULL,
      division VARCHAR(120) NOT NULL,
      region VARCHAR(120) NOT NULL,
      block VARCHAR(120),
      state VARCHAR(100) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT postal_offices_unique_record
        UNIQUE (pincode, name, branch_type, district, state)
    )
  `)

  await pool.query(`
    CREATE INDEX IF NOT EXISTS postal_offices_pincode_idx
      ON postal_offices (pincode)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS postal_offices_district_idx
      ON postal_offices (district)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS postal_offices_state_idx
      ON postal_offices (state)
  `)
  await pool.query(`
    CREATE INDEX IF NOT EXISTS postal_offices_name_trgm_idx
      ON postal_offices
      USING GIN (name gin_trgm_ops)
  `)
  await pool.query(`
    ALTER TABLE postal_offices
    ALTER COLUMN id SET DEFAULT gen_random_uuid()::text
  `)
  await pool.query(`
    ALTER TABLE postal_offices
    ALTER COLUMN updated_at SET DEFAULT NOW()
  `)
}

async function insertBatch(pool, records) {
  if (records.length === 0) {
    return 0
  }

  const values = []
  const placeholders = records.map((record, index) => {
    const baseIndex = index * 12
    const updatedAt = new Date()

    values.push(
      randomUUID(),
      record.pincode,
      record.name,
      record.branchType,
      record.deliveryStatus,
      record.circle,
      record.district,
      record.division,
      record.region,
      record.block,
      record.state,
      updatedAt
    )

    return `($${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, $${baseIndex + 8}, $${baseIndex + 9}, $${baseIndex + 10}, $${baseIndex + 11}, $${baseIndex + 12})`
  })

  const result = await pool.query(
    `
      INSERT INTO postal_offices (
        id,
        pincode,
        name,
        branch_type,
        delivery_status,
        circle,
        district,
        division,
        region,
        block,
        state,
        updated_at
      )
      VALUES ${placeholders.join(', ')}
      ON CONFLICT (pincode, name, branch_type, district, state) DO NOTHING
    `,
    values
  )

  return result.rowCount ?? 0
}

async function importCsv(pool, csvPath) {
  const fileStream = fs.createReadStream(csvPath)
  const reader = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  })

  let headers = null
  let seen = 0
  let inserted = 0
  let skipped = 0
  let batch = []

  for await (const line of reader) {
    if (!line.trim()) {
      skipped += 1
      continue
    }

    if (!headers) {
      headers = parseCsvLine(line)
      continue
    }

    const values = parseCsvLine(line)

    if (values.length !== headers.length) {
      skipped += 1
      continue
    }

    const rawRow = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']))
    const normalized = normalizeRow(rawRow)

    if (!isValidRow(normalized)) {
      skipped += 1
      continue
    }

    batch.push(normalized)
    seen += 1

    if (batch.length >= BATCH_SIZE) {
      inserted += await insertBatch(pool, batch)
      batch = []

      if (seen % 10000 === 0) {
        console.log(`Processed ${seen} valid CSV rows, inserted ${inserted} rows so far.`)
      }
    }
  }

  if (batch.length > 0) {
    inserted += await insertBatch(pool, batch)
  }

  return { seen, inserted, skipped }
}

async function main() {
  loadEnvFile(path.join(__dirname, '.env'))

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing in environment or .env file.')
  }

  const { csvPath } = parseArgs()
  const pool = new Pool({ connectionString: process.env.DATABASE_URL })

  try {
    console.log('Checking database connection...')
    await checkDatabase(pool)
    console.log('Database connection OK.')

    await ensureTable(pool)
    console.log(`Importing CSV from ${csvPath}`)

    const result = await importCsv(pool, csvPath)
    console.log(
      `Import finished. ValidRows=${result.seen}, Inserted=${result.inserted}, Skipped=${result.skipped}`
    )
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
