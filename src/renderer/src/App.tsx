import { useState } from 'react'
import TransactionList from './components/TransactionList'
import TransactionForm from './components/TransactionForm'
import Summary from './components/Summary'
import Settings from './components/Settings'

type Tab = 'list' | 'summary' | 'settings'

export default function App() {
  const [tab, setTab] = useState<Tab>('list')
  const [showForm, setShowForm] = useState(false)
  const [refresh, setRefresh] = useState(0)

  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth() + 1)

  const handleSaved = () => {
    setShowForm(false)
    setRefresh(r => r + 1)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* ヘッダー */}
      <header style={{
        background: '#2c3e50', color: '#fff',
        padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 16
      }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>会計アプリ</span>
        <div style={{ display: 'flex', gap: 4, marginLeft: 16 }}>
          {(['list', 'summary', 'settings'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              background: tab === t ? '#4a90e2' : 'transparent',
              color: '#fff', padding: '6px 14px', fontSize: 13
            }}>
              {{ list: '仕訳帳', summary: '集計', settings: '設定' }[t]}
            </button>
          ))}
        </div>
        {tab === 'list' && (
          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto', alignItems: 'center' }}>
            <select value={year} onChange={e => setYear(+e.target.value)}
              style={{ background: '#3d5166', color: '#fff', border: '1px solid #5a7a99' }}>
              {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}年</option>)}
            </select>
            <select value={month} onChange={e => setMonth(+e.target.value)}
              style={{ background: '#3d5166', color: '#fff', border: '1px solid #5a7a99' }}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m =>
                <option key={m} value={m}>{m}月</option>
              )}
            </select>
            <button onClick={() => setShowForm(true)}
              style={{ background: '#27ae60', color: '#fff', marginLeft: 8 }}>
              + 取引追加
            </button>
          </div>
        )}
      </header>

      {/* コンテンツ */}
      <main style={{ flex: 1, overflow: 'auto', padding: 20 }}>
        {tab === 'list' && (
          <TransactionList year={year} month={month} refresh={refresh} onRefresh={() => setRefresh(r => r + 1)} />
        )}
        {tab === 'summary' && <Summary year={year} />}
        {tab === 'settings' && <Settings />}
      </main>

      {/* 取引追加モーダル */}
      {showForm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
        }}>
          <div style={{ background: '#fff', borderRadius: 10, padding: 24, width: 480, maxHeight: '90vh', overflow: 'auto' }}>
            <h2 style={{ marginBottom: 16, fontSize: 15 }}>取引追加</h2>
            <TransactionForm onSaved={handleSaved} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}
    </div>
  )
}
