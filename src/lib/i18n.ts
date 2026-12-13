import { EXPERIMENT_CONFIG } from "@/config/experiment";

export type Lang = "en" | "ja";

/**
 * Format a canonical USD amount into USD ($) for English or JPY (¥) for Japanese
 * using EXPERIMENT_CONFIG.jpyPerUsd (default 150 JPY/USD).
 */
export function formatMoney(amountUsd: number, lang: Lang): string {
  if (lang === "ja") {
    const yen = Math.round(amountUsd * EXPERIMENT_CONFIG.jpyPerUsd);
    return `¥${yen.toLocaleString("en-US")}`;
  }
  return `$${amountUsd.toFixed(2)}`;
}

export interface QuizQuestionItem {
  q: string;
  opts: [string, string, string];
  explanation: string;
}

export interface TranslationBundle {
  studyTitle: string;
  localPreviewBadge: string;
  loadingStudy: string;
  welcome: {
    eyebrow: string;
    durationPrefix: string;
    durationVal: string;
    basePayLabel: string;
    plusBonuses: string;
    consentTitle: string;
    consentP1: string;
    consentP2: string;
    prolificIdLabel: string;
    participantIdLabel: string;
    participantIdPlaceholder: string;
    consentCheck: string;
    errMissingId: string;
    errMissingConsent: string;
    errStartFallback: string;
    preparingBtn: string;
    startBtn: string;
  };
  practiceTransition: {
    badge: string;
    title: string;
    body1: (mainCount: number) => string;
    body2: string;
    bullet1: string;
    bullet2: string;
    startMainBtn: string;
  };
  instructions: {
    steps: [string, string, string, string];
    payHeading: string;
    quizHeading: string;
    rounds: (practice: number, main: number) => string;
    demo: string;
    demoNote: string;
    demoModes: string;
    signalFeeHint: (fee: string) => string;
    modes: Record<"fast" | "slow" | "self_paced", string>;
    tips: {
      prior: [string, string];
      payoff: [string, string];
      mode: [string, string];
      signals: [string, string];
      forecast: [string, string];
      choice: [string, string];
      feedback: [string, string];
    };
    retryDemo: string;
    replay: string;
    fullDemo: string;
    toPay: string;
    reviewTour: string;
    dismiss: string;
    base: (amount: string) => string;
    choiceTitle: string;
    choiceRule: (budget: string) => string;
    signalCount: string;
    addSignal: string;
    removeSignal: string;
    prize: string;
    fee: string;
    right: string;
    wrong: string;
    incTitle: string;
    flatTitle: string;
    incRule: (amount: string) => string;
    flatRule: (amount: string) => string;
    formulaLabel: string;
    formula: string;
    back: string;
    next: string;
    quizHelp: string;
    quizMissingError: string;
    quizWrongError: string;
    startingPracticeBtn: string;
    submitQuizBtn: string;
    preview: string;
    previewPass: string;
    questions: {
      q1: QuizQuestionItem;
      q2: QuizQuestionItem;
      q3: QuizQuestionItem;
      q4: QuizQuestionItem;
      q5_inc: QuizQuestionItem;
      q5_noinc: QuizQuestionItem;
    };
  };
  trial: {
    practiceBadge: (idx: number, total: number) => string;
    mainBadge: (idx: number, total: number) => string;
    supplyFast: string;
    supplySlow: string;
    supplySelfPaced: string;
    accuracyQuietBadge: (pct: number) => string;
    beliefBonusInc: string;
    beliefBonusFlat: (amtStr: string) => string;
    priorTitle: string;
    cardA: string;
    cardB: string;
    payoffTitle: string;
    stakeBadgeHigh: (prizeStr: string) => string;
    stakeBadgeLow: (prizeStr: string) => string;
    feeSubline: (feeStr: string, seen: number, max: number) => string;
    ifRight: string;
    ifWrong: string;
    readyGateTitle: string;
    readyGateSub: string;
    startRoundBtn: string;
    signalsForA: string;
    signalsForB: string;
    signalHistory: string;
    signalOrder: string;
    nextSignalIn: (secStr: string) => string;
    allSignalsDoneBanner: (max: number) => string;
    maxSignalsReached: string;
    drawNextSignal: (feeStr: string) => string;
    zeroSignals: string;
    reportTitle: string;
    reportSub: string;
    priorMarkerLabel: string;
    effectiveReport: (pctA: number, pctB: number) => string;
    cardAChance: string;
    cardBChance: string;
    tick100A: string;
    tick75A: string;
    tick50: string;
    tick75B: string;
    tick100B: string;
    chooseABtn: string;
    chooseBBtn: string;
    feedbackCorrect: string;
    feedbackIncorrect: string;
    feedbackHeadline: (trueCard: "A" | "B", chosenCard: "A" | "B") => string;
    feedbackSignals: string;
    feedbackNetPayoff: string;
    feedbackPracticeNote: string;
    nextFinishPractice: string;
    nextViewSummary: string;
    nextRound: string;
  };
  completion: {
    badge: string;
    title: string;
    participantId: string;
    sessionRef: string;
    basePay: string;
    choiceBonusTitle: (roundIdx: number) => string;
    choiceBonusSub: (
      chosen: "A" | "B",
      trueCard: "A" | "B",
      signals: number,
      feeStr: string
    ) => string;
    beliefBonusIncTitle: (roundIdx: number) => string;
    beliefBonusFlatTitle: string;
    beliefBonusSub: (
      tSec: string,
      reportPct: number,
      bsrScore: string,
      draw: string
    ) => string;
    totalEarnings: string;
    returnProlific: string;
    savedNote: (ref: string) => string;
    calculatingTitle: string;
    calculatingSub: string;
  };
}

