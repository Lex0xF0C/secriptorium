import { I18N_JA } from './i18n-ja'
import { I18N_EN } from './i18n-en'

export interface EvidencePreset {
  label: string
  value: string
}

export interface EvidenceItem {
  id: string
  playbookId: '4.13' | '4.14' | 'sbd_general'
  playbookTitle: string
  title: string
  description: string
  explanation: string // ★ Playbook の背景・解説
  examples: string[]  // ★ 具体的な証跡の例
  presets: EvidencePreset[] // ★ ワンタップ入力プリセット
  craRef: string
  checked: boolean
  evidenceDetail: string
}

export interface SbdAttestationForm {
  productName: string
  productVersion: string
  asserterName: string
  asserterRole: string
  assessmentDate: string
  generalNotes: string
  items: EvidenceItem[]
}

type Lang = 'ja' | 'en'

// Markdown 証跡報告書と警告の文言（言語別）
const TX = {
  ja: {
    wProd: '対象製品名', wVer: '製品バージョン', wAsserter: '適合宣言者・組織名', wEvidence: '確認済みの最低限の証跡（1項目以上選択）',
    noProd: '（製品名未入力）', noVer: '（バージョン未入力）', noAsserter: '（宣言者未入力）', defRole: '担当者', noDate: '（日付未設定）',
    h1: 'セキュア・バイ・デザイン Minimum Evidence アテステーション宣言書',
    intro: '本ドキュメントは、ENISA Secure by Design and Default Playbook（Playbook 4.13, 4.14, 第5章）および EU サイバーレジリエンス法（CRA 附属書I）を参考に、製品のセキュリティ品質を示す最低限の証跡（Minimum Evidence）をまとめた宣言書です。法令への適合を保証・認証するものではありません。',
    h2a: '1. 対象製品および宣言者情報', item: '項目', content: '内容', rProd: '対象製品名', rVer: '対象バージョン', rAsserter: '宣言者', rDate: '評価・宣言実施日',
    rRate: '証跡充足率', ach: (c: number, t: number) => `${c} / ${t} 項目達成`,
    h2b: '2. 実証済み「最低限の証跡 (Minimum Evidence)」一覧', none: '_（確認済みの証跡項目はまだ選択されていません）_',
    th: '| 原則 / カテゴリ | 証跡チェック項目 | 関連 CRA 要件 | 具体的証跡・ログ参照箇所 |', defDetail: '内部リポジトリ / CIログにて確認済み',
    h3: '3. 未適用・レビュー中項目', allMet: '_（すべての推奨証跡項目を満たしています）_', h4: '4. 特記事項・補足コメント',
    footer: '* 本宣言書は Secriptorium（ブラウザ完結型 セキュア・バイ・デザイン支援ツール）にて動的生成されました。',
  },
  en: {
    wProd: 'Product name', wVer: 'Product version', wAsserter: 'Asserter / organization name', wEvidence: 'At least one verified minimum evidence item',
    noProd: '(product name not entered)', noVer: '(version not entered)', noAsserter: '(asserter not entered)', defRole: 'Owner', noDate: '(date not set)',
    h1: 'Secure by Design Minimum Evidence Attestation Statement',
    intro: 'This document summarizes the minimum evidence for a product\'s security quality, with reference to the ENISA Secure by Design and Default Playbook (Playbooks 4.13, 4.14, chapter 5) and the EU Cyber Resilience Act (CRA Annex I). It does not guarantee or certify compliance with any law.',
    h2a: '1. Product and Asserter', item: 'Item', content: 'Details', rProd: 'Product', rVer: 'Version', rAsserter: 'Asserter', rDate: 'Assessment date',
    rRate: 'Evidence coverage', ach: (c: number, t: number) => `${c} / ${t} items achieved`,
    h2b: '2. Verified Minimum Evidence', none: '_(No evidence items have been selected yet)_',
    th: '| Principle / category | Evidence item | Related CRA topic | Evidence / log reference |', defDetail: 'Confirmed in internal repository / CI logs',
    h3: '3. Not yet applied / under review', allMet: '_(All recommended evidence items are met)_', h4: '4. Notes and Comments',
    footer: '* This statement was generated dynamically by Secriptorium (a browser-only Secure by Design support tool).',
  },
} as const

