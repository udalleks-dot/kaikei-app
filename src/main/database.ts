import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync } from 'fs'

export interface Transaction {
  id: number
  date: string
  description: string
  amount: number
  type: 'income' | 'expense'
  category: string
  memo: string
  created_at: string
}

interface DbData {
  transactions: Transaction[]
  nextId: number
}

let data: DbData = { transactions: [], nextId: 1 }
let dbPath: string

export function initDatabase(): void {
  dbPath = join(app.getPath('userData'), 'accounting.json')
  if (existsSync(dbPath)) {
    data = JSON.parse(readFileSync(dbPath, 'utf-8'))
  }
}

export function saveDatabase(): void {
  writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8')
}

export function getTransactions(year: number, month: number): Transaction[] {
  const prefix = `${year}-${String(month).padStart(2, '0')}`
  return data.transactions
    .filter(t => t.date.startsWith(prefix))
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function createTransaction(tx: Omit<Transaction, 'id' | 'created_at'>): Transaction {
  const newTx: Transaction = {
    ...tx,
    id: data.nextId++,
    created_at: new Date().toISOString()
  }
  data.transactions.push(newTx)
  saveDatabase()
  return newTx
}

export function updateTransaction(tx: Transaction): Transaction {
  const idx = data.transactions.findIndex(t => t.id === tx.id)
  if (idx !== -1) data.transactions[idx] = tx
  saveDatabase()
  return tx
}

export function deleteTransaction(id: number): void {
  data.transactions = data.transactions.filter(t => t.id !== id)
  saveDatabase()
}

export const EXCLUDED_CATEGORIES = ['事業主貸', '事業主借', '振替']

export function getSummary(year: number): { month: string; type: string; total: number }[] {
  const map: Record<string, Record<string, number>> = {}
  for (const t of data.transactions.filter(
    tx => tx.date.startsWith(String(year)) && !EXCLUDED_CATEGORIES.includes(tx.category)
  )) {
    const month = t.date.slice(5, 7)
    if (!map[month]) map[month] = {}
    map[month][t.type] = (map[month][t.type] ?? 0) + t.amount
  }
  const result: { month: string; type: string; total: number }[] = []
  for (const [month, types] of Object.entries(map)) {
    for (const [type, total] of Object.entries(types)) {
      result.push({ month, type, total })
    }
  }
  return result.sort((a, b) => a.month.localeCompare(b.month))
}