export const TRANSLATIONS: Record<Lang, TranslationBundle> = {
  en: {
    studyTitle: EXPERIMENT_CONFIG.studyTitle,
    localPreviewBadge: "Local Preview Storage",
    loadingStudy: "Loading study...",
    welcome: {
      eyebrow: "Decision-Making Research Study",
      durationPrefix: "Estimated duration:",
      durationVal: "12–15 minutes",
      basePayLabel: "Fixed base pay:",
      plusBonuses: "+ performance bonuses.",
      consentTitle: "Informed Consent",
      consentP1:
        "In this study, you will observe sequences of noisy signals about two cards (Card A and Card B), report your probability judgments using a mouse slider, and choose which card has the higher chance of winning.",
      consentP2:
        "Participation is voluntary and anonymous. Please use a desktop or laptop browser with a mouse or trackpad. Do not refresh the browser tab once the study begins.",
      prolificIdLabel: "Prolific Participant ID (Detected)",
      participantIdLabel: "Participant / Student ID",
      participantIdPlaceholder: "e.g., TEST_001 or your ID",
      consentCheck:
        "I have read the study information above, am using a desktop or laptop computer, and consent to participate.",
      errMissingId: "Please enter a Participant ID (or Student ID) to continue.",
      errMissingConsent: "Please confirm informed consent before proceeding.",
      errStartFallback: "Could not start study.",
      preparingBtn: "Preparing Study...",
      startBtn: "Continue to Instructions →",
    },
    practiceTransition: {
      badge: "Practice Complete",
      title: "Ready to Begin the Main Rounds",
      body1: (mainCount) =>
        `Great job finishing the practice rounds! You will now complete ${mainCount} main rounds.`,
      body2: "Check the starting probabilities, prize, fee and signal speed before clicking Start Round.",
      bullet1: "Every main round is eligible to be randomly drawn for your real cash bonuses.",
      bullet2: "The top-right box calculates your live 'If right / If wrong' payoff automatically—no mental math needed.",
      startMainBtn: "Start Main Round 1 →",
    },
    instructions: {
      steps: ["Screen tour", "Try a round", "Pay", "Quick check"],
      payHeading: "How you earn money",
      quizHeading: "Quick check",
      rounds: (p, m) => `${p} unpaid practice rounds · ${m} main rounds`,
      demo: "Demo · Not saved",
      demoNote: " (Demo only)",
      demoModes: "Try a signal mode",
      signalFeeHint: (fee) => `Each signal lowers both payoffs by ${fee}.`,
      modes: { fast: "Fast · 1s", slow: "Slow · 4s", self_paced: "Self-paced" },
      tips: {
        prior: ["Find the winning card", "The computer uses these starting chances to pick one hidden winner. The winner stays the same for the whole round."],
        payoff: ["What could you earn?", "Each signal costs the fee shown here. The two amounts update as signals arrive. A correct choice also earns the prize."],
        mode: ["How signals arrive", "Each round has one mode. Signals arrive every second, every four seconds, or only when you click Draw Next Signal."],
        signals: ["Watch the signals", "Each signal independently shows the winner 70% of the time and the other card 30%. The totals update on each side."],
        forecast: ["Report your estimate", "The slider starts at the displayed chances. Click or drag if your estimate changes. Your previous forecast counts until you release."],
        choice: ["Choose the more likely winner", "Click A or B to submit immediately, even before the first signal. The slider never chooses for you. After 20 signals, fees stop but you still choose."],
        feedback: ["Your round result", "Compare your choice with the winner. The amount shown already includes all signal fees. This demo doesn’t affect your pay."],
      },
      retryDemo: "Try another round",
      replay: "Restart signals",
      fullDemo: "Try a full round",
      toPay: "Continue to pay →",
      reviewTour: "Review tour",
      dismiss: "Close tip",
      base: (amount) => `You earn ${amount} for finishing, plus any bonuses below.`,
      choiceTitle: "Card choice bonus",
      choiceRule: (budget) => `One random main round counts. You keep ${budget} minus fees, plus the prize if correct. The screen updates both amounts.`,
      signalCount: "Signals shown",
      addSignal: "Add one signal",
      removeSignal: "Remove one signal",
      prize: "Prize",
      fee: "Fee per signal",
      right: "If right",
      wrong: "If wrong",
      incTitle: "Forecast bonus",
      flatTitle: "Fixed forecast bonus",
      incRule: (amount) => `The computer randomly picks a different main round and a moment between its start and your choice. A more accurate forecast at that moment gives you a better chance of winning ${amount}. Choosing A or B doesn’t affect this draw.`,
      flatRule: (amount) => `You get ${amount} for finishing, regardless of your forecasts or how often you move the slider.`,
      formulaLabel: "How is the chance calculated?",
      formula: "Chance of winning = 1 − (b − y)². Here b is your forecast for B at that moment (0 to 1). Before your first release, the starting probability applies. If B wins, y = 1. If A wins, y = 0.",
      back: "Back",
      next: "Next",
      quizHelp: "Get all five right to start practice. You can try again.",
      quizMissingError: "Answer all five questions first.",
      quizWrongError: "Review the highlighted answers and try again.",
      startingPracticeBtn: "Starting practice…",
      submitQuizBtn: "Check answers",
      preview: "Guide preview · No data saved",
      previewPass: "All correct. In the study, practice starts here.",
      questions: {
        q1: {
          q: "If B is the winner, what is the chance that a signal shows B?",
          opts: ["30%", "70%", "100%"],
          explanation: "Each signal has a 70% chance of showing the winner.",
        },
        q2: {
          q: "At the start, B shows 80%. What does 80% mean?",
          opts: ["Share of signals showing B", "Signal accuracy", "Chance B is picked as winner"],
          explanation: "The starting probabilities determine how the computer picks the winner.",
        },
        q3: {
          q: "When is a signal fee deducted?",
          opts: ["Each time a signal appears", "Only if I’m wrong", "Only after all 20 signals"],
          explanation: "Every signal shown costs the listed fee, whether you are right or wrong.",
        },
        q4: {
          q: "What ends a round?",
          opts: ["Moving the slider to 100%", "Clicking either choice button", "Seeing the last signal"],
          explanation: "You can click either button immediately, even with no signals or slider moves.",
        },
        q5_inc: {
          q: "You’re dragging the slider at the randomly chosen moment. Which forecast counts?",
          opts: ["The position during the drag", "The final position at round end", "Last released value, or initial value"],
          explanation: "A change counts only on release. Until the first release, the starting probabilities apply.",
        },
        q5_noinc: {
          q: "What earns you the fixed bonus?",
          opts: ["Finishing the study", "Moving the slider often", "An accurate final forecast"],
          explanation: "Finishing earns the same amount whatever you report on the slider.",
        },
      },
    },
    trial: {
      practiceBadge: (idx, total) => `Practice ${idx} / ${total}`,
      mainBadge: (idx, total) => `Round ${idx} / ${total}`,
      supplyFast: "Fast Auto (1.0s / signal)",
      supplySlow: "Slow Auto (4.0s / signal)",
      supplySelfPaced: "Self-Paced (Click to draw)",
      accuracyQuietBadge: (pct) => `Signal Accuracy: ${pct}%`,
      beliefBonusInc: "Forecast Bonus: Accuracy-Based",
      beliefBonusFlat: (amtStr) => `Forecast Bonus: Flat ${amtStr}`,
      priorTitle: "① Starting probabilities",
      cardA: "Card A",
      cardB: "Card B",
      payoffTitle: "② Card choice payoff",
      stakeBadgeHigh: (prizeStr) => `High Stake (+${prizeStr})`,
      stakeBadgeLow: (prizeStr) => `Low Stake (+${prizeStr})`,
      feeSubline: (feeStr, seen, max) =>
        `Signal fee: ${feeStr} each • ${seen} / ${max} signals viewed`,
      ifRight: "If right:",
      ifWrong: "If wrong:",
      readyGateTitle: "Check the starting probabilities, prize and signal fee",
      readyGateSub: "You can choose either card as soon as the round starts, even before the first signal.",
      startRoundBtn: "Start Round →",
      signalsForA: "Card A signals",
      signalsForB: "Card B signals",
      signalHistory: "Signal history",
      signalOrder: "Signals appear from left to right. The newest signal is outlined.",
      nextSignalIn: (secStr) => `Next signal in ${secStr}s`,
      allSignalsDoneBanner: (max) =>
        `All ${max} signals shown. No more fees. Choose a card to finish the round.`,
      maxSignalsReached: "Signal limit reached",
      drawNextSignal: (feeStr) => `Draw Next Signal (−${feeStr})`,
      zeroSignals: "You can choose either card before the first signal.",
      reportTitle: "Your probability forecast",
      reportSub: "Release the slider to update. Leave it if your estimate is the same.",
      effectiveReport: (a, b) => `In effect until release · A ${a}% / B ${b}%`,
      priorMarkerLabel: "Start",
      cardAChance: "Card A wins",
      cardBChance: "Card B wins",
      tick100A: "100% A",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% B",
      chooseABtn: "Stop & Choose Card A",
      chooseBBtn: "Stop & Choose Card B",
      feedbackCorrect: "Correct Choice!",
      feedbackIncorrect: "Incorrect Choice",
      feedbackHeadline: (trueCard, chosenCard) =>
        `True winner: Card ${trueCard} • Your choice: Card ${chosenCard}`,
      feedbackSignals: "Signals viewed:",
      feedbackNetPayoff: "Round payoff if selected:",
      feedbackPracticeNote: " (Practice — not counted for real payout)",
      nextFinishPractice: "Finish Practice →",
      nextViewSummary: "See Final Earnings →",
      nextRound: "Next Round →",
    },
    completion: {
      badge: "Study Complete",
      title: "Thank You for Participating!",
      participantId: "Participant ID:",
      sessionRef: "Session Ref:",
      basePay: "Fixed Base Pay",
      choiceBonusTitle: (r) => `Card Choice Bonus (Drawn: Main Round #${r})`,
      choiceBonusSub: (chosen, trueCard, signals, feeStr) =>
        `Chose Card ${chosen} (True winning card: ${trueCard}) | Signals seen: ${signals} (Fee ${feeStr})`,
      beliefBonusIncTitle: (r) => `Forecast Bonus (Drawn: Main Round #${r})`,
      beliefBonusFlatTitle: "Forecast Completion Bonus (Flat Rate)",
      beliefBonusSub: (tSec, pct, score, draw) =>
        `Random instant t* = ${tSec}s | Report = ${pct}% Card B | BSR score = ${score} vs random draw = ${draw}`,
      totalEarnings: "Total Earnings",
      returnProlific: "Complete & Return to Prolific →",
      savedNote: (ref) =>
        `Your responses and payout summary have been saved. Please keep this screen or note your Session Reference ${ref} for confirmation.`,
      calculatingTitle: "Calculating random bonus draws...",
      calculatingSub: "Please wait a moment.",
    },
  },

  ja: {
    studyTitle: "カード選択に関する意思決定実験",
    localPreviewBadge: "ローカル保存モード",
    loadingStudy: "読み込み中...",
    welcome: {
      eyebrow: "意思決定に関する実験",
      durationPrefix: "所要時間の目安：",
      durationVal: "約12〜15分",
      basePayLabel: "固定参加報酬：",
      plusBonuses: "＋ 成果に応じた追加報酬",
      consentTitle: "実験参加への同意（インフォームド・コンセント）",
      consentP1:
        "本実験では、2枚のカード（カードA・カードB）に関するノイズを含むシグナルを順次に観察しながら、マウスで操作するスライダーで現在の勝率予想を報告し、最終的にどちらのカードが当たりかを回答していただきます。",
      consentP2:
        "参加は任意であり、データは匿名で処理されます。マウスまたはトラックパッドを備えたパソコン（デスクトップ・ノートPC）のブラウザからご参加ください。実験開始後はページを再読み込みしないでください。",
      prolificIdLabel: "Prolific 参加者ID（自動検出）",
      participantIdLabel: "参加者ID / 学籍番号",
      participantIdPlaceholder: "例：TEST_001 または学籍番号",
      consentCheck:
        "上記の実験説明を読み、パソコン環境で参加していることを確認したうえで、本実験への参加に同意します。",
      errMissingId: "続行するには参加者ID（または学籍番号）を入力してください。",
      errMissingConsent: "続行する前に参加同意のチェックボックスにチェックを入れてください。",
      errStartFallback: "実験を開始できませんでした。",
      preparingBtn: "実験を準備中...",
      startBtn: "実験説明へ進む →",
    },
    practiceTransition: {
      badge: "練習ラウンド完了",
      title: "これから本番ラウンド（全24回）が始まります",
      body1: (mainCount) =>
        `練習ラウンドお疲れ様でした！続いて本番ラウンドを ${mainCount} 回行います。`,
      body2:
        "各ラウンドの最初に開始時の確率、賞金、手数料、配信速度を確認し、「ラウンドを開始」ボタンを押すとスタートします。",
      bullet1: "本番ラウンドの結果から、実際に支払われる追加報酬が抽選されます。",
      bullet2: "画面右上には現在の「正解時 / 不正解時」の受取額が自動計算されて常に表示されます（暗算は不要です）。",
      startMainBtn: "本番 第1ラウンドへ進む →",
    },
    instructions: {
      steps: ["画面の見方", "操作体験", "報酬", "理解度チェック"],
      payHeading: "報酬の仕組み",
      quizHeading: "理解度チェック",
      rounds: (p, m) => `練習 ${p} 回（報酬の対象外）・本番 ${m} 回`,
      demo: "デモ・記録なし",
      demoNote: "（デモのため報酬の対象外）",
      demoModes: "シグナルの届き方を選ぶ",
      signalFeeHint: (fee) => `シグナルが届くたびに、どちらの金額も ${fee} ずつ減ります。`,
      modes: { fast: "高速・1秒", slow: "低速・4秒", self_paced: "自己ペース" },
      tips: {
        prior: ["当たりはどちら？", "この確率に従って、コンピューターが当たりを1枚決めます。どちらが当たりかはラウンド中変わりません。"],
        payoff: ["受け取れる金額", "シグナルが届くたびに手数料が引かれ、正解・不正解の場合の金額が更新されます。正解なら賞金も加わります。"],
        mode: ["シグナルの届き方", "1秒ごと、4秒ごと、または「次のシグナルを引く」を押したときだけ届きます。各ラウンドで使う方式は1つです。"],
        signals: ["シグナルを見てみましょう", "各シグナルは独立に、70%の確率で当たり、30%の確率でもう一方を示します。左右に A と B の累計が出ます。"],
        forecast: ["予想を伝える", "初期位置は開始時の確率です。予想が変わったらクリックやドラッグで調整します。離すまでは直前の値が有効です。"],
        choice: ["当たる可能性が高いカードを選ぶ", "最初のシグナルが届く前でも、ボタンを1回押すと確定します。スライダーだけでは終了しません。20回で手数料は止まりますが、カードの選択は必要です。"],
        feedback: ["今回の結果", "当たりと選んだカードを確認できます。表示金額は手数料を引いた後の金額です。デモの結果は報酬に影響しません。"],
      },
      retryDemo: "もう一度試す",
      replay: "シグナルを最初から再生",
      fullDemo: "1ラウンド体験する",
      toPay: "報酬の説明へ →",
      reviewTour: "説明を見直す",
      dismiss: "画面全体を表示",
      base: (amount) => `最後まで参加すると基本報酬 ${amount} が支払われます。ボーナスは次の2種類です。`,
      choiceTitle: "カード選択ボーナス",
      choiceRule: (budget) => `本番から無作為に1回を選びます。${budget} から手数料を引いた残額がもらえ、正解なら賞金も加わります。画面には両方の金額が随時表示されます。`,
      signalCount: "シグナルの数",
      addSignal: "シグナルを1つ増やす",
      removeSignal: "シグナルを1つ減らす",
      prize: "賞金",
      fee: "手数料／回",
      right: "正解なら",
      wrong: "不正解なら",
      incTitle: "予想ボーナス",
      flatTitle: "定額の予想ボーナス",
      incRule: (amount) => `本番から別の1回を無作為に選びます。その回の開始からカード選択までの間で、評価する時点も無作為に決めます。その時点の予想が正確なほど ${amount} が当たりやすくなります。選んだカードは抽選に影響しません。`,
      flatRule: (amount) => `最後まで参加すると一律 ${amount} がもらえます。予想の内容やスライダーを動かした回数は関係ありません。`,
      formulaLabel: "抽選確率の計算方法",
      formula: "当選確率 = 1 − (b − y)²。b は選ばれた時点での B の予想確率（0〜1）です。まだ一度もマウスを離していなければ、開始時の確率を使います。当たりが B なら y = 1、A なら y = 0 です。",
      back: "戻る",
      next: "次へ",
      quizHelp: "5問すべてに正解すると練習が始まります。何度でも回答できます。",
      quizMissingError: "5問すべてに回答してください。",
      quizWrongError: "色のついた設問を確認し、もう一度回答してください。",
      startingPracticeBtn: "練習を開始しています…",
      submitQuizBtn: "回答を確認",
      preview: "説明のプレビュー（記録されません）",
      previewPass: "全問正解です。実験ではここから練習が始まります。",
      questions: {
        q1: {
          q: "当たりが B のとき、1回のシグナルが B を示す確率は？",
          opts: ["30%", "70%", "100%"],
          explanation: "各シグナルが当たりを示す確率は70%です。",
        },
        q2: {
          q: "開始時に表示される「B 80%」の意味は？",
          opts: ["B を示すシグナルの割合", "シグナルの精度", "B が当たりに選ばれる確率"],
          explanation: "開始時の確率に従って、コンピューターが当たりを決めます。",
        },
        q3: {
          q: "手数料が引かれるのはいつですか？",
          opts: ["シグナルが届くたび", "不正解のときだけ", "20回すべて見たときだけ"],
          explanation: "正解でも不正解でも、シグナルが届くたびに手数料が引かれます。",
        },
        q4: {
          q: "ラウンドが終わるのはいつですか？",
          opts: ["スライダーを100%にしたとき", "どちらかの選択ボタンを押したとき", "最後のシグナルが届いたとき"],
          explanation: "シグナルが届く前でも、スライダーを動かさなくても、選択ボタンを押すと終了します。",
        },
        q5_inc: {
          q: "抽選で選ばれた時点でドラッグ中なら、どの予想が使われますか？",
          opts: ["ドラッグ中の値", "ラウンド終了時の値", "直前に確定した値（なければ初期値）"],
          explanation: "予想はマウスを離すと確定します。最初に離すまでは開始時の確率が使われます。",
        },
        q5_noinc: {
          q: "定額ボーナスを受け取る条件は？",
          opts: ["最後まで参加する", "スライダーを何度も動かす", "最後の予想が正確である"],
          explanation: "予想の内容にかかわらず、最後まで参加すると定額が支払われます。",
        },
      },
    },
    trial: {
      practiceBadge: (idx, total) => `練習 ${idx} / ${total}`,
      mainBadge: (idx, total) => `本番 ${idx} / ${total}`,
      supplyFast: "高速自動（1.0秒ごと）",
      supplySlow: "低速自動（4.0秒ごと）",
      supplySelfPaced: "自己ペース（ボタンで取得）",
      accuracyQuietBadge: (pct) => `シグナル精度 ${pct}%`,
      beliefBonusInc: "予想ボーナス：正確さ連動",
      beliefBonusFlat: (amtStr) => `予想ボーナス：一律 ${amtStr}`,
      priorTitle: "① 開始時の確率",
      cardA: "カードA",
      cardB: "カードB",
      payoffTitle: "② カード選択報酬",
      stakeBadgeHigh: (prizeStr) => `高賞金 (+${prizeStr})`,
      stakeBadgeLow: (prizeStr) => `低賞金 (+${prizeStr})`,
      feeSubline: (feeStr, seen, max) =>
        `手数料 ${feeStr}/回 ・ 現在 ${seen} / ${max} 回観察`,
      ifRight: "正解なら：",
      ifWrong: "不正解なら：",
      readyGateTitle: "開始時の確率、賞金、手数料を確認してください",
      readyGateSub: "ラウンド開始直後から、最初のシグナルが届く前でもどちらのカードでも選べます。",
      startRoundBtn: "ラウンドを開始 →",
      signalsForA: "カードAのシグナル",
      signalsForB: "カードBのシグナル",
      signalHistory: "シグナルの履歴",
      signalOrder: "シグナルは左から右へ並びます。最新のものには濃い枠が付きます。",
      nextSignalIn: (secStr) => `次のシグナルまで ${secStr}秒`,
      allSignalsDoneBanner: (max) =>
        `${max}回すべて表示されました。これ以上手数料はかかりません。カードを選んでください。`,
      maxSignalsReached: "シグナルの上限に到達",
      drawNextSignal: (feeStr) => `次のシグナルを引く（−${feeStr}）`,
      zeroSignals: "最初のシグナルが届く前でも、どちらのカードでも選べます。",
      reportTitle: "あなたの予想確率",
      reportSub: "マウスを離すと予想が確定します。変更がなければ操作は不要です。",
      effectiveReport: (a, b) => `ボタンを離すまで有効な値　A ${a}% / B ${b}%`,
      priorMarkerLabel: "開始",
      cardAChance: "カードAが当たる確率",
      cardBChance: "カードBが当たる確率",
      tick100A: "100% A",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% B",
      chooseABtn: "停止してカードAを選ぶ",
      chooseBBtn: "停止してカードBを選ぶ",
      feedbackCorrect: "正解です！",
      feedbackIncorrect: "不正解です",
      feedbackHeadline: (trueCard, chosenCard) =>
        `実際の当たり：カード${trueCard} ・ あなたの選択：カード${chosenCard}`,
      feedbackSignals: "観察したシグナル数：",
      feedbackNetPayoff: "抽選された場合の選択報酬：",
      feedbackPracticeNote: "（※練習のため実際の報酬には含まれません）",
      nextFinishPractice: "練習を完了する →",
      nextViewSummary: "最終獲得報酬を見る →",
      nextRound: "次のラウンドへ →",
    },
    completion: {
      badge: "実験終了",
      title: "ご参加ありがとうございました！",
      participantId: "参加者ID：",
      sessionRef: "セッション番号：",
      basePay: "固定参加報酬",
      choiceBonusTitle: (r) => `カード選択ボーナス（抽選：本番第 ${r} ラウンド）`,
      choiceBonusSub: (chosen, trueCard, signals, feeStr) =>
        `選択：カード${chosen}（当たり：カード${trueCard}）｜ 観察シグナル数：${signals}回（手数料 ${feeStr}）`,
      beliefBonusIncTitle: (r) => `確率予想ボーナス（抽選：本番第 ${r} ラウンド）`,
      beliefBonusFlatTitle: "確率予想完了ボーナス（一律報酬）",
      beliefBonusSub: (tSec, pct, score, draw) =>
        `抽選時点 t* = ${tSec}秒 ｜ 報告値 = カードB ${pct}% ｜ BSRスコア = ${score} vs 乱数 = ${draw}`,
      totalEarnings: "合計獲得報酬",
      returnProlific: "実験を完了して Prolific に戻る →",
      savedNote: (ref) =>
        `回答と報酬結果は正常に保存されました。確認のためこの画面を控えるか、セッション番号 ${ref} をお控えください。`,
      calculatingTitle: "抽選ボーナスを計算しています...",
      calculatingSub: "少々お待ちください。",
    },
  },
};
