import { I18N_JA } from './i18n-ja'
import { I18N_EN } from './i18n-en'

type Lang = 'ja' | 'en'

// Markdown レポートと警告の文言（言語別）
const TX = {
  ja: {
    wDates: '目標公開日が報告受領日より前になっています', wId: '管理番号 / CVE ID', wTitle: '脆弱性件名・タイトル', wRecv: '報告受領日',
    unset: '（未設定）', noTitle: '（タイトル未入力）', empty: '（未入力）', noDate: '日付未記録',
    h1: 'CVD プロセス管理進捗レポート', caseTitle: '案件タイトル', h2a: '1. 案件基本情報',
    item: '項目', content: '内容', rId: '管理番号 / CVE ID', rTitle: '脆弱性件名', rReporter: '報告者',
    rAssignee: '担当者 (PSIRT/Dev)', rRecv: '報告受領日', rTarget: '目標公開日 (エンバーゴ)', rProgress: '全体進捗率',
    stepsDone: (c: number, t: number) => `${c} / ${t} ステップ完了`, progress: '進捗状況',
    h2b: '2. タイムラインと完了実績', none: '_（完了したマイルストーンはまだありません）_', note: '補足',
    h2c: '3. 対応フェーズ別チェックリスト詳細', doneOn: '完了日', memo: 'メモ', h2d: '4. 全体備考・特記事項',
    footer: '* 本進捗レポートは Secriptorium CVDプロセス管理ツール（完全ブラウザ完結型）にて動的生成されました。',
  },
  en: {
    wDates: 'The target release date is before the report received date', wId: 'Advisory ID / CVE ID', wTitle: 'Vulnerability title', wRecv: 'Report received date',
    unset: '(not set)', noTitle: '(no title)', empty: '(not entered)', noDate: 'date not recorded',
    h1: 'CVD Process Progress Report', caseTitle: 'Case title', h2a: '1. Case Overview',
    item: 'Item', content: 'Details', rId: 'Advisory ID / CVE ID', rTitle: 'Vulnerability title', rReporter: 'Reporter',
    rAssignee: 'Assignee (PSIRT/Dev)', rRecv: 'Report received date', rTarget: 'Target release date (embargo)', rProgress: 'Overall progress',
    stepsDone: (c: number, t: number) => `${c} / ${t} steps completed`, progress: 'Progress',
    h2b: '2. Timeline and Completed Milestones', none: '_(No milestones completed yet)_', note: 'Note',
    h2c: '3. Checklist Details by Phase', doneOn: 'completed', memo: 'Memo', h2d: '4. General Notes',
    footer: '* This progress report was generated dynamically in the browser by the Secriptorium CVD process tool.',
  },
} as const

export interface CvdProcessItem {
  id: string
  title: string
  description: string
  completed: boolean
  completedDate: string
  notes: string
}

export interface CvdProcessPhase {
  id: string
  title: string
  description: string
  items: CvdProcessItem[]
}

export interface CvdProcessForm {
  cveId: string
  title: string
  reporter: string
  assignee: string
  receivedDate: string
  targetReleaseDate: string
  generalNotes: string
  phases: CvdProcessPhase[]
}

