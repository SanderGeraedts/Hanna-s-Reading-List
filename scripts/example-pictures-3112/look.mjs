// A quick look at toys: node look.mjs <file.png> <job> <json arguments>
import { writeFileSync } from 'node:fs'
import { studio } from './render.mjs'
const s = await studio()
try { writeFileSync(process.argv[2], await s.make(process.argv[3], ...JSON.parse(process.argv[4]))) } finally { await s.close() }
