export interface AdvisoryI18n {
  ui: Record<string, string>;
  sev: Record<string, string>;
  stat: Record<string, string>;
  eolfix: string;
  unk: string;
  lv: Record<string, string>;
  lint: string[];
  chk: string[];
  ph: string;
  imp: Record<string, string>;
  cvss: Record<string, [string, string, Record<string, [string, string]>]>;
  cvss4: Record<string, [string, string, Record<string, [string, string]>]>;
  presets: Record<string, [string, string][]>;
  cwes: string[];
  cweText: Record<string, [string, string]>;
  sbomUi: Record<string, string>;
  cvssUi: Record<string, string>;
  out: Record<string, string>;
  nav: Record<string, string>;
  vex: {
    statusAria: string
    justAria: string
    metadataLegend: string;
    importedToast: string;
    title: string;
    intro: string;
    cveLabel: string;
    cvePh: string;
    pubNameLabel: string;
    pubNamePh: string;
    pubNsLabel: string;
    pubNsPh: string;
    docIdLabel: string;
    docIdPh: string;
    pubDateLabel: string;
    summaryLabel: string;
    summaryPh: string;
    prodSectionTitle: string;
    modeForm: string;
    modePaste: string;
    btnCopyTsv: string;
    btnCopyHeader: string;
    btnAddProd: string;
    btnDelProd: string;
    btnImportAppend: string;
    btnImportReplace: string;
    btnExportPaste: string;
    pasteGuideTitle: string;
    pasteGuideIntro: string;
    pastePh: string;
    refsLabel: string;
    status: Record<string, string>;
    justification: Record<string, string>;
    actionCategory: Record<string, string>; 
  };
  securityTxtFields?: Record<string, string>;
  cvdFields?: Record<string, string>;
  cvdUi?: Record<string, string>;
  cvdPresets?: Array<{
    id: string;
    label: string;
    desc: string;
    values: {
      scope: string;
      reporting: string;
      safeHarbor: string;
      timeline: string;
      preferences: string;
      acknowledgments: string;
    };
  }>;
  gnaFields?: Record<string, string>;
  gnaUi?: Record<string, string>;

  // ▼ CRAガイド / CVDプロセス / セキュア・バイ・デザイン証跡 用の型定義
  craGuideUi?: Record<string, string>;
  cvdProcessFields?: Record<string, string>;
  cvdProcessUi?: Record<string, string>;
  cvdProcessPhases?: Array<{
    id: string;
    title: string;
    description: string;
    items: Array<{
      id: string;
      title: string;
      description: string;
    }>;
  }>;
  sbdAttestationUi?: Record<string, string>;
  sbdAttestationItems?: Array<{
    id: string;
    playbookId: '4.13' | '4.14' | 'sbd_general';
    playbookTitle: string;
    title: string;
    description: string;
    explanation: string;
    examples: string[];
    presets: Array<{
      label: string;
      value: string;
    }>;
    craRef: string;
  }>;
}

