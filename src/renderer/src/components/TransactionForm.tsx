import { useState, useRef } from 'react'

const BUSINESS_CATEGORIES = [
  '売上', '雑収入',
  '仕入', '外注費', '給料賃金', '地代家賃', '水道光熱費',
  '通信費', '交通費', '接待交際費', '広告宣伝費', '消耗品費',
  '修繕費', '保険料', '租税公課', '雑費'
]
const EXCLUDED_CATEGORIES = ['事業主貸', '事業主借', '振替']

interface Props {
  onSaved: () => void
  onCancel: () => void
  initial?: {
    id?: number
    date: string
    description: string
    amount: number
    type: 'income' | 'expense'
    category: string
    memo?: string
  }
}

declare global {
  interface Window {
    api: {
      transactions: {
        getAll: (year: number, month: number) => Promise<unknown[]>
        create: (tx: unknown) => Promise<unknown>
        update: (tx: unknown) => Promise<unknown>
        delete: (id: number) => Promise<unknown>
        summary: (year: number) => Promise<unknown[]>
      }
      claude: {
        categorize: (description: string, amount: number, apiKey: string) => Promise<{ category: string; type: 'income' | 'expense' }>
        ocr: (base64: string, mediaType: string, apiKey: string) => Promise<{ date: string; amount: number; description: string; memo: string }>
      }
    }
  }
}

export default function TransactionForm({ onSaved, onCancel, initial }: Props) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(initial?.date ?? today)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [amount, setAmount] = useState(initial?.amount?.toString() ?? '')
  const [type, setType] = useState<'income' | 'expense'>(initial?.type ?? 'expense')
  const [category, setCategory] = useState(initial?.category ?? '雑費')
  const [memo, setMemo] = useState(initial?.memo ?? '')
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [ocrLoading, setOcrLoading] = useState(false)
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleOCR = async (file: File) => {
    const apiKey = localStorage.getItem('claudeApiKey')
    if (!apiKey) { alert('設定でClaude APIキーを入力してください'); return }

    const mediaType = file.type as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(mediaType)) {
      alert('対応形式: JPEG / PNG / GIF / WebP')
      return
    }

    // プレビュー表示
    const previewUrl = URL.createObjectURL(file)
    setReceiptPreview(previewUrl)

    setOcrLoading(true)
    try {
      // base64 変換
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const result = reader.result as string
          resolve(result.split(',')[1])
        }
        reader.onerror = reject
        reader.readAsDataURL(file)
      })

      const result = await window.api.claude.ocr(base64, mediaType, apiKey)

      // フォームに自動入力
      if (result.date) setDate(result.date)
      if (result.amount) setAmount(String(result.amount))
      if (result.description) setDescription(result.description)
      if (result.memo) setMemo(result.memo)

      // 続けて自動分類
      if (result.description && result.amount) {
        setAiLoading(true)
        try {
          const cat = await window.api.claude.categorize(result.description, result.amount, apiKey)
          setCategory(cat.category)
          setType(cat.type)
        } finally {
          setAiLoading(false)
        }
      }
    } catch (e) {
      alert('OCRに失敗しました: ' + (e as Error).message)
    } finally {
      setOcrLoading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleOCR(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleOCR(file)
  }

  const handleAI = async () => {
    const apiKey = localStorage.getItem('claudeApiKey')
    if (!apiKey) { alert('設定でClaude APIキーを入力してください'); return }
    if (!description || !amount) { alert('摘要と金額を入力してください'); return }
    setAiLoading(true)
    try {
      const result = await window.api.claude.categorize(description, Number(amount), apiKey)
      setCategory(result.category)
      setType(result.type)
    } catch (e) {
      alert('AI分類に失敗しました: ' + (e as Error).message)
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!date || !description || !amount) return
    setLoading(true)
    try {
      const tx = { id: initial?.id, date, description, amount: Number(amount), type, category, memo }
      if (initial?.id) {
        await window.api.transactions.update(tx)
      } else {
        await window.api.transactions.create(tx)
      }
      onSaved()
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = { width: '100%', display: 'block' }
  const label = { display: 'block', marginBottom: 4, fontSize: 12, color: '#666', fontWeight: 600 }
  const field = { marginBottom: 14 }

  return (
    <form onSubmit={handleSubmit}>
      {/* レシートOCRエリア */}
      {!initial?.id && (
        <div style={{ marginBottom: 16 }}>
          <div
            onDrop={handleDrop}
            onDragOver={e => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '2px dashed #c0cfe0',
              borderRadius: 8,
              padding: receiptPreview ? 0 : '16px 12px',
              textAlign: 'center',
              cursor: 'pointer',
              background: ocrLoading ? '#f0f7ff' : '#fafcff',
              position: 'relative',
              overflow: 'hidden',
              minHeight: 80
            }}
          >
            {ocrLoading ? (
              <div style={{ padding: 20, color: '#4a90e2', fontSize: 13 }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>⟳</div>
                Claude がレシートを読み取り中...
              </div>
            ) : receiptPreview ? (
              <div style={{ position: 'relative' }}>
                <img src={receiptPreview} style={{ maxWidth: '100%', maxHeight: 160, objectFit: 'contain', display: 'block', margin: '0 auto' }} />
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'rgba(0,0,0,0.4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 12, opacity: 0
                }}
                  onMouseEnter={e => (e.currentTarget.style.opacity = '1')}
                  onMouseLeave={e => (e.currentTarget.style.opacity = '0')}
                >
                  クリックで変更
                </div>
              </div>
            ) : (
              <div style={{ color: '#999', fontSize: 13 }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>📷</div>
                レシート・領収証をドロップ<br />または クリックして選択
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>
      )}

      <div style={field}>
        <label style={label}>日付</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} required />
      </div>
      <div style={field}>
        <label style={label}>摘要</label>
        <input value={description} onChange={e => setDescription(e.target.value)} style={inputStyle} placeholder="例: アマゾン 消耗品購入" required />
      </div>
      <div style={field}>
        <label style={label}>金額（円）</label>
        <input type="number" value={amount} onChange={e => setAmount(e.target.value)} style={inputStyle} placeholder="例: 3980" required min={1} />
      </div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
        <div style={{ flex: 1 }}>
          <label style={label}>種別</label>
          <select value={type} onChange={e => setType(e.target.value as 'income' | 'expense')} style={{ width: '100%' }}>
            <option value="income">収入</option>
            <option value="expense">支出</option>
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={label}>カテゴリ</label>
          <select value={category} onChange={e => setCategory(e.target.value)} style={{ width: '100%' }}>
            <optgroup label="── 事業収支">
              {BUSINESS_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </optgroup>
            <optgroup label="── 会計対象外">
              {EXCLUDED_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </optgroup>
          </select>
        </div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <button type="button" onClick={handleAI} disabled={aiLoading || ocrLoading}
          style={{ background: '#8e44ad', color: '#fff', width: '100%', padding: 10 }}>
          {aiLoading ? '分類中...' : '✦ Claude で自動分類'}
        </button>
      </div>
      <div style={field}>
        <label style={label}>メモ（任意）</label>
        <input value={memo} onChange={e => setMemo(e.target.value)} style={inputStyle} placeholder="任意メモ" />
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button type="button" onClick={onCancel} style={{ background: '#eee', color: '#333' }}>キャンセル</button>
        <button type="submit" disabled={loading || ocrLoading} style={{ background: '#4a90e2', color: '#fff' }}>
          {loading ? '保存中...' : initial?.id ? '更新' : '保存'}
        </button>
      </div>
    </form>
  )
}
