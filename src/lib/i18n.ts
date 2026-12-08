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

export interface TranslationBundle {
  studyTitle: string;
  localPreviewBadge: string;
  dataInspectorLink: string;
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
  instructions: {
    headerEyebrow: string;
    stepOf: (step: number, total: number, title: string) => string;
    stepTitles: [string, string, string, string];
    step1Intro: (practiceCount: number, mainCount: number) => string;
    step1Card1Title: string;
    step1Card1Body: (maxSignals: number) => string;
    step1Card2Title: string;
    step1Card2Body: string;
    nextToStep2: string;
    step2ModeTitle: string;
    step2ModeIntro: string;
    step2ModeFast: string;
    step2ModeSlow: string;
    step2ModeSelfPaced: string;
    step2Shot1Caption: string;
    step2Shot2Caption: string;
    step2SliderTitle: string;
    step2SliderBody: string;
    backBtn: string;
    nextToStep3: string;
    step3Pay1Title: string;
    step3Pay1Body: (basePayStr: string) => string;
    step3Pay2Title: string;
    step3Pay2Intro: (budgetStr: string) => string;
    step3LowTitle: (amtStr: string, feeStr: string) => string;
    step3LowExample: () => {
      header: string;
      rightLabel: string;
      rightEq: string;
      wrongLabel: string;
      wrongEq: string;
    };
    step3HighTitle: (amtStr: string, feeStr: string) => string;
    step3HighExample: () => {
      header: string;
      rightLabel: string;
      rightEq: string;
      wrongLabel: string;
      wrongEq: string;
    };
    step3BeliefTitle: string;
    step3BeliefIncBody: (bonusStr: string) => string;
    step3BeliefNoIncBody: (bonusStr: string) => string;
    showFormula: string;
    hideFormula: string;
    formulaText: string;
    nextToStep4: string;
    quizMissingError: string;
    quizWrongError: (attempts: number) => string;
    reviewPayoffsBtn: string;
    startingPracticeBtn: string;
    submitQuizBtn: string;
    questions: {
      q1: { q: string; opts: [string, string, string] };
      q2: { q: string; opts: [string, string, string] };
      q3: { q: string; opts: [string, string, string] };
      q4: { q: string; opts: [string, string, string] };
      q5_inc: { q: string; opts: [string, string, string] };
      q5_noinc: { q: string; opts: [string, string, string] };
    };
    images: {
      auto: string;
      selfPaced: string;
      feedback: string;
    };
  };
  trial: {
    practiceBadge: (idx: number, total: number) => string;
    mainBadge: (idx: number, total: number) => string;
    supplyLabel: string;
    supplyFast: string;
    supplySlow: string;
    supplySelfPaced: string;
    prizeLabel: string;
    stakeHigh: string;
    stakeLow: string;
    beliefBonusInc: string;
    beliefBonusFlat: (amtStr: string) => string;
    priorTitle: string;
    cardA: string;
    cardB: string;
    accuracyTitle: string;
    accuracyValue: (pct: number) => string;
    accuracySub: string;
    payoffTitle: string;
    feePerSignal: (feeStr: string, seen: number, max: number) => string;
    ifRight: string;
    ifWrong: string;
    signalsForA: string;
    signalsForB: string;
    maxSignalsReached: string;
    drawNextSignal: (feeStr: string) => string;
    emptySelfPaced: string;
    emptyAuto: string;
    reportTitle: string;
    reportSub: string;
    cardAChance: string;
    cardBChance: string;
    leaningA: string;
    leaningB: string;
    evenSplit: string;
    tick100A: string;
    tick75A: string;
    tick50: string;
    tick75B: string;
    tick100B: string;
    chooseABtn: string;
    chooseBBtn: string;
    guardTitle: string;
    guardBody: (
      favoredCard: "A" | "B",
      aPct: number,
      bPct: number,
      clickedCard: "A" | "B"
    ) => string;
    guardPauseNote: string;
    guardGoBack: string;
    guardConfirm: (card: "A" | "B") => string;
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
    dataInspectorLink: "Data Inspector (/admin)",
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
    instructions: {
      headerEyebrow: "Instructions & Comprehension Check",
      stepOf: (s, tot, title) => `Step ${s} of ${tot}: ${title}`,
      stepTitles: [
        "Screen Layout & Hidden Winning Card",
        "Signal Speeds, Mouse Slider & Submitting",
        "Payoffs & Worked Examples",
        "Comprehension Quiz",
      ],
      step1Intro: (p, m) =>
        `You will complete ${p} practice rounds followed by ${m} main rounds (about 12–15 minutes total). Below is an example of the actual screen you will see during an automatic round:`,
      step1Card1Title: "1. How Winning Cards & Signals Are Generated",
      step1Card1Body: (maxSignals) =>
        `At the start of each round, the computer secretly chooses Card A or Card B as the true winner using the Prior Probability (either 50% / 50% or 80% / 20%). Each subsequent signal (up to ${maxSignals} per round) is drawn independently and matches the true winning card 70% of the time (meaning about 30% of signals point to the other card purely by chance).`,
      step1Card2Title: "2. Combining Prior Probability & Signals",
      step1Card2Body:
        "Both pieces of information matter. Start from the Prior Probability (for instance, an 80% prior gives Card B a strong initial head start), then update as Card A and Card B signals arrive. Repeated signals for one card shift the odds in its favour, while a single opposite signal only pulls the odds partially back.",
      nextToStep2: "Next: Signal Speeds & Slider →",
      step2ModeTitle: "1. Three Signal Arrival Modes",
      step2ModeIntro: "Each round specifies its signal speed in the top bar:",
      step2ModeFast: "Fast Auto (1.0s): a new signal arrives automatically every 1.0 second.",
      step2ModeSlow: "Slow Auto (4.0s): a new signal arrives automatically every 4.0 seconds.",
      step2ModeSelfPaced:
        "Self-Paced: signals arrive only when you click the Draw Next Signal button (shown below).",
      step2Shot1Caption: "Self-Paced Mode & Slider Leaning Left (Card A)",
      step2Shot2Caption: "Outcome Screen After Submitting a Card",
      step2SliderTitle: "2. Mouse Probability Slider & Independent Choice Buttons",
      step2SliderBody:
        "At the start of each round, the slider begins at the prior probability. Drag or click with your mouse (left = blue Card A, right = red Card B) to report how likely each card is to be the winner. Moving the slider to 100% does not end the round—you always finish by clicking Stop & Choose Card A or Stop & Choose Card B. (If your slider favours one card but you click the opposite button, a quick confirmation check will pause signals so you can avoid accidental misclicks.)",
      backBtn: "← Back",
      nextToStep3: "Next: Payoffs & Examples →",
      step3Pay1Title: "1. Fixed Base Pay + Two Separate Random Bonuses",
      step3Pay1Body: (basePayStr) =>
        `Completing the study earns ${basePayStr} base pay. At the end, the computer randomly selects one main round for your Card Choice Bonus, and determines your Forecast Bonus separately so the two cannot interfere.`,
      step3Pay2Title: "2. Card Choice Bonus (Stakes & Signal Fees)",
      step3Pay2Intro: (budgetStr) =>
        `Every round starts with a ${budgetStr} round budget and has either:`,
      step3LowTitle: (amtStr, feeStr) =>
        `Low Stake: ${amtStr} Prize (${feeStr}/signal)`,
      step3LowExample: () => ({
        header: "Example (5 signals seen, total fee $0.20):",
        rightLabel: "If right:",
        rightEq: "$2.40 + $2.00 − $0.20 = $4.20",
        wrongLabel: "If wrong:",
        wrongEq: "$2.40 + $0.00 − $0.20 = $2.20",
      }),
      step3HighTitle: (amtStr, feeStr) =>
        `High Stake: ${amtStr} Prize (${feeStr}/signal)`,
      step3HighExample: () => ({
        header: "Example (4 signals seen, total fee $0.48):",
        rightLabel: "If right:",
        rightEq: "$2.40 + $6.00 − $0.48 = $7.92",
        wrongLabel: "If wrong:",
        wrongEq: "$2.40 + $0.00 − $0.48 = $1.92",
      }),
      step3BeliefTitle: "3. Your Forecast Bonus Condition",
      step3BeliefIncBody: (bonusStr) =>
        `For your Forecast Bonus, the computer selects a different random main round and a random moment during that round, and compares your slider report at that moment to the true winning card (independent of which card button you clicked). Your chance of winning an extra ${bonusStr} is strictly highest when your slider reports your true best estimate of the probabilities.`,
      step3BeliefNoIncBody: (bonusStr) =>
        `Regardless of your slider positions, you will receive a flat ${bonusStr} Forecast Completion Bonus upon finishing the study. Please still use the slider to record your current probability judgment during each round before choosing a card.`,
      showFormula: "Show exact formula details",
      hideFormula: "Hide formula details",
      formulaText:
        "Binarized Scoring Rule (BSR): Win probability = 1 − (b − I[trueState = B])², where b ∈ [0, 1] is your reported probability for Card B at the randomly drawn instant t*.",
      nextToStep4: "Next: Comprehension Quiz →",
      quizMissingError: "Please answer all 5 comprehension questions before continuing.",
      quizWrongError: (attempts) =>
        `One or more answers are incorrect (Attempt ${attempts}). Please review the rules carefully and try again.`,
      reviewPayoffsBtn: "← Review Payoffs",
      startingPracticeBtn: "Starting Practice...",
      submitQuizBtn: "Submit & Start Practice",
      questions: {
        q1: {
          q: "1. Suppose Card B is actually the hidden winning card in a round. What will the arriving signals look like?",
          opts: [
            "Every signal will definitely say Card B.",
            "Each signal independently has a 70% chance of saying Card B and a 30% chance of saying Card A, so some Card A signals can still appear by chance.",
            "Half of the signals will always say Card A and half will always say Card B.",
          ],
        },
        q2: {
          q: "2. Suppose a round starts with Prior Probability Card A 20% / Card B 80%, and the very first signal says Card A. How should you combine both pieces of information?",
          opts: [
            "Ignore the Prior Probability completely and conclude Card A is now almost certain to win.",
            "Ignore the Card A signal completely because the Prior Probability already favoured Card B.",
            "Weigh both together: the Card A signal shifts the odds somewhat toward Card A, while the 80% prior still favours Card B overall.",
          ],
        },
        q3: {
          q: "3. How does observing each additional signal affect your Card Choice payoff if that round is selected?",
          opts: [
            "Each signal observed deducts a fixed small fee ($0.04 in Low Stake, $0.12 in High Stake) from the round's $2.40 budget, whether your final card choice is right or wrong.",
            "Signals are completely free as long as you answer within 30 seconds.",
            "Each signal increases the stake size.",
          ],
        },
        q4: {
          q: "4. How do you finalize your card decision in a round?",
          opts: [
            "Moving the probability slider all the way to 100% Card A or 100% Card B automatically submits your choice.",
            "You use the mouse slider to report your probability, and click 'Stop & Choose Card A' or 'Stop & Choose Card B' when ready.",
            "The round automatically ends after 4 signals.",
          ],
        },
        q5_inc: {
          q: "5. For your probability-slider reports, which strategy gives you the highest chance of winning the Forecast Bonus?",
          opts: [
            "Always leave the slider at 50% regardless of the signals.",
            "Always push the slider to 100% Card A or 100% Card B immediately.",
            "Move the slider with your mouse to reflect your true best estimate of the probability of each card winning.",
          ],
        },
        q5_noinc: {
          q: "5. In your assigned condition, how is your Forecast Completion Bonus determined?",
          opts: [
            "It is a flat completion bonus regardless of your slider positions, while we ask you to keep the slider updated with your current probability judgment.",
            "It depends on ranking above 50% of other participants.",
            "It is deducted if you move the slider more than once.",
          ],
        },
      },
      images: {
        auto: "/guide/screen-auto.png",
        selfPaced: "/guide/screen-selfpaced.png",
        feedback: "/guide/screen-feedback.png",
      },
    },
    trial: {
      practiceBadge: (idx, total) => `Practice ${idx} / ${total}`,
      mainBadge: (idx, total) => `Round ${idx} / ${total}`,
      supplyLabel: "Supply:",
      supplyFast: "Fast Auto (1.0s)",
      supplySlow: "Slow Auto (4.0s)",
      supplySelfPaced: "Self-Paced",
      prizeLabel: "Prize:",
      stakeHigh: "High",
      stakeLow: "Low",
      beliefBonusInc: "Forecast Bonus: Accuracy-Based",
      beliefBonusFlat: (amtStr) => `Forecast Bonus: Flat (${amtStr})`,
      priorTitle: "Prior Probability",
      cardA: "Card A",
      cardB: "Card B",
      accuracyTitle: "Signal Accuracy",
      accuracyValue: (pct) => `${pct}% Match`,
      accuracySub: "Each signal matches the winning card 70% of the time.",
      payoffTitle: "Round Payoff & Signal Fee",
      feePerSignal: (feeStr, seen, max) =>
        `Fee: ${feeStr}/signal (${seen}/${max} seen)`,
      ifRight: "If right:",
      ifWrong: "If wrong:",
      signalsForA: "Signals for Card A",
      signalsForB: "Signals for Card B",
      maxSignalsReached: "Max 20 Signals Reached",
      drawNextSignal: (feeStr) => `Draw Next Signal (-${feeStr})`,
      emptySelfPaced:
        "No signals drawn yet. Click 'Draw Next Signal' or choose a card now.",
      emptyAuto: "Waiting for first signal arrival...",
      reportTitle: "Your Probability Report",
      reportSub:
        "Drag or click the slider with your mouse, then stop and choose a card when ready.",
      cardAChance: "Card A Chance",
      cardBChance: "Card B Chance",
      leaningA: "← Leaning Card A",
      leaningB: "Leaning Card B →",
      evenSplit: "50% / 50% Even",
      tick100A: "100% Card A",
      tick75A: "75% A / 25% B",
      tick50: "50% / 50%",
      tick75B: "25% A / 75% B",
      tick100B: "100% Card B",
      chooseABtn: "← Stop & Choose Card A",
      chooseBBtn: "Stop & Choose Card B →",
      guardTitle: "Confirm Your Card Choice",
      guardBody: (fav, aPct, bPct, clicked) =>
        `Your probability slider currently favours Card ${fav} (${aPct}% Card A / ${bPct}% Card B), but you clicked Stop & Choose Card ${clicked}.`,
      guardPauseNote:
        "Signal arrivals are paused while this message is open. Would you like to go back or confirm your choice?",
      guardGoBack: "Go Back & Adjust",
      guardConfirm: (card) => `Yes, Choose Card ${card}`,
      feedbackCorrect: "Correct Choice!",
      feedbackIncorrect: "Incorrect Choice",
      feedbackHeadline: (trueCard, chosenCard) =>
        `The winning card was Card ${trueCard}. You chose Card ${chosenCard}.`,
      feedbackSignals: "Signals observed:",
      feedbackNetPayoff: "Net choice payoff if this round is drawn:",
      feedbackPracticeNote: " (Practice round — not counted for payment)",
      nextFinishPractice: "Finish Practice & Start Main Rounds →",
      nextViewSummary: "View Final Payoff Summary →",
      nextRound: "Continue to Next Round →",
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
    dataInspectorLink: "データ管理 (/admin)",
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
    instructions: {
      headerEyebrow: "実験説明と理解度確認",
      stepOf: (s, tot, title) => `ステップ ${s} / ${tot}：${title}`,
      stepTitles: [
        "画面の構成と当たりカードの決まり方",
        "シグナルの配信速度・スライダー操作・回答方法",
        "報酬の仕組みと計算例",
        "理解度確認テスト",
      ],
      step1Intro: (p, m) =>
        `本実験は ${p} 回の練習ラウンドと、それに続く ${m} 回の本番ラウンドで構成されています（所要時間は全体で約12〜15分です）。以下は自動配信ラウンド中の実際の実験画面の例です：`,
      step1Card1Title: "1. 当たりカードとシグナルの生成方法",
      step1Card1Body: (maxSignals) =>
        `各ラウンドの最初に、コンピュータが画面上部の「事前確率」（50% / 50% または 80% / 20%）に従ってカードAまたはカードBの一方を秘密裏に当たりカードに選びます。その後届く各シグナル（1ラウンド最大 ${maxSignals} 回）は毎回独立に抽選され、70% の確率で当たりカードを示し、30% の確率で外れカードを示します。`,
      step1Card2Title: "2. 事前確率とシグナルをどう組み合わせて判断するか",
      step1Card2Body:
        "事前確率とシグナルの両方が手がかりになります。まず事前確率を出発点とし（例えば事前確率80%ならカードBが大きく有利な状態から始まります）、その後届くカードA・カードBのシグナルを見て判断を更新します。一方のシグナルが続けばそちらの確信度が高まり、逆向きのシグナルが1つ出てもそれまでの根拠と合わせて判断します。",
      nextToStep2: "次へ：シグナル速度とスライダー操作 →",
      step2ModeTitle: "1. 3種類のシグナル配信モード",
      step2ModeIntro: "各ラウンドの上部バーに、その回のシグナル配信方式が表示されます：",
      step2ModeFast: "高速自動（1.0秒）：1.0秒ごとに自動で新しいシグナルが1つ届きます。",
      step2ModeSlow: "低速自動（4.0秒）：4.0秒ごとに自動で新しいシグナルが1つ届きます。",
      step2ModeSelfPaced:
        "自己ペース：「次のシグナルを引く」ボタンを押したときだけ新しいシグナルが届きます（下図参照）。",
      step2Shot1Caption: "自己ペースモード＆スライダーがカードA寄り（左）の例",
      step2Shot2Caption: "カード選択後の結果フィードバック画面",
      step2SliderTitle: "2. マウス操作スライダーと独立した選択ボタン",
      step2SliderBody:
        "各ラウンド開始時、スライダーは事前確率の位置から始まります。マウスでドラッグまたはクリックし（左＝青のカードA、右＝赤のカードB）、現在の勝率予想を動かしてください。スライダーを端（100%）まで動かしても自動提出はされません。回答を確定するときは、必ず下部の「停止してカードAを選ぶ」または「停止してカードBを選ぶ」ボタンを押してください。（スライダーが指す側と逆のボタンを押したときは、誤操作防止の確認画面が表示され、その間シグナル配信は一時停止します。）",
      backBtn: "← 戻る",
      nextToStep3: "次へ：報酬の計算方法と例 →",
      step3Pay1Title: "1. 固定参加報酬 ＋ 2つの独立した抽選ボーナス",
      step3Pay1Body: (basePayStr) =>
        `実験を最後まで完了すると、固定参加報酬 ${basePayStr} が支払われます。終了時にコンピュータが本番ラウンドの中から「カード選択ボーナス」用の1ラウンドを無作為に選び、それとは別に「確率予想ボーナス」を決定するため、2つの報酬が互いに干渉することはありません。`,
      step3Pay2Title: "2. カード選択ボーナス（賞金額とシグナル観察費用）",
      step3Pay2Intro: (budgetStr) =>
        `各ラウンドには ${budgetStr} のラウンド初期予算が与えられ、賞金は以下の2パターンのどちらかになります：`,
      step3LowTitle: (amtStr, feeStr) =>
        `低賞金：正解賞金 ${amtStr}（シグナル1回につき ${feeStr}）`,
      step3LowExample: () => ({
        header: "計算例（シグナルを5回観察した場合、合計費用 ¥30）：",
        rightLabel: "正解の場合：",
        rightEq: "¥360 + ¥300 − ¥30 = ¥630",
        wrongLabel: "不正解の場合：",
        wrongEq: "¥360 + ¥0 − ¥30 = ¥330",
      }),
      step3HighTitle: (amtStr, feeStr) =>
        `高賞金：正解賞金 ${amtStr}（シグナル1回につき ${feeStr}）`,
      step3HighExample: () => ({
        header: "計算例（シグナルを4回観察した場合、合計費用 ¥72）：",
        rightLabel: "正解の場合：",
        rightEq: "¥360 + ¥900 − ¥72 = ¥1,188",
        wrongLabel: "不正解の場合：",
        wrongEq: "¥360 + ¥0 − ¥72 = ¥288",
      }),
      step3BeliefTitle: "3. あなたの確率予想ボーナスの条件",
      step3BeliefIncBody: (bonusStr) =>
        `確率予想ボーナスでは、カード選択ボーナスとは別の本番ラウンドと、そのラウンド中のランダムな1時点が抽選され、その時点のスライダー報告値と「実際の当たりカード」（あなたが選んだボタンではなく真の正解）を比較します。追加ボーナス ${bonusStr} を獲得する確率は、各時点であなたが本当だと思う確率をそのまま報告したときに最も高くなります。`,
      step3BeliefNoIncBody: (bonusStr) =>
        `あなたのグループでは、スライダーの位置にかかわらず、実験完了時に一律 ${bonusStr} の完了ボーナスが支払われます。各ラウンドでは、カードを選ぶ前に現在の勝率予想をスライダーで記録してください。`,
      showFormula: "正確な計算式を表示",
      hideFormula: "計算式を隠す",
      formulaText:
        "二値化スコアリングルール（BSR）：当選確率 = 1 − (b − I[真の当たり = B])²（b ∈ [0, 1] は抽選時点 t* におけるカードBの報告確率）。",
      nextToStep4: "次へ：理解度確認テスト →",
      quizMissingError: "続行する前に全5問に回答してください。",
      quizWrongError: (attempts) =>
        `不正解の設問があります（${attempts}回目）。説明をよく読み直して再度回答してください。`,
      reviewPayoffsBtn: "← 報酬ルールを見直す",
      startingPracticeBtn: "練習を開始中...",
      submitQuizBtn: "回答を送信して練習を開始",
      questions: {
        q1: {
          q: "1. あるラウンドで、実際の当たりカードが「カードB」だったとします。このとき届くシグナルはどのようになりますか？",
          opts: [
            "届くシグナルはすべて必ずカードBになる。",
            "各シグナルは毎回独立に70%の確率でカードB、30%の確率でカードAになるため、偶然カードAのシグナルが混ざることもある。",
            "半分が必ずカードA、半分が必ずカードBになる。",
          ],
        },
        q2: {
          q: "2. 事前確率が「カードA 20% / カードB 80%」のラウンドで、最初のシグナルが「カードA」だったとします。2つの情報をどう組み合わせるべきですか？",
          opts: [
            "事前確率を完全に無視して、カードAがほぼ確実に当たりだと判断する。",
            "事前確率が80%でカードB有利なので、カードAのシグナルは完全に無視する。",
            "両方を合わせて考える：カードAのシグナル1回でカードA側の確率は少し上がるが、元の80%の事前確率により依然としてカードBが有利である。",
          ],
        },
        q3: {
          q: "3. そのラウンドがカード選択ボーナスに選ばれた場合、シグナルを追加で1回観察すると報酬はどうなりますか？",
          opts: [
            "最終選択が正解か不正解かにかかわらず、ラウンド予算（¥360）から1回あたり一定の手数料（低賞金 ¥6、高賞金 ¥18）が差し引かれる。",
            "30秒以内に回答すればシグナル費用は無料になる。",
            "シグナルを見るたびに賞金額が増える。",
          ],
        },
        q4: {
          q: "4. 各ラウンドで最終的なカードの選択を確定するにはどうしますか？",
          opts: [
            "スライダーを100%カードAまたは100%カードBまで動かすと自動的に確定する。",
            "マウスでスライダーを動かして確率を報告し、準備ができたら「停止してカードAを選ぶ」または「停止してカードBを選ぶ」ボタンを押す。",
            "シグナルが4回出ると自動的に終了する。",
          ],
        },
        q5_inc: {
          q: "5. スライダーによる確率報告で、確率予想ボーナスを獲得する可能性を最も高くする方法はどれですか？",
          opts: [
            "シグナルに関係なく常に50%のままにしておく。",
            "最初からすぐに100%カードAまたは100%カードBに振り切る。",
            "各時点で自分が本当にもっともらしいと思う確率をそのままマウススライダーで報告する。",
          ],
        },
        q5_noinc: {
          q: "5. あなたの条件では、確率予想に関する完了ボーナスはどのように決まりますか？",
          opts: [
            "スライダーの位置にかかわらず一律の完了ボーナスが支払われるが、各ラウンドで現在の勝率予想をスライダーで記録する。",
            "他の参加者より上位50%に入ると支払われる。",
            "スライダーを2回以上動かすと減額される。",
          ],
        },
      },
      images: {
        auto: "/guide/ja/screen-auto.png",
        selfPaced: "/guide/ja/screen-selfpaced.png",
        feedback: "/guide/ja/screen-feedback.png",
      },
    },
    trial: {
      practiceBadge: (idx, total) => `練習 ${idx} / ${total}`,
      mainBadge: (idx, total) => `本番 ${idx} / ${total}`,
      supplyLabel: "配信：",
      supplyFast: "高速自動 (1.0秒)",
      supplySlow: "低速自動 (4.0秒)",
      supplySelfPaced: "自己ペース",
      prizeLabel: "賞金：",
      stakeHigh: "高賞金",
      stakeLow: "低賞金",
      beliefBonusInc: "予想ボーナス：正確さ連動",
      beliefBonusFlat: (amtStr) => `予想ボーナス：一律 (${amtStr})`,
      priorTitle: "事前確率",
      cardA: "カードA",
      cardB: "カードB",
      accuracyTitle: "シグナル精度",
      accuracyValue: (pct) => `一致率 ${pct}%`,
      accuracySub: "各シグナルは70%の確率で当たりカードと一致します。",
      payoffTitle: "ラウンド報酬とシグナル費用",
      feePerSignal: (feeStr, seen, max) =>
        `費用：${feeStr}/回（${seen}/${max} 回観察）`,
      ifRight: "正解時：",
      ifWrong: "不正解時：",
      signalsForA: "カードAのシグナル数",
      signalsForB: "カードBのシグナル数",
      maxSignalsReached: "上限20回に到達",
      drawNextSignal: (feeStr) => `次のシグナルを引く (-${feeStr})`,
      emptySelfPaced:
        "まだシグナルはありません。「次のシグナルを引く」を押すか、このままカードを選んでください。",
      emptyAuto: "最初のシグナルを待っています...",
      reportTitle: "あなたの確率報告",
      reportSub:
        "マウスでスライダーをドラッグまたはクリックし、決断できたら下のボタンでカードを選んでください。",
      cardAChance: "カードAの勝率予想",
      cardBChance: "カードBの勝率予想",
      leaningA: "← カードA寄り",
      leaningB: "カードB寄り →",
      evenSplit: "50% / 50% 五分",
      tick100A: "100% カードA",
      tick75A: "75% A / 25% B",
      tick50: "50% / 50%",
      tick75B: "25% A / 75% B",
      tick100B: "100% カードB",
      chooseABtn: "← 停止してカードAを選ぶ",
      chooseBBtn: "停止してカードBを選ぶ →",
      guardTitle: "選択内容の確認",
      guardBody: (fav, aPct, bPct, clicked) =>
        `現在のスライダーは カード${fav} 寄り（カードA ${aPct}% / カードB ${bPct}%）を示していますが、「停止してカード${clicked}を選ぶ」が押されました。`,
      guardPauseNote:
        "この確認画面が開いている間、シグナル配信は一時停止しています。戻って調整しますか？それともこのまま確定しますか？",
      guardGoBack: "戻って調整する",
      guardConfirm: (card) => `はい、カード${card}を選ぶ`,
      feedbackCorrect: "正解です！",
      feedbackIncorrect: "不正解です",
      feedbackHeadline: (trueCard, chosenCard) =>
        `当たりは カード${trueCard} でした。あなたの選択は カード${chosenCard} です。`,
      feedbackSignals: "観察したシグナル数：",
      feedbackNetPayoff: "このラウンドが抽選された場合の選択報酬：",
      feedbackPracticeNote: "（練習ラウンドのため実際の報酬には含まれません）",
      nextFinishPractice: "練習を終えて本番ラウンドへ進む →",
      nextViewSummary: "最終報酬の結果を見る →",
      nextRound: "次のラウンドへ進む →",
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
