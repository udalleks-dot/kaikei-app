import { useEffect, useState } from 'react'

interface MonthRow { month: string; type: 'income' | 'expense'; total: number }

interface Props { year: number }

export default function Summary({ year }: Props) {
  const [rows, setRows] = useState<MonthRow[]>([])

  useEffect(() => {
    window.api.transactions.summary(year).then(data => setRows(data as MonthRow[]))
  }, [year])

  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
  const income = Object.fromEntries(rows.filter(r => r.type === 'income').map(r => [r.month, r.total]))
  const expense = Object.fromEntries(rows.filter(r => r.type === 'expense').map(r => [r.month, r.total]))
  const fmt = (n: number) => n ? `¥${n.toLocaleString('ja-JP')}` : '-'

  const totalIncome = rows.filter(r => r.type === 'income').reduce((s, r) => s + r.total, 0)
  const totalExpense = rows.filter(r => r.type === 'expense').reduce((s, r) => s + r.total, 0)

  return (
    <div>
      <h2 style={{ marginBottom: 16, fontSize: 15 }}>{year}年 年間集計</h2>
      <div style={{ background: '#fff', borderRadius: 8, boxShadow: '0 1px 4px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
        <table>
          <thead>
            <tr>
              <th>月</th>
              <th style={{ textAlign: 'right', color: '#27ae60' }}>収入</th>
              <th style={{ textAlign: 'right', color: '#e74c3c' }}>支出</th>
              <th style={{ textAlign: 'right' }}>収支</th>
            </tr>
          </thead>
          <tbody>
            {months.map(m => {
              const inc = income[m] ?? 0
              const exp = expense[m] ?? 0
              const diff = inc - exp
              return (
                <tr key={m}>
                  <td>{parseInt(m)}月</td>
                  <td style={{ textAlign: 'right', color: '#27ae60' }}>{fmt(inc)}</td>
                  <td style={{ textAlign: 'right', color: '#e74c3c' }}>{fmt(exp)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: diff >= 0 ? '#4a90e2' : '#e67e22' }}>{fmt(diff)}</td>
                </tr>
              )
            })}
            <tr style={{ background: '#f0f2f5', fontWeight: 700 }}>
              <td>合計</td>
              <td style={{ textAlign: 'right', color: '#27ae60' }}>{fmt(totalIncome)}</td>
              <td style={{ textAlign: 'right', color: '#e74c3c' }}>{fmt(totalExpense)}</td>
              <td style={{ textAlign: 'right', color: totalIncome - totalExpense >= 0 ? '#4a90e2' : '#e67e22' }}>{fmt(totalIncome - totalExpense)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 16, fontSize: 12, color: '#999' }}>
        ※ 白色確定申告の収支内訳書作成に利用できます
      </p>
    </div>
  )
}