export const I18N_JA: AdvisoryI18n = {
  "ui": {
    "appTagline": "表計算ソフトで管理している脆弱性・ソフトウェア資産・バージョン情報を、機械可読な形式へ移行するための、ブラウザ完結のツールです。入力した内容は外部へ送信されません。",
    "h1": "脆弱性アドバイザリ作成ツール",
    "intro": "入力した内容はこのブラウザの中だけで処理され、外部には送信されません。右側のMarkdownをコピーして、自社サイトや社内ポータルに貼り付けられます。",
    "clear": "入力を消去",
    "stl": "状況",
    "st0": "通常（修正版を公開する）",
    "st1": "緊急（被害が拡大するおそれがある）",
    "st2": "攻撃の発生を確認済み",
    "st3": "サポート終了製品（修正版は出さない）",
    "tl": "タイトル|製品名・脆弱性名・「脆弱性」の語を含める",
    "tph": "例：〇〇製品における××××の脆弱性",
    "aidl": "管理番号|任意",
    "cvel": "CVE番号|カンマ区切り・任意",
    "publ": "公開日",
    "csafPubName": "発行者名（CSAF用：組織名・PSIRT名）",
    "csafPubNamePh": "例：株式会社サンプル PSIRT",
    "csafPubNs": "発行者のURL（CSAF用：https:// で始まる）",
    "csafPubNsPh": "https://example.co.jp",
    "updl": "最終更新日|更新したときのみ",
    "suml": "概要|冒頭に要点を簡潔に",
    "sumph": "どのバージョンに、どんな脆弱性があり、悪用されると何が起こるか。",
    "prodl": "影響を受ける製品|製品名とバージョン（例：1.5.4以前の全バージョン）",
    "pn": "製品名",
    "pv": "バージョン（例：1.0〜2.3.4）",
    "pdel": "削除",
    "addprod": "製品を追加",
    "vcl": "バージョンの確認方法|任意。利用者が自分のバージョンを確認できるように",
    "cwel": "脆弱性の種類（CWE）|候補から選ぶと、説明・脅威の例文が入ります。候補にないときは「候補にないCWE」、分からないときは「CWEを判断できない」を選びます",
    "cweo": "候補にないCWE（直接入力する）",
    "cweol": "候補にないCWEの直接入力|「CWE-番号 名称」の形で入力（名称は、分かる範囲で）",
    "cweoph": "例：CWE-1021 （名称は、分かる範囲で）",
    "cweph": "例：CWE-79 クロスサイト・スクリプティング",
    "cwenl": "CWEを判断できない場合の自由記述|脆弱性の種類を、分かる範囲で書く",
    "cwenph": "例：メモリの範囲外アクセスに起因する脆弱性",
    "descl": "脆弱性の説明|①どの機能の ②何が不十分で ③どんな条件で影響を受けるか。攻撃手順は書かない（下のサンプルを参考に）",
    "impl": "脆弱性がもたらす脅威|利用者にどんな被害が出うるか。攻撃手順は書かない",
    "cvssl": "CVSS 基本値（v3.0 / v3.1 / v4.0）",
    "cvsss": "項目を選んでスコアを計算する（各項目に説明があります）",
    "cvssclear": "選択をすべて解除",
    "scorel": "基本スコア",
    "scoreph": "（全8項目を選ぶと表示）",
    "sevl": "深刻度",
    "sev0": "（スコアから自動判定）",
    "vecl": "ベクター",
    "fixl": "対策方法|修正版の入手先・更新手順",
    "workl": "回避策|修正版を適用できない場合の緩和策",
    "refl": "関連情報|JVNなど。1行に1つ",
    "credl": "謝辞|任意",
    "histl": "更新履歴|2回目以降の更新内容。1行に1つ（例：2026-11-02 対策方法を追加しました）",
    "histph": "初回公開の行は、公開日から自動で入ります。",
    "contl": "連絡先|この情報への問い合わせ窓口",
    "chks": "公開前の確認（この欄は出力に含まれません）",
    "note": "深刻度は、CVSS基本値から自動で判定します（9.0以上＝緊急、7.0以上＝重要、4.0以上＝警告、0.1以上＝注意）。自社の基準がある場合は、プルダウンで上書きしてください。",
    "copy": "Markdownをコピー",
    "dl": ".mdで保存",
    "copied": "コピーしました",
    "copyfail": "コピーできませんでした。範囲選択して手動でコピーしてください",
    "saved": "保存しました",
    "clearq": "入力内容をすべて消去します。よろしいですか？",
    "autoOk": "説明と脅威の例文を入れました。〇〇・△△△△は自社の内容に置き換えてください",
    "autoSkip": "入力済みの欄は上書きしませんでした",
    "untitled": "（タイトル未入力）",
    "mid": "管理番号",
    "msev": "深刻度",
    "mpub": "公開日",
    "mupd": "最終更新日",
    "tItem": "項目",
    "tCont": "内容",
    "oOver": "概要",
    "oAff": "該当製品の確認方法",
    "oAffT": "影響を受ける製品は以下のとおりです。",
    "tProd": "製品名",
    "tVer": "該当バージョン",
    "oVerHow": "使用しているバージョン番号の確認方法は以下のとおりです。",
    "oDesc": "脆弱性の説明",
    "oImp": "脆弱性がもたらす脅威",
    "oFix": "対策方法",
    "oWork": "回避策",
    "oRel": "関連情報",
    "oCred": "謝辞",
    "oHist": "更新履歴",
    "oCont": "連絡先",
    "fSev": "{s}（CVSS {n}）",
    "fCvss": "- CVSS v3.1 基本値：{n}（{s}）",
    "fVec": "- ベクター：{v}",
    "fCweUnk": "- 脆弱性の種類：{t}",
    "pubd": "この脆弱性情報ページを公開しました。",
    "fLvl": "（{l}）",
    "fLint": "公開前に確認が必要な項目：あと{n}件",
    "lintOk": "必須項目はそろっています",
    "copyTsv": "Excel用空テンプレート（見出し行）をコピー",
    "copiedTsv": "製品テーブルの見出し行（TSV）をコピーしました。Excel等に貼り付けて編集できます。",
    "presetSuccess": "定型文を挿入しました",
    
    // security.txt用のUI文言
    "securityTxtTitle": "security.txt 作成ツール",
    "securityTxtSubtitle": "RFC 9116 に準拠した security.txt をブラウザ上で安全に作成・コピーできます。",
    "copySecurityTxt": "security.txt をコピー",
    "copiedSecurityTxt": "security.txt の内容をクリップボードにコピーしました。",
    "dlSecurityTxt": "security.txt をダウンロード",

    // GNA (BCP-06) モード用の UI 文言
    "modeGna": "GNA / BCP-06 支援",

    // 新規モード切り替え用タブ文言
    "modeCvdProcess": "CVDプロセス管理",
    "modeSbdAttestation": "SbD 最低限の証跡 (Minimum Evidence)",
    "modeCraGuide": "CRA適合ロードマップ"
  },
  "sev": {
    "critical": "緊急",
    "high": "重要",
    "medium": "警告",
    "low": "注意",
    "none": "なし"
  },
  "stat": {
    "urgent": "該当製品をご利用の場合、今後被害が拡大するおそれがあるため、至急、対策を適用してください。",
    "attack": "【重要】本脆弱性を利用した攻撃の発生が既に確認されています。至急、対策を適用してください。",
    "eol": "本製品はサポートが終了しているため、修正版の提供予定はありません。サポート中の製品へのアップグレード、または本製品の利用の中止をお願いします。"
  },
  "eolfix": "サポート中の最新版へアップグレードしてください。アップグレードが難しい場合は、本製品の利用を中止してください。",
  "unk": "CWEを判断できない",
  "lv": {
    "req": "必須",
    "rec": "推奨",
    "chk": "確認"
  },
  "lint": [
    "タイトルに「脆弱性」の語がある（製品名・脆弱性名も入れる）",
    "公開日",
    "概要",
    "影響を受ける製品とバージョン",
    "脆弱性の種類（CWE。判断できない場合は自由記述）",
    "脆弱性がもたらす脅威",
    "CVSS基本値",
    "対策方法（サポート終了なら自動で入る）",
    "連絡先",
    "回避策（なければ「ありません」と書く）",
    "関連情報（CVE番号、JVNなど）",
    "〇〇・××・XXX・example などの仮の文言が残っていない",
    "CVE番号の形式が正しい（例：CVE-2026-0001）"
  ],
  "chk": [
    "法務・広報・経営層など、社内の確認と承認を受けた",
    "攻撃手順や再現手順など、攻撃を助ける詳細を書いていない",
    "サポート窓口や代理店に、公開前に説明した",
    "報告者に、謝辞の掲載（または掲載しないこと）を確認した",
    "IPAやJPCERT/CC経由の報告なら、公表日を調整機関と合わせた",
    "専用の「脆弱性対策情報」ページに掲載し、トップページからたどれる",
    "リンクの名称をタイトルと同じにし、リンク元にも更新日を書いた",
    "CVE番号が必要なら、CNA（日本ではJPCERT/CC）に申請した"
  ],
  "ph": "[〇×□△▽]{2,}|XXX|example\\.",
  "imp": {
    "rce": "悪意のある第三者により、本製品が動作しているコンピュータ上で任意のコードを実行される可能性があります。これにより、データの窃取・改ざん・削除や、不正プログラムのインストールなどの被害を受けるおそれがあります。",
    "auth": "認証を回避され、権限のない第三者に、本製品の機能や情報へアクセスされる可能性があります。",
    "authz": "権限のない利用者に、本来許可されていない操作を実行される、または情報を閲覧される可能性があります。",
    "xss": "利用者のウェブブラウザ上で、任意のスクリプトを実行される可能性があります。ログイン状態の乗っ取りや、偽の入力欄による情報の窃取などの被害を受けるおそれがあります。",
    "info": "本来閲覧できないはずの情報を、第三者に閲覧される可能性があります。",
    "dos": "サービスを停止させられる、または応答が著しく遅くなる可能性があります。",
    "csrf": "ログイン中の利用者が、意図しない操作（設定の変更など）を実行させられる可能性があります。",
    "sqli": "データベース内の情報を、第三者に閲覧・改ざん・削除される可能性があります。",
    "file": "本来アクセスできないはずのファイルを、第三者に読み取られる、または書き換えられる可能性があります。",
    "mem": "製品が異常終了する、または、悪意のある第三者により任意のコードを実行される可能性があります。",
    "ssrf": "本製品を経由して、外部から直接アクセスできない内部のシステムや情報に、第三者にアクセスされる可能性があります。",
    "gen": "想定外の入力により、製品が意図しない動作をし、情報の漏えい・改ざんやサービス停止などの被害を受ける可能性があります。",
    "priv": "一般ユーザーの権限で、管理者権限の操作を実行される可能性があります。"
  },
  "cvss": {
    "AV": ["攻撃元区分（AV）", "攻撃者がどこから脆弱性を悪用できるか。", { "N": ["ネットワーク", "インターネットなど、離れたネットワークから攻撃できる。"], "A": ["隣接", "同一セグメントや無線LANなど、近いネットワーク内からのみ攻撃できる。"], "L": ["ローカル", "機器に直接ログインするか、ファイルを開かせるなどの方法で攻撃する。"], "P": ["物理", "機器に物理的に接触して攻撃する必要がある。"] }],
    "AC": ["攻撃条件の複雑さ（AC）", "攻撃の成否が、攻撃者に制御できない条件にどれだけ左右されるか。", { "L": ["低", "特別な条件なしに、何度でも攻撃が成功する。"], "H": ["高", "特定の設定やタイミングなど、攻撃者が制御できない条件がそろう必要がある。"] }],
    "PR": ["必要な特権レベル（PR）", "攻撃の前に、攻撃者が持っている必要のある権限。", { "N": ["不要", "認証なしで攻撃できる。"], "L": ["低", "一般ユーザー程度の権限が必要。"], "H": ["高", "管理者など、強い権限が必要。"] }],
    "UI": ["ユーザー関与レベル（UI）", "攻撃の成立に、攻撃者以外の利用者の操作が必要か。", { "N": ["不要", "利用者の操作なしで攻撃できる。"], "R": ["要", "リンクのクリックやファイルを開くなど、利用者の操作が必要。"] }],
    "S": ["スコープ（S）", "脆弱なコンポーネントを越えて、別の権限管理の範囲にまで影響が及ぶか。", { "U": ["変更なし", "影響は、脆弱なコンポーネント自身の権限範囲にとどまる。"], "C": ["変更あり", "別のコンポーネントにも影響が及ぶ（例：仮想マシンから外側のホストOSへ）。"] }],
    "C": ["機密性への影響（C）", "情報が漏えいする度合い。", { "H": ["高", "すべての情報、または重大な情報が漏えいする。"], "L": ["低", "一部の情報が漏えいするが、攻撃者が選べる範囲は限られる。"], "N": ["なし", "情報は漏えいしない。"] }],
    "I": ["完全性への影響（I）", "情報が改ざんされる度合い。", { "H": ["高", "すべての情報、または重大な情報を改ざんできる。"], "L": ["低", "一部を改ざんできるが、攻撃者が制御できる範囲は限られる。"], "N": ["なし", "改ざんはできない。"] }],
    "A": ["可用性への影響（A）", "サービスや機能が使えなくなる度合い。", { "H": ["高", "完全に停止させられる、または機能を継続的に失わせられる。"], "L": ["低", "性能低下や一部機能の中断は起こるが、完全には停止しない。"], "N": ["なし", "可用性への影響はない。"] }]
  },
  "cvss4": {
    "AV": ["攻撃元区分（AV）", "脆弱なシステムを悪用できる経路。", { "N": ["ネットワーク", "インターネットを含め、1つ以上のネットワークを越えて、遠隔から悪用できる。"], "A": ["隣接", "同じネットワークセグメント、Bluetooth、保護された VPN など、論理的に隣接した範囲に限られる。"], "L": ["ローカル", "ネットワークを介さない。攻撃者が機器上で操作するか、ファイルを開かせるなど利用者の操作に頼る。"], "P": ["物理", "攻撃者が機器に物理的に触れるか、操作する必要がある。"] }],
    "AC": ["攻撃条件の複雑さ（AC）", "攻撃者が回避・突破しなければならない、対象に備わった防御策。", { "L": ["低", "突破すべき防御策がなく、好きなだけ攻撃を繰り返せる。"], "H": ["高", "攻撃緩和策など、対象に組み込まれた防御策を回避または無効化する必要がある。"] }],
    "AT": ["攻撃要件（AT）", "成功が、脆弱なシステムの配備や実行の特定の条件に左右されるか。", { "N": ["なし", "攻撃は、特定の配備・実行条件に左右されない。"], "P": ["あり", "競合状態や、攻撃者が通信経路上にいることなど、特定の条件がそろわないと成功しない。"] }],
    "PR": ["必要な特権レベル（PR）", "攻撃の前に攻撃者が必要とする特権。", { "N": ["不要", "認証も特権も必要ない。"], "L": ["低", "一般的なアカウントなど、基本的な利用者の権限。"], "H": ["高", "管理者権限など、強い制御権。"] }],
    "UI": ["ユーザー関与レベル（UI）", "攻撃者以外の人が攻撃に関わる必要があるか。", { "N": ["不要", "利用者の操作なしで攻撃できる。"], "P": ["受動的", "ページを見る、届いたメッセージを開くなど、特別ではない限られた操作が必要。"], "A": ["能動的", "ファイルの取り込み、保護機能の無効化、コマンド入力など、特定の意図的な操作が必要。"] }],
    "VC": ["脆弱なシステムの機密性（VC）", "脆弱なシステム内の情報の機密性への影響。", { "H": ["高", "機密性を完全に失う。すべての情報が漏れるか、漏れる情報が重大。"], "L": ["低", "一部の情報が漏れるが、攻撃者は漏れる内容を制御できない。"], "N": ["なし", "機密性は失われない。"] }],
    "VI": ["脆弱なシステムの完全性（VI）", "脆弱なシステム内のデータの完全性と信頼性への影響。", { "H": ["高", "完全性を完全に失う。または、重大な結果を伴う改ざんができる。"], "L": ["低", "一部のデータは改ざんできるが、影響を制御できないか、範囲が限られる。"], "N": ["なし", "完全性は失われない。"] }],
    "VA": ["脆弱なシステムの可用性（VA）", "脆弱なシステムの可用性への影響。", { "H": ["高", "可用性を完全に失う。資源が持続的または恒久的に使えなくなる。"], "L": ["低", "性能の低下や、断続的な中断が起きる。"], "N": ["なし", "可用性への影響はない。"] }],
    "SC": ["後続システムの機密性（SC）", "脆弱なシステムの外にあるシステムの機密性への影響。", { "H": ["高", "後続システムの機密性を完全に失う。"], "L": ["低", "後続システムの機密性が一部失われる。"], "N": ["なし", "脆弱なシステムの外で、機密性は失われない。"] }],
    "SI": ["後続システムの完全性（SI）", "脆弱なシステムの外にあるシステムの完全性への影響。", { "H": ["高", "後続システムの完全性を完全に失う。"], "L": ["低", "後続システムの完全性が一部失われる。"], "N": ["なし", "脆弱なシステムの外で、完全性は失われない。"] }],
    "SA": ["後続システムの可用性（SA）", "脆弱なシステムの外にあるシステムの可用性への影響。", { "H": ["高", "後続システムの可用性を完全に失う。"], "L": ["低", "後続システムで、性能の低下や中断が起きる。"], "N": ["なし", "脆弱なシステムの外で、可用性への影響はない。"] }],
  },
  "presets": {
    "summary": [["概要の雛形", "〇〇製品のバージョン△△以前に、××××の脆弱性が存在することが判明しました。この脆弱性を悪用された場合、悪意のある第三者により、□□□□される危険性があります。影響を受けるバージョンを以下に示しますので、対策を適用してください。"]],
    "versioncheck": [["メニューから確認", "1. 〇〇製品を起動し、「ヘルプ」メニューから「バージョン情報」を選択します。\n2. 表示されたウィンドウで、バージョン番号を確認してください。"], ["コマンドで確認", "次のコマンドを実行し、表示されるバージョンを確認してください。\n〇〇 --version"]],
    "desc": [["例：入力値の検証不備", "〇〇製品のファイルアップロード機能において、ファイル名の検証が不十分なため、本来保存できないはずの場所にファイルが保存される脆弱性が存在します。"], ["例：認証処理の不備", "〇〇製品の管理画面のログイン処理に、認証の確認が不十分な箇所があるため、ログインしなくても管理機能の一部を利用できてしまう脆弱性が存在します。"], ["例：特定の設定のみ影響", "〇〇製品の△△△△機能に、入力値の処理の不備による××××の脆弱性が存在します。この問題は、△△△△機能を有効にしている場合にのみ影響します。\n※その他の設定および条件\n△△△△機能が無効（初期設定）の場合は、この脆弱性の影響を受けません。"], ["条件の補足", "※その他の設定および条件\n▽▽▽▽の機能が無効の場合は、この脆弱性の影響を受けません。"]],
    "impact": [["任意のコード実行", "rce"], ["認証の回避", "auth"], ["スクリプト実行(XSS)", "xss"], ["情報の漏えい", "info"], ["サービス停止", "dos"], ["権限の昇格", "priv"]],
    "fix": [["最新版へ更新", "〇〇製品をバージョン△△以降に更新してください。\n入手先：https://example.com/download\n更新手順：https://example.com/update-guide"], ["修正プログラム", "修正プログラムをダウンロードして適用してください。\n・修正プログラム：〇〇 patch（Windows版） 公開日：20XX-XX-XX"]],
    "work": [["アクセス元の制限", "〇〇製品の管理用ポート宛ての通信を、信頼できるIPアドレスのみに限定してください（ルータやファイアウォールのフィルタリング設定）。攻撃元の範囲を限定できます。"], ["機能の無効化", "▽▽▽▽の機能を無効にしてください。設定手順：https://example.com/disable-guide"], ["回避策なし", "現時点で有効な回避策はありません。対策方法の適用をお願いします。"]],
    "credit": [["報告者への謝辞", "本脆弱性をご報告いただいた〇〇様に感謝いたします。"]],
    "contact": [["窓口の雛形", "脆弱性連絡窓口\n電話：03-XXXX-XXXX（平日 10:00〜17:00）\nメール：security@example.co.jp"]]
  },
  "cwes": [
    "CWE-20 不適切な入力確認",
    "CWE-22 パス・トラバーサル",
    "CWE-78 OSコマンド・インジェクション",
    "CWE-79 クロスサイト・スクリプティング",
    "CWE-89 SQLインジェクション",
    "CWE-94 コード・インジェクション",
    "CWE-119 バッファエラー（メモリ範囲外の操作）",
    "CWE-200 情報漏えい",
    "CWE-287 不適切な認証",
    "CWE-306 重要な機能に対する認証の欠如",
    "CWE-352 クロスサイト・リクエスト・フォージェリ（CSRF）",
    "CWE-400 リソースの枯渇",
    "CWE-434 危険な種類のファイルの無制限アップロード",
    "CWE-502 信頼できないデータのデシリアライゼーション",
    "CWE-611 XML外部エンティティ参照（XXE）",
    "CWE-798 ハードコードされた認証情報",
    "CWE-862 認可の欠落",
    "CWE-918 サーバサイド・リクエスト・フォージェリ（SSRF）"
  ],
  "cweText": {
    "CWE-20": ["〇〇製品の△△△△機能において、入力値の検証が不十分なため、想定外の入力を受け付けてしまう脆弱性が存在します。", "gen"],
    "CWE-22": ["〇〇製品の△△△△機能において、ファイル名やパスの検証が不十分なため、本来アクセスできないはずのファイルやディレクトリにアクセスされる脆弱性が存在します。", "file"],
    "CWE-78": ["〇〇製品の△△△△機能において、入力値の処理が不十分なため、OSのコマンドとして意図しない命令が実行される脆弱性が存在します。", "rce"],
    "CWE-79": ["〇〇製品の△△△△機能において、画面への出力時の処理が不十分なため、利用者のウェブブラウザ上で意図しないスクリプトが実行される脆弱性が存在します。", "xss"],
    "CWE-89": ["〇〇製品の△△△△機能において、データベースへの問い合わせの組み立てが不十分なため、意図しない問い合わせが実行される脆弱性が存在します。", "sqli"],
    "CWE-94": ["〇〇製品の△△△△機能において、入力値がプログラムのコードとして扱われてしまうため、意図しないコードが実行される脆弱性が存在します。", "rce"],
    "CWE-119": ["〇〇製品の△△△△機能において、メモリ上の確保された範囲を超えて読み書きが行われる脆弱性が存在します。", "mem"],
    "CWE-200": ["〇〇製品の△△△△機能において、本来公開されないはずの情報が、第三者から取得できてしまう脆弱性が存在します。", "info"],
    "CWE-287": ["〇〇製品の△△△△機能において、認証の確認が不十分なため、正規の認証を経ずに製品の機能を利用できてしまう脆弱性が存在します。", "auth"],
    "CWE-306": ["〇〇製品の△△△△機能に対する認証が行われていないため、ログインしなくても機能を利用できてしまう脆弱性が存在します。", "auth"],
    "CWE-352": ["〇〇製品の△△△△機能において、リクエストが利用者本人の意図したものかを確認していないため、ログイン中の利用者に意図しない操作をさせられてしまう脆弱性が存在します。", "csrf"],
    "CWE-400": ["〇〇製品の△△△△機能において、リソースの使用量に十分な制限がないため、大量の処理要求によってリソースが枯渇する脆弱性が存在します。", "dos"],
    "CWE-434": ["〇〇製品の△△△△機能において、アップロードされるファイルの種類の確認が不十分なため、危険なファイルを保存できてしまう脆弱性が存在します。", "rce"],
    "CWE-502": ["〇〇製品の△△△△機能において、信頼できないデータの復元処理が不十分なため、意図しない処理が実行される脆弱性が存在します。", "rce"],
    "CWE-611": ["〇〇製品の△△△△機能において、XMLの外部実体の参照を制限していないため、サーバ上のファイルなどを読み取られる脆弱性が存在します。", "info"],
    "CWE-798": ["〇〇製品に認証情報が固定で埋め込まれているため、第三者がその情報を使って製品にアクセスできてしまう脆弱性が存在します。", "auth"],
    "CWE-862": ["〇〇製品の△△△△機能において、操作の権限の確認が不十分なため、権限のない利用者が本来許可されていない操作や情報へアクセスできてしまう脆弱性が存在します。", "authz"],
    "CWE-918": ["〇〇製品の△△△△機能において、外部から指定された宛先へサーバがリクエストを送信してしまうため、外部から到達できない内部の資源へアクセスされる脆弱性が存在します。", "ssrf"]
  },
  "vex": {
    "importedToast": "{n} 件の製品ステータスをインポートしました",
    "statusAria": "製品ステータス",
    "justAria": "根拠区分",
    "metadataLegend": "VEX 文書メタデータ",
    "title": "製品ポートフォリオ VEX 作成",
    "intro": "特定CVEに対する自社製品群の影響調査ステータスを CSAF 2.1 VEX 形式で一括出力します。",
    "cveLabel": "対象 CVE 番号（必須）",
    "cvePh": "例：CVE-2026-1234",
    "pubNameLabel": "発行者名（組織名・PSIRT名）",
    "pubNamePh": "例：株式会社サンプル PSIRT",
    "pubNsLabel": "発行者URL（Namespace）",
    "pubNsPh": "https://example.co.jp",
    "docIdLabel": "文書管理番号",
    "docIdPh": "VEX-2026-001",
    "pubDateLabel": "公開日",
    "summaryLabel": "調査の全体概要",
    "summaryPh": "本脆弱性に対する自社製品群の影響調査結果です。",
    "prodSectionTitle": "製品別ステータス設定",
    "modeForm": "フォーム入力 (1件ずつ)",
    "modePaste": "Excelコピペ (TSV一括)",
    "btnCopyTsv": "現在の表をExcel用にコピー",
    "btnCopyHeader": "Excel用空テンプレート（見出し行）をコピー",
    "btnAddProd": "+ 製品を追加",
    "btnDelProd": "この製品を削除",
    "btnImportAppend": "+ 一括追加（表の末尾に追加）",
    "btnImportReplace": "既存の表を上書き",
    "btnExportPaste": "現在の表をここに出力",
    "pasteGuideTitle": "Excelコピペのフォーマットルールと指定文言",
    "pasteGuideIntro": "Excelのセルをコピーして貼り付ける場合、以下の5列（タブ区切り）の順で並べてください。",
    "pastePh": "製品名\tバージョン\tステータス\t影響なし理由\t補足メモ\nGateway Appliance\tv2.4以前\t影響なし\t該当コード未搭載\t機能オフのため影響なし\nSensor Node\tv1.0.0\t影響あり\t\t次回FWで修正予定",
    "refsLabel": "参照リンク (URL)",
    "status": {
      "known_not_affected": "影響なし",
      "known_affected": "影響あり",
      "fixed": "修正済み",
      "under_investigation": "調査中"
    },
    "justification": {
      "vulnerable_code_not_present": "該当コード未搭載",
      "vulnerable_code_not_in_execute_path": "実行パスが存在しない",
      "vulnerable_code_cannot_be_controlled_by_adversary": "攻撃者から制御不能",
      "inline_mitigations_already_exist": "緩和策適用済み"
    },
    "actionCategory": {
      "workaround": "回避策 (workaround)",
      "mitigation": "軽減策 (mitigation)",
      "none_available": "対応予定・修正未提供 (none_available)",
      "vendor_fix": "ベンダー修正 (vendor_fix)",
      "impact": "影響・脅威の説明 (impact)"
    }
  },
  "securityTxtFields": {
    "contact": "連絡先 (Contact)|セキュリティ上の問題報告用メールアドレスやURL（例: mailto:security@example.com）",
    "expires": "有効期限 (Expires)|ポリシーの有効期限となる日時（ISO 8601形式、例: 2027-12-31T23:59:00.000Z）",
    "encryption": "暗号化キー (Encryption)|セキュリティ報告を暗号化するためのPGP公開鍵のURL等",
    "acknowledgments": "謝辞 (Acknowledgments)|セキュリティ研究者への謝辞やクレジットページのURL",
    "preferredLanguages": "推奨言語 (Preferred-Languages)|対応可能な言語コード（例: ja, en）",
    "canonical": "正規URL (Canonical)|security.txtファイルの正式な公開URL",
    "policy": "セキュリティポリシー (Policy)|脆弱性開示ポリシーや報奨金プログラムのURL",
    "hiring": "採用情報 (Hiring)|セキュリティ関連の採用情報ページのURL"
  },
  "cvdFields": {
    "orgName": "組織名・企業名|ポリシーを発行する組織の名称",
    "contactEmail": "報告用メールアドレス|セキュリティ上の脆弱性を受け付けるメールアドレス（例: security@example.com）",
    "scope": "適用範囲 (Scope)|本ポリシーの対象となる製品、サービス、およびドメイン",
    "reporting": "脆弱性の報告方法 (Reporting)|報告時に含めてほしい情報や暗号化（PGP）の詳細",
    "safeHarbor": "セーフハーバー (Safe Harbor)|善意で行われたセキュリティ調査に対する法的免責の明示",
    "timeline": "対応のタイムフレーム (Timeline)|初動の受領確認（例: 24〜48時間以内）や初期評価の目安",
    "preferences": "開示の調整とエンバーゴ (Preferences)|修正プログラム公開までの調整ルールや非公開期間",
    "acknowledgments": "謝辞 (Acknowledgments)|発見者への謝辞掲載方針やクレジット表記に関する条件"
  },
  "cvdUi": {
    "cvdTitle": "CVDポリシー作成ツール",
    "cvdSubtitle": "ENISAのガイドラインおよびCRA要件に準拠した「協調的な脆弱性開示ポリシー」をブラウザ上で作成・コピーできます。",
    "copyCvd": "CVDポリシーをコピー",
    "copiedCvd": "CVDポリシーの内容をクリップボードにコピーしました。",
    "dlCvd": "CVDポリシーをダウンロード (.md)",
    "presetTitle": "クイックセットアップ（組織の体制に合わせて選択すると文面が自動補完されます）"
  },
  "cvdPresets": [
    {
      "id": "standard",
      "label": "標準（中小・一般組織）",
      "desc": "一般的な製品・サービスを提供する組織向けの実用的な標準設定です。",
      "values": {
        "scope": "当社が提供するWEBサービス、モバイルアプリケーション、および公開製品。※サードパーティ製サービスや外部ホスティングインフラは対象外です。",
        "reporting": "発見した脆弱性の詳細は、上記メールアドレス宛にお送りください。再現手順、影響を受けるバージョン、および概念実証（PoC）を含めていただくようお願いいたします。機密情報を含む場合は、PGP鍵による暗号化を推奨します。",
        "safeHarbor": "本ポリシーおよび関連法令を遵守し、善意に基づいて行われたセキュリティ調査・報告に対しては、当社は民事および刑事上の法的措置を講じません。",
        "timeline": "・受領確認: 2営業日以内\n・初期評価および優先度判定: 10営業日以内\n・修正完了の目安: 90日以内（脆弱性の深刻度による）",
        "preferences": "修正プログラムが適用可能になるまで、脆弱性の詳細を第三者へ非公開とする相互協定（エンバーゴ）へのご協力をお願いいたします。公表時期については報告者と協議の上決定します。",
        "acknowledgments": "ご報告いただいた脆弱性の修正完了後、報告者の同意が得られた場合に限り、当社の謝辞ページ（Hall of Fame）にお名前またはハンドルネームを掲載いたします。"
      }
    },
    {
      "id": "enterprise",
      "label": "エンタープライズ（大手・PSIRT）",
      "desc": "専任のPSIRTや厳正な法務プロセスを持つ組織向けの厳格な設定です。",
      "values": {
        "scope": "当社およびグループ会社が所有・管理するすべての製品、ファームウェア、クラウドサービス、およびドメイン。",
        "reporting": "指定の受付窓口またはPGP暗号化メールにてご報告ください。報告には影響評価、概念実証コード（PoC）、ログ等の根拠データを含めてください。",
        "safeHarbor": "指定のガイドラインおよびスコープ範囲内で行われた良識ある調査活動に対し、当社は法的措置を追及せず、安全な調査環境（Safe Harbor）を保証します。",
        "timeline": "・受領確認: 24〜48時間以内\n・初期評価通知: 5営業日以内\n・定例状況報告: 14日ごと",
        "preferences": "原則として報告から90日間の非公開期間（エンバーゴ）を設けます。アドバイザリの共同公表日に向けて調整を行います。",
        "acknowledgments": "自社セキュリティアドバイザリおよび公式クレジットページに、発見者の貢献を明記いたします。"
      }
    },
    {
      "id": "oss",
      "label": "OSS / 個人・小規模開発",
      "desc": "リソースが限られたオープンソースプロジェクトや少人数チーム向けです。",
      "values": {
        "scope": "本リポジトリで管理されているソースコードおよび公式配布バイナリ。",
        "reporting": "Issueでの公開報告を避け、上記メールアドレスまたはセキュリティ連絡窓口宛にダイレクトにご連絡ください。",
        "safeHarbor": "プロジェクトの安全性を向上させる目的で行われた善意の調査・報告に対して、法的措置をとることはありません。",
        "timeline": "・受領確認: 5営業日以内（ベストエフォート）\n・修正対応: メンテナのリソースおよび脆弱性の深刻度に応じて順次対応",
        "preferences": "修正版のリリース準備が整うまで、公開での議論やSNS等での事前公表はお控えいただくようご協力をお願いします。",
        "acknowledgments": "リリースノートおよびリポジトリの CONTRIBUTORS ファイル等に感謝の意を込めてお名前を掲載させていただきます。"
      }
    }
  ],
  "gnaFields": {
    "gnaId": "GNA識別子 (GNA ID)|割り当てられた一意のGNA識別子（例: GNA-001）",
    "organization": "組織名 (Organization)|GNAを運営する組織またはベンダーの名称",
    "disclosureModel": "開示モデル (Disclosure Model)|協調的開示 (CVD) または即時完全開示の選択",
    "securityContact": "セキュリティ連絡先 (Security Contact)|GNAとしての受信用セキュリティ連絡先"
  },
  "gnaUi": {
    "gnaTitle": "GNA (GCVE Numbering Authority) 支援ツール",
    "gnaSubtitle": "BCP-06 準拠の Conformance JSON やメタデータをブラウザ内でサポートします。",
    "copyGnaJson": "Conformance JSON をコピー",
    "copiedGnaJson": "Conformance JSON をクリップボードにコピーしました。",
    "dlGnaJson": "Conformance JSON をダウンロード",
    "gnaConstraintNotice": "完全ブラウザ完結モード：ツール側でデータやIDの重複履歴は保持されません。重複排除やバックアップは自社の管理台帳（Git等）で必ず行ってください。"
  },
  "craGuideUi": {
    "badge": "開発者・SME向けガイド",
    "collapse": "▲ ガイドを折りたたむ",
    "expand": "▼ はじめての方はこちら（CRA対応の流れを見る）",
    "step": "ステップ",
    "step1Ref": "CRA要件: 脆弱性報告窓口の提供 (6)",
    "step1Btn": "security.txt を作成する →",
    "step2Ref": "CRA要件: CVDポリシーの確立 (5)",
    "step2Btn": "CVDポリシーを作成する →",
    "step3Ref": "CRA要件: コンポーネント特定 (1)",
    "step3Btn": "SBOMを生成する →",
    "step4Ref": "CRA要件: 迅速な是正・情報公開 (2, 4)",
    "btnInternal": "内部管理",
    "btnVex": "VEX作成",
    "btnAdvisory": "アドバイザリ",
    "title": "CRA（欧州サイバーレジリエンス法）対応ロードマップ",
    "subtitle": "欧州に輸出・展開するデジタル要素製品で求められる脆弱性管理プロセス（CRA附属書I）を4ステップで作成・運用できます。",
    "step1Title": "報告窓口の公開",
    "step1Desc": "外部研究者やユーザーが脆弱性を安全に報告できる連絡先（RFC 9116）を公開します。",
    "step2Title": "CVD方針の策定",
    "step2Desc": "報告受付時の対応ルール、タイムライン、免責条項（セーフハーバー）を定義します。",
    "step3Title": "部品表 (SBOM) の整備",
    "step3Desc": "製品に含まれるオープンソースやサードパーティ部品（CycloneDX）を可視化します。",
    "step4Title": "脆弱性対応と公表",
    "step4Desc": "内部進捗を管理し、製品への影響（VEX）や修正アドバイザリを公開します。"
  },
  "cvdProcessFields": {
    "cveId": "管理番号 / CVE ID|案件を特定する識別子（例: CVE-2026-9999 / CVD-2026-001）",
    "title": "脆弱性件名・タイトル|対象製品や脆弱性の概要（例: ○○製品における認証回避の脆弱性）",
    "reporter": "報告者名・連絡先|発見者または調整機関の名称（例: JPCERT/CC, 研究者氏名）",
    "assignee": "社内担当者 / PSIRT|対応を担当するチームまたは担当者名",
    "receivedDate": "報告受領日|報告を最初に受け取った日付",
    "targetReleaseDate": "目標公開日（エンバーゴ）|パッチおよびアドバイザリの公開目標日",
    "generalNotes": "全体備考・特記事項|非公開情報、検証環境のURL、調整状況の補足など"
  },
  "cvdProcessUi": {
    "resetToast": "初期状態にリセットしました",
    "tabMarkdown": "Markdown進捗レポート",
    "tabJson": "JSONデータ（作業用コピー）",
    "btnOpen": "保存した作業用コピーを開く",
    "btnResetYes": "リセットする",
    "btnCancel": "キャンセル",
    "openedToast": "作業用コピーを開きました",
    "legendBasic": "1. 案件基本情報",
    "filterLabel": "表示フィルター:",
    "btnAllDone": "全完了",
    "btnAllClear": "解除",
    "completedDateLabel": "完了日:",
    "notesPh": "メモ・関連URL・対応者など",
    "generalNotesPh": "非公開情報、検証環境、ステークホルダーとの事前調整メモなど",
    "title": "CVDプロセス管理・タイムライン生成",
    "subtitle": "脆弱性の受領から検証・修正・協調公表までの全工程をチェックリストとタイムラインで一元管理します。",
    "copyMd": "Markdown進捗レポートをコピー",
    "copiedMd": "Markdown進捗レポートをクリップボードにコピーしました。",
    "dlMd": "Markdown進捗レポートをダウンロード (.md)",
    "copyJson": "JSONデータをコピー",
    "copiedJson": "JSONデータをクリップボードにコピーしました。",
    "dlJson": "JSONデータをダウンロード (.json)",
    "noticeBadge": "入力内容はサーバーへ送信されず、このブラウザにも保存されません。続きから作業するには、JSON の作業用コピー（.json）をダウンロードし、次回ここで開いてください。Markdown の報告書は共有用です。",
    "progressLabel": "全体の進捗状況",
    "completedCount": "完了ステップ",
    "phaseTitle": "対応フェーズ別チェックリスト",
    "timelineTitle": "プロセス進捗タイムライン",
    "btnReset": "デフォルト状態にリセット",
    "resetConfirm": "チェックリストの入力をデフォルト初期状態に戻します。よろしいですか？",
    "filterAll": "すべて表示",
    "filterPending": "未完了のみ",
    "filterDone": "完了済みのみ"
  },
  "cvdProcessPhases": [
    {
      "id": "phase1",
      "title": "1. 受領・初動対応 (Reception & Initial Response)",
      "description": "報告の受付、受領確認の返信、および社内管理番号の採番と初期共有",
      "items": [
        {
          "id": "intake_receipt",
          "title": "受領確認応答の送信",
          "description": "報告者に対して受領確認メールを送信（目標: 24〜48時間以内）"
        },
        {
          "id": "intake_log",
          "title": "管理番号の採番とログ記録",
          "description": "社内ID (CVD-YYYY-NNN等) の発行と対応チャネルのセットアップ"
        },
        {
          "id": "intake_scope",
          "title": "対象製品・影響範囲の初期確認",
          "description": "報告対象の製品・バージョン・サービスが自社管理下にあるか確認"
        }
      ]
    },
    {
      "id": "phase2",
      "title": "2. 技術検証・修正作成 (Triage & Remediation)",
      "description": "再現実験、CVSS評価、パッチ・回避策の開発と回帰テスト",
      "items": [
        {
          "id": "triage_reproduce",
          "title": "脆弱性の再現検証とCVSS評価",
          "description": "報告内容に基づき実環境・検証環境で再現を確認し、CVSS基本値を仮算出"
        },
        {
          "id": "triage_severity",
          "title": "深刻度確定と開発チームへの割り当て",
          "description": "深刻度（緊急・重要・警告等）を決定し、修正担当開発チームを割り当て"
        },
        {
          "id": "patch_develop",
          "title": "修正プログラム・回避策の作成",
          "description": "パッチコードの開発、またはパッチ適用不可時の回避策（Workaround）の策定"
        },
        {
          "id": "patch_test",
          "title": "修正検証と回帰テストの実施",
          "description": "パッチにより脆弱性が解消されたこと、副作用が発生しないことを確認"
        }
      ]
    },
    {
      "id": "phase3",
      "title": "3. 調整・アドバイザリ準備 (Coordination & Disclosure Prep)",
      "description": "公表スケジュールの調整、CVE IDの手配、公表ドキュメントの作成",
      "items": [
        {
          "id": "coord_embargo",
          "title": "公表目標日（エンバーゴ）の調整・合意",
          "description": "報告者・調整機関（IPA/JPCERT/CC等）と修正公表予定日を合意"
        },
        {
          "id": "coord_cve",
          "title": "CVE IDの確認・申請",
          "description": "CNA経由でCVE IDを取得、または既存CVEとの紐付けを確認"
        },
        {
          "id": "coord_advisory",
          "title": "アドバイザリ・VEXステートメントの作成",
          "description": "Secriptorium等を用いてMarkdownアドバイザリやCSAF VEXを作成"
        }
      ]
    },
    {
      "id": "phase4",
      "title": "4. 修正公開・情報共有 (Release & Publication)",
      "description": "パッチの公式配信、アドバイザリ公開、謝辞の掲載とフォローアップ",
      "items": [
        {
          "id": "release_patch",
          "title": "修正版ソフトウェア・パッチの公式リリース",
          "description": "アップデートサーバーや配信ページに修正版を公開配信"
        },
        {
          "id": "release_advisory",
          "title": "脆弱性アドバイザリの同時公開",
          "description": "公式ポータルやsecurity.txt参照先へアドバイザリを公開"
        },
        {
          "id": "release_notify",
          "title": "報告者への完了通知と謝辞の掲載",
          "description": "報告者へ公開を連絡し、同意に基づき謝辞（Hall of Fame等）を掲載"
        }
      ]
    }
  ],
  "sbdAttestationUi": {
    "resetToast": "初期状態にリセットしました",
    "title": "セキュア・バイ・デザイン 最低限の証跡 (Minimum Evidence) アテステーション生成",
    "subtitle": "ENISA Playbook 4.13, 4.14 および CRA 要件に基づき、製品のセキュリティ品質を示す最小限の証跡（Minimum Evidence）を人間用・機械処理可能形式で生成します。",
    "noticeBadge": "完全ブラウザ完結：作成されたアテステーション・証跡宣言データはサーバーへ送信されません。生成された Markdown や CycloneDX 1.6 CDXA (JSON) を保存して管理してください。",
    "productName": "対象製品名|証跡を宣言する製品・モジュール名（例: SafeGate-X1）",
    "productVersion": "製品バージョン|例: v2.1.0 / Firmware 1.0.4",
    "asserterName": "適合宣言者・組織名|適合性を宣言する個人・チーム・企業名（例: 株式会社サンプル PSIRT）",
    "asserterRole": "担当役割|例: Product Security Lead / 開発責任者",
    "assessmentDate": "評価・宣言実施日",
    "checklistTitle": "最低限の証跡（Minimum Evidence）チェックリスト",
    "generalNotes": "特記事項・補足コメント|テスト結果のURL、内部Wiki、例外事項など",
    "btnReset": "チェックリストを初期化",
    "resetConfirm": "すべてのチェックと証跡メモを初期化します。よろしいですか？"
  },
  "sbdAttestationItems": [
    {
      "id": "ev_vuln_board",
      "playbookId": "4.13",
      "playbookTitle": "4.13 脆弱性管理とパッチ管理",
      "title": "脆弱性追跡ボード／登録簿の維持",
      "description": "発見・報告された脆弱性の深刻度、担当者、目標日、ステータスを管理している",
      "explanation": "単にパッチを当てるだけでなく、報告から修正までの責任者や期限が明確に追跡可能であることを監査人や顧客へ示すための要件です。",
      "examples": [
        "GitHub Issues / GitHub Projects の脆弱性管理ボード",
        "Jira / Redmine のセキュリティチケット一覧",
        "Excel / Google スプレッドシートの脆弱性管理台帳"
      ],
      "presets": [
        { "label": "GitHub Issueボード", "value": "docs/evidence/github-issue-board.md" },
        { "label": "Jira チケット一覧", "value": "docs/evidence/jira-vulnerability-tickets.pdf" },
        { "label": "社内管理台帳", "value": "docs/evidence/vulnerability-management-log.xlsx" }
      ],
      "craRef": "CRA 附属書I 第II部 (2), (5)"
    },
    {
      "id": "ev_sla_defined",
      "playbookId": "4.13",
      "playbookTitle": "4.13 脆弱性管理とパッチ管理",
      "title": "パッチ修正 SLA の定義",
      "description": "深刻度に応じたトリアージ時間および是正／リリース目標SLAを定めている",
      "explanation": "脆弱性受領後、放置されずに規定時間内に対応が開始される約束（SLA）が存在することを証明します。",
      "examples": [
        "CVDポリシー内またはPSIRT運用要領に明記された目標時間（例: 緊急24時間以内、高14日以内）",
        "SLA定義ドキュメント"
      ],
      "presets": [
        { "label": "標準SLA設定", "value": "docs/evidence/psirt-sla-definition.md" },
        { "label": "CVDポリシー連動", "value": "docs/evidence/cvd-policy-timeline.md" }
      ],
      "craRef": "CRA 附属書I 第II部 (2)"
    },
    {
      "id": "ev_scan_ci",
      "playbookId": "4.13",
      "playbookTitle": "4.13 脆弱性管理とパッチ管理",
      "title": "CI/CD での自動スキャン実行 (SAST / 依存関係)",
      "description": "ビルド・リリース時に静的解析および依存関係スキャンが自動実行されている",
      "explanation": "コード変更やリリースごとに、ツールが自動で既知の脆弱性や不具合をチェックしていることを示します。",
      "examples": [
        "GitHub Actions (Trivy / Snyk / CodeQL / Dependency Review) の実行ログ",
        "GitLab CI / SonarQube のスキャンレポート"
      ],
      "presets": [
        { "label": "GitHub Actions (Trivy)", "value": ".github/workflows/trivy-scan.yml" },
        { "label": "Snyk CI スキャン", "value": "docs/evidence/snyk-container-scan.json" },
        { "label": "SonarQube ログ", "value": "docs/evidence/sonarqube-sast-report.pdf" }
      ],
      "craRef": "CRA 附属書I 第I部 (1.2.a), 第II部 (1)"
    },
    {
      "id": "ev_sbom_generation",
      "playbookId": "4.14",
      "playbookTitle": "4.14 サプライチェーンの管理策",
      "title": "リリースごとの機械可読 SBOM (CycloneDX) 保管",
      "description": "リリース成果物とともに機械可読形式の SBOM が生成・保管されている",
      "explanation": "出荷した製品にどのOSS部品が含まれているか、後から検索・特定できる状態であることを示します。",
      "examples": [
        "ビルド時に生成された CycloneDX 1.6 JSON ファイル",
        "GitHub Release アセット内の bom.json"
      ],
      "presets": [
        { "label": "CycloneDX JSON 保管", "value": "build/reports/cyclonedx-bom.json" },
        { "label": "syft 自動生成", "value": "docs/evidence/syft-sbom-build.log" }
      ],
      "craRef": "CRA 附属書I 第II部 (1)"
    },
    {
      "id": "ev_peer_review",
      "playbookId": "4.14",
      "playbookTitle": "4.14 サプライチェーンの管理策",
      "title": "重要コードのコードレビュー (CODEOWNERS / ピア承認)",
      "description": "セキュリティに影響するコード変更に対し、担当者の承認が必須化されている",
      "explanation": "単独の開発者が勝手に悪意あるコードや不正な設定を本番に紛れ込ませられない仕組みを実証します。",
      "examples": [
        "リポジトリ内の CODEOWNERS ファイル",
        "GitHub / GitLab の Pull Request レビュー・承認履歴"
      ],
      "presets": [
        { "label": "CODEOWNERS 設定", "value": ".github/CODEOWNERS" },
        { "label": "PR 承認ログ", "value": "docs/evidence/pr-approval-history.md" }
      ],
      "craRef": "CRA 附属書I 第I部 (1.2.f)"
    },
    {
      "id": "ev_artifact_signing",
      "playbookId": "4.14",
      "playbookTitle": "4.14 サプライチェーンの管理策",
      "title": "ビルド成果物・パッチへの暗号署名",
      "description": "配布されるファームウェアやバイナリに暗号署名が付与され完全性が検証可能",
      "explanation": "ユーザーや機器がアップデートを適用する際、途中で改ざんされていないことを検証できる根拠です。",
      "examples": [
        "Sigstore Cosign によるコンテナ / バイナリ署名",
        "PGP / GPG 署名ファイル (.asc)",
        "ファームウェア署名検証ログ"
      ],
      "presets": [
        { "label": "Cosign 署名", "value": "docs/evidence/cosign-signature.bundle" },
        { "label": "GPG/PGP 署名", "value": "build/releases/firmware.bin.asc" }
      ],
      "craRef": "CRA 附属書I 第II部 (7)"
    },
    {
      "id": "ev_readonly_fs",
      "playbookId": "sbd_general",
      "playbookTitle": "セキュア・バイ・デフォルト基盤",
      "title": "ルートファイルシステムの読み取り専用化 (Read-only FS)",
      "description": "不変なファイルシステム構成によりマルウェアの永続化・改ざんを防ぐ",
      "explanation": "万が一攻撃者に侵入されても、システム領域のファイルを書き換えられない（マルウェアを居座らせない）堅牢化設計です。",
      "examples": [
        "Linux パーティションテーブルの / (ro) マウント設定",
        "Docker / Container の read_only: true 設定"
      ],
      "presets": [
        { "label": "Read-only マウント", "value": "config/system/fstab" },
        { "label": "Docker read_only", "value": "deploy/docker-compose.yml" }
      ],
      "craRef": "CRA 附属書I 第I部 (1.2.f), (1.2.j)"
    },
    {
      "id": "ev_no_default_credentials",
      "playbookId": "sbd_general",
      "playbookTitle": "セキュア・バイ・デフォルト基盤",
      "title": "ハードコードされたデフォルトパスワードの排除",
      "description": "一意の初期パスワード強制または初回起動時の変更を義務付けている",
      "explanation": "出荷時に「admin/admin」などの共通固定パスワードが存在せず、機器ごとに一意か、初回設定が強制される設計です。",
      "examples": [
        "初回セットアップ画面のバリデーションコード",
        "個体ごとにシリアル紐付けされた初期パスワードシール"
      ],
      "presets": [
        { "label": "初回設定強制", "value": "src/auth/initial-setup-wizard.ts" },
        { "label": "個体別一意キー", "value": "docs/evidence/device-provisioning-spec.md" }
      ],
      "craRef": "CRA 附属書I 第I部 (1.2.b), (1.2.d)"
    }
  ],
  "sbomUi": {
    "deleteRow": "削除",
    "docInfoLegend": "SBOM 文書の情報",
    "sbomVersionLabel": "SBOM バージョン（初版は 1）",
    "contextLabel": "生成コンテキスト",
    "ctxNone": "― 未選択 ―",
    "ctxBeforeBuild": "ビルド前（ソース・設計の段階）",
    "ctxBuild": "ビルド中",
    "ctxAfterBuild": "ビルド後（出荷物の解析）",
    "sourceToolLabel": "データを収集したツール（任意）",
    "sourceToolPh": "例：スキャナ名。手入力なら空欄",
    "sourceToolVersionPh": "ツールのバージョン",
    "moreFields": "詳細項目（ライセンス・ハッシュ・識別子・依存関係）",
    "licenseLabel": "ライセンス（SPDX 識別子または式）",
    "licensePh": "例：MIT、Apache-2.0、GPL-2.0-only OR MIT",
    "licenseUrlPh": "ライセンスの URL（SPDX 識別子がない場合のみ）",
    "hashAlgLabel": "ハッシュのアルゴリズム",
    "hashPh": "ハッシュ値（16進）。別のツールで計算したもの",
    "cpePh": "CPE（任意）",
    "directLabel": "製品の直接依存",
    "dependsOnLabel": "依存先（この一覧の部品）",
    "gapLabel": "空のままにする場合の明示：",
    "gapNone": "指定なし",
    "gapUnknown": "不明",
    "gapWithheld": "非公開",
    "gapVersion": "バージョン",
    "gapProducer": "製作者",
    "gapIdentifier": "識別子",
    "gapHash": "ハッシュ",
    "gapLicense": "ライセンス",
    "depImportSummary": "Excel から依存関係を貼り付け",
    "depPasteGuide": "列は「部品名、バージョン、依存先の部品名、依存先のバージョン」です。書かれた関係だけを記録し、推測はしません。先に部品を取り込んでください。",
    "depPastePh": "部品名\tバージョン\t依存先の部品名\t依存先のバージョン",
    "importedDeps": "{n} 件の依存関係を記録しました",
    "cisaLegend": "CISA 2026 最小要素：自己点検",
    "cisaIntro": "CISA 等の「2026 Minimum Elements for a Software Bill of Materials (SBOM)」（バージョン 2.1、2026年7月29日）に基づく自己点検の補助です。文書は「should」の表現で、コンプライアンスの助言ではありません。この一覧は、適合の試験でも認証でもありません。",
    "groupSbom": "SBOM 全体の項目",
    "groupComponent": "部品ごとの項目",
    "groupPractice": "運用・プロセス",
    "statusMet": "充足",
    "statusMissing": "不足",
    "statusPartial": "一部のみ",
    "statusCaution": "要確認",
    "statusUnsupported": "ここでは不可",
    "spdxLegend": "SPDX 3.0.1 の出力：注意事項",
    "spdxIntro": "SPDX のタブは、同じ部品表を SPDX 3.0.1 の JSON-LD として出力します（SPDX Specification 3.0.1 に基づきます）。入力した内容だけを出力し、適合の主張ではありません。公式の SPDX ツールで確認してください。",
    "spdxTabNote": "SPDX 3.0.1 の JSON-LD です。CycloneDX の SBOM と同じ入力から作ります。ブラウザ内では検証していません。曖昧な点と限界は、フォームの下の注意事項を見てください。",
    "ambiguitiesTitle": "仕様があいまいな点",
    "limitsTitle": "ブラウザ完結型ツールの限界",
    "okMark": "OK",
    "ngMark": "要確認",
    "addComponent": "部品を追加",
    "selectReason": "― 理由を選択 ―",
    "pasteGuide": "Excel（または CSV）の行をコピーして、下に貼り付けてください。列は「名前、バージョン、サプライヤー、エコシステム、種別」です。見出し行は自動で判別します（英語・日本語）。外部へは送信されません。",
    "copyTemplate": "Excel 用ひな形をコピー",
    "copyTable": "表を TSV でコピー",
    "copied": "クリップボードにコピーしました",
    "importedStatements": "{n} 件の VEX 判定を取り込みました",
    "stmtImportSummary": "Excel から VEX 判定を貼り付け",
    "stmtPasteGuide": "列は「CVE、部品名、バージョン、状態、理由、詳細」です。部品は上の一覧と名前・バージョンで照合するので、先に部品を取り込んでください。状態は not_affected / affected / under_investigation / fixed（または日本語）を読み取れます。読み取れない値は推測せず、状態は「調査中」、理由は空にします。",
    "stmtPastePh": "CVE\t部品名\tバージョン\t状態\t理由\t詳細",
    "detailPh": "詳細（任意）",
    "loadedDemo": "デモ用サンプルデータを読み込みました",
    "authoring": "作成",
    "trySampleData": "サンプルデータを読み込んで試す:",
    "loadDemoData": "デモデータを読込",
    "targetProductInfo": "対象製品情報",
    "productName": "製品名 / アプリ名",
    "version": "バージョン",
    "productType": "製品種別",
    "authorOrganization": "作成者 / 組織名",
    "componentsLegend": "部品一覧 (SBOM Components)",
    "componentNamePh": "部品名 (例: express)",
    "componentVersionPh": "バージョン (例: 4.18.2)",
    "supplierPh": "サプライヤー (任意)",
    "bulkImportSummary": "Excel / TSV 一括貼り付け",
    "pasteHeaderPh": "部品名\tバージョン\tサプライヤー",
    "vexLegend": "VEX 脆弱性影響判定",
    "addVexStatement": "VEX判定を追加",
    "qualityChecklist": "品質確認チェック",
    "importedComponents": "{n} 件の部品を一括追加しました",
    "titleShort": "SBOM / VEX"
  },
  "cvssUi": {
    "invalidFormat": "ベクトルの形式が正しくありません (例: CVSS:3.1/AV:N/...)。CVSS 4.0 は、基本メトリクス11項目だけを順番どおりに指定してください",
    "noticesLink": "第三者ソフトウェアの表示（ライセンス全文）",
    "v4Scope": "CVSS v4.0 は基本メトリクス（CVSS-B）だけに対応しています。脅威・環境・補足のメトリクスには対応しておらず、それらを含むベクトルは、基本スコアとして計算せず、受け付けません。",
    "v4Credit": "CVSS v4.0 のスコアは、FIRST.Org の公式の計算コード（BSD-2-Clause、Copyright (c) 2023 FIRST.ORG, Inc., Red Hat, and contributors）を TypeScript に移植して計算しています。CVSS は FIRST.Org, Inc. が所有・管理しています。THIRD_PARTY_NOTICES.md を参照してください。",
    "apply": "適用",
    "scenariosTitle": "よくある脆弱性シナリオ（クリックで反映）:",
    "scenarioRceTitle": "ネットから認証なし (RCE等)",
    "scenarioRceDesc": "インターネット公開Webアプリ等で、未認証の攻撃者が遠隔からシステムを完全に掌握する最悪のケース。",
    "scenarioXssTitle": "ユーザ操作が必要 (XSS / フィッシング)",
    "scenarioXssDesc": "被害者にリンク踏み等の操作をさせることで、別ドメインへ影響（スコープ変更）を及ぼすパターン。",
    "scenarioAdjTitle": "内部ネットワーク限定サービス",
    "scenarioAdjDesc": "外部からは直接アクセスできず、同一社内LANや無線LANセグメントからの接続が前提となる脆弱性。",
    "scenarioPrivTitle": "ローカル・管理者権限必須",
    "scenarioPrivDesc": "既に端末へアクセスしている状態から、さらにシステム管理者権限（root/SYSTEM）を奪うパターン。",
    "ver": "CVSS のバージョン",
    "ver4Notice": "4.0（基本メトリクスのみ）",
    "summary": "基本スコア {score}（{sev}）／ {vector}",
    "remaining": "あと {n} 項目を選ぶと、基本スコアとベクターが入ります。",
    "reset": "選択をすべて解除"
  },
  "nav": {
    "label": "作業",
    "skip": "本文へスキップ",
    "start": "はじめに",
    "startPage": "概要",
    "craPath": "CRA への道筋",
    "prepare": "準備",
    "inventory": "資産一覧",
    "disclose": "開示",
    "reference": "参照",
    "startTitle": "どの作業から始めますか",
    "startLead": "必要な作業を選んでください。入力または貼り付けた内容を、機械可読なファイルに変換してダウンロードできます。",
    "startLimits": "制約：すべてブラウザ内で動作し、入力内容は送信も保存もされません。ページを再読み込みすると入力は消えるため、必要なものはダウンロードしてください。組み込みの検査は自己点検の補助であり、公式な検証ではありません。",
    "open": "開く",
    "craLead": "EU サイバーレジリエンス法（CRA）で想定される脆弱性対応の流れを 4 つの段階で示します。法的助言ではなく、適合を保証せず、ENISA の報告プラットフォームでもありません。",
    "descSecuritytxt": "脆弱性報告の連絡窓口を公開します（RFC 9116）。",
    "descCvd": "協調的脆弱性開示（CVD）ポリシーを作成します。",
    "descSbdattestation": "セキュア・バイ・デザインの最低限の証跡を記録します。",
    "descSbom": "ソフトウェア部品を整理し、CycloneDX 1.6 または SPDX 3.0.1 で出力します。",
    "descAdvisory": "セキュリティアドバイザリを作成し、CSAF 2.1（カレントプラクティス版）で出力します。",
    "descVex": "脆弱性の影響を受ける製品を、CSAF 2.1 VEX として示します。",
    "descCvdprocess": "報告された脆弱性への対応を段階ごとに追跡します。",
    "descCvss": "CVSS v3.0・v3.1・v4.0 で脆弱性をスコアリングします。"
  },
  "out": {
    "listSep": "、",
    "label": "出力",
    "copy": "コピー",
    "copied": "コピーしました",
    "copyFail": "コピーできませんでした。範囲選択して手動でコピーしてください",
    "saveAs": "{ext} で保存",
    "saved": "保存しました",
    "missing": "この形式として足りない項目：",
    "findingsHead": "CSAF 2.1 のテストを参考にした構造チェック（自己点検の補助であり、適合を保証するものではありません。公式バリデーターでも確認してください）：",
    "mapHead": "列の割り当て",
    "mapDelim": "検出した区切り文字：{d}。データ行は {n} 行です。取り込む前に、各列がどの項目かを確認してください。",
    "mapHeader": "1 行目は見出し行（読み飛ばす）",
    "mapColumn": "{n} 列目の項目",
    "mapIgnore": "（この列は使わない）",
    "mapPreview": "先頭の行のプレビュー",
    "mapNoName": "名前の項目に割り当てた列がないため、取り込めません。",
    "mapDup": "同じ項目が複数の列に割り当てられています。最初の列を使います。",
    "delim_tab": "タブ（Excel からのコピー）",
    "delim_semicolon": "セミコロン（CSV）",
    "delim_comma": "カンマ（CSV）",
    "fld_name": "名前",
    "fld_version": "バージョン",
    "fld_supplier": "サプライヤー",
    "fld_ecosystem": "エコシステム",
    "fld_type": "種別",
    "fld_license": "ライセンス",
    "fld_hashAlg": "ハッシュアルゴリズム",
    "fld_hash": "ハッシュ値",
    "fld_cpe": "CPE",
    "fld_direct": "直接依存",
    "fld_status": "ステータス",
    "fld_justification": "理由",
    "fld_detail": "詳細",
    "downloadCsv": "CSV ひな形をダウンロード（Excel 用）",
    "htmlTab": "HTML（Web ページまたは Word 用）",
    "htmlNote": "単体で開ける Web ページです。保存したファイルを Word で開いて編集するか、そのまま公開できます。",
    "aria_component": "部品",
    "statusHead": "状態",
    "statusClean": "組み込みの検査では問題は見つかりませんでした。完全な検証ではありません。",
    "statusCounts": "必須 {m} 件、推奨 {r} 件、不足 {w} 件",
    "mandatory": "必須",
    "recommended": "推奨",
    "tlpLabel": "TLP ラベル（CSAF 2.1 の distribution）",
    "tlpHint": "Traffic Light Protocol v2.0 です。CLEAR（CSAF 2.1 の既定値）は一般公開してよい文書を表します。公開できない場合は別のラベルを選んでください。",
    "cweVerLabel": "CWE 仕様のバージョン（CSAF 2.1 の cwes 用）",
    "cweVerPh": "例：4.17（最新は cwe.mitre.org で確認してください）",
    "csafNote": "CSAF 2.1 は、ここでは「現行の運用版（カレントプラクティス）」として使っています。このツールが参照しているのは OASIS の Committee Specification 01（2026年11月9日）で、OASIS Standard（最終版）にはまだなっていません。内容が変わる可能性があり、承認済みの OASIS Standard は CSAF 2.0 のままです。公式バリデーターと、送付先の要件で確認してください。"
  }
};