/** 初期フォームの生成 */
export function defaultSbdAttestationForm(lang: Lang = 'ja'): SbdAttestationForm {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const today = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`

  const itemsDef = (lang === 'en' ? I18N_EN : I18N_JA).sbdAttestationItems || [
    {
      id: 'ev_vuln_board',
      playbookId: '4.13',
      playbookTitle: '4.13 脆弱性管理とパッチ管理',
      title: '脆弱性追跡ボード／登録簿の維持',
      description: '発見・報告された脆弱性の深刻度、担当者、目標日、ステータスを管理している',
      explanation: '単にパッチを当てるだけでなく、報告から修正までの責任者や期限が明確に追跡可能であることを監査人や顧客へ示すための要件です。',
      examples: [
        'GitHub Issues / GitHub Projects の脆弱性管理ボード',
        'Jira / Redmine のセキュリティチケット一覧',
        'Excel / Google スプレッドシートの脆弱性管理台帳'
      ],
      presets: [
        { label: 'GitHub Issueボード', value: 'docs/evidence/github-issue-board.md' },
        { label: 'Jira チケット一覧', value: 'docs/evidence/jira-vulnerability-tickets.pdf' },
        { label: '社内管理台帳', value: 'docs/evidence/vulnerability-management-log.xlsx' }
      ],
      craRef: 'CRA 附属書I 第II部 (2), (5)'
    },
    {
      id: 'ev_sla_defined',
      playbookId: '4.13',
      playbookTitle: '4.13 脆弱性管理とパッチ管理',
      title: 'パッチ修正 SLA の定義',
      description: '深刻度に応じたトリアージ時間および是正／リリース目標SLAを定めている',
      explanation: '脆弱性受領後、放置されずに規定時間内に対応が開始される約束（SLA）が存在することを証明します。',
      examples: [
        'CVDポリシー内またはPSIRT運用要領に明記された目標時間（例: 緊急24時間以内、高14日以内）',
        'SLA定義ドキュメント'
      ],
      presets: [
        { label: '標準SLA設定', value: 'docs/evidence/psirt-sla-definition.md' },
        { label: 'CVDポリシー連動', value: 'docs/evidence/cvd-policy-timeline.md' }
      ],
      craRef: 'CRA 附属書I 第II部 (2)'
    },
    {
      id: 'ev_scan_ci',
      playbookId: '4.13',
      playbookTitle: '4.13 脆弱性管理とパッチ管理',
      title: 'CI/CD での自動スキャン実行 (SAST / 依存関係)',
      description: 'ビルド・リリース時に静的解析および依存関係スキャンが自動実行されている',
      explanation: 'コード変更やリリースごとに、ツールが自動で既知の脆弱性や不具合をチェックしていることを示します。',
      examples: [
        'GitHub Actions (Trivy / Snyk / CodeQL / Dependency Review) の実行ログ',
        'GitLab CI / SonarQube のスキャンレポート'
      ],
      presets: [
        { label: 'GitHub Actions (Trivy)', value: '.github/workflows/trivy-scan.yml' },
        { label: 'Snyk CI スキャン', value: 'docs/evidence/snyk-container-scan.json' },
        { label: 'SonarQube ログ', value: 'docs/evidence/sonarqube-sast-report.pdf' }
      ],
      craRef: 'CRA 附属書I 第I部 (1.2.a), 第II部 (1)'
    },
    {
      id: 'ev_sbom_generation',
      playbookId: '4.14',
      playbookTitle: '4.14 サプライチェーンの管理策',
      title: 'リリースごとの機械可読 SBOM (CycloneDX) 保管',
      description: 'リリース成果物とともに機械可読形式の SBOM が生成・保管されている',
      explanation: '出荷した製品にどのOSS部品が含まれているか、後から検索・特定できる状態であることを示します。',
      examples: [
        'ビルド時に生成された CycloneDX 1.6 JSON ファイル',
        'GitHub Release アセット内の bom.json'
      ],
      presets: [
        { label: 'CycloneDX JSON 保管', value: 'build/reports/cyclonedx-bom.json' },
        { label: 'syft 自動生成', value: 'docs/evidence/syft-sbom-build.log' }
      ],
      craRef: 'CRA 附属書I 第II部 (1)'
    },
    {
      id: 'ev_peer_review',
      playbookId: '4.14',
      playbookTitle: '4.14 サプライチェーンの管理策',
      title: '重要コードのコードレビュー (CODEOWNERS / ピア承認)',
      description: 'セキュリティに影響するコード変更に対し、担当者の承認が必須化されている',
      explanation: '単独の開発者が勝手に悪意あるコードや不正な設定を本番に紛れ込ませられない仕組みを実証します。',
      examples: [
        'リポジトリ内の CODEOWNERS ファイル',
        'GitHub / GitLab の Pull Request レビュー・承認履歴'
      ],
      presets: [
        { label: 'CODEOWNERS 設定', value: '.github/CODEOWNERS' },
        { label: 'PR 承認ログ', value: 'docs/evidence/pr-approval-history.md' }
      ],
      craRef: 'CRA 附属书I 第I部 (1.2.f)'
    },
    {
      id: 'ev_artifact_signing',
      playbookId: '4.14',
      playbookTitle: '4.14 サプライチェーンの管理策',
      title: 'ビルド成果物・パッチへの暗号署名',
      description: '配布されるファームウェアやバイナリに暗号署名が付与され完全性が検証可能',
      explanation: 'ユーザーや機器がアップデートを適用する際、途中で改ざんされていないことを検証できる根拠です。',
      examples: [
        'Sigstore Cosign によるコンテナ / バイナリ署名',
        'PGP / GPG 署名ファイル (.asc)',
        'ファームウェア署名検証ログ'
      ],
      presets: [
        { label: 'Cosign 署名', value: 'docs/evidence/cosign-signature.bundle' },
        { label: 'GPG/PGP 署名', value: 'build/releases/firmware.bin.asc' }
      ],
      craRef: 'CRA 附属書I 第II部 (7)'
    },
    {
      id: 'ev_readonly_fs',
      playbookId: 'sbd_general',
      playbookTitle: 'セキュア・バイ・デフォルト基盤',
      title: 'ルートファイルシステムの読み取り専用化 (Read-only FS)',
      description: '不変なファイルシステム構成によりマルウェアの永続化・改ざんを防ぐ',
      explanation: '万が一攻撃者に侵入されても、システム領域のファイルを書き換えられない（マルウェアを居座らせない）堅牢化設計です。',
      examples: [
        'Linux パーティションテーブルの / (ro) マウント設定',
        'Docker / Container の read_only: true 設定'
      ],
      presets: [
        { label: 'Read-only マウント', value: 'config/system/fstab' },
        { label: 'Docker read_only', value: 'deploy/docker-compose.yml' }
      ],
      craRef: 'CRA 附属書I 第I部 (1.2.f), (1.2.j)'
    },
    {
      id: 'ev_no_default_credentials',
      playbookId: 'sbd_general',
      playbookTitle: 'セキュア・バイ・デフォルト基盤',
      title: 'ハードコードされたデフォルトパスワードの排除',
      description: '一意の初期パスワード強制または初回起動時の変更を義務付けている',
      explanation: '出荷時に「admin/admin」などの共通固定パスワードが存在せず、機器ごとに一意か、初回設定が強制される設計です。',
      examples: [
        '初回セットアップ画面のバリデーションコード',
        '個体ごとにシリアル紐付けされた初期パスワードシール'
      ],
      presets: [
        { label: '初回設定強制', value: 'src/auth/initial-setup-wizard.ts' },
        { label: '個体別一意キー', value: 'docs/evidence/device-provisioning-spec.md' }
      ],
      craRef: 'CRA 附属書I 第I部 (1.2.b), (1.2.d)'
    }
  ]

  return {
    productName: '',
    productVersion: '',
    asserterName: '',
    asserterRole: 'Product Security Lead',
    assessmentDate: today,
    generalNotes: '',
    items: itemsDef.map((it) => ({
      ...it,
      checked: false,
      evidenceDetail: ''
    }))
  }
}

/** 入力チェック */
export function sbdAttestationWarnings(form: SbdAttestationForm, lang: Lang = 'ja'): string[] {
  const X = TX[lang]
  const w: string[] = []
  if (!form.productName.trim()) w.push(X.wProd)
  if (!form.productVersion.trim()) w.push(X.wVer)
  if (!form.asserterName.trim()) w.push(X.wAsserter)
  if (!form.items.some((it) => it.checked)) w.push(X.wEvidence)
  return w
}

/** 人間用 Markdown 証跡報告書の生成 */
export function generateSbdAttestationMarkdown(form: SbdAttestationForm, lang: Lang = 'ja'): string {
  const X = TX[lang]
  const prod = form.productName.trim() || X.noProd
  const ver = form.productVersion.trim() || X.noVer
  const asserter = form.asserterName.trim() || X.noAsserter
  const role = form.asserterRole.trim() || X.defRole
  const date = form.assessmentDate.trim() || X.noDate

  const checkedItems = form.items.filter((it) => it.checked)
  const totalCount = form.items.length
  const checkedCount = checkedItems.length
  const percent = Math.round((checkedCount / totalCount) * 100)

  const lines: string[] = [
    `# ${X.h1}`,
    '',
    X.intro,
    '',
    `## ${X.h2a}`,
    '',
    `| ${X.item} | ${X.content} |`,
    `| --- | --- |`,
    `| **${X.rProd}** | ${prod} |`,
    `| **${X.rVer}** | ${ver} |`,
    `| **${X.rAsserter}** | ${asserter} (${role}) |`,
    `| **${X.rDate}** | ${date} |`,
    `| **${X.rRate}** | **${percent}%** (${X.ach(checkedCount, totalCount)}) |`,
    '',
    `## ${X.h2b}`,
    ''
  ]

  if (checkedItems.length === 0) {
    lines.push(X.none, '')
  } else {
    lines.push(X.th)
    lines.push('| --- | --- | --- | --- |')
    checkedItems.forEach((it) => {
      const detail = it.evidenceDetail.trim() || X.defDetail
      lines.push(`| ${it.playbookTitle} | **${it.title}**<br>_${it.description}_ | \`${it.craRef}\` | ${detail} |`)
    })
    lines.push('')
  }

  lines.push(`## ${X.h3}`)
  const uncheckedItems = form.items.filter((it) => !it.checked)
  if (uncheckedItems.length === 0) {
    lines.push(X.allMet, '')
  } else {
    uncheckedItems.forEach((it) => {
      lines.push(`- [ ] **${it.title}** (${it.playbookTitle}): ${it.description}`)
    })
    lines.push('')
  }

  if (form.generalNotes.trim()) {
    lines.push(`## ${X.h4}`, '')
    lines.push(form.generalNotes.trim(), '')
  }

  lines.push(
    '---',
    X.footer,
    ''
  )

  return lines.join('\n')
}

