import { IpcMain } from 'electron'
import {
  getTransactions, createTransaction, updateTransaction,
  deleteTransaction, getSummary, Transaction
} from '../database'

export function registerTransactionHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('transactions:getAll', (_event, year: number, month: number) =>
    getTransactions(year, month)
  )
  ipcMain.handle('transactions:create', (_event, tx: Omit<Transaction, 'id' | 'created_at'>) =>
    createTransaction(tx)
  )
  ipcMain.handle('transactions:update', (_event, tx: Transaction) =>
    updateTransaction(tx)
  )
  ipcMain.handle('transactions:delete', (_event, id: number) =>
    deleteTransaction(id)
  )
  ipcMain.handle('transactions:summary', (_event, year: number) =>
    getSummary(year)
  )
}
