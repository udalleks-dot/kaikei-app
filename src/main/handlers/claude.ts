import { IpcMain } from 'electron'
import Anthropic from '@anthropic-ai/sdk'

const CATEGORIES = [
  '売上', '雑収入',
  '仕入', '外注費', '給料賃金', '地代家賃', '水道光熱費',
  '通信費', '交通費', '接待交際費', '広告宣伝費', '消耗品費',
  '修繕費', '保険料', '租税公課', '雑費'
]

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

export function registerClaudeHandlers(ipcMain: IpcMain): void {
  ipcMain.handle('claude:ocr', async (
    _event,
    base64: string,
    mediaType: ImageMediaType,
    apiKey: string
  ) => {
    const client = new Anthropic({ apiKey })
    const today = new Date().toISOString().slice(0, 10)

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 400,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: base64 }
          },
          {
            type: 'text',
            text: `この領収証・レシートから情報を抽出し、必ずJSON形式のみで返してください。説明文は不要です。
{
  "date": "YYYY-MM-DD形式（不明なら${today}）",
  "amount": 税込合計金額の数値,
  "description": "店舗名と品目を簡潔に",
  "memo": "任意の補足（なければ空文字）"
}`
          }
        ]
      }]
    })

    const text = (response.content[0] as { type: string; text: string }).text.trim()
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw new Error('OCR結果のJSON解析に失敗しました')
    return JSON.parse(match[0]) as { date: string; amount: number; description: string; memo: string }
  })

  ipcMain.handle('claude:categorize', async (_event, description: string, amount: number, apiKey: string) => {
    const client = new Anthropic({ apiKey })

    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: `個人事業主の確定申告用に、以下の取引を分類してください。

摘要: ${description}
金額: ${amount}円

以下のカテゴリから最も適切なものを1つ選び、カテゴリ名だけを返してください:
${CATEGORIES.join(', ')}

また、収入か支出かも判定してください。
回答形式: カテゴリ名|income または カテゴリ名|expense`
        }
      ]
    })

    const text = (message.content[0] as { type: string; text: string }).text.trim()
    const [category, type] = text.split('|')
    return {
      category: CATEGORIES.includes(category) ? category : '雑費',
      type: type === 'income' ? 'income' : 'expense'
    }
  })
}
