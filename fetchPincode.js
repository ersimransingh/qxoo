#!/usr/bin/env node

const { randomUUID } = require('crypto')
const { Pool } = require('pg')

const API_BASE_URL = 'https://api.postalpincode.in/pincode'
const DEFAULT_START = 100000
const DEFAULT_END = 999999
const REQUEST_DELAY_MS = 250

// Edit these values before running on another machine.
const DB_CONFIG = {
  host: '127.0.0.1',
  port: 5432,
  user: 'postgres',
  password: 'password',
  database: 'qxoo_db',
  ssl: false,
}

function parseArgs() {
  const args = process.argv.slice(2)

  const start = Number.parseInt(args[0] ?? String(DEFAULT_START), 10)
  const end = Number.parseInt(args[1] ?? String(DEFAULT_END), 10)

  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    throw new Error('Start and end pincodes must be integers.')
  }

  if (start < 100000 || end > 999999 || start > end) {
    throw new Error('Use a valid range between 100000 and 999999.')
  }

  return { start, end }
}

function normalizePostalOffice(postOffice) {
  return {
    pincode: String(postOffice.Pincode ?? '').trim(),
    name: String(postOffice.Name ?? '').trim(),
    branchType: String(postOffice.BranchType ?? '').trim(),
    deliveryStatus: String(postOffice.DeliveryStatus ?? '').trim(),
    circle: String(postOffice.Circle ?? '').trim(),
    district: String(postOffice.District ?? '').trim(),
    division: String(postOffice.Division ?? '').trim(),
    region: String(postOffice.Region ?? '').trim(),
    block: postOffice.Block ? String(postOffice.Block).trim() : null,
    state: String(postOffice.State ?? '').trim(),
  }
}

function isValidPostalOffice(record) {
  return Boolean(
    record.pincode &&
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

async function insertPostalOffices(pool, records) {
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

async function fetchPostalData(pincode) {
  const response = await fetch(`${API_BASE_URL}/${pincode}`)
  const rawBody = await response.text()

  if (response.status === 429) {
    const error = new Error(`Received 429 for pincode ${pincode}.`)
    error.code = 'RATE_LIMITED'
    throw error
  }

  let parsedBody

  try {
    parsedBody = JSON.parse(rawBody)
  } catch {
    throw new Error(`Invalid JSON for pincode ${pincode}.`)
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for pincode ${pincode}.`)
  }

  if (!Array.isArray(parsedBody) || parsedBody.length === 0) {
    return { status: 'empty', records: [] }
  }

  const payload = parsedBody[0]

  if (
    typeof payload?.Message === 'string' &&
    payload.Message.includes('429')
  ) {
    const error = new Error(`Received rate-limit message for pincode ${pincode}.`)
    error.code = 'RATE_LIMITED'
    throw error
  }

  if (
    String(payload?.Status ?? '').toLowerCase() === 'error' ||
    !Array.isArray(payload?.PostOffice)
  ) {
    return { status: 'no_records', records: [] }
  }

  const records = payload.PostOffice.map(normalizePostalOffice).filter(isValidPostalOffice)

  return {
    status: records.length > 0 ? 'success' : 'no_valid_records',
    records,
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function main() {
  const { start, end } = parseArgs()
  const pool = new Pool(DB_CONFIG)

  let processed = 0
  let inserted = 0
  let successCount = 0
  let noRecordCount = 0

  try {
    await ensureTable(pool)

    for (let current = start; current <= end; current += 1) {
      const pincode = String(current)
      processed += 1

      try {
        const result = await fetchPostalData(pincode)

        if (result.status === 'success') {
          const insertedCount = await insertPostalOffices(pool, result.records)
          inserted += insertedCount
          successCount += 1
          console.log(
            `[${processed}] ${pincode}: inserted ${insertedCount}/${result.records.length}`
          )
        } else {
          noRecordCount += 1
          console.log(`[${processed}] ${pincode}: skipped (${result.status})`)
        }
      } catch (error) {
        if (error && error.code === 'RATE_LIMITED') {
          console.error(
            `Stopped at pincode ${pincode} because the API returned HTTP 429.`
          )
          break
        }

        console.error(`[${processed}] ${pincode}: ${error.message}`)
      }

      await sleep(REQUEST_DELAY_MS)
    }
  } finally {
    await pool.end()
  }

  console.log(
    `Finished. Processed=${processed}, success=${successCount}, noRecords=${noRecordCount}, inserted=${inserted}`
  )
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
