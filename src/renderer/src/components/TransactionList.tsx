import { useEffect, useState } from 'react'
import TransactionForm from './TransactionForm'

const EXCLUDED_CATEGORIES = ['事業主貸', '事業主借', '振替']

interface Transaction {
  id: number
  date: string
  description: string
  amount: number
  type: 'income' | 'expense'
  category: string
  memo?: string
}

interface Props {
  year: number
  month: number
  refresh: number
  onRefresh: () => void
}

export default function TransactionList({ year, month, refresh, onRefresh }: Props) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [editTarget, setEditTarget] = useState<Transaction | null>(null)

  useEffect(() => {
    window.api.transactions.getAll(year, month).then(data => setTransactions(data as Transaction[]))
  }, [year, month, refresh])

  const handleDelete = async (id: number) => {
    if (!confirm('この取引を削除しますか？')) return
    await window.api.transactions.delete(id)
    onRefresh()
  }

  const business = transactions.filter(t => !EXCLUDED_CATEGORIES.includes(t.category))
  const totalIncome = business.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = business.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const fmt = (n: number) => n.toLocaleString('ja-JP')

  return (
    <div>
      {/* 月次サマリー */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        {[
          { label: '収入合計', value: totalIncome, color: '#27ae60' },
          { label: '支出合計', value: totalExpense, color: '#e74c3c' },
          { label: '収支', value: totalIncome - totalExpense, color: totalIncome - totalExpense >= 0 ? '#4a90e2' : '#e67e22' }
        ].map(item => (
          <div key={item.label} style={{
            background: '#fff', borderRadius: 8, padding: '12px 20px',
            flex: 1, boxShadow: '0 1px 4px rgba(0,0,0,0.08)'
          }}>
            <div style={{ fontSize: 11, color: '#999', marginBottom: 4 }}>{item.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: item.color }}>
              ¥{fmt(item.value)}
            </div>
          </div>
        ))}
      </div>

      {/* 取引一覧 */}
      <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th>日付</th>
              <th>摘要</th>
              <th>カテゴリ</th>
              <th style={{ textAlign: 'right' }}>収入</th>
              <th style={{ textAlign: 'right' }}>支出</th>
              <th>メモ</th>
              <th style={{ width: 80 }}></th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: '#aaa', padding: 32 }}>取引がありません</td></tr>
            )}
            {transactions.map(t => {
              const isExcluded = EXCLUDED_CATEGORIES.includes(t.category)
              return (
              <tr key={t.id} style={{ opacity: isExcluded ? 0.45 : 1 }}>
                <td style={{ color: '#666', whiteSpace: 'nowrap' }}>{t.date}</td>
                <td>{t.description}</td>
                <td><span style={{
                  background: isExcluded ? '#f0f0f0' : t.type === 'income' ? '#e8f5e9' : '#fce4ec',
                  color: isExcluded ? '#888' : t.type === 'income' ? '#2e7d32' : '#c62828',
                  padding: '2px 8px', borderRadius: 4, fontSize: 12
                }}>{t.category}</span></td>
                <td style={{ textAlign: 'right', color: '#27ae60', fontWeight: 600 }}>
                  {t.type === 'income' ? `¥${fmt(t.amount)}` : ''}
                </td>
                <td style={{ textAlign: 'right', color: '#e74c3c', fontWeight: 600 }}>
                  {t.type === 'expense' ? `¥${fmt(t.amount)}` : ''}
                </td>
                <td style={{ color: '#999', fontSize: 12 }}>{t.memo}</td>
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => setEditTarget(t)} style={{ background: '#f0f0f0', color: '#555', padding: '4px 8px', fontSize: 11 }}>編集</button>
                    <button onClick={() => handleDelete(t.id)} style={{ background: '#fdecea', color: '#c62828', padding: '4px 8px', fontSize: 11 }}>削除</button>
                  </div>
                </td>
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* 編集モーダル */}
      {editTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
        }}>
          <div style={{ background: '#fff', borderRadius: 10, padding: 24, width: 480 }}>
            <h2 style={{ marginBottom: 16, fontSize: 15 }}>取引編集</h2>
            <TransactionForm
              initial={editTarget}
              onSaved={() => { setEditTarget(null); onRefresh() }}
              onCancel={() => setEditTarget(null)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
