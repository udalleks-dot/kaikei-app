import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  transactions: {
    getAll: (year: number, month: number) =>
      ipcRenderer.invoke('transactions:getAll', year, month),
    create: (tx: unknown) => ipcRenderer.invoke('transactions:create', tx),
    update: (tx: unknown) => ipcRenderer.invoke('transactions:update', tx),
    delete: (id: number) => ipcRenderer.invoke('transactions:delete', id),
    summary: (year: number) => ipcRenderer.invoke('transactions:summary', year)
  },
  claude: {
    categorize: (description: string, amount: number, apiKey: string) =>
      ipcRenderer.invoke('claude:categorize', description, amount, apiKey),
    ocr: (base64: string, mediaType: string, apiKey: string) =>
      ipcRenderer.invoke('claude:ocr', base64, mediaType, apiKey)
  }
})
