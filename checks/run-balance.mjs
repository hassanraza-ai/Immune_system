import { openings,conflict } from './balance.mjs'
console.table(['idle','simple','adaptive'].map(style=>openings(style)))
console.table(['stay','redirect','fresh','surround','center'].map(conflict))