/** 機械処理可能 CycloneDX 1.6 CDXA (Declarations) JSON の生成 */
export function generateSbdAttestationCdxaJson(form: SbdAttestationForm): string {
  const prod = form.productName.trim() || 'unnamed-product'
  const ver = form.productVersion.trim() || '0.0.0'
  const date = form.assessmentDate.trim() ? `${form.assessmentDate.trim()}T00:00:00Z` : new Date().toISOString()
  const asserter = form.asserterName.trim() || 'Unknown Asserter'

  const checkedItems = form.items.filter((it) => it.checked)

  const cdxa = {
    bomFormat: 'CycloneDX',
    specVersion: '1.6',
    serialNumber: `urn:uuid:${crypto.randomUUID ? crypto.randomUUID() : '00000000-0000-4000-8000-000000000000'}`,
    version: 1,
    metadata: {
      timestamp: date,
      tools: {
        components: [
          {
            type: 'application',
            name: 'Secriptorium',
            description: 'Browser-based Secure by Design Attestation Generator'
          }
        ]
      },
      component: {
        'bom-ref': 'product-root',
        type: 'device',
        name: prod,
        version: ver
      }
    },
    declarations: {
      assessors: [
        {
          'bom-ref': 'assessor-1',
          thirdParty: false,
          organization: {
            name: asserter
          }
        }
      ],
      claims: checkedItems.map((it, idx) => ({
        'bom-ref': `claim-${idx + 1}`,
        target: 'product-root',
        predicate: it.title,
        mitigationStrategies: [it.description],
        reasoning: `Aligned with ENISA Playbook ${it.playbookId} and ${it.craRef}`
      })),
      evidence: checkedItems.map((it, idx) => ({
        'bom-ref': `evidence-${idx + 1}`,
        propertyName: it.title,
        description: it.evidenceDetail.trim() || 'Verified via internal CI/CD logs and repository evidence',
        claims: [`claim-${idx + 1}`]
      })),
      attestations: [
        {
          'bom-ref': 'attestation-root',
          summary: `Secure by Design Minimum Evidence Attestation for ${prod} ${ver}`,
          assessor: 'assessor-1',
          map: checkedItems.map((_, idx) => ({
            requirement: `ENISA-SBD-${idx + 1}`,
            claims: [`claim-${idx + 1}`],
            evidence: [`evidence-${idx + 1}`]
          }))
        }
      ]
    }
  }

  return JSON.stringify(cdxa, null, 2)
}