/** 初期フォーム状態の構築 */
export function defaultCvdProcessForm(lang: Lang = 'ja'): CvdProcessForm {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const today = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`

  const phasesDef = (lang === 'en' ? I18N_EN : I18N_JA).cvdProcessPhases || [
    {
      id: 'phase1',
      title: '1. 受領・初動対応 (Reception & Initial Response)',
      description: '報告の受付、受領確認の返信、および社内管理番号の採番と初期共有',
      items: [
        { id: 'intake_receipt', title: '受領確認応答の送信', description: '報告者に対して受領確認メールを送信（目標: 24〜48時間以内）' },
        { id: 'intake_log', title: '管理番号の採番とログ記録', description: '社内ID (CVD-YYYY-NNN等) の発行と対応チャネルのセットアップ' },
        { id: 'intake_scope', title: '対象製品・影響範囲の初期確認', description: '報告対象の製品・バージョン・サービスが自社管理下にあるか確認' }
      ]
    },
    {
      id: 'phase2',
      title: '2. 技術検証・修正作成 (Triage & Remediation)',
      description: '再現実験、CVSS評価、パッチ・回避策の開発と回帰テスト',
      items: [
        { id: 'triage_reproduce', title: '脆弱性の再現検証とCVSS評価', description: '報告内容に基づき実環境・検証環境で再現を確認し、CVSS基本値を仮算出' },
        { id: 'triage_severity', title: '深刻度確定と開発チームへの割り当て', description: '深刻度（緊急・重要・警告等）を決定し、修正担当開発チームを割り当て' },
        { id: 'patch_develop', title: '修正プログラム・回避策の作成', description: 'パッチコードの開発、またはパッチ適用不可時の回避策（Workaround）の策定' },
        { id: 'patch_test', title: '修正検証と回帰テストの実施', description: 'パッチにより脆弱性が解消されたこと、副作用が発生しないことを確認' }
      ]
    },
    {
      id: 'phase3',
      title: '3. 調整・アドバイザリ準備 (Coordination & Disclosure Prep)',
      description: '公表スケジュールの調整、CVE IDの手配、公表ドキュメントの作成',
      items: [
        { id: 'coord_embargo', title: '公表目標日（エンバーゴ）の調整・合意', description: '報告者・調整機関（IPA/JPCERT/CC等）と修正公表予定日を合意' },
        { id: 'coord_cve', title: 'CVE IDの確認・申請', description: 'CNA経由でCVE IDを取得、または既存CVEとの紐付けを確認' },
        { id: 'coord_advisory', title: 'アドバイザリ・VEXステートメントの作成', description: 'Secriptorium等を用いてMarkdownアドバイザリやCSAF VEXを作成' }
      ]
    },
    {
      id: 'phase4',
      title: '4. 修正公開・情報共有 (Release & Publication)',
      description: 'パッチの公式配信、アドバイザリ公開、謝辞の掲載とフォローアップ',
      items: [
        { id: 'release_patch', title: '修正版ソフトウェア・パッチの公式リリース', description: 'アップデートサーバーや配信ページに修正版を公開配信' },
        { id: 'release_advisory', title: '脆弱性アドバイザリの同時公開', description: '公式ポータルやsecurity.txt参照先へアドバイザリを公開' },
        { id: 'release_notify', title: '報告者への完了通知と謝辞の掲載', description: '報告者へ公開を連絡し、同意に基づき謝辞（Hall of Fame等）を掲載' }
      ]
    }
  ]

  const phases: CvdProcessPhase[] = phasesDef.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    items: p.items.map((it) => ({
      id: it.id,
      title: it.title,
      description: it.description,
      completed: false,
      completedDate: '',
      notes: ''
    }))
  }))

  return {
    cveId: '',
    title: '',
    reporter: '',
    assignee: '',
    receivedDate: today,
    targetReleaseDate: '',
    generalNotes: '',
    phases
  }
}

/** 進捗率の計算 */
export function calculateProgress(form: CvdProcessForm): { total: number; completed: number; percent: number } {
  let total = 0
  let completed = 0

  form.phases.forEach((phase) => {
    phase.items.forEach((item) => {
      total += 1
      if (item.completed) {
        completed += 1
      }
    })
  })

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0
  return { total, completed, percent }
}

/** 入力警告チェック */
export function cvdProcessWarnings(form: CvdProcessForm, lang: Lang = 'ja'): string[] {
  const w: string[] = []
  const X = TX[lang]
  if (!form.cveId.trim()) w.push(X.wId)
  if (!form.title.trim()) w.push(X.wTitle)
  if (!form.receivedDate.trim()) w.push(X.wRecv)
  if (form.receivedDate && form.targetReleaseDate && form.targetReleaseDate < form.receivedDate) w.push(X.wDates)
  return w
}

/** Markdown 進捗レポートの自動生成 */
export function generateCvdProcessMarkdown(form: CvdProcessForm, lang: Lang = 'ja'): string {
  const X = TX[lang]
  const cve = form.cveId.trim() || X.unset
  const title = form.title.trim() || X.noTitle
  const reporter = form.reporter.trim() || X.empty
  const assignee = form.assignee.trim() || X.empty
  const received = form.receivedDate.trim() || X.empty
  const targetDate = form.targetReleaseDate.trim() || X.unset

  const { total, completed, percent } = calculateProgress(form)

  const defs = (lang === 'en' ? I18N_EN : I18N_JA).cvdProcessPhases || []
  // Titles come from the dictionary of the chosen language, so a report is never half in another language.
  const localized = form.phases.map((phase) => {
    const pd = defs.find((d) => d.id === phase.id)
    return {
      ...phase,
      title: pd?.title ?? phase.title,
      description: pd?.description ?? phase.description,
      items: phase.items.map((it) => {
        const id = pd?.items.find((x) => x.id === it.id)
        return { ...it, title: id?.title ?? it.title, description: id?.description ?? it.description }
      }),
    }
  })

  const lines: string[] = [
    `# ${X.h1}: ${cve}`,
    '',
    `**${X.caseTitle}**: ${title}`,
    '',
    `## ${X.h2a}`,
    '',
    `| ${X.item} | ${X.content} |`,
    `| --- | --- |`,
    `| **${X.rId}** | \`${cve}\` |`,
    `| **${X.rTitle}** | ${title} |`,
    `| **${X.rReporter}** | ${reporter} |`,
    `| **${X.rAssignee}** | ${assignee} |`,
    `| **${X.rRecv}** | ${received} |`,
    `| **${X.rTarget}** | ${targetDate} |`,
    `| **${X.rProgress}** | **${percent}%** (${X.stepsDone(completed, total)}) |`,
    '',
    `## ${X.h2b}`,
    ''
  ]

  const completedItems: Array<{ phaseTitle: string; title: string; date: string; notes: string }> = []
  localized.forEach((phase) => {
    phase.items.forEach((item) => {
      if (item.completed) {
        completedItems.push({
          phaseTitle: phase.title,
          title: item.title,
          date: item.completedDate.trim() || X.noDate,
          notes: item.notes.trim()
        })
      }
    })
  })

  if (completedItems.length === 0) {
    lines.push(X.none, '')
  } else {
    completedItems.forEach((item) => {
      let lineStr = `- **[${item.date}]** ${item.title} _(${item.phaseTitle})_`
      if (item.notes) {
        lineStr += `\n  - ${X.note}: ${item.notes}`
      }
      lines.push(lineStr)
    })
    lines.push('')
  }

  lines.push(`## ${X.h2c}`, '')

  localized.forEach((phase) => {
    lines.push(`### ${phase.title}`)
    if (phase.description) {
      lines.push(`_${phase.description}_`, '')
    }

    phase.items.forEach((item) => {
      const checkMark = item.completed ? '[x]' : '[ ]'
      const dateStr = item.completed && item.completedDate.trim() ? ` (${X.doneOn}: ${item.completedDate.trim()})` : ''
      lines.push(`- ${checkMark} **${item.title}**${dateStr}`)
      lines.push(`  ${item.description}`)
      if (item.notes.trim()) {
        lines.push(`  - ${X.memo}: ${item.notes.trim()}`)
      }
    })
    lines.push('')
  })

  if (form.generalNotes.trim()) {
    lines.push(`## ${X.h2d}`, '')
    lines.push(form.generalNotes.trim(), '')
  }

  lines.push(
    '---',
    X.footer,
    ''
  )

  return lines.join('\n')
}

