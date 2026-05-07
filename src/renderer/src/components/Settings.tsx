import { useState, useEffect } from 'react'

export default function Settings() {
  const [apiKey, setApiKey] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setApiKey(localStorage.getItem('claudeApiKey') ?? '')
  }, [])

  const handleSave = () => {
    localStorage.setItem('claudeApiKey', apiKey)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ maxWidth: 480 }}>
      <h2 style={{ marginBottom: 20, fontSize: 15 }}>設定</h2>
      <div style={{ background: '#fff', borderRadius: 8, padding: 24, boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
        <label style={{ display: 'block', fontWeight: 600, marginBottom: 8, fontSize: 13 }}>
          Claude API キー
        </label>
        <input
          type="password"
          value={apiKey}
          onChange={e => setApiKey(e.target.value)}
          placeholder="sk-ant-..."
          style={{ width: '100%', marginBottom: 12, fontFamily: 'monospace' }}
        />
        <p style={{ fontSize: 12, color: '#999', marginBottom: 16 }}>
          取引入力時に「Claude で自動分類」ボタンを使うために必要です。
          キーは端末内にのみ保存されます。
        </p>
        <button onClick={handleSave} style={{ background: '#4a90e2', color: '#fff' }}>
          {saved ? '保存しました ✓' : '保存'}
        </button>
      </div>
    </div>
  )
}
