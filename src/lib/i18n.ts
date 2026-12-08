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
    headerEyebrow: string;
    stepOf: (step: number, total: number, title: string) => string;
    stepTitles: [string, string, string, string];
    step1Intro: (practiceCount: number, mainCount: number) => string;
    callouts: {
      c1Title: string;
      c1Body: string;
      c2Title: string;
      c2Body: string;
      c3Title: string;
      c3Body: string;
      c4Title: string;
      c4Body: string;
    };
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
    step2ReadyNote: string;
    step2Shot1Caption: string;
    step2Shot2Caption: string;
    step2SliderTitle: string;
    step2SliderBody: string;
    backBtn: string;
    nextToStep3: string;
    step3Pay1Title: string;
    step3Pay1Body: (basePayStr: string) => string;
    step3Pay2Title: string;
    step3Pay2PlainIntro: (budgetStr: string) => string;
    step3NoMathBanner: string;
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
    step3BeliefIntuitionNote: string;
    step3BeliefNoIncBody: (bonusStr: string) => string;
    showFormula: string;
    hideFormula: string;
    formulaText: string;
    nextToStep4: string;
    quizMissingError: string;
    quizWrongError: (wrongCount: number, attempts: number) => string;
    quizCorrectBadge: string;
    quizIncorrectBadge: string;
    reviewPayoffsBtn: string;
    startingPracticeBtn: string;
    submitQuizBtn: string;
    questions: {
      q1: QuizQuestionItem;
      q2: QuizQuestionItem;
      q3: QuizQuestionItem;
      q4: QuizQuestionItem;
      q5_inc: QuizQuestionItem;
      q5_noinc: QuizQuestionItem;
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
    supplyFast: string;
    supplySlow: string;
    supplySelfPaced: string;
    accuracyQuietBadge: (pct: number) => string;
    beliefBonusInc: string;
    beliefBonusFlat: (amtStr: string) => string;
    priorTitle: string;
    priorEvenTag: string;
    priorFavoursTag: (card: "A" | "B", pct: number) => string;
    cardA: string;
    cardB: string;
    payoffTitle: string;
    stakeBadgeHigh: (prizeStr: string) => string;
    stakeBadgeLow: (prizeStr: string) => string;
    feeSubline: (feeStr: string, seen: number, max: number) => string;
    ifRight: string;
    ifWrong: string;
    readyGateTitle: string;
    readyGateSub: (modeText: string) => string;
    startRoundBtn: string;
    signalsForA: string;
    signalsForB: string;
    latestBadge: string;
    nextSignalIn: (secStr: string) => string;
    allSignalsDoneBanner: (max: number) => string;
    maxSignalsReached: string;
    drawNextSignal: (feeStr: string) => string;
    emptySelfPaced: string;
    emptyAuto: string;
    reportTitle: string;
    reportSub: string;
    priorMarkerLabel: (pctA: number, pctB: number) => string;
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
      body2: "Before starting each round, take a moment to check the round's starting Prior Probability, Stake, and Signal Speed at the top, then click Start Round.",
      bullet1: "Every main round is eligible to be randomly drawn for your real cash bonuses.",
      bullet2: "The top-right box calculates your live 'If right / If wrong' payoff automatically—no mental math needed.",
      startMainBtn: "Start Main Round 1 →",
    },
    instructions: {
      headerEyebrow: "Instructions & Comprehension Check",
      stepOf: (s, tot, title) => `Step ${s} of ${tot}: ${title}`,
      stepTitles: [
        "Screen Layout & How Signals Work",
        "Signal Speeds, Mouse Slider & Submitting",
        "Payoffs (Auto-Calculated on Screen)",
        "Quick Comprehension Check",
      ],
      step1Intro: (p, m) =>
        `You will play ${p} practice rounds followed by ${m} main rounds (~12–15 minutes). Here is how to read the round screen at a glance:`,
      callouts: {
        c1Title: "① Starting Prior Odds (Left Box)",
        c1Body: "Shows each card's starting chance of being the true winner before any signals arrive (either 50% / 50% or 80% / 20%).",
        c2Title: "② Live Net Payoff (Right Box)",
        c2Body: "Automatically updates your exact payout 'If right' and 'If wrong' after every signal—you never need to calculate fees yourself.",
        c3Title: "③ Signal Tally & Latest Clue (Middle)",
        c3Body: "Left blue counter = Card A clues; right red counter = Card B clues. The newest signal is highlighted with a NEW badge.",
        c4Title: "④ Probability Slider & Stop Buttons (Bottom)",
        c4Body: "Drag the slider toward the card you think is ahead (the ▲ Prior mark shows where the round started), then click a Stop & Choose button.",
      },
      step1Card1Title: "How the Winning Card & 70%-Accurate Signals Work",
      step1Card1Body: (maxSignals) =>
        `At the start of a round, the computer secretly picks Card A or Card B using ① Prior Probability. Each signal (up to ${maxSignals} per round) is drawn independently and matches the true winning card 70% of the time—meaning 30% of signals point to the wrong card purely by chance.`,
      step1Card2Title: "How to Combine Prior Odds + Signals",
      step1Card2Body:
        "Use both together! Start from the Prior Probability (an 80% prior gives that card a big initial lead), then adjust as signals arrive. More signals for one card strengthen its case, while a single opposite signal only pulls the odds partially back.",
      nextToStep2: "Next: Signal Speeds & Slider →",
      step2ModeTitle: "1. Three Signal Arrival Speeds",
      step2ModeIntro: "At the start of each round, you can inspect the round setup calmly and click Start Round. Signals then arrive in one of three modes:",
      step2ModeFast: "Fast Auto (1.0s): a new signal arrives every 1.0 second (with a live progress bar).",
      step2ModeSlow: "Slow Auto (4.0s): a new signal arrives every 4.0 seconds (with a live progress bar so you know it is counting down).",
      step2ModeSelfPaced:
        "Self-Paced: signals only appear when you click Draw Next Signal.",
      step2ReadyNote: "Once all 20 signals have appeared in a round, no more fees are charged and a banner will remind you to make your choice.",
      step2Shot1Caption: "Self-Paced Mode & Slider Leaning Left (Card A)",
      step2Shot2Caption: "Outcome Screen After Choosing a Card",
      step2SliderTitle: "2. Mouse Slider & Independent Stop Buttons",
      step2SliderBody:
        "Drag or click the slider with your mouse (blue left = Card A, red right = Card B). Pulling the slider to 100% does NOT end the round—you always finish by clicking Stop & Choose Card A or Stop & Choose Card B. If you accidentally click the opposite button from your slider, a pause popup lets you go back without losing time.",
      backBtn: "← Back",
      nextToStep3: "Next: How Payoffs Work →",
      step3Pay1Title: "1. Guaranteed Base Pay + Two Independent Bonuses",
      step3Pay1Body: (basePayStr) =>
        `You earn ${basePayStr} fixed base pay for finishing. In addition, the computer randomly picks one main round for your Card Choice Bonus and determines your Forecast Bonus separately.`,
      step3Pay2Title: "2. Card Choice Bonus (Simple Rule)",
      step3Pay2PlainIntro: (budgetStr) =>
        `In every round, we give you a ${budgetStr} starting round budget to cover signal viewing fees. Each signal you view deducts a tiny fee from that budget. If you pick the winning card, you win the round's Prize on top of your remaining budget; if wrong, you still keep your remaining budget!`,
      step3NoMathBanner:
        "No mental math needed: The top-right box on your screen updates 'If right' and 'If wrong' automatically after every signal.",
      step3LowTitle: (amtStr, feeStr) =>
        `Low Stake: +${amtStr} Prize (${feeStr} fee per signal)`,
      step3LowExample: () => ({
        header: "Example after viewing 5 signals (fees = $0.20 left $2.20 budget):",
        rightLabel: "Pick right card:",
        rightEq: "$2.20 remaining budget + $2.00 prize = $4.20",
        wrongLabel: "Pick wrong card:",
        wrongEq: "$2.20 remaining budget + $0.00 = $2.20",
      }),
      step3HighTitle: (amtStr, feeStr) =>
        `High Stake: +${amtStr} Prize (${feeStr} fee per signal)`,
      step3HighExample: () => ({
        header: "Example after viewing 4 signals (fees = $0.48 left $1.92 budget):",
        rightLabel: "Pick right card:",
        rightEq: "$1.92 remaining budget + $6.00 prize = $7.92",
        wrongLabel: "Pick wrong card:",
        wrongEq: "$1.92 remaining budget + $0.00 = $1.92",
      }),
      step3BeliefTitle: "3. Forecast Bonus (Slider Accuracy)",
      step3BeliefIncBody: (bonusStr) =>
        `The computer picks a different random main round and a random moment during that round, comparing your slider position at that moment against the true winning card (regardless of which card button you clicked at the end) for a ${bonusStr} bonus.`,
      step3BeliefIntuitionNote:
        "No math formulas needed: You do NOT need to calculate exact textbook probabilities—simply move the slider to honestly reflect your intuitive confidence at the moment, and your chance of winning is maximized!",
      step3BeliefNoIncBody: (bonusStr) =>
        `In your group, you receive a guaranteed flat ${bonusStr} Forecast Completion Bonus upon finishing, independent of slider positions. Please still move the slider to record your honest probability judgment before choosing a card.`,
      showFormula: "Optional: Show exact mathematical scoring formula",
      hideFormula: "Hide mathematical formula",
      formulaText:
        "Binarized Scoring Rule (BSR): Win probability = 1 − (b − I[trueState = B])², where b ∈ [0, 1] is your reported probability for Card B at the randomly drawn instant t*.",
      nextToStep4: "Next: Quick Check →",
      quizMissingError: "Please select an answer for all 5 questions.",
      quizWrongError: (wrongCount, attempts) =>
        `${wrongCount} answer(s) need correction (Attempt ${attempts}). Check the red explanation box(es) below and update your selection.`,
      quizCorrectBadge: "✓ Correct",
      quizIncorrectBadge: "✗ Please review:",
      reviewPayoffsBtn: "← Back to Payoffs",
      startingPracticeBtn: "Starting Practice...",
      submitQuizBtn: "Check Answers & Start Practice",
      questions: {
        q1: {
          q: "1. Suppose Card B is secretly the true winning card in a round. What signals can appear?",
          opts: [
            "Every signal will definitely say Card B.",
            "Each signal independently has a 70% chance of saying Card B and a 30% chance of saying Card A, so occasional Card A signals can still appear.",
            "Signals always alternate A, B, A, B.",
          ],
          explanation:
            "Signals have 70% accuracy (30% noise), so even when Card B is the true winner, about 3 in 10 signals can randomly show Card A.",
        },
        q2: {
          q: "2. A round starts with Prior Probability Card A 20% / Card B 80%, and the first signal shows Card A. How should you interpret this?",
          opts: [
            "Ignore the 80% prior completely—Card A is now almost sure to win.",
            "Ignore the Card A signal completely—signals never matter when the prior is 80%.",
            "Combine both: the Card A signal pulls the odds somewhat toward Card A, while the strong 80% prior still keeps Card B ahead overall.",
          ],
          explanation:
            "Good judgment combines both the starting Prior Probability and the arriving signals rather than ignoring either one.",
        },
        q3: {
          q: "3. How do signal fees affect your Card Choice Bonus on the selected round?",
          opts: [
            "Each signal viewed deducts a small fee ($0.04 Low / $0.12 High) from the round's $2.40 starting budget, whether your final choice is right or wrong.",
            "Signals are completely free unless you view all 20.",
            "Viewing more signals increases the prize amount.",
          ],
          explanation:
            "Every signal deducts its fee from the $2.40 round budget (shown live in the top-right 'If right / If wrong' display), creating a trade-off between gathering more clues and saving fees.",
        },
        q4: {
          q: "4. How do you submit your final card choice to end a round?",
          opts: [
            "Dragging the slider to 100% automatically submits that card.",
            "Use the mouse slider to report your probability, and click 'Stop & Choose Card A' or 'Stop & Choose Card B' when ready.",
            "You must always wait for all 20 signals before choosing.",
          ],
          explanation:
            "The slider only reports your probability forecast; a round ends only when you click 'Stop & Choose Card A' or 'Stop & Choose Card B'.",
        },
        q5_inc: {
          q: "5. What is the best way to use the probability slider to maximize your Forecast Bonus chance?",
          opts: [
            "Leave it at 50% the entire time.",
            "Always push it to 100% immediately.",
            "Move it with your mouse to reflect your honest intuitive confidence in each card winning.",
          ],
          explanation:
            "Under the scoring rule, reporting your honest probability estimate gives you the highest probability of winning the Forecast Bonus.",
        },
        q5_noinc: {
          q: "5. How is your Forecast Completion Bonus determined in your group?",
          opts: [
            "It is a guaranteed flat bonus upon finishing, while you use the slider to record your honest probability judgment.",
            "It depends on beating other participants' scores.",
            "It decreases every time you move the slider.",
          ],
          explanation:
            "Your Forecast Completion Bonus is a flat guaranteed amount upon completing the study, independent of slider movements.",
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
      supplyFast: "Fast Auto (1.0s / signal)",
      supplySlow: "Slow Auto (4.0s / signal)",
      supplySelfPaced: "Self-Paced (Click to draw)",
      accuracyQuietBadge: (pct) => `Signal Accuracy: ${pct}%`,
      beliefBonusInc: "Forecast Bonus: Accuracy-Based",
      beliefBonusFlat: (amtStr) => `Forecast Bonus: Flat ${amtStr}`,
      priorTitle: "① Starting Prior Odds",
      priorEvenTag: "Even Start (50 / 50)",
      priorFavoursTag: (card, pct) => `Card ${card} Favoured (${pct}%)`,
      cardA: "Card A",
      cardB: "Card B",
      payoffTitle: "② Live Choice Payoff (Auto-Calculated)",
      stakeBadgeHigh: (prizeStr) => `High Stake (+${prizeStr})`,
      stakeBadgeLow: (prizeStr) => `Low Stake (+${prizeStr})`,
      feeSubline: (feeStr, seen, max) =>
        `Signal fee: ${feeStr} each • ${seen} / ${max} signals viewed`,
      ifRight: "If right:",
      ifWrong: "If wrong:",
      readyGateTitle: "Check This Round's Starting Odds & Prize Above",
      readyGateSub: (modeText) =>
        `Speed for this round: ${modeText}. Click below when you are ready to begin.`,
      startRoundBtn: "Start Round →",
      signalsForA: "Card A Signals",
      signalsForB: "Card B Signals",
      latestBadge: "NEW",
      nextSignalIn: (secStr) => `Next signal in ${secStr}s`,
      allSignalsDoneBanner: (max) =>
        `All ${max} signals have been shown (no further fees). Please choose Card A or Card B below.`,
      maxSignalsReached: "Max 20 Signals Reached",
      drawNextSignal: (feeStr) => `+ Draw Next Signal (-${feeStr})`,
      emptySelfPaced:
        "0 signals viewed so far. Click '+ Draw Next Signal' above, or choose a card right away.",
      emptyAuto: "First signal arriving...",
      reportTitle: "Your Probability Forecast",
      reportSub:
        "Drag or click the slider to reflect your confidence, then click a Stop & Choose button.",
      priorMarkerLabel: (pctA, pctB) =>
        pctA === 50 ? "▲ Start 50/50" : pctB > 50 ? `▲ Start ${pctB}% B` : `▲ Start ${pctA}% A`,
      cardAChance: "Card A Wins",
      cardBChance: "Card B Wins",
      leaningA: "← Leaning Card A",
      leaningB: "Leaning Card B →",
      evenSplit: "50% / 50% Toss-up",
      tick100A: "100% Card A",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% Card B",
      chooseABtn: "← Stop & Choose Card A",
      chooseBBtn: "Stop & Choose Card B →",
      guardTitle: "Double-Check Your Click",
      guardBody: (fav, aPct, bPct, clicked) =>
        `Your slider currently leans toward Card ${fav} (${aPct}% Card A / ${bPct}% Card B), but you clicked Stop & Choose Card ${clicked}.`,
      guardPauseNote:
        "Signals and fees are paused while this popup is open. Go back to adjust, or confirm your choice.",
      guardGoBack: "Go Back & Adjust",
      guardConfirm: (card) => `Confirm Card ${card}`,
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
        "各ラウンドの最初に「事前確率・賞金・配信速度」を確認し、「ラウンドを開始」ボタンを押すとスタートします。",
      bullet1: "本番ラウンドの結果から、実際に支払われる追加報酬が抽選されます。",
      bullet2: "画面右上には現在の「正解時 / 不正解時」の受取額が自動計算されて常に表示されます（暗算は不要です）。",
      startMainBtn: "本番 第1ラウンドへ進む →",
    },
    instructions: {
      headerEyebrow: "実験説明と理解度確認",
      stepOf: (s, tot, title) => `ステップ ${s} / ${tot}：${title}`,
      stepTitles: [
        "画面の見方とシグナルの仕組み",
        "3つの配信速度・スライダー操作・回答方法",
        "報酬の仕組み（画面で自動計算されます）",
        "かんたん理解度チェック",
      ],
      step1Intro: (p, m) =>
        `本実験は練習 ${p} 回＋本番 ${m} 回（計12〜15分程度）です。実際の実験画面は以下の4つのエリアに分かれています：`,
      callouts: {
        c1Title: "① 事前確率（左上の枠）",
        c1Body: "シグナルを見る前の最初の当たりやすさです（50% / 50% または 80% / 20%）。毎ラウンド最初にここを確認します。",
        c2Title: "② 現在の獲得予定額（右上の枠）",
        c2Body: "シグナルを見るたびに「正解時」「不正解時」の受取額がリアルタイムで自動計算されます（自分で引き算する必要はありません）。",
        c3Title: "③ シグナル集計と最新シグナル（中央）",
        c3Body: "左の青枠＝カードAの回数、右の赤枠＝カードBの回数です。直前に届いたシグナルには「最新」マークが付きます。",
        c4Title: "④ 確率スライダーと選択ボタン（下部）",
        c4Body: "マウスでスライダーを動かし（▲マークが開始時の事前確率の位置）、決断できたら下の青または赤のボタンで回答します。",
      },
      step1Card1Title: "当たりカードと「一致率70%」シグナルの仕組み",
      step1Card1Body: (maxSignals) =>
        `各ラウンド開始時に、コンピュータが ① 事前確率に従ってカードAかBのどちらかを秘密裏に「当たり」に選びます。その後届くシグナル（最大 ${maxSignals} 回）は毎回独立に抽選され、70%の確率で当たりカードを示しますが、30%の確率で外れカードが出ます。`,
      step1Card2Title: "事前確率とシグナルの組み合わせ方",
      step1Card2Body:
        "両方を合わせて判断します。まず事前確率を出発点にし（例：80%なら最初から大きく有利）、届くシグナルに応じて予想を動かします。同じ側のシグナルが続けば確信度が高まり、逆のシグナルが1回出ても元の有利さとバランスを取って判断します。",
      nextToStep2: "次へ：配信速度とスライダー操作 →",
      step2ModeTitle: "1. ラウンド開始ボタンと3種類の配信スピード",
      step2ModeIntro:
        "各ラウンドでは最初に条件を確認してから「ラウンドを開始」を押します。配信方式は次の3種類です：",
      step2ModeFast:
        "高速自動（1.0秒）：1.0秒ごとに自動でシグナルが届きます（残り時間のバーが表示されます）。",
      step2ModeSlow:
        "低速自動（4.0秒）：4.0秒ごとに自動でシグナルが届きます（バーが進むのでフリーズと迷いません）。",
      step2ModeSelfPaced:
        "自己ペース：「＋ 次のシグナルを引く」を押したときだけ新しいシグナルが出ます。",
      step2ReadyNote:
        "※ 上限の20回に達するとそれ以上の費用はかからず、選択を促す案内が表示されます。",
      step2Shot1Caption: "自己ペースモード＆カードA寄り（左）の画面例",
      step2Shot2Caption: "カード選択後の結果フィードバック画面",
      step2SliderTitle: "2. マウススライダーと誤操作防止機能",
      step2SliderBody:
        "スライダー（左＝青のカードA、右＝赤のカードB）を端の100%まで動かしても自動提出はされません。必ず「停止してカードAを選ぶ」または「停止してカードBを選ぶ」ボタンを押して確定してください。万一スライダーと逆側のボタンを押し間違えても、確認ポップアップが出てその間シグナル配信は一時停止するので安心です。",
      backBtn: "← 戻る",
      nextToStep3: "次へ：報酬の仕組み →",
      step3Pay1Title: "1. 固定参加報酬 ＋ 2つの独立したボーナス",
      step3Pay1Body: (basePayStr) =>
        `最後まで完了すると固定参加報酬 ${basePayStr} を獲得できます。さらに終了時に本番ラウンドから「カード選択ボーナス」用の1回が抽選され、それとは独立に「確率予想ボーナス」が決まります。`,
      step3Pay2Title: "2. カード選択ボーナス（わかりやすい仕組み）",
      step3Pay2PlainIntro: (budgetStr) =>
        `各ラウンドでは、最初にシグナル観察用の元手（予算）として ${budgetStr} が与えられます。シグナルを1回見るごとにそこから少額の手数料が引かれ、最後に当たりカードを当てれば「残った元手 ＋ 正解賞金」を獲得、外れても「残った元手」はそのまま受け取れます。`,
      step3NoMathBanner:
        "暗算は一切不要です：画面右上に「いま正解したらいくら / 不正解ならいくら」が常に自動表示されます。",
      step3LowTitle: (amtStr, feeStr) =>
        `低賞金ラウンド：正解で +${amtStr}（手数料 ${feeStr}/回）`,
      step3LowExample: () => ({
        header: "例：シグナルを5回見た場合（手数料計 ¥30 → 残り元手 ¥330）",
        rightLabel: "正解したとき：",
        rightEq: "残り元手 ¥330 ＋ 賞金 ¥300 ＝ ¥630",
        wrongLabel: "外れたとき：",
        wrongEq: "残り元手 ¥330 ＋ ¥0 ＝ ¥330",
      }),
      step3HighTitle: (amtStr, feeStr) =>
        `高賞金ラウンド：正解で +${amtStr}（手数料 ${feeStr}/回）`,
      step3HighExample: () => ({
        header: "例：シグナルを4回見た場合（手数料計 ¥72 → 残り元手 ¥288）",
        rightLabel: "正解したとき：",
        rightEq: "残り元手 ¥288 ＋ 賞金 ¥900 ＝ ¥1,188",
        wrongLabel: "外れたとき：",
        wrongEq: "残り元手 ¥288 ＋ ¥0 ＝ ¥288",
      }),
      step3BeliefTitle: "3. 確率予想ボーナス（スライダーの正確さ）",
      step3BeliefIncBody: (bonusStr) =>
        `カード選択ボーナスとは別の本番ラウンド・ランダムな1時点が選ばれ、その瞬間のスライダー位置と「実際の当たりカード」（最後に押したボタンとは無関係）を照合して追加ボーナス ${bonusStr} の抽選が行われます。`,
      step3BeliefIntuitionNote:
        "難しい計算は不要です：数学の公式で厳密な確率を計算する必要はありません。「いま直感的にこれくらいかな」と素直に思う位置へスライダーを動かしておくのが、最も当選確率が高くなるお得な方法です。",
      step3BeliefNoIncBody: (bonusStr) =>
        `あなたのグループでは、スライダー位置にかかわらず完了時に一律 ${bonusStr} の完了ボーナスが加算されます。各ラウンドでカードを選ぶ前に、その時点の素直な勝率予想をスライダーで記録してください。`,
      showFormula: "（任意）正確な数式ルールを見る",
      hideFormula: "数式を閉じる",
      formulaText:
        "二値化スコアリングルール（BSR）：当選確率 = 1 − (b − I[真の当たり = B])²（b ∈ [0, 1] は抽選時点 t* におけるカードBの報告確率）。",
      nextToStep4: "次へ：理解度チェック →",
      quizMissingError: "全5問すべて選択肢を選んでください。",
      quizWrongError: (wrongCount, attempts) =>
        `${wrongCount} 問誤りがあります（${attempts}回目）。赤枠のヒントを確認して選び直してください。`,
      quizCorrectBadge: "✓ 正解",
      quizIncorrectBadge: "✗ ヒント：",
      reviewPayoffsBtn: "← 報酬の説明に戻る",
      startingPracticeBtn: "練習を開始中...",
      submitQuizBtn: "答え合わせをして練習へ進む",
      questions: {
        q1: {
          q: "1. あるラウンドで、実際の当たりが「カードB」だったとします。届くシグナルはどうなりますか？",
          opts: [
            "届くシグナルはすべて必ずカードBになる。",
            "毎回70%の確率でカードB、30%の確率でカードAが出るため、偶然カードAのシグナルが混ざることもある。",
            "必ずAとBが交互に出る。",
          ],
          explanation:
            "シグナルの一致率は70%（30%はノイズ）なので、カードBが当たりでも10回中3回程度は偶然カードAのシグナルが出ることがあります。",
        },
        q2: {
          q: "2. 事前確率が「カードA 20% / カードB 80%」で、最初のシグナルが「カードA」でした。どう判断するのが適切ですか？",
          opts: [
            "事前確率を無視して、カードAがほぼ確実に当たりだと考える。",
            "事前確率が80%なので、カードAのシグナルは完全に無視する。",
            "両方を合わせる：カードAのシグナルでAの可能性は少し上がるが、元の80%の有利さにより全体ではまだカードBが優勢と考える。",
          ],
          explanation:
            "開始時の「事前確率」と届いた「シグナル」はどちらも大切な手がかりなので、片方だけを無視せず両方合わせて判断します。",
        },
        q3: {
          q: "3. シグナルを1回多く観察すると、カード選択ボーナスの金額はどう変化しますか？",
          opts: [
            "最終回答の正誤にかかわらず、ラウンド元手（¥360）から1回分の手数料（低賞金 ¥6 / 高賞金 ¥18）が差し引かれる。",
            "20回すべて見ない限り手数料は無料である。",
            "シグナルを見るほど賞金額が増える。",
          ],
          explanation:
            "シグナルを1回見るごとに元手 ¥360 から所定の手数料が引かれます（引かれた後の金額が画面右上に自動表示されます）。",
        },
        q4: {
          q: "4. ラウンドを終了してカードの回答を確定するにはどうしますか？",
          opts: [
            "スライダーを端の100%まで動かすと自動的に確定する。",
            "マウスでスライダーを動かして予想を報告し、決めたら「停止してカードAを選ぶ」または「停止してカードBを選ぶ」ボタンを押す。",
            "必ず20回すべてのシグナルを見終わるまで待つ必要がある。",
          ],
          explanation:
            "スライダーは予想確率の報告用です。回答の確定は必ず下部の「停止してカードA（またはB）を選ぶ」ボタンで行います。",
        },
        q5_inc: {
          q: "5. 確率予想ボーナスを獲得する確率を最も高くするスライダーの使い方はどれですか？",
          opts: [
            "ずっと50%のまま動かさない。",
            "最初からすぐに100%へ振り切る。",
            "各時点で自分が直感的に本当だと思う勝率予想の位置へマウスで動かしておく。",
          ],
          explanation:
            "自分の素直な予想確率に近い位置にスライダーを合わせておくことが、ボーナスの当選確率を最大にする仕組みになっています。",
        },
        q5_noinc: {
          q: "5. あなたのグループでは、確率予想の完了ボーナスはどう決まりますか？",
          opts: [
            "スライダーの位置にかかわらず完了時に一律で加算される（各ラウンドでは現在の素直な予想をスライダーで記録する）。",
            "他の参加者との順位で決まる。",
            "スライダーを動かすたびに減額される。",
          ],
          explanation:
            "あなたのグループでは完了ボーナスは一律固定額ですが、判断の記録として各ラウンドで予想確率をスライダーで示していただきます。",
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
      supplyFast: "高速自動（1.0秒ごと）",
      supplySlow: "低速自動（4.0秒ごと）",
      supplySelfPaced: "自己ペース（ボタンで取得）",
      accuracyQuietBadge: (pct) => `シグナル精度 ${pct}%`,
      beliefBonusInc: "予想ボーナス：正確さ連動",
      beliefBonusFlat: (amtStr) => `予想ボーナス：一律 ${amtStr}`,
      priorTitle: "① 開始時の事前確率",
      priorEvenTag: "五分五分 (50 / 50)",
      priorFavoursTag: (card, pct) => `カード${card} 有利 (${pct}%)`,
      cardA: "カードA",
      cardB: "カードB",
      payoffTitle: "② 現在の選択報酬（自動計算）",
      stakeBadgeHigh: (prizeStr) => `高賞金 (+${prizeStr})`,
      stakeBadgeLow: (prizeStr) => `低賞金 (+${prizeStr})`,
      feeSubline: (feeStr, seen, max) =>
        `手数料 ${feeStr}/回 ・ 現在 ${seen} / ${max} 回観察`,
      ifRight: "正解なら：",
      ifWrong: "不正解なら：",
      readyGateTitle: "上の「事前確率」と「賞金・速度」を確認してください",
      readyGateSub: (modeText) =>
        `このラウンドの配信方式：${modeText}。準備ができたら開始ボタンを押してください。`,
      startRoundBtn: "ラウンドを開始 →",
      signalsForA: "カードAのシグナル",
      signalsForB: "カードBのシグナル",
      latestBadge: "最新",
      nextSignalIn: (secStr) => `次のシグナルまで ${secStr}秒`,
      allSignalsDoneBanner: (max) =>
        `上限の ${max} 回すべて表示されました（これ以上手数料は増えません）。下のボタンでカードを選んでください。`,
      maxSignalsReached: "上限20回に到達",
      drawNextSignal: (feeStr) => `＋ 次のシグナルを引く (-${feeStr})`,
      emptySelfPaced:
        "まだ0回です。「＋ 次のシグナルを引く」を押すか、このまま下のボタンでカードを選べます。",
      emptyAuto: "最初のシグナルを待っています...",
      reportTitle: "あなたの勝率予想スライダー",
      reportSub:
        "マウスでスライダーを動かし、決断できたら下のボタンでカードを選択してください。",
      priorMarkerLabel: (pctA, pctB) =>
        pctA === 50 ? "▲ 事前 50/50" : pctB > 50 ? `▲ 事前 ${pctB}% B` : `▲ 事前 ${pctA}% A`,
      cardAChance: "カードAの勝率予想",
      cardBChance: "カードBの勝率予想",
      leaningA: "← カードA寄り",
      leaningB: "カードB寄り →",
      evenSplit: "50% / 50% 五分",
      tick100A: "100% カードA",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% カードB",
      chooseABtn: "← 停止してカードAを選ぶ",
      chooseBBtn: "停止してカードBを選ぶ →",
      guardTitle: "選択ボタンの確認",
      guardBody: (fav, aPct, bPct, clicked) =>
        `現在のスライダーは カード${fav} 寄り（カードA ${aPct}% / カードB ${bPct}%）ですが、「停止してカード${clicked}を選ぶ」が押されました。`,
      guardPauseNote:
        "この確認中はシグナル配信も手数料も一時停止しています。戻って調整するか、このまま確定するか選んでください。",
      guardGoBack: "戻って調整する",
      guardConfirm: (card) => `カード${card}で確定する`,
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