/** バックアップ用 JSON データの生成 */
export function generateCvdProcessJson(form: CvdProcessForm): string {
  const { total, completed, percent } = calculateProgress(form)
  const exportData = {
    generator: 'Secriptorium CVD Process Manager',
    format: 'secriptorium-cvd-process',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    progress: {
      totalItems: total,
      completedItems: completed,
      percentComplete: percent
    },
    metadata: {
      cveId: form.cveId,
      title: form.title,
      reporter: form.reporter,
      assignee: form.assignee,
      receivedDate: form.receivedDate,
      targetReleaseDate: form.targetReleaseDate,
      generalNotes: form.generalNotes
    },
    phases: form.phases
  }
  return JSON.stringify(exportData, null, 2)
}

const MAX_JSON = 500_000
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const str = (v: unknown, max = 2000): string => (typeof v === 'string' ? v.slice(0, max) : '')

export interface CvdProcessImport {
  form: CvdProcessForm | null
  /** Messages for the person: what could not be read or was ignored. */
  problems: string[]
}

const IMP = {
  ja: {
    tooBig: 'ファイルが大きすぎます。',
    notJson: 'JSON として読み取れませんでした。',
    notOurs: 'このツールが保存した作業用コピーではありません。',
    unknown: (n: number) => `このバージョンの項目一覧にないチェック項目を ${n} 件、読み飛ばしました。`,
    badDate: (n: number) => `日付の形式が正しくない値を ${n} 件、空にしました（YYYY-MM-DD のみ受け付けます）。`,
  },
  en: {
    tooBig: 'The file is too large.',
    notJson: 'The file could not be read as JSON.',
    notOurs: 'This is not a working copy saved by this tool.',
    unknown: (n: number) => `Skipped ${n} checklist item(s) that are not in this version's list.`,
    badDate: (n: number) => `Cleared ${n} date value(s) that were not in YYYY-MM-DD format.`,
  },
} as const

