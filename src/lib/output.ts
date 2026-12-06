// 出力パネル（OutputPanel.vue）に渡す、1つのタブ分のデータ。
// アドバイザリでも、将来の SBOM / VEX でも、同じパネルを使い回します。
export interface OutputTab {
  id: string
  label: string
  content: string // 表示・コピー・保存する本文
  ext: string // 保存時の拡張子（例: '.md'）
  mime: string // 保存時の MIME タイプ
  note?: string // fixed explanatory note shown above the output
  findings?: { id: string; level: 'mandatory' | 'recommended'; text: string }[] // structural self-check results (CSAF)
  warnings?: string[] // 足りない項目の名前（あれば警告として表示）
}

/** Save text as a file through the browser. Nothing is sent anywhere. */
export function downloadText(filename: string, content: string, mime: string): void {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: mime }))
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
