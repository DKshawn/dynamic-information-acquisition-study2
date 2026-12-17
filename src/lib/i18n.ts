import { EXPERIMENT_CONFIG } from "@/config/experiment";

export type Lang = "en" | "ja" | "zh";

export function parseLang(raw: unknown): Lang {
  return raw === "ja" || raw === "zh" ? raw : "en";
}

/**
 * Format a canonical USD amount into USD ($) for English/Chinese or JPY (¥) for Japanese
 * using EXPERIMENT_CONFIG.jpyPerUsd (default 150 JPY/USD).
 */
export function formatMoney(amountUsd: number, lang: Lang): string {
  if (lang === "ja") {
    const yen = Math.round(Math.round(amountUsd * 100) * EXPERIMENT_CONFIG.jpyPerUsd / 100);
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
  practiceIntro: {
    badge: string;
    title: (count: number) => string;
    body: (mainCount: number) => string;
    notice: string;
    button: string;
  };
  practiceTransition: {
    badge: string;
    title: string;
    body1: (mainCount: number) => string;
    bullet1: string;
    startMainBtn: string;
  };
  instructions: {
    steps: [string, string, string, string];
    goal: {
      title: string;
      setup: string;
      deckTargetNote: string;
      choice: string;
      tradeoff: string;
    };
    payHeading: string;
    quizHeading: string;
    rounds: (practice: number, main: number) => string;
    demo: string;
    demoNote: string;
    demoModes: string;
    discountHint: string;
    winner: {
      label: string;
      guessPrompt: string;
      hiddenNote: string;
      again: string;
      explain: (countA: number) => string;
      deckCount: (count: number, letter: "A" | "B") => string;
      result: string;
      dealPhases: {
        showing: string;
        flipping: string;
        shuffling: string;
        picking: string;
        moving: string;
        readyHint: string;
      };
    };
    source: {
      title: string;
      threeDecksLead: string;
      deckName: (index: number) => string;
      selectedDeckBadge: string;
      progressSteps: [string, string, string, string];
      stageNavLabel: string;
      replayStageBtn: string;
      replayAllBtn: string;
      prevStageBtn: string;
      nextStageBtn: string;
      replayStageTip: string;
      waitToContinue: string;
      cardGoalBadge: string;
      cardGoalTitle: string;
      cardGoalBody: string;
      coreRuleBadge: string;
      coreRuleText: string;
      sealNote: string;
      bagRuleTitle: string;
      bagRuleDetail: (many: number, few: number, percent: number) => string;
      exampleCaseBtn: (letter: "A" | "B") => string;
      hiddenBagTitle: string;
      hiddenBagBody: (many: number, few: number, percent: number) => string;
      caseTitle: (letter: string) => string;
      bagMixShort: (percent: number, winner: string, other: string, many: number, few: number) => string;
      bagSymmetricRule: (other: string, percent: number, many: number, few: number) => string;
      bagClosedLabel: string;
      peekOpenBtn: string;
      peekCloseBtn: string;
      total: (n: number) => string;
      number: (n: number, letter: string) => string;
      bag: (letter: string) => string;
      drawing: string;
      signal: (n: number) => string;
      returning: string;
      announce: (n: number, signal: string) => string;
      takeawayTitle: string;
      takeawayBody: (many: number, few: number, percent: number) => string;
      switchBtn: (letter: string) => string;
    };
    practiceReady: string;
    modes: Record<"fast" | "slow" | "self_paced", string>;
    tips: {
      prior: [string, string];
      "prior-switch": [string, string];
      payoff: [string, string];
      mode: [string, string];
      signals: [string, string];
      "signals-switch": [string, string];
      forecast: [string, string];
      "forecast-bonus": [string, string];
      choice: [string, string];
    };
    retryDemo: string;
    replay: string;
    switchModeHint: string;
    startTour: string;
    fullDemo: string;
    toPay: string;
    reviewTour: string;
    base: (amount: string, secondBonusTitle: string) => string;
    choiceTitle: string;
    choiceRule: string;
    signalCount: string;
    signalCountHint: string;
    addSignal: string;
    removeSignal: string;
    payStakeLabel: string;
    payResetBtn: string;
    payLiveCaption: (signals: number, prize: string) => string;
    payBarHint: string;
    payChanceReadout: (pctA: number, pctB: number, winA: number, winB: number) => string;
    payFocusChoiceHint: string;
    payFocusForecastHint: string;
    payShowAllBtn: string;
    prize: string;
    right: string;
    wrong: string;
    incTitle: string;
    flatTitle: string;
    flatRule: (amount: string) => string;
    formulaLabel: string;
    formula: string;
    back: string;
    next: string;
    quizHelp: string;
    quizMissingError: string;
    quizWrongError: string;
    checkingAnswersBtn: string;
    submitQuizBtn: string;
    quizScreenTag: string;
    preview: string;
    finishPreview: string;
    previewComplete: string;
    restartPreview: string;
    questions: {
      bag_mix: QuizQuestionItem;
      replacement: QuizQuestionItem;
      q2: QuizQuestionItem;
      prize_drop: QuizQuestionItem;
      q4: QuizQuestionItem;
      slider_meaning: QuizQuestionItem;
    };
  };
  trial: {
    practiceBadge: (idx: number, total: number) => string;
    mainBadge: (idx: number, total: number) => string;
    supplyFast: string;
    supplySlow: string;
    supplySelfPaced: string;
    beliefBonusInc: string;
    beliefBonusFlat: (amtStr: string) => string;
    basePayBadge: (amtStr: string) => string;
    barRailTitle: string;
    barRailIncHint: (amtStr: string) => string;
    barRailFlatHint: (amtStr: string) => string;
    choiceRailNote: string;
    priorTitle: string;
    assignedTag: string;
    deckOption: (countA: number) => string;
    railDemoHint: string;
    railFixedHint: string;
    cardA: string;
    cardB: string;
    payoffTitle: string;
    discountNote: string;
    ifRight: string;
    ifWrong: string;
    readyGateTitle: string;
    readyGateSub: string;
    startRoundBtn: string;
    signalsTitle: string;
    signalAccuracy: string;
    signalHistory: string;
    signalOrder: string;
    scrollHistory: string;
    nextSignalIn: (secStr: string) => string;
    showLatest: string;
    loadingSignals: string;
    drawNextSignal: string;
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
    feedbackWinner: string;
    feedbackChoice: string;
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
      initialPrize: string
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

const accuracyPct = Math.round(EXPERIMENT_CONFIG.signalDiagnosticity * 100);
const same = accuracyPct / 10;
const different = 10 - same;
const reduction = `${((1 - EXPERIMENT_CONFIG.discountFactor) * 100).toFixed(1)}%`;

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
        "You’ll see signals, click a probability bar to report your estimate and choose which card you think the computer drew. Use a computer with a mouse or trackpad.",
      consentP2:
        "Participation is voluntary. We store your ID with your answers, choices, timing, language, window size and interruptions for research and payment.",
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
    practiceIntro: {
      badge: "Comprehension check passed",
      title: (count) => `Next up: ${count} practice rounds`,
      body: (mainCount) => `After practice, you’ll see a separate screen before the ${mainCount} main rounds begin.`,
      notice: "Use these rounds to try the controls. Practice results do not affect your pay.",
      button: "Go to practice round 1 →",
    },
    practiceTransition: {
      badge: "Practice Complete",
      title: "Ready to Begin the Main Rounds",
      body1: (mainCount) =>
        `Great job finishing practice! You will now complete ${mainCount} main rounds.`,
      bullet1: "Only main rounds count toward the card choice bonus.",
      startMainBtn: "Start Main Round 1 →",
    },
    instructions: {
      steps: ["An example", "Screen & pay", "Try a round", "Quick check"],
      goal: {
        title: "Guess which card the computer drew",
        setup:
          "Each deck has 10 cards. The computer shows you one deck and draws a card from it.",
        deckTargetNote: "Can you tell whether the hidden card is A or B?",
        choice: "Watch how balls drawn from a bag give you clues.",
        tradeoff: "For now, just watch. You’ll try it yourself later.",
      },
      payHeading: "How you earn money",
      quizHeading: "Quick check",
      rounds: (p, m) => `${p} unpaid practice rounds · ${m} main rounds`,
      demo: "Demo · Not saved",
      demoNote: " (Demo only)",
      demoModes: "Try a signal mode",
      discountHint: `Each new signal gives you a clue and reduces the remaining prize by ${reduction}.`,
      winner: {
        label: "Card to Guess",
        guessPrompt: "Guess A or B",
        hiddenNote: "Hidden in real rounds",
        again: "Replay",
        explain: (n) => `Chosen deck: ${n} A, ${10 - n} B → flip, shuffle & draw 1 unknown card…`,
        deckCount: (n, letter) => `${n} × ${letter} (${n * 10}%)`,
        result: "1 hidden card drawn!",
        dealPhases: {
          showing: "Showing deck cards (please wait)…",
          flipping: "Flipping cards face-down…",
          shuffling: "Shuffling cards…",
          picking: "Drawing 1 hidden card…",
          moving: "Placing hidden card…",
          readyHint: "Hidden card drawn! Click “Next step” on the right →",
        },
      },
      source: {
        title: "Where do the clues come from?",
        threeDecksLead: "Each round, the computer shows you one deck and draws a card without showing it. Click any deck below to try it.",
        deckName: (i) => `Deck ${i}`,
        selectedDeckBadge: "Chosen",
        progressSteps: ["1. Draw hidden card", "2. Bag & accuracy", "3. Close bag", "4. Draw 5 signals"],
        stageNavLabel: "Animation stages",
        replayStageBtn: "Replay stage",
        replayAllBtn: "Restart",
        prevStageBtn: "Back",
        nextStageBtn: "Next step",
        replayStageTip: "Click to replay this stage",
        waitToContinue: "Complete all 4 steps to unlock Next",
        cardGoalBadge: "Round target",
        cardGoalTitle: "This is the card the computer drew",
        cardGoalBody: "The card stays hidden. Its letter determines which balls go in the bag.",
        coreRuleBadge: "How the real game works",
        coreRuleText:
          "The hidden card determines which bag is used. You’ll see the deck odds and the letters drawn from the bag.",
        sealNote: "The two bags were examples. The hidden card determines which bag is used this round. Switching examples does not change it.",
        bagRuleTitle: "What does signal accuracy mean?",
        bagRuleDetail: (many, few, percent) =>
          `If the computer draws card A, the bag has ${many} A balls and ${few} B decoys. If the computer draws card B, it has ${many} B balls and ${few} A decoys. Each ball drawn has a ${many}/10 (${percent}%) chance of matching the letter on the card.`,
        exampleCaseBtn: (letter) => `Example: Card ${letter}`,
        hiddenBagTitle: "Active bag (hidden during draws)",
        hiddenBagBody: (many, few, percent) =>
          `The bag has ${many} balls that match the hidden card and ${few} decoys. Each draw has a ${percent}% chance of a match.`,
        caseTitle: (letter) => `${letter}’s bag (used this round)`,
        bagMixShort: (percent, winner, other, many, few) =>
          `Signal accuracy is ${percent}%, so this bag has ${many} ${winner}’s and ${few} ${other}’s.`,
        bagSymmetricRule: (other, percent, many, few) =>
          `If ${other} were picked instead (${percent}% accuracy): ${many} ${other}’s and ${few} ${other === "A" ? "B" : "A"}’s.`,
        bagClosedLabel: "Hidden",
        peekOpenBtn: "Reveal card & bag",
        peekCloseBtn: "Hide card & bag",
        total: (n) => `${n} balls`,
        number: (n, letter) => `${n} ${letter}`,
        bag: (letter) => `${letter}’s bag`,
        drawing: "Drawing…",
        signal: (n) => `Signal #${n}`,
        returning: "Back in bag…",
        announce: (n, signal) => `Signal ${n} is ${signal}. The ball goes back into the bag.`,
        takeawayTitle: "Why can both A and B balls appear?",
        takeawayBody: (many, few, percent) =>
          `There are ${many} matching balls and ${few} decoys. A decoy has the other letter, so you can draw a B ball even if the computer drew card A, and vice versa.`,
        switchBtn: (letter) => `If the computer draws ${letter}`,
      },
      practiceReady: "You can choose either card at any time, even before the first signal.",
      modes: { fast: "Fast · 1s", slow: "Slow · 4s", self_paced: "Self-paced" },
      tips: {
        prior: [
          "① What’s in the deck?",
          "The percentages show the chance of drawing A or B from these 10 cards.",
        ],
        "prior-switch": [
          "Try another deck",
          "Click a deck on the left to try it. In the main rounds, the computer picks a deck at random for each round.",
        ],
        payoff: [
          "② Card choice bonus",
          "The computer picks one main round at random. If you guessed right, you get the amount shown under “If right” when you chose. If you guessed wrong, this bonus is $0.",
        ],
        mode: [
          "How to get another signal",
          "In Fast or Slow mode, a signal appears every 1 or 4 seconds. In Self-paced mode, click “Draw Next Signal” for each draw.",
        ],
        signals: [
          "③ Each ball gives you one signal",
          "The letters appear in the order drawn. The newest one has a border. Each ball goes back into the same bag before the next draw.",
        ],
        "signals-switch": [
          "Try all three modes",
          "Switch modes on the left. Try “Draw Next Signal” in Self-paced mode and watch the prize above. In the main rounds, the computer assigns the mode each round.",
        ],
        forecast: [
          "④ What are the chances the computer drew A or B?",
          "Click the bar to show your estimate. Until you click, the deck percentages count as your answer. Each click saves your new answer immediately.",
        ],
        "forecast-bonus": [
          "How the bar bonus works",
          "Whether you picked the right card has no effect on this bonus.",
        ],
        choice: [
          "How to finish the round",
          "Click the A or B button to end the round immediately. You can do this before the first signal. Clicking the bar only saves your estimate.",
        ],
      },
      retryDemo: "Try another round",
      replay: "Restart signals",
      switchModeHint: "Try switching the 3 modes outside Box ③ on the left (each real round randomly assigns one)",
      startTour: "See the screen",
      fullDemo: "Try a round",
      toPay: "Continue to quick check →",
      reviewTour: "Review screen & pay",
      base: (amount, secondBonusTitle) => `Fixed base pay ${amount} (kept even if wrong) + Card choice bonus + ${secondBonusTitle}`,
      choiceTitle: "Card choice bonus",
      choiceRule: "One random main round is drawn: if your choice matches the computer’s card, you earn “If right”.",
      signalCount: "Signals shown",
      signalCountHint: "Draw balls inside ③ Signals to watch ② Card choice payoff change live:",
      addSignal: "+ Draw 1 signal ball",
      removeSignal: "Remove one signal",
      payStakeLabel: "Round starting prize:",
      payResetBtn: "Reset (0)",
      payLiveCaption: (signals, prize) =>
        `With ${signals} signal ball${signals === 1 ? "" : "s"} viewed in ③, “If right” in ② updates to ${prize} (and $0 if wrong).`,
      payBarHint: "Click anywhere on the ④ Probability bar below to see how your report affects bonus odds:",
      payChanceReadout: (pctA, pctB, winA, winB) =>
        `At your current click (${pctA}% A / ${pctB}% B): chance of winning the bonus is ${winA}% if the computer drew A, or ${winB}% if the computer drew B.`,
      payFocusChoiceHint: "Focus on ② & ③: each time a signal ball appears in ③, “If right” in ② goes down.",
      payFocusForecastHint: "Focus on ④: click anywhere on the probability bar to update your forecast.",
      payShowAllBtn: "Show all panels",
      prize: "Starting prize",
      right: "If right",
      wrong: "If wrong",
      incTitle: "Bar bonus",
      flatTitle: "Fixed bar bonus",
      flatRule: (amount) => `Fixed ${amount} bonus for finishing, wherever you click on the bar.`,
      formulaLabel: "How is it calculated?",
      formula: "Chance of winning = 1 − (b − y)². Here b is where you placed the bar toward B (0 to 1; defaults to deck odds before your first click). If the computer drew B, y = 1. If it drew A, y = 0.",
      back: "Back",
      next: "Next",
      quizHelp: "Get all six right to start practice. You can try again.",
      quizMissingError: "Please select an answer before continuing.",
      quizWrongError: "Not quite—check the explanation above and try again.",
      checkingAnswersBtn: "Checking answers…",
      submitQuizBtn: "Check answers",
      quizScreenTag: "Experiment screen",
      preview: "Preview · No data saved or payments made",
      finishPreview: "Finish preview →",
      previewComplete: "Preview complete",
      restartPreview: "Restart preview",
      questions: {
        bag_mix: {
          q: `Suppose the computer drew card B and signal accuracy is ${accuracyPct}%. What is in the bag of 10 balls?`,
          opts: [`${same} A and ${different} B`, `${different} A and ${same} B`, "5 A and 5 B"],
          explanation: `Signal accuracy is the chance that a draw matches the hidden card. If the computer drew B, ${same} of the 10 balls are B and ${different} are A.`,
        },
        replacement: {
          q: "After the computer records a signal, how does it draw the next ball in the same round?",
          opts: ["It puts the ball back and draws from the same bag.", "It leaves the ball out and draws from the remaining balls.", "It draws a new card and uses the corresponding bag."],
          explanation: "The hidden card stays the same throughout the round. The computer returns each ball to the same bag before drawing again.",
        },
        q2: {
          q: "The chosen deck shows 80% B. What does 80% mean?",
          opts: ["Share of signals showing B", "Chance a signal matches the hidden card", "Chance the computer draws card B"],
          explanation: "The deck probabilities determine how likely the computer is to draw each card.",
        },
        prize_drop: {
          q: "What makes the “If right” amount go down?",
          opts: ["A new signal appears", "One second passes without a new signal", "You click the probability bar"],
          explanation: `Each new signal reduces the remaining prize by ${reduction}. Waiting without a new signal or clicking the bar leaves the amount unchanged.`,
        },
        q4: {
          q: "What ends a round?",
          opts: ["Clicking the bar to 100%", "Clicking either choice button", "Seeing a signal"],
          explanation: "You can click either choice button immediately, even with no signals or bar clicks.",
        },
        slider_meaning: {
          q: "What do the percentages you set on the bar represent?",
          opts: [
            "The percentage of A and B cards in the deck",
            "Your estimate of how likely the computer was to draw A or B",
            "The percentage of A and B signals you’ve seen so far",
          ],
          explanation: "The bar records your own estimate. Click the position that best reflects what you think at that moment.",
        },
      },
    },
    trial: {
      practiceBadge: (idx, total) => `Practice ${idx} / ${total}`,
      mainBadge: (idx, total) => `Round ${idx} / ${total}`,
      supplyFast: "Fast Auto (1.0s / signal)",
      supplySlow: "Slow Auto (4.0s / signal)",
      supplySelfPaced: "Self-Paced (Click to draw)",
      beliefBonusInc: "Belief Bar Bonus: Accuracy-Based",
      beliefBonusFlat: (amtStr) => `Belief Bar Bonus: Flat ${amtStr}`,
      basePayBadge: (amtStr) => `Fixed base pay ${amtStr} (kept even if wrong)`,
      barRailTitle: "Bar bonus",
      barRailIncHint: (amtStr) => `Draw for ${amtStr} · Give your best estimate`,
      barRailFlatHint: (amtStr) => `Fixed +${amtStr} on finish`,
      choiceRailNote: "1 random round",
      priorTitle: "Deck probabilities",
      assignedTag: "Assigned",
      deckOption: (countA) => `${countA}A · ${10 - countA}B`,
      railDemoHint: "Try switching (auto-set per round later)",
      railFixedHint: "Set this round (cannot switch)",
      cardA: "Card A",
      cardB: "Card B",
      payoffTitle: "Card choice payoff",
      discountNote: `Each signal reduces the remaining prize by ${reduction}.`,
      ifRight: "If right:",
      ifWrong: "If wrong:",
      readyGateTitle: "Check the deck probabilities and prize",
      readyGateSub: "You can choose either card as soon as the round starts, even before the first signal.",
      startRoundBtn: "Start Round →",
      signalsTitle: "Signals",
      signalAccuracy: "Signal accuracy",
      signalHistory: "Signal history",
      signalOrder: "Signals appear from left to right. The newest signal is outlined.",
      scrollHistory: "Scroll up to review earlier signals. The newest signal is outlined.",
      nextSignalIn: (secStr) => `Next signal in ${secStr}s`,
      showLatest: "Back to the latest signal",
      loadingSignals: "Loading signals…",
      drawNextSignal: "Draw Next Signal",
      zeroSignals: "You can choose either card before the first signal.",
      reportTitle: "Which do you believe?",
      reportSub: "Click to record immediately. Click again to change.",
      effectiveReport: (a, b) => `In effect · A ${a}% / B ${b}%`,
      priorMarkerLabel: "Start",
      cardAChance: "Believe A",
      cardBChance: "Believe B",
      tick100A: "100% A",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% B",
      chooseABtn: "Stop & Choose Card A",
      chooseBBtn: "Stop & Choose Card B",
      feedbackCorrect: "Correct Choice!",
      feedbackIncorrect: "Incorrect Choice",
      feedbackWinner: "Card drawn",
      feedbackChoice: "Your choice",
      feedbackNetPayoff: "Card bonus if this round is drawn:",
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
      choiceBonusSub: (chosen, trueCard, signals, initialPrize) =>
        `Your choice ${chosen} · Card drawn ${trueCard} · ${signals} signals · Starting prize ${initialPrize}`,
      beliefBonusIncTitle: (r) => `Belief Bar Bonus (Drawn: Main Round #${r})`,
      beliefBonusFlatTitle: "Belief Bar Bonus (Flat Rate)",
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
        "シグナルを見て、確率バーをクリックして予想を記録し、コンピューターが引いたと思うカードを選びます。マウスまたはトラックパッド付きのパソコンをお使いください。",
      consentP2:
        "参加は任意です。研究と報酬のお支払いのため、ID とともに回答、選択、操作時刻、言語、画面の表示領域、中断を記録します。",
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
    practiceIntro: {
      badge: "理解度チェック合格",
      title: (count) => `次は練習です（全${count}ラウンド）`,
      body: (mainCount) => `練習が終わると、本番（全${mainCount}ラウンド）に進む前に、確認画面が表示されます。`,
      notice: "練習で操作に慣れましょう。練習の結果は報酬に影響しません。",
      button: "練習の第1ラウンドへ →",
    },
    practiceTransition: {
      badge: "練習ラウンド完了",
      title: "これから本番ラウンドが始まります",
      body1: (mainCount) =>
        `練習お疲れ様でした！続いて本番ラウンドを ${mainCount} 回行います。`,
      bullet1: "カードを当てたときの賞金は、本番のラウンドだけが対象です。",
      startMainBtn: "本番 第1ラウンドへ進む →",
    },
    instructions: {
      steps: ["例でわかるルール", "画面と報酬", "操作体験", "理解度チェック"],
      goal: {
        title: "コンピューターが引いたカードを当てましょう",
        setup:
          "どのデッキにもカードが10枚あります。表示されたデッキからコンピューターが1枚引きます。",
        deckTargetNote: "伏せたカードは A と B のどちらでしょう？",
        choice: "袋から引く玉が、どうヒントになるか見てみましょう。",
        tradeoff: "ここでは見るだけです。操作はあとで試せます。",
      },
      payHeading: "報酬の仕組み",
      quizHeading: "理解度チェック",
      rounds: (p, m) => `練習 ${p} 回（報酬の対象外）・本番 ${m} 回`,
      demo: "デモ・記録なし",
      demoNote: "（デモのため報酬の対象外）",
      demoModes: "シグナルの届き方を選ぶ",
      discountHint: `シグナルが届くたびに、ヒントが1つ増え、その時点の賞金が${reduction}減ります。`,
      winner: {
        label: "当てるカード",
        guessPrompt: "これを当てる",
        hiddenNote: "本番では裏向き",
        again: "もう一度見る",
        explain: (n) => `選ばれたセット（A ${n}枚・B ${10 - n}枚）→ 裏返してシャッフルし、1枚抽選します…`,
        deckCount: (n, letter) => `${letter} ${n}枚 (${n * 10}%)`,
        result: "カードを1枚引きました！",
        dealPhases: {
          showing: "デッキ構成を表示中（そのままお待ちください）…",
          flipping: "カードを裏返しています…",
          shuffling: "シャッフルしています…",
          picking: "裏向きのカードを1枚抽選中…",
          moving: "引いたカードを置いています…",
          readyHint: "抽選完了！右側の「次のステップへ」をクリック →",
        },
      },
      source: {
        title: "袋の玉はどうしてヒントになる？",
        threeDecksLead: "毎回、表示されたデッキからコンピューターが1枚引きます。引いたカードは見えません。下のデッキをクリックして試せます。",
        deckName: (i) => `セット ${i}`,
        selectedDeckBadge: "選択中",
        progressSteps: ["1. PCが裏向きで抽選", "2. 袋の仕組みと精度", "3. 袋を閉じる", "4. 5回引く"],
        stageNavLabel: "アニメーションの段階",
        replayStageBtn: "この段階を再生",
        replayAllBtn: "最初から",
        prevStageBtn: "前へ戻る",
        nextStageBtn: "次のステップへ",
        replayStageTip: "クリックでこの段階を再生",
        waitToContinue: "4つのステップを終えると「次へ」を押せます",
        cardGoalBadge: "今回当てるカード",
        cardGoalTitle: "これがコンピューターの引いたカードです",
        cardGoalBody: "カードは伏せたままです。袋に入れる玉の数は、カードが A か B かで決まります。",
        coreRuleBadge: "本番のルール",
        coreRuleText:
          "コンピューターが引いたカードによって使う袋が決まります。画面にはデッキの確率と、引いた玉の文字が表示されます。",
        sealNote: "先ほどの2つの袋は例です。このラウンドで使う袋は、伏せたカードで決まります。例を切り替えても、使う袋は変わりません。",
        bagRuleTitle: "シグナルの精度とは？",
        bagRuleDetail: (many, few, percent) =>
          `コンピューターが引いたカードが A なら A の玉が${many}個、ダミーの B が${few}個。B なら B の玉が${many}個、ダミーの A が${few}個です。毎回、カードと同じ文字の玉が出る確率は ${many}/10（${percent}%）です。`,
        exampleCaseBtn: (letter) => `例：カードが ${letter}`,
        hiddenBagTitle: "今回使われる袋（中身は非表示）",
        hiddenBagBody: (many, few, percent) =>
          `袋にはカードと同じ文字の玉が${many}個とダミーが${few}個入っています。毎回、同じ文字が出る確率は${percent}%です。`,
        caseTitle: (letter) => `${letter} の袋（今回使用）`,
        bagMixShort: (percent, winner, other, many, few) =>
          `シグナル精度は${percent}%なので、${winner} が${many}個・${other} が${few}個入っています。`,
        bagSymmetricRule: (other, percent, many, few) =>
          `もし引いたカードが ${other} なら（精度${percent}%）：${other} ${many}個・${other === "A" ? "B" : "A"} ${few}個。`,
        bagClosedLabel: "非表示",
        peekOpenBtn: "カードと袋の中を見る",
        peekCloseBtn: "カードと袋を隠す",
        total: (n) => `全${n}個`,
        number: (n, letter) => `${letter} ${n}個`,
        bag: (letter) => `${letter} の袋`,
        drawing: "抽出中…",
        signal: (n) => `シグナル #${n}`,
        returning: "袋へ戻す…",
        announce: (n, signal) => `${n}個目のシグナルは「${signal}」です。玉を袋に戻しました。`,
        takeawayTitle: "A と B の両方が出る理由",
        takeawayBody: (many, few, percent) =>
          `どちらの袋にもカードと同じ文字の玉が${many}個とダミーが${few}個あります。引いたカードが A でも B が出ることがあり、逆もあります。`,
        switchBtn: (letter) => `${letter} を引いた場合`,
      },
      practiceReady: "最初のシグナルが出る前でも、いつでもどちらのカードでも選べます。",
      modes: { fast: "高速・1秒", slow: "低速・4秒", self_paced: "自己ペース" },
      tips: {
        prior: [
          "① 山札の中身",
          "10枚の中から1枚引いたときに、A と B がそれぞれ出る確率です。",
        ],
        "prior-switch": [
          "デッキを変えてみましょう",
          "左のボタンで別のデッキを試せます。本番では毎回、コンピューターがランダムにデッキを選びます。",
        ],
        payoff: [
          "② カードを当てたときの賞金",
          "本番から1ラウンドをランダムに選びます。その回に正解したら、カードを選んだときの「正解なら」の金額がもらえます。外れたら、この賞金は0円です。",
        ],
        mode: [
          "次のシグナルを見るには",
          "高速なら1秒ごと、低速なら4秒ごとに自動で出ます。自己ペースでは「次のシグナルを見る」を押すたびに1つ出ます。",
        ],
        signals: [
          "③ 玉の文字がシグナルです",
          "引いた順に文字が並び、最新の文字に枠が付きます。引いた玉は毎回、同じ袋に戻します。",
        ],
        "signals-switch": [
          "3つの出し方を試しましょう",
          "左で「自己ペース」を選び、「次のシグナルを見る」を押して、上の賞金を見てみましょう。本番では毎回、コンピューターが出し方を決めます。",
        ],
        forecast: [
          "④ 引いたカードが A の確率と B の確率は？",
          "予想に合う位置をクリックしてください。最初はデッキの確率が回答になります。クリックするたびに、その場で回答が変わります。",
        ],
        "forecast-bonus": [
          "バーのボーナスの仕組み",
          "カードを当てたかどうかは、このボーナスに影響しません。",
        ],
        choice: [
          "ラウンドを終えるには",
          "A か B のボタンを押すと、すぐに終了します。最初のシグナルが出る前でも選べます。バーをクリックすると、予想だけが記録されます。",
        ],
      },
      retryDemo: "もう一度試す",
      replay: "シグナルを最初から再生",
      switchModeHint: "③ 左枠外で3つの配信頻度を切り替えられます（本番は毎ラウンド1つを自動割り当て）",
      startTour: "画面で見る",
      fullDemo: "1ラウンド体験する",
      toPay: "理解度チェックへ →",
      reviewTour: "画面と報酬を見直す",
      base: (amount, secondBonusTitle) => `基本報酬 ${amount}（外れても必ず支給）＋ カード一致ボーナス ＋ ${secondBonusTitle}`,
      choiceTitle: "カード一致ボーナス",
      choiceRule: "本番から無作為に1回選ばれ、コンピューターのカードと一致すれば右記の金額が支払われます。",
      signalCount: "シグナルの数",
      signalCountHint: "③ シグナルで玉を増減して、② 報酬額のリアルな変化を確認できます：",
      addSignal: "＋ シグナル玉を1つ引く",
      removeSignal: "シグナルを1つ戻す",
      payStakeLabel: "このラウンドの元の賞金：",
      payResetBtn: "0個に戻す",
      payLiveCaption: (signals, prize) =>
        `③ でシグナル玉を ${signals} 個見た場合、② の「正解なら」は ${prize} になります（不正解なら ¥0）。`,
      payBarHint: "下の ④ 予想確率バーをクリックして、予想と当選確率の関係を確認できます：",
      payChanceReadout: (pctA, pctB, winA, winB) =>
        `現在のクリック位置（A ${pctA}% / B ${pctB}%）：引いたカードが A なら当選確率 ${winA}%、引いたカードが B なら ${winB}% です。`,
      payFocusChoiceHint: "② と ③ に注目：③ でシグナルが1つ出るたびに、② の「正解なら」の賞金が減ります。",
      payFocusForecastHint: "④ に注目：確率バーをクリックすると予想が記録されます（A/Bの選択は抽選に影響しません）。",
      payShowAllBtn: "すべて明るく表示",
      prize: "開始時の賞金",
      right: "正解なら",
      wrong: "不正解なら",
      incTitle: "バー回答ボーナス",
      flatTitle: "定額バーボーナス",
      flatRule: (amount) => `バーのクリック位置にかかわらず、完了すると一律 ${amount} が支払われます。`,
      formulaLabel: "計算方法",
      formula: "当選確率 = 1 − (b − y)²（b はその時点での B 側の位置 0〜1、初回クリック前はデッキの確率。引いたカードが B なら y = 1、A なら y = 0）。",
      back: "戻る",
      next: "次へ",
      quizHelp: "6問すべてに正解すると練習が始まります。何度でも回答できます。",
      quizMissingError: "回答を1つ選択してから次へ進んでください。",
      quizWrongError: "上の解説を確認して、もう一度選び直してください。",
      checkingAnswersBtn: "回答を確認しています…",
      submitQuizBtn: "回答を確認",
      quizScreenTag: "実際の実験画面",
      preview: "プレビュー（記録・報酬の支払いなし）",
      finishPreview: "プレビューを終了する →",
      previewComplete: "プレビューが完了しました",
      restartPreview: "最初からやり直す",
      questions: {
        bag_mix: {
          q: `コンピューターが引いたカードが B で、シグナルの精度が ${accuracyPct}% のとき、袋に入っている10個の玉の内訳はどれですか？`,
          opts: [`A が${same}個、B が${different}個`, `A が${different}個、B が${same}個`, "A が5個、B が5個"],
          explanation: `精度とは、引いた玉の文字とコンピューターが引いたカードの文字が一致する確率です。引いたカードが B なら、10個のうち B が${same}個、A が${different}個です。`,
        },
        replacement: {
          q: "シグナルを記録した後、同じラウンドで次の玉をどのように引きますか？",
          opts: ["引いた玉を袋に戻し、同じ袋から引く", "引いた玉を戻さず、残りの玉から引く", "カードを引き直し、そのカードに対応する袋から引く"],
          explanation: "ラウンド中、コンピューターが引いたカードは変わりません。毎回、引いた玉を元の袋に戻してから、次の玉を引きます。",
        },
        q2: {
          q: "表示されているデッキの確率「B 80%」の意味は？",
          opts: ["B を示すシグナルの割合", "引いたカードと文字が一致する確率", "コンピューターが B を引く確率"],
          explanation: "デッキの確率に従って、コンピューターがカードを1枚引きます。",
        },
        prize_drop: {
          q: "「正解なら」の金額が減るのはどんなときですか？",
          opts: ["新しいシグナルが1つ表示されたとき", "新しいシグナルが出ないまま1秒たったとき", "確率バーをクリックしたとき"],
          explanation: `シグナルが1つ出るたびに、残りの賞金が${reduction}減ります。新しいシグナルが出なければ、待っても確率バーをクリックしても金額は変わりません。`,
        },
        q4: {
          q: "ラウンドが終わるのはいつですか？",
          opts: ["バーを100%にしたとき", "どちらかの選択ボタンを押したとき", "シグナルが届いたとき"],
          explanation: "シグナルが届く前でも、バーを操作しなくても、選択ボタンを押すと終了します。",
        },
        slider_meaning: {
          q: "バーで入力するパーセントは何を表しますか？",
          opts: [
            "デッキの中の A と B のカードの割合",
            "コンピューターが引いたカードが A か B かについて、自分が予想した確率",
            "これまでに出たシグナルのうち、A と B がそれぞれ占める割合",
          ],
          explanation: "バーには自分の予想を記録します。その時点での予想に合う位置をクリックしてください。",
        },
      },
    },
    trial: {
      practiceBadge: (idx, total) => `練習 ${idx} / ${total}`,
      mainBadge: (idx, total) => `本番 ${idx} / ${total}`,
      supplyFast: "高速自動（1.0秒ごと）",
      supplySlow: "低速自動（4.0秒ごと）",
      supplySelfPaced: "自己ペース（ボタンで取得）",
      beliefBonusInc: "バー回答ボーナス：正確さ連動",
      beliefBonusFlat: (amtStr) => `バー回答ボーナス：一律 ${amtStr}`,
      basePayBadge: (amtStr) => `固定参加報酬 ${amtStr}（外れても必ず支給）`,
      barRailTitle: "バー回答ボーナス",
      barRailIncHint: (amtStr) => `抽選 +${amtStr}：正直に答えるほど有利`,
      barRailFlatHint: (amtStr) => `完了で一律 +${amtStr}`,
      choiceRailNote: "抽選1回で支給",
      priorTitle: "デッキの確率",
      assignedTag: "今回指定",
      deckOption: (countA) => `A${countA} · B${10 - countA}`,
      railDemoHint: "切替テスト可（本番は各回自動）",
      railFixedHint: "この回の指定（変更不可）",
      cardA: "カードA",
      cardB: "カードB",
      payoffTitle: "カード選択報酬",
      discountNote: `シグナルが届くたびに、その時点の賞金が${reduction}ずつ減ります。`,
      ifRight: "正解なら：",
      ifWrong: "不正解なら：",
      readyGateTitle: "デッキの確率と賞金を確認してください",
      readyGateSub: "ラウンド開始直後から、最初のシグナルが届く前でもどちらのカードでも選べます。",
      startRoundBtn: "ラウンドを開始 →",
      signalsTitle: "シグナル",
      signalAccuracy: "シグナル精度",
      signalHistory: "シグナルの履歴",
      signalOrder: "シグナルは左から右へ並びます。最新のものには濃い枠が付きます。",
      scrollHistory: "上にスクロールすると、前のシグナルを確認できます。最新のものには濃い枠が付きます。",
      nextSignalIn: (secStr) => `次のシグナルまで ${secStr}秒`,
      showLatest: "最新のシグナルに戻る",
      loadingSignals: "シグナルを読み込み中…",
      drawNextSignal: "次のシグナルを見る",
      zeroSignals: "最初のシグナルが届く前でも、どちらのカードでも選べます。",
      reportTitle: "引いたカードはどちらだと思いますか？",
      reportSub: "クリックで即記録。もう一度クリックすると変更できます。",
      effectiveReport: (a, b) => `有効な値　A ${a}% / B ${b}%`,
      priorMarkerLabel: "開始",
      cardAChance: "A を信じる",
      cardBChance: "B を信じる",
      tick100A: "100% A",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% B",
      chooseABtn: "停止してカードAを選ぶ",
      chooseBBtn: "停止してカードBを選ぶ",
      feedbackCorrect: "正解です！",
      feedbackIncorrect: "不正解です",
      feedbackWinner: "コンピューターが引いたカード",
      feedbackChoice: "あなたの選択",
      feedbackNetPayoff: "この回が選ばれた場合のカードの賞金：",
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
      choiceBonusSub: (chosen, trueCard, signals, initialPrize) =>
        `選択：カード${chosen}（引いたカード：カード${trueCard}）｜ シグナル数：${signals}回 ｜ 開始時の賞金：${initialPrize}`,
      beliefBonusIncTitle: (r) => `バー回答ボーナス（抽選：本番第 ${r} ラウンド）`,
      beliefBonusFlatTitle: "定額バーボーナス（一律報酬）",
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

  zh: {
    studyTitle: "卡牌选择决策研究",
    localPreviewBadge: "本地预览存储",
    loadingStudy: "正在加载实验...",
    welcome: {
      eyebrow: "决策行为研究实验",
      durationPrefix: "预计耗时：",
      durationVal: "约 12–15 分钟",
      basePayLabel: "固定基础报酬：",
      plusBonuses: "+ 表现奖金。",
      consentTitle: "知情同意书",
      consentP1:
        "您将观察信号，点击滑条报告判断，再选择您认为电脑抽到的牌。请使用带鼠标或触控板的电脑。",
      consentP2:
        "参与完全自愿。为了研究和支付报酬，我们会保存您的 ID，以及与其关联的回答、选择、操作时间、语言、窗口大小和中断记录。",
      prolificIdLabel: "Prolific 参与者 ID（已自动识别）",
      participantIdLabel: "参与者 ID / 学号",
      participantIdPlaceholder: "例如：TEST_001 或您的编号",
      consentCheck:
        "我已阅读以上实验说明，确认正在使用台式机或笔记本电脑参与，并同意参加本研究。",
      errMissingId: "请输入参与者 ID（或学号）以继续。",
      errMissingConsent: "请先勾选同意参与知情同意书后再继续。",
      errStartFallback: "无法启动实验。",
      preparingBtn: "正在准备实验...",
      startBtn: "进入实验说明 →",
    },
    practiceIntro: {
      badge: "理解测试已通过",
      title: (count) => `接下来是 ${count} 轮练习`,
      body: (mainCount) => `练习结束后，会先显示提示页，再由您点击进入 ${mainCount} 轮正式实验。`,
      notice: "请用这几轮熟悉操作。练习结果不影响您的报酬。",
      button: "进入第 1 轮练习 →",
    },
    practiceTransition: {
      badge: "练习轮已完成",
      title: "准备开始正式实验",
      body1: (mainCount) =>
        `练习已完成！接下来将进行 ${mainCount} 轮正式实验。`,
      bullet1: "电脑只会从正式实验中抽取一轮来算选卡奖金。",
      startMainBtn: "开始第 1 轮正式实验 →",
    },
    instructions: {
      steps: ["看例子", "界面与报酬", "试玩体验", "理解测试"],
      goal: {
        title: "猜猜电脑抽到了哪张牌",
        setup:
          "每套牌有 10 张。电脑会展示其中一套，再从中随机抽出一张，背面朝上。",
        deckTargetNote: "这张藏起来的牌是 A 还是 B？",
        choice: "先看看从袋子里抽出的球，怎样帮您判断这张牌。",
        tradeoff: "这一部分只看示例，稍后再亲自试玩。",
      },
      payHeading: "报酬计算方式",
      quizHeading: "快速理解测试",
      rounds: (p, m) => `${p} 轮不计酬练习 · ${m} 轮正式实验`,
      demo: "演示 · 不保存数据",
      demoNote: "（仅作演示）",
      demoModes: "体验不同信号模式",
      discountHint: `每出现一个新信号，您就会多一条线索，同时剩余奖金减少 ${reduction}。`,
      winner: {
        label: "待猜卡牌",
        guessPrompt: "猜测是 A 还是 B",
        hiddenNote: "选卡前看不到",
        again: "重放",
        explain: (n) => `假设本轮选用了这一套（A ${n} 张、B ${10 - n} 张）→ 全部翻背洗牌并抽取 1 张未知卡…`,
        deckCount: (n, letter) => `${n} 张 ${letter} (${n * 10}%)`,
        result: "已随机抽取 1 张隐藏卡！",
        dealPhases: {
          showing: "正在展示套牌构成（请稍候，无需点击）…",
          flipping: "正在把牌全部翻到背面…",
          shuffling: "正在洗牌打乱顺序…",
          picking: "正在随机抽取 1 张隐藏卡…",
          moving: "正在锁定本轮隐藏卡…",
          readyHint: "隐藏卡已抽好！请点击右侧「下一步」继续 →",
        },
      },
      source: {
        title: "抽出的球为什么能提供线索？",
        threeDecksLead: "每轮电脑会展示一套牌，再从中抽一张，先不让您看。这里可以点下面任意一套试试。",
        deckName: (i) => `第 ${i} 套`,
        selectedDeckBadge: "本轮选用",
        progressSteps: ["1. 抽一张牌", "2. 看看袋里的球", "3. 封住袋口", "4. 抽 5 次球"],
        stageNavLabel: "动画阶段",
        replayStageBtn: "重播本阶段",
        replayAllBtn: "重新开始",
        prevStageBtn: "上一步",
        nextStageBtn: "下一步",
        replayStageTip: "点击重播此阶段",
        waitToContinue: "完成全部 4 个演示步骤后即可进入下一页",
        cardGoalBadge: "本轮要猜的卡",
        cardGoalTitle: "这就是电脑抽到的那张牌",
        cardGoalBody: "这张卡先不翻开。袋里放几个 A 球、几个 B 球，就看这张卡是 A 还是 B。",
        coreRuleBadge: "正式实验规则",
        coreRuleText:
          "隐藏的卡决定用哪个袋子。实验时，您能看到套牌的起始概率和每次抽出的字母。",
        sealNote: "刚才展示的是两种示例。本轮用哪个袋子由隐藏卡决定，切换示例不会改变它。",
        bagRuleTitle: "信号精度是什么意思？",
        bagRuleDetail: (many, few, percent) =>
          `如果电脑抽到 A，袋里就有 ${many} 个 A 球和 ${few} 个干扰球 B。如果电脑抽到 B，就有 ${many} 个 B 球和 ${few} 个干扰球 A。每次抽球，球上的字母和牌上的字母相同的概率是 ${many}/10，也就是 ${percent}%。`,
        exampleCaseBtn: (letter) => `示例：如果是 ${letter}`,
        hiddenBagTitle: "本轮使用的袋子（内容已隐藏）",
        hiddenBagBody: (many, few, percent) =>
          `袋里有 ${many} 个球的字母和牌上的一样，另外 ${few} 个是干扰球。每次抽球，球上的字母和牌上的字母相同的概率是 ${percent}%。`,
        caseTitle: (letter) => `${letter} 的袋子（本轮使用）`,
        bagMixShort: (percent, winner, other, many, few) =>
          `信号精度为 ${percent}%，因此这个袋中有 ${many} 个 ${winner} 球和 ${few} 个 ${other} 球。`,
        bagSymmetricRule: (other, percent, many, few) =>
          `如果电脑抽到的是 ${other}（精度 ${percent}%）：袋中则是 ${many} 个 ${other} 球和 ${few} 个 ${other === "A" ? "B" : "A"} 球。`,
        bagClosedLabel: "已隐藏",
        peekOpenBtn: "看看电脑抽到的牌和袋子",
        peekCloseBtn: "重新隐藏",
        total: (n) => `共 ${n} 个球`,
        number: (n, letter) => `${n} 个 ${letter}`,
        bag: (letter) => `${letter} 的袋子`,
        drawing: "抽取中…",
        signal: (n) => `信号 #${n}`,
        returning: "放回袋中…",
        announce: (n, signal) => `第 ${n} 个信号是 ${signal}。球已放回袋中。`,
        takeawayTitle: "为什么 A 和 B 两种球都可能出现？",
        takeawayBody: (many, few, percent) =>
          `两种袋子里都有 ${many} 个球和牌上的字母相同，还有 ${few} 个干扰球。所以，电脑抽到 A 牌时，也可能抽出 B 球，反过来也一样。`,
        switchBtn: (letter) => `如果电脑抽到 ${letter}`,
      },
      practiceReady: "您可以随时选择任意一张卡，包括在第一个信号出现之前。",
      modes: { fast: "快速 · 1秒", slow: "慢速 · 4秒", self_paced: "自主节奏" },
      tips: {
        prior: [
          "① 这套牌里有什么？",
          "这里的百分比表示从这 10 张牌中抽到 A 或 B 的机会有多大。",
        ],
        "prior-switch": [
          "换套牌试试",
          "点左边的按钮就能换套牌。正式实验中，每轮由电脑随机选一套，您不能自己换。",
        ],
        payoff: [
          "② 选卡奖金怎么算？",
          "电脑会从正式实验中随机抽一轮。如果那轮您选对了，就拿到选卡时「若选对」显示的金额。选错了，这笔奖金就是 $0。",
        ],
        mode: [
          "信号怎么出现？",
          "快速模式每 1 秒自动出一个信号，慢速模式每 4 秒出一个。自主节奏下，点一次「抽取下一个信号」就出一个。",
        ],
        signals: [
          "③ 球上的字母就是信号",
          "每抽一个球，这里就多一个字母。最新的信号有外框。抽完后，球会放回同一个袋子。",
        ],
        "signals-switch": [
          "试试三种模式",
          "在左边选「自主节奏」，点一下「抽取下一个信号」，看看上面的奖金怎么变。正式实验中，每轮由电脑指定模式。",
        ],
        forecast: [
          "④ 您觉得电脑抽到 A 和 B 的可能性各有多大？",
          "在滑条上点一下，选出您认为合适的百分比。没点之前，电脑用套牌上的百分比作为您的答案。再点一下就能改。",
        ],
        "forecast-bonus": [
          "滑条奖金怎么算？",
          "滑条奖金与您选卡是否正确无关。",
        ],
        choice: [
          "怎么结束这一轮？",
          "点 A 或 B 按钮，这一轮就结束了，不能再改。第一个信号出现前也可以选。点滑条只会记下您的判断，不会结束这一轮。",
        ],
      },
      retryDemo: "再试玩一轮",
      replay: "重新播放信号",
      switchModeHint: "在 ③ 框外左侧可切换不同信号模式试试看（正式实验每轮随机分配其中 1 种，不可自选）",
      startTour: "对照界面",
      fullDemo: "完整体验一轮",
      toPay: "继续理解测试 →",
      reviewTour: "重看界面与报酬",
      base: (amount, secondBonusTitle) => `固定基础报酬 ${amount}（选错也照常发放）＋ 选卡奖金 ＋ ${secondBonusTitle}`,
      choiceTitle: "选卡奖金",
      choiceRule: "随机抽 1 轮正式实验：若您选的卡牌与电脑抽中的一致，就得右侧「若选对」金额。",
      signalCount: "已看信号数",
      signalCountHint: "直接在 ③ 信号面板中增减信号球，实时查看 ② 选卡奖金的变化：",
      addSignal: "+ 抽取 1 个信号球",
      removeSignal: "退回 1 个信号",
      payStakeLabel: "本轮初始奖金：",
      payResetBtn: "重置为 0",
      payLiveCaption: (signals, prize) =>
        `当 ③ 中已观察 ${signals} 个信号球时，② 的「若选对」实时变为 ${prize}（若选错则为 $0）。`,
      payBarHint: "直接点击下方实际 ④ 概率预测条，查看不同预测位置对应的奖金中奖概率：",
      payChanceReadout: (pctA, pctB, winA, winB) =>
        `当前点击位置（A ${pctA}% / B ${pctB}%）：如果电脑抽到 A，您赢得奖金的概率为 ${winA}%；如果电脑抽到 B，概率为 ${winB}%。`,
      payFocusChoiceHint: "重点看 ② 和 ③：信号每放出 1 个，② 的「若选对」收益就会降低。",
      payFocusForecastHint: "重点看 ④：点击滑条即可记录预测（选择 A 或 B 不影响此项奖金）。",
      payShowAllBtn: "全部点亮（自由试玩）",
      prize: "初始奖金",
      right: "若选对",
      wrong: "若选错",
      incTitle: "滑条奖金",
      flatTitle: "固定滑条奖金",
      flatRule: (amount) => `只要完成实验，就能拿到 ${amount}。滑条点在哪里都一样。`,
      formulaLabel: "具体怎么算？",
      formula: "中奖概率 = 1 − (b − y)²（b 为该时刻滑条偏向 B 的比例 0~1，首次点击前按套牌概率算；抽到 B 时 y=1，抽到 A 时 y=0）。",
      back: "返回",
      next: "下一步",
      quizHelp: "全部答对 6 题即可开始练习，可重复作答。",
      quizMissingError: "请先选择一个选项再继续。",
      quizWrongError: "请查看上方提示后重新选择。",
      checkingAnswersBtn: "正在检查答案…",
      submitQuizBtn: "检查答案",
      quizScreenTag: "对应真实实验界面",
      preview: "预览模式 · 不保存数据也不发放报酬",
      finishPreview: "结束预览 →",
      previewComplete: "预览完成",
      restartPreview: "重新预览",
      questions: {
        bag_mix: {
          q: `假设电脑这轮抽到了 B 牌，信号精度为 ${accuracyPct}%。袋子里的 10 个球是怎样组成的？`,
          opts: [`${same} 个 A 球，${different} 个 B 球`, `${different} 个 A 球，${same} 个 B 球`, "5 个 A 球，5 个 B 球"],
          explanation: `信号精度就是球上的字母和牌上的字母相同的概率。电脑抽到 B 牌时，10 个球中有 ${same} 个 B 球和 ${different} 个 A 球。`,
        },
        replacement: {
          q: "记录一次信号后，电脑在同一轮中怎样抽取下一个球？",
          opts: ["把抽出的球放回原袋，再从同一个袋子里抽", "不放回抽出的球，从剩下的球里抽", "重新抽一张牌，再从对应的袋子里抽"],
          explanation: "同一轮里，电脑抽到的牌不会变。每次抽出的球都会放回原袋，下一次仍从同一个袋子里抽。",
        },
        q2: {
          q: "当前显示套牌中 B 的概率为 80%，这个 80% 代表什么？",
          opts: ["显示 B 的信号比例", "信号与电脑抽到的牌一致的概率", "电脑抽到 B 牌的概率"],
          explanation: "这套牌里有 10 张牌，其中 8 张是 B，所以抽到 B 的概率是 80%。",
        },
        prize_drop: {
          q: "什么情况下，「若选对」的奖金会减少？",
          opts: ["出现一个新信号", "等了 1 秒，没有新信号出现", "点击一次滑条"],
          explanation: `每出现一个新信号，剩余奖金就减少 ${reduction}。没有新信号时，等待或点击滑条都不会减少奖金。`,
        },
        q4: {
          q: "什么操作会结束当前这一轮？",
          opts: ["把滑条点到 100%", "点击 A 或 B 的选择按钮", "看到一个信号"],
          explanation: "点 A 或 B 按钮，这一轮就结束了。点滑条只会记下您的判断。",
        },
        slider_meaning: {
          q: "您在滑条上填写的百分比代表什么？",
          opts: [
            "套牌中 A 和 B 各占多少",
            "您认为电脑抽到 A 和 B 的可能性各有多大",
            "已经出现的信号中 A 和 B 各占多少",
          ],
          explanation: "滑条用来记录您自己的判断。请按照您当时的想法填写。",
        },
      },
    },
    trial: {
      practiceBadge: (idx, total) => `练习第 ${idx} / ${total} 轮`,
      mainBadge: (idx, total) => `正式第 ${idx} / ${total} 轮`,
      supplyFast: "快速自动（每 1.0 秒 1 个信号）",
      supplySlow: "慢速自动（每 4.0 秒 1 个信号）",
      supplySelfPaced: "自主节奏（点击获取信号）",
      beliefBonusInc: "滑条奖金：按准确度",
      beliefBonusFlat: (amtStr) => `滑条奖金：固定 ${amtStr}`,
      basePayBadge: (amtStr) => `固定基础报酬 ${amtStr}（选错也照常发放）`,
      barRailTitle: "滑条奖金",
      barRailIncHint: (amtStr) => `抽奖 +${amtStr}，按自己的判断填写`,
      barRailFlatHint: (amtStr) => `完成实验固定 +${amtStr}`,
      choiceRailNote: "抽 1 轮按此结算",
      priorTitle: "套牌的概率",
      assignedTag: "本局指定",
      deckOption: (countA) => `${countA}A · ${10 - countA}B`,
      railDemoHint: "可切换体验（正式每轮随机分配）",
      railFixedHint: "本轮随机指定（不可切换）",
      cardA: "卡牌 A",
      cardB: "卡牌 B",
      payoffTitle: "选卡奖金",
      discountNote: `每出现 1 个信号，当前剩余奖金减少 ${reduction}。`,
      ifRight: "若选对：",
      ifWrong: "若选错：",
      readyGateTitle: "请确认本轮套牌的概率与奖金",
      readyGateSub: "本轮一旦开始，即使在第一个信号出现前，您也可以随时选择任意一张卡。",
      startRoundBtn: "开始本轮 →",
      signalsTitle: "信号",
      signalAccuracy: "信号精度",
      signalHistory: "信号历史",
      signalOrder: "信号按从左到右顺序出现，最新出现的带有高亮外框。",
      scrollHistory: "向上滚动可回看较早的信号，最新信号带有高亮外框。",
      nextSignalIn: (secStr) => `${secStr} 秒后出现下一个信号`,
      showLatest: "回到最新信号",
      loadingSignals: "正在加载信号…",
      drawNextSignal: "抽取下一个信号",
      zeroSignals: "在第一个信号出现前，您也可以直接选择任意一张卡。",
      reportTitle: "您更相信哪个",
      reportSub: "点击立即记录，再次点击可修改。",
      effectiveReport: (a, b) => `当前有效值 · A ${a}% / B ${b}%`,
      priorMarkerLabel: "起点",
      cardAChance: "相信 A",
      cardBChance: "相信 B",
      tick100A: "100% A",
      tick75A: "75% A",
      tick50: "50 / 50",
      tick75B: "75% B",
      tick100B: "100% B",
      chooseABtn: "停止并选择卡牌 A",
      chooseBBtn: "停止并选择卡牌 B",
      feedbackCorrect: "选择正确！",
      feedbackIncorrect: "选择错误",
      feedbackWinner: "电脑抽到的牌",
      feedbackChoice: "您的选择",
      feedbackNetPayoff: "如果抽中这轮，您的选卡奖金是：",
      feedbackPracticeNote: "（练习轮——不计入真实报酬）",
      nextFinishPractice: "完成练习 →",
      nextViewSummary: "查看最终总报酬 →",
      nextRound: "进入下一轮 →",
    },
    completion: {
      badge: "实验完成",
      title: "非常感谢您的参与！",
      participantId: "参与者 ID：",
      sessionRef: "会话编号：",
      basePay: "固定基础报酬",
      choiceBonusTitle: (r) => `选卡奖金（抽中：正式第 ${r} 轮）`,
      choiceBonusSub: (chosen, trueCard, signals, initialPrize) =>
        `您的选择 ${chosen} · 电脑抽到的牌 ${trueCard} · 观察了 ${signals} 个信号 · 初始奖金 ${initialPrize}`,
      beliefBonusIncTitle: (r) => `滑条奖金（抽中：正式第 ${r} 轮）`,
      beliefBonusFlatTitle: "固定滑条奖金",
      beliefBonusSub: (tSec, pct, score, draw) =>
        `随机时刻 t* = ${tSec} 秒 | 当时预测 = 卡牌 B ${pct}% | BSR 得分 = ${score} vs 随机抽签 = ${draw}`,
      totalEarnings: "合计总报酬",
      returnProlific: "完成并返回 Prolific →",
      savedNote: (ref) =>
        `您的作答与报酬结算已成功保存。请保留此页面或记下您的会话编号 ${ref} 以备核对。`,
      calculatingTitle: "正在抽取随机奖金结果...",
      calculatingSub: "请稍候片刻。",
    },
  },
};