/**
 * Read a working copy saved with "JSON data" back into the form. Only known fields are taken over,
 * and only items whose ids exist in the current checklist; nothing is run or fetched.
 */
export function parseCvdProcessJson(text: string, lang: Lang = 'ja'): CvdProcessImport {
  const X = IMP[lang]
  if (text.length > MAX_JSON) return { form: null, problems: [X.tooBig] }
  let data: any
  try { data = JSON.parse(text) } catch { return { form: null, problems: [X.notJson] } }
  if (!data || typeof data !== 'object' || data.format !== 'secriptorium-cvd-process' || !Array.isArray(data.phases)) {
    return { form: null, problems: [X.notOurs] }
  }
  const form = defaultCvdProcessForm(lang)
  const m = data.metadata && typeof data.metadata === 'object' ? data.metadata : {}
  let badDate = 0
  const date = (v: unknown) => { if (v === '' || v === undefined || v === null) return ''; if (isDate(v)) return v; badDate++; return '' }
  form.cveId = str(m.cveId, 200)
  form.title = str(m.title, 500)
  form.reporter = str(m.reporter, 500)
  form.assignee = str(m.assignee, 500)
  form.receivedDate = date(m.receivedDate)
  form.targetReleaseDate = date(m.targetReleaseDate)
  form.generalNotes = str(m.generalNotes, 10000)
  let unknown = 0
  for (const sp of data.phases) {
    const phase = form.phases.find((p) => p.id === sp?.id)
    for (const si of Array.isArray(sp?.items) ? sp.items : []) {
      const item = phase?.items.find((i) => i.id === si?.id)
      if (!item) { unknown++; continue }
      item.completed = si.completed === true
      item.completedDate = item.completed ? date(si.completedDate) : ''
      item.notes = str(si.notes, 2000)
    }
  }
  const problems: string[] = []
  if (unknown) problems.push(X.unknown(unknown))
  if (badDate) problems.push(X.badDate(badDate))
  return { form, problems }
}
