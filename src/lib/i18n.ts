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
    reading: {
      title: string;
      lead: string;
      example: string;
      tabLabels: Record<"one" | "pair" | "mixed", string>;
      badges: Record<"one" | "pair" | "mixed", [string, string, string]>;
      start: string;
      result: string;
      one: [string, string, string, string];
      pair: [string, string, string, string];
      mixed: [string, string, string, string];
      takeaway: string;
      review: string;
    };
    signalClue: string;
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
    payoffChoiceHint: string;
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
    quizScreenTag: string;
    preview: string;
    finishPreview: string;
    previewComplete: string;
    restartPreview: string;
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
        `Great job finishing practice! You will now complete ${mainCount} main rounds.`,
      bullet1: "Every main round is eligible to be randomly drawn for your real cash bonuses.",
      startMainBtn: "Start Main Round 1 →",
    },
    instructions: {
      steps: ["How it works", "Screen & pay", "Try a round", "Quick check"],
      goal: {
        title: "Find the winning card",
        setup:
          "We use 3 card decks (10 cards each), shown below. Each round, 1 deck is chosen and shown to you — but the card the computer draws from it stays hidden, and that is the card you need to guess.",
        deckTargetNote: "1 unknown card (?) drawn from the chosen deck — guess A or B",
        choice: "You can choose right away or use clues called signals.",
        tradeoff: "Each signal reduces the prize for a correct choice.",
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
        title: "How are clues drawn from the hidden card?",
        threeDecksLead: "There are 3 decks (10 cards each). Each round selects 1 deck and tells you which one — click any deck below to preview how 1 unknown card is drawn:",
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
        cardGoalTitle: "This hidden card (?) is this round’s winning card",
        cardGoalBody: "You don’t know whether it is A or B. Next, see how balls inside the bag match it.",
        coreRuleBadge: "How the real game works",
        coreRuleText:
          "Each round draws 1 hidden card from the chosen deck using its deck probabilities. In real rounds, both the card and bag contents stay hidden, but you can use the counts of drawn signal balls to guess whether it is A or B.",
        bagRuleTitle: "Bag contents & signal accuracy",
        bagRuleDetail: (many, few, percent) =>
          `If the card is A, the bag gets ${many} A’s and ${few} decoy B’s; if the card is B, it gets ${many} B’s and ${few} decoy A’s — so drawn signal accuracy is ${many}/10 (${percent}%).`,
        exampleCaseBtn: (letter) => `Example: Card ${letter}`,
        hiddenBagTitle: "Active bag (hidden during draws)",
        hiddenBagBody: (many, few, percent) =>
          `Matches the hidden card (?): ${many} matching balls and ${few} decoy balls (${many}/10 = ${percent}% accuracy).`,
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
          `Whichever card is hidden, its bag always holds ${many} matching balls and ${few} decoy balls (${many}/10 = ${percent}% accuracy). So a single signal is only a noisy clue, never 100% proof.`,
        switchBtn: (letter) => `If Card ${letter} wins`,
      },
      reading: {
        title: "What changes when you see a signal?",
        lead: "Combine two things when guessing: ① the chosen deck’s probabilities, and ② how many A vs. B signals appeared.",
        example: "Click a signal example below to see how all 3 decks react:",
        tabLabels: {
          one: "1 A clue",
          pair: "1 A + 1 B (cancel out)",
          mixed: "2 A + 1 B (1 extra A)",
        },
        badges: {
          one: ["A leads even more", "A leads", "B still leads"],
          pair: ["Back to 80 / 20", "Back to 50 / 50", "Back to 20 / 80"],
          mixed: ["A leads even more", "A leads", "B still leads"],
        },
        start: "If the round uses this deck",
        result: "What the signals mean for A vs. B",
        one: [
          "Clue effect: Seeing an A makes Card A more likely than before, because A balls come mostly from Card A’s bag.",
          "A already started far ahead (8 A vs. 2 B); seeing an A makes Card A even more likely.",
          "Both cards started even (5 vs. 5). One A clue tips the balance toward A.",
          "B started far ahead (8 B vs. 2 A). A’s chance rises, but one A clue isn’t enough to pass B.",
        ],
        pair: [
          "Clue effect: One A and one B pull equally in opposite directions, so they cancel out (though both still reduce the prize).",
          "With no net clue left, A returns to its deck probability (80%).",
          "With no net clue left, both cards return to 50% / 50%.",
          "With no net clue left, B returns to its deck probability (80%).",
        ],
        mixed: [
          "Clue effect: One B cancels one A, leaving 1 extra A clue—the same net effect as seeing just one A.",
          "Just like seeing 1 A alone, the extra A adds to A’s 8-vs-2 head start.",
          "Just like seeing 1 A alone, A becomes more likely than B.",
          "The extra A narrows the gap, but B’s 8-vs-2 head start keeps B ahead.",
        ],
        takeaway: "Combine the deck probabilities and all signals you saw, then click the bar below to show which card you believe.",
        review: "Review the signal examples",
      },
      signalClue: "Each A is a clue for Card A, each B for Card B. Either can be wrong.",
      practiceReady: "You can choose right away. Each signal comes from the same hidden bag. Consider the deck probabilities and all the signals.",
      modes: { fast: "Fast · 1s", slow: "Slow · 4s", self_paced: "Self-paced" },
      tips: {
        prior: [
          "① Deck probabilities (What it shows)",
          "Shows the 10-card deck and card odds chosen for this round. This stays on screen as your baseline reference while signals arrive.",
        ],
        "prior-switch": [
          "Switch decks to try",
          "In this preview, you can click these buttons on the left to test all 3 card decks. In real rounds, one of the 3 decks is randomly assigned per round and cannot be switched.",
        ],
        payoff: [
          "② Card choice bonus (Rules & live payoff)",
          "One random main round counts for this bonus: if your chosen card matches the computer’s card, you earn the current “If right” amount ($0 if wrong). Watch “If right” drop each time a new signal arrives.",
        ],
        mode: [
          "How signals arrive (Controls)",
          "In countdown rounds, signals arrive automatically every 1s or 4s. In self-paced rounds, click “Draw Next Signal” whenever you want another clue.",
        ],
        signals: [
          "③ Signals & accuracy (What it shows)",
          "Observed signal balls (A or B) appear left to right with the newest outlined; Signal accuracy shows how often a draw matches the winner. Each new clue reduces the prize above by 2.2%.",
        ],
        "signals-switch": [
          "Switch signal speeds",
          "In this preview, click these 3 buttons on the left to test Fast (1s), Slow (4s), or Self-paced arrival. In real rounds, each round randomly assigns one mode.",
        ],
        forecast: [
          "④ Which do you believe? (How to report)",
          "Click anywhere on the bar to show which card you believe is more likely (starts at Start; no dragging—clicks record immediately).",
        ],
        "forecast-bonus": [
          "Slider bonus (How it works)",
          "This card right beside ④ reminds you how your clicks on the bar earn the separate slider bonus.",
        ],
        choice: [
          "Choose A or B (How to finish)",
          "Click either button whenever you are ready to stop and lock in your answer—even before the first signal. Clicking A or B ends the round immediately; clicking the bar never ends it.",
        ],
      },
      retryDemo: "Try another round",
      replay: "Restart signals",
      switchModeHint: "Try switching the 3 modes outside Box ③ on the left (each real round randomly assigns one)",
      payoffChoiceHint: "Click A or B below to earn this bonus if right",
      startTour: "Screen & pay",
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
        `At your current click (${pctA}% A / ${pctB}% B): chance of winning the bonus is ${winA}% if Card A wins, or ${winB}% if Card B wins.`,
      payFocusChoiceHint: "Focus on ② & ③: each time a signal ball appears in ③, “If right” in ② goes down.",
      payFocusForecastHint: "Focus on ④: click anywhere on the probability bar to update your forecast.",
      payShowAllBtn: "Show all panels",
      prize: "Starting prize",
      right: "If right",
      wrong: "If wrong",
      incTitle: "Belief bar bonus",
      flatTitle: "Fixed bar bonus",
      incRule: (amount) => `Another random main round and moment are drawn: clicking the confidence you truly believe (instead of blindly jumping to 100%, which risks getting nothing if wrong) gives you the best chance of winning ${amount}.`,
      flatRule: (amount) => `Fixed ${amount} bonus for finishing, wherever you click on the bar.`,
      formulaLabel: "How is it calculated?",
      formula: "Chance of winning = 1 − (b − y)². Here b is where you placed the bar toward B (0 to 1; defaults to deck odds before your first click). If B wins, y = 1; if A wins, y = 0.",
      back: "Back",
      next: "Next",
      quizHelp: "Get all five right to start practice. You can try again.",
      quizMissingError: "Please select an answer before continuing.",
      quizWrongError: "Not quite—check the explanation above and try again.",
      startingPracticeBtn: "Starting practice…",
      submitQuizBtn: "Check answers",
      quizScreenTag: "Experiment screen",
      preview: "Preview · No data saved or payments made",
      finishPreview: "Finish preview →",
      previewComplete: "Preview complete",
      restartPreview: "Restart preview",
      questions: {
        q1: {
          q: "The chosen deck has 50% A and 50% B. You see these signals in order. What can you conclude?",
          opts: [
            "A is more likely because it came last",
            "B is more likely, but A is possible",
            "B is definitely the winning card",
          ],
          explanation: "You saw three B’s and two A’s. Each A balances out one B, leaving one extra clue for B. A could still be the winner.",
        },
        q2: {
          q: "The chosen deck shows 80% B. What does 80% mean?",
          opts: ["Share of signals showing B", "Chance a signal matches the winner", "Chance B is picked as winner"],
          explanation: "The deck probabilities determine how likely the computer is to draw each card as the winner.",
        },
        q3: {
          q: "Two rounds have the same starting prize, and in both you choose right after seeing 2 signals—one in Fast (1s) mode and one in Slow (4s) mode. How do their “If right” amounts compare?",
          opts: [
            "The same: prize drops only per signal seen, not per second waited",
            "Lower in Slow (4s): because you waited more seconds",
            "Lower in Fast (1s): because signals arrive faster",
          ],
          explanation: `Each new signal reduces the remaining “If right” prize by ${reduction}. It depends only on how many signals you see, never on seconds elapsed or signal speed.`,
        },
        q4: {
          q: "What ends a round?",
          opts: ["Clicking the bar to 100%", "Clicking either choice button", "Seeing a signal"],
          explanation: "You can click either choice button immediately, even with no signals or bar clicks.",
        },
        q5_inc: {
          q: "For the “Slider bonus” tied to ④ “Which do you believe?”, if you currently feel Card B has about a 70% chance of winning, how do you give yourself the best chance of winning it?",
          opts: [
            "Skip clicking the bar and wait until after choosing A or B",
            "Click near 70% B to update the bar with your true belief",
            "Click 100% B to try to make the bonus payout larger",
          ],
          explanation: `The bonus prize is fixed at ${formatMoney(EXPERIMENT_CONFIG.beliefBonusAmount, "en")} (settled at a random moment from one random round). Clicking your true belief (~70%) and updating as you go maximizes your chance, while blindly clicking 100% risks winning $0.`,
        },
        q5_noinc: {
          q: "For the fixed bonus tied to ④ “Which do you believe?”, how do you earn it?",
          opts: [
            "Finish the study—paid regardless of where you click the bar",
            "Only if your final bar click is close to the winning card",
            "The more times you click the bar, the larger the bonus",
          ],
          explanation: "In this version, finishing the study earns the exact same fixed bonus regardless of where you click on the bar.",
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
      barRailTitle: "Belief bar bonus",
      barRailIncHint: (amtStr) => `Up to +${amtStr}: click your true belief`,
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
      reportSub: "Click the bar to record (no dragging).",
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
      choiceBonusSub: (chosen, trueCard, signals, initialPrize) =>
        `Your choice ${chosen} · Winner ${trueCard} · ${signals} signals · Starting prize ${initialPrize}`,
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
      title: "これから本番ラウンドが始まります",
      body1: (mainCount) =>
        `練習お疲れ様でした！続いて本番ラウンドを ${mainCount} 回行います。`,
      bullet1: "本番ラウンドの結果から、実際に支払われる追加報酬が抽選されます。",
      startMainBtn: "本番 第1ラウンドへ進む →",
    },
    instructions: {
      steps: ["実験の流れ", "画面と報酬", "操作体験", "理解度チェック"],
      goal: {
        title: "当たりのカードを見つけましょう",
        setup:
          "この実験では下の 3 種類のカードセット（各 10 枚）を使います。各ラウンドで 1 セットが選ばれて表示されますが、コンピューターがその中から引く 1 枚のカードは伏せられており、それがあなたの当てるカードです。",
        deckTargetNote: "選ばれたセットから伏せた状態で 1 枚（？）抽選 — A か B かを当てます",
        choice: "すぐに選んでも、「シグナル」をヒントにしても構いません。",
        tradeoff: "シグナルが届くたびに、正解したときの賞金が減ります。",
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
        result: "裏向きの当たりを1枚抽選しました！",
        dealPhases: {
          showing: "デッキ構成を表示中（そのままお待ちください）…",
          flipping: "カードを裏返しています…",
          shuffling: "シャッフルしています…",
          picking: "裏向きのカードを1枚抽選中…",
          moving: "当たりカードをセット中…",
          readyHint: "抽選完了！右側の「次のステップへ」をクリック →",
        },
      },
      source: {
        title: "シグナルはどう決まる？",
        threeDecksLead: "3 種類のカードセットがあり、毎ラウンド 1 セットが選ばれて表示されます（クリックで切替可能）：",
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
        cardGoalTitle: "この裏向きのカード（?）が今回の当たりです",
        cardGoalBody: "中身が A か B かは分かりません。次に、袋の中身がどう決まるかを見てみましょう。",
        coreRuleBadge: "本番のルール",
        coreRuleText:
          "各ラウンドでは選ばれたデッキの確率に従って当たりカードが1枚選ばれます。本番ではカードも袋の中身も隠されたままですが、出たシグナル玉の個数も手がかりにして A か B かを推測できます。",
        bagRuleTitle: "袋の構成とシグナル精度",
        bagRuleDetail: (many, few, percent) =>
          `カードが A なら A が${many}個とダミーの B が${few}個、カードが B なら B が${many}個とダミーの A が${few}個入ります。そのため出るシグナルの精度は ${many}/10（${percent}%）です。`,
        exampleCaseBtn: (letter) => `例：カードが ${letter}`,
        hiddenBagTitle: "今回使われる袋（中身は非表示）",
        hiddenBagBody: (many, few, percent) =>
          `伏せられた当たりカード（?）に対応し、同じ玉${many}個・ダミー${few}個が入っています（精度 ${many}/10 = ${percent}%）。`,
        caseTitle: (letter) => `${letter} の袋（今回使用）`,
        bagMixShort: (percent, winner, other, many, few) =>
          `シグナル精度は${percent}%なので、${winner} が${many}個・${other} が${few}個入っています。`,
        bagSymmetricRule: (other, percent, many, few) =>
          `もし ${other} が当たりなら（精度${percent}%）：${other} ${many}個・${other === "A" ? "B" : "A"} ${few}個。`,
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
          `どちらが当たりでも袋には同じ玉${many}個と逆のダミー玉${few}個（精度${percent}%）が入っています。そのため1回出ただけでは確定しません。`,
        switchBtn: (letter) => `${letter} が当たりの場合`,
      },
      reading: {
        title: "シグナルを見たら、何が変わる？",
        lead: "考えるときは①選んだデッキの確率と、②届いた A・B のシグナルの差、の2つを合わせて見ます。",
        example: "下の3つのシグナル例をクリックして、3つのデッキそれぞれの変化を比べてみましょう：",
        tabLabels: {
          one: "A が1回",
          pair: "A と B が1回ずつ（打ち消し）",
          mixed: "A が2回・B が1回（A が1回多い）",
        },
        badges: {
          one: ["A がさらに有力", "A が有力", "B がまだ有力"],
          pair: ["80 / 20 に戻る", "50 / 50 に戻る", "20 / 80 に戻る"],
          mixed: ["A がさらに有力", "A が有力", "B がまだ有力"],
        },
        start: "このデッキが使われた場合",
        result: "シグナルを見たあとの見方",
        one: [
          "シグナルの意味：「A」は A の袋から出やすいため、見る前よりも A が当たりである可能性が高まります。",
          "もともと A が8枚対2枚で大きく有利です。さらに A が出たため、A の可能性が一段と高まります。",
          "最初は5枚ずつ互角でした。A が1回出ると A のほうが有力になります。",
          "最初は B が8枚対2枚で大きく有利でした。A の可能性は上がりますが、1回だけでは逆転しません。",
        ],
        pair: [
          "シグナルの意味：A と B が1回ずつ出ると互いに打ち消し合い、ヒントとしてはプラスマイナスゼロになります（賞金は2回分減ります）。",
          "打ち消し合うため、A の可能性はデッキの確率（80%）と同じに戻ります。",
          "打ち消し合うため、A と B は再び同じ確率（50% / 50%）に戻ります。",
          "打ち消し合うため、B の可能性はデッキの確率（80%）と同じに戻ります。",
        ],
        mixed: [
          "シグナルの意味：A と B が1回ずつ打ち消し合い、正味 A が1回多い状態になります（つまり A を1回見たときと同じ効き目です）。",
          "A が1回多いぶん、もともとの8枚対2枚のリードがさらに強まります。",
          "A が1回だけ出たときと同じく、A のほうが有力になります。",
          "A が1回多いぶん差は縮まりますが、B の8枚対2枚のリードが残るため、まだ B のほうが有力です。",
        ],
        takeaway: "デッキの確率と届いたシグナル全体をもとに、「どちらが当たりだと思うか」をバーで示します。",
        review: "シグナルの例をもう一度見る",
      },
      signalClue: "「A」はカードA、「B」はカードBが当たりだというヒントです。外れることもあります。",
      practiceReady: "すぐに選んでも構いません。シグナルは毎回同じ袋から出ます。デッキの確率と届いたシグナル全体を合わせて考えましょう。",
      modes: { fast: "高速・1秒", slow: "低速・4秒", self_paced: "自己ペース" },
      tips: {
        prior: [
          "① デッキの確率（表示の意味）",
          "このラウンドで使われる10枚のカードデッキの割合（確率）です。シグナルが届く間も、判断の基準として画面に残り続けます。",
        ],
        "prior-switch": [
          "デッキを切り替えて体験",
          "体験中は左側のこのボタンで3種類のデッキを切り替えて試せます。本番では毎ラウンド3種類から1つが自動割り当てされ、手動では切り替えられません。",
        ],
        payoff: [
          "② カード一致ボーナス（ルールと金額）",
          "本番から無作為に選ばれた1回で、コンピューターのカードと一致すれば現在の「正解なら」の金額が支払われます（外れは0円）。シグナルが1つ出るたびに金額が減ります。",
        ],
        mode: [
          "シグナルの取得方法（操作方法）",
          "カウントダウンの回では1秒または4秒ごとに自動で届きます。自己ペースの回では、「次のシグナルを見る」ボタンを押すたびに1つ取得できます。",
        ],
        signals: [
          "③ シグナル履歴と精度（表示の意味）",
          "出たシグナル玉（A / B）が左から右へ並び（最新は枠付き）、右上に精度が表示されます。シグナルが1つ増えるたびに上の賞金が2.2%減ります。",
        ],
        "signals-switch": [
          "配信頻度を切り替え",
          "体験中は左側の3つのボタンで高速（1秒）・低速（4秒）・自己ペースを切り替えられます。本番では毎ラウンド自動で1つ割り当てられます。",
        ],
        forecast: [
          "④ どちらが当たりだと思いますか？（操作方法）",
          "バーの好きな位置をクリックして、A と B のどちらをより信じるかを示します（ドラッグ不可・クリックした瞬間に即記録）。",
        ],
        "forecast-bonus": [
          "バー回答ボーナス（報酬の仕組み）",
          "④ の左横にあるこのカードで、バーの回答に応じたボーナス条件を確認できます。",
        ],
        choice: [
          "A か B を選んで回答（操作方法）",
          "最初のシグナル前でも、いくつ見た後でも、どちらかの選択ボタンを押すと回答が確定してラウンドが終了します。上のバーをクリックしただけでは終了しません。",
        ],
      },
      retryDemo: "もう一度試す",
      replay: "シグナルを最初から再生",
      switchModeHint: "③ 左枠外で3つの配信頻度を切り替えられます（本番は毎ラウンド1つを自動割り当て）",
      payoffChoiceHint: "下のボタンでカードを選択（一致すればこの賞金）",
      startTour: "画面と報酬へ",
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
        `現在のクリック位置（A ${pctA}% / B ${pctB}%）：カードAが当たりなら当選確率 ${winA}%、カードBが当たりなら ${winB}% です。`,
      payFocusChoiceHint: "② と ③ に注目：③ でシグナルが1つ出るたびに、② の「正解なら」の賞金が減ります。",
      payFocusForecastHint: "④ に注目：確率バーをクリックすると予想が記録されます（A/Bの選択は抽選に影響しません）。",
      payShowAllBtn: "すべて明るく表示",
      prize: "開始時の賞金",
      right: "正解なら",
      wrong: "不正解なら",
      incTitle: "バー回答ボーナス",
      flatTitle: "定額バーボーナス",
      incRule: (amount) => `別の本番1回・途中の1時点が選ばれます。自信がないのに端の100%を押すと外れた際に取りにくくなるため、その時点で正直に「何割くらい当たりそうか」の位置を選ぶほど ${amount} が当たりやすくなります。`,
      flatRule: (amount) => `バーのクリック位置にかかわらず、完了すると一律 ${amount} が支払われます。`,
      formulaLabel: "計算方法",
      formula: "当選確率 = 1 − (b − y)²（b はその時点での B 側の位置 0〜1、初回クリック前はデッキの確率。当たりが B なら y = 1、A なら y = 0）。",
      back: "戻る",
      next: "次へ",
      quizHelp: "5問すべてに正解すると練習が始まります。何度でも回答できます。",
      quizMissingError: "回答を1つ選択してから次へ進んでください。",
      quizWrongError: "上の解説を確認して、もう一度選び直してください。",
      startingPracticeBtn: "練習を開始しています…",
      submitQuizBtn: "回答を確認",
      quizScreenTag: "実際の実験画面",
      preview: "プレビュー（記録・報酬の支払いなし）",
      finishPreview: "プレビューを終了する →",
      previewComplete: "プレビューが完了しました",
      restartPreview: "最初からやり直す",
      questions: {
        q1: {
          q: "選ばれたデッキの確率は A も B も50%です。シグナルが次の順で届きました。何がわかりますか？",
          opts: [
            "最後に出た A が有力",
            "B が有力。A もあり得る",
            "多く出た B が必ず当たり",
          ],
          explanation: "全体では B が3回、A が2回です。最後は A でも、B が1回多いので B のほうが有力です。確実ではありません。",
        },
        q2: {
          q: "表示されているデッキの確率「B 80%」の意味は？",
          opts: ["B を示すシグナルの割合", "当たりと一致する確率", "B が当たりに選ばれる確率"],
          explanation: "デッキの確率に従って、コンピューターが当たりを決めます。",
        },
        q3: {
          q: "開始時の賞金が同じ2つの回で、どちらもシグナルを2つ見た時点で選びました（1つは高速1秒、もう1つは低速4秒）。②「正解なら」の金額はどうなりますか？",
          opts: [
            "同じ：賞金は見たシグナル数だけで減り、待った秒数には依らない",
            "低速4秒の方が少ない：待った秒数が長いため",
            "高速1秒の方が少ない：シグナルが速く出るため",
          ],
          explanation: `シグナルが1つ出るたびに「正解なら」の金額が${reduction}減ります。減額は見たシグナル数のみで決まり、経過秒数や配信速度には依りません。`,
        },
        q4: {
          q: "ラウンドが終わるのはいつですか？",
          opts: ["バーを100%にしたとき", "どちらかの選択ボタンを押したとき", "シグナルが届いたとき"],
          explanation: "シグナルが届く前でも、バーを操作しなくても、選択ボタンを押すと終了します。",
        },
        q5_inc: {
          q: "④「どちらが当たりだと思いますか？」のバーに連動する「バー回答ボーナス」について、いま「カードBが当たりそう（確信度70%くらい）」と感じている場合、最も当てやすくする操作はどれですか？",
          opts: [
            "バーは押さず、最後にAかBを選んでからまとめて考える",
            "70% B 付近をクリックして、その時点の正直な予想に更新する",
            "賞金額を増やすために、とりあえず 100% B をクリックする",
          ],
          explanation: `賞金額は ${formatMoney(EXPERIMENT_CONFIG.beliefBonusAmount, "ja")} で固定です（無作為な1回の途中時点で判定）。その時点の正直な確信度（約70%）に合わせて更新するほど当選確率が高まり、無理に100%を押すと外れた際に0円になる危険があります。`,
        },
        q5_noinc: {
          q: "④「どちらが当たりだと思いますか？」のバーに連動する固定ボーナスを受け取る条件はどれですか？",
          opts: [
            "最後まで参加するだけで定額獲得（バーの位置には依らない）",
            "最後のバーの位置が当たりカードに近いときだけ支給",
            "バーを何度もクリックするほど金額が増える",
          ],
          explanation: "バーのクリック位置にかかわらず、最後まで参加すると定額が支払われます。",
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
      reportTitle: "どちらが当たりだと思いますか？",
      reportSub: "バーをクリックして回答（ドラッグ不可・押した瞬間に記録）。",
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
      choiceBonusSub: (chosen, trueCard, signals, initialPrize) =>
        `選択：カード${chosen}（当たり：カード${trueCard}）｜ シグナル数：${signals}回 ｜ 開始時の賞金：${initialPrize}`,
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
        "在本实验中，您将依次观察关于两张卡牌（卡牌 A 与卡牌 B）的带噪声信号序列，使用鼠标拖动滑块报告您的概率判断，并选择哪张卡牌更可能是中奖卡。",
      consentP2:
        "参与本实验完全自愿且数据匿名处理。请使用带有鼠标或触控板的台式机或笔记本电脑浏览器参加。实验开始后请勿刷新浏览器标签页。",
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
    practiceTransition: {
      badge: "练习轮已完成",
      title: "准备开始正式实验",
      body1: (mainCount) =>
        `练习已完成！接下来将进行 ${mainCount} 轮正式实验。`,
      bullet1: "每一轮正式实验均会参与真实额外现金奖金的随机抽取。",
      startMainBtn: "开始第 1 轮正式实验 →",
    },
    instructions: {
      steps: ["实验流程", "界面与报酬", "试玩体验", "理解测试"],
      goal: {
        title: "找出中奖卡牌",
        setup:
          "我们共有 3 套卡牌（每套 10 张），如下图所示。每一局都会从这 3 套卡牌中选出 1 套并明确告诉您，但最后电脑从这套牌中抽出的卡牌是未知的——这就是您要猜测的卡牌。",
        deckTargetNote: "电脑从选中的卡牌里秘密抽出 1 张未知卡（？）— 您需要猜测它是 A 还是 B",
        choice: "您可以立即做出选择，也可以先观察称为「信号」的线索。",
        tradeoff: "每观察一个新信号，答对时的奖金都会减少。",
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
        hiddenNote: "正式轮次中隐藏",
        again: "重放",
        explain: (n) => `假设本局选用了这一套（A ${n} 张、B ${10 - n} 张）→ 全部翻背洗牌并抽取 1 张未知卡…`,
        deckCount: (n, letter) => `${n} 张 ${letter} (${n * 10}%)`,
        result: "已随机抽取 1 张隐藏卡！",
        dealPhases: {
          showing: "正在展示套牌构成（请稍候，无需点击）…",
          flipping: "正在把卡牌全部翻背…",
          shuffling: "正在洗牌打乱顺序…",
          picking: "正在随机抽取 1 张隐藏卡…",
          moving: "正在锁定本轮隐藏卡…",
          readyHint: "隐藏卡已抽好！请点击右侧「下一步」继续 →",
        },
      },
      source: {
        title: "信号是如何从隐藏卡牌中抽出的？",
        threeDecksLead: "共有 3 套卡牌（每套 10 张），每局选 1 套并告知您，但电脑最终抽出的卡牌未知（点击下方任意一套可切换演示）：",
        deckName: (i) => `第 ${i} 套`,
        selectedDeckBadge: "本局选用",
        progressSteps: ["1. 翻背抽取隐藏卡", "2. 袋内构成与精度", "3. 封住袋口", "4. 抽取 5 个信号"],
        stageNavLabel: "动画阶段",
        replayStageBtn: "重播本阶段",
        replayAllBtn: "重新开始",
        prevStageBtn: "上一步",
        nextStageBtn: "下一步",
        replayStageTip: "点击重播此阶段",
        waitToContinue: "完成全部 4 个演示步骤后即可进入下一页",
        cardGoalBadge: "本轮要猜的卡",
        cardGoalTitle: "这张背面朝上的卡（?）就是本轮的中奖卡",
        cardGoalBody: "现在您并不知道它是 A 还是 B。接下来看看袋子里的球和精度是如何对应的。",
        coreRuleBadge: "正式实验规则",
        coreRuleText:
          "每轮都会按选中套牌的概率抽取 1 张中奖卡。正式实验中卡牌和袋内球数均保持隐藏，但您可以靠抽出的信号球的个数来猜测它是 A 还是 B。",
        bagRuleTitle: "袋内球数构成与信号精度",
        bagRuleDetail: (many, few, percent) =>
          `卡片是 A 就会放进去 ${many} 个 A 球和 ${few} 个干扰球 B；如果卡片是 B 就会放进去 ${many} 个 B 球和 ${few} 个干扰球 A，因此抽出来的信号精度是 ${many}/10，即 ${percent}%。`,
        exampleCaseBtn: (letter) => `示例：若卡片是 ${letter}`,
        hiddenBagTitle: "本轮使用的袋子（内容已隐藏）",
        hiddenBagBody: (many, few, percent) =>
          `袋内对应上方隐藏卡（?），放有 ${many} 个与中奖卡相同的球和 ${few} 个干扰球（精度 ${many}/10 = ${percent}%）。`,
        caseTitle: (letter) => `${letter} 的袋子（本轮使用）`,
        bagMixShort: (percent, winner, other, many, few) =>
          `信号精度为 ${percent}%，因此这个袋中有 ${many} 个 ${winner} 球和 ${few} 个 ${other} 球。`,
        bagSymmetricRule: (other, percent, many, few) =>
          `如果改抽 ${other} 为中奖卡（精度 ${percent}%）：袋中则是 ${many} 个 ${other} 球和 ${few} 个 ${other === "A" ? "B" : "A"} 球。`,
        bagClosedLabel: "已隐藏",
        peekOpenBtn: "揭晓中奖卡与袋子",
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
          `无论隐藏卡是 A 还是 B，袋子里除了 ${many} 个与中奖卡相同的球之外，都有 ${few} 个干扰球（精度 ${many}/10 = ${percent}%）。因此单个信号只是带噪声的线索，绝非 100% 确定。`,
        switchBtn: (letter) => `若中奖卡为 ${letter}`,
      },
      reading: {
        title: "看到信号后，概率会如何变化？",
        lead: "判断哪张卡中奖时，需要把两件事结合起来看：① 本局套牌原本的概率；② 收到的信号里 A 和 B 谁更多。",
        example: "点击下方任意一组信号示例，看看三套牌下各自会怎样变化：",
        tabLabels: {
          one: "只收到 1 个 A",
          pair: "1 A + 1 B（互相抵消）",
          mixed: "2 A + 1 B（净多 1 个 A）",
        },
        badges: {
          one: ["A 更加占优", "A 占优", "B 仍占优"],
          pair: ["回到 80 / 20", "回到 50 / 50", "回到 20 / 80"],
          mixed: ["A 更加占优", "A 占优", "B 仍占优"],
        },
        start: "如果本局用的是这套牌",
        result: "结合信号后的判断",
        one: [
          "信号作用：因为 A 的袋子里 A 球更多，看到 1 个「A」会让卡牌 A 中奖的可能性比之前更高。",
          "这套牌本来就对 A 很有利（8 张 A 对 2 张 B）；再看到 1 个 A 后，A 中奖的可能性更高了。",
          "套牌本来五五开（5 张 A 对 5 张 B），多出一个 A 线索后，现在 A 更有可能。",
          "但在这套牌里 B 本来有 8 张、A 只有 2 张（优势很大）；1 个 A 虽让 A 可能性上升，还不足以超过 B，所以 B 依然更有可能。",
        ],
        pair: [
          "信号作用：1 个 A 和 1 个 B 力度相等、互相抵消，相当于没有额外倾向（但看这两个信号依然会减少奖金）。",
          "正负抵消后，依然保持这套牌原本的 80% A / 20% B。",
          "正负抵消后，两张卡的可能性回到原本的 50% / 50%。",
          "正负抵消后，依然保持这套牌原本的 20% A / 80% B。",
        ],
        mixed: [
          "信号作用：其中 1 个 A 和 1 个 B 互相抵消，实际净多出 1 个 A——效果和「只收到 1 个 A」完全相同。",
          "净多 1 个 A 与原本 8 张 A 的优势叠加，A 更加占优。",
          "和只看到 1 个 A 一样，现在 A 更有可能。",
          "净多 1 个 A 缩小了差距，但因为 B 本来占 80% 的优势，目前仍然是 B 更有可能。",
        ],
        takeaway: "判断时，请结合本局「套牌的概率」和看到的「全部信号」，点击下方滑条表示您更相信哪张卡。",
        review: "重温信号判断示例",
      },
      signalClue: "每个 A 都是指向卡牌 A 的线索，每个 B 都指向卡牌 B。信号也可能是错的。",
      practiceReady: "您可以随时直接做选择。每个信号都来自同一个隐藏的袋子，请综合考虑套牌的概率和所有已出现的信号。",
      modes: { fast: "快速 · 1秒", slow: "慢速 · 4秒", self_paced: "自主节奏" },
      tips: {
        prior: [
          "① 套牌的概率（显示含义）",
          "展示本轮所选套牌的 10 张卡构成与概率比例。信号陆续出现期间，此面板会一直保留在界面上作为基准参考。",
        ],
        "prior-switch": [
          "切换不同套牌体验",
          "在当前引导与试玩中，您可以点击左侧这组按钮切换体验全部 3 套卡牌；正式实验每轮会由系统随机分配其中 1 套，无法手动切换。",
        ],
        payoff: [
          "② 选卡一致奖金（规则与实时金额）",
          "正式实验随机抽取 1 轮：若您选的卡与电脑抽中的一致，就得当前显示的「若选对」金额（不一致为 $0）。每多出现 1 个信号，该金额都会降低。",
        ],
        mode: [
          "如何获取信号（操作方式）",
          "在自动倒计时轮次中，系统每 1 秒或 4 秒自动放出一个信号；在自主节奏轮次中，每点击一次「抽取下一个信号」即可获取一条线索。",
        ],
        signals: [
          "③ 信号历史与精度（显示含义）",
          "已观察到的信号球（A 或 B）按时间从左到右排列（最新一项带外框）；右上角显示抽球精度。每多看 1 个信号球，上方「若选对」金额减少 2.2%。",
        ],
        "signals-switch": [
          "切换信号频率体验",
          "在当前引导与试玩中，点击左侧这 3 个按钮可体验快速（1秒）、慢速（4秒）和自主节奏；正式实验每轮会随机分配其中 1 种，不可自选。",
        ],
        forecast: [
          "④ 您更相信哪个（操作方式）",
          "点击滑条上任意位置即可表达您更相信 A 还是 B（起点为当前套牌比例；不可拖动，点下瞬间立即记录）。",
        ],
        "forecast-bonus": [
          "滑条奖金说明（额外奖金）",
          "滑条左侧的这张卡片提醒您：在滑条上作答如何影响另一笔滑条奖金。",
        ],
        choice: [
          "选择 A 或 B（如何结束本轮）",
          "无论看了几个信号（哪怕 0 个），点击任一选择按钮即可锁定答案并结束本轮；点击上方滑条不会结束本轮。",
        ],
      },
      retryDemo: "再试玩一轮",
      replay: "重新播放信号",
      switchModeHint: "在 ③ 框外左侧可切换不同信号模式试试看（正式实验每轮随机分配其中 1 种，不可自选）",
      payoffChoiceHint: "点击下方 A / B 选卡（一致即可得此奖金）",
      startTour: "界面与报酬",
      fullDemo: "完整体验一轮",
      toPay: "继续理解测试 →",
      reviewTour: "重看界面与报酬",
      base: (amount, secondBonusTitle) => `固定基础报酬 ${amount}（选错也照常发放）＋ 选卡一致奖金 ＋ ${secondBonusTitle}`,
      choiceTitle: "选卡一致奖金",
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
        `当前点击位置（A ${pctA}% / B ${pctB}%）：若最终中奖卡是 A，您赢得奖金的概率为 ${winA}%；若中奖卡是 B，概率为 ${winB}%。`,
      payFocusChoiceHint: "重点看 ② 和 ③：信号每放出 1 个，② 的「若选对」收益就会降低。",
      payFocusForecastHint: "重点看 ④：点击概率条即可记录预测（选择 A 或 B 不影响此项奖金）。",
      payShowAllBtn: "全部点亮（自由试玩）",
      prize: "初始奖金",
      right: "若选对",
      wrong: "若选错",
      incTitle: "滑条奖金",
      flatTitle: "滑条完成奖金",
      incRule: (amount) => `另随机抽 1 轮中的 1 个时刻：请按您当时的真实把握去点（如 70% 把握就点在 70%），赢得 ${amount} 的机会最大；盲目点到 100%，一旦开出另一张卡就拿不到这项奖金。`,
      flatRule: (amount) => `完成实验即固定获 ${amount}，与滑条点在哪里无关。`,
      formulaLabel: "具体怎么算？",
      formula: "中奖概率 = 1 − (b − y)²（b 为该时刻滑条偏向 B 的比例 0~1，首次点击前按套牌概率算；B 中奖 y=1，A 中奖 y=0）。",
      back: "返回",
      next: "下一步",
      quizHelp: "全部答对 5 题即可开始练习，可重复作答。",
      quizMissingError: "请先选择一个选项再继续。",
      quizWrongError: "请查看上方提示后重新选择。",
      startingPracticeBtn: "正在开始练习…",
      submitQuizBtn: "检查答案",
      quizScreenTag: "对应真实实验界面",
      preview: "预览模式 · 不保存数据也不发放报酬",
      finishPreview: "结束预览 →",
      previewComplete: "预览完成",
      restartPreview: "重新预览",
      questions: {
        q1: {
          q: "当前选用套牌的概率为 A 50%、B 50%。您按顺序看到以下信号，可以得出什么结论？",
          opts: [
            "A 更有可能，因为最后一个是 A",
            "B 更有可能，但 A 仍然有可能",
            "B 肯定是中奖卡",
          ],
          explanation: "您共看到 3 个 B 和 2 个 A。每个 A 会与一个 B 相互抵消，整体多出 1 条指向 B 的线索。但 A 仍可能是中奖卡。",
        },
        q2: {
          q: "当前显示套牌中 B 的概率为 80%，这个 80% 代表什么？",
          opts: ["显示 B 的信号比例", "信号与中奖卡一致的概率", "B 被抽中作为中奖卡的概率"],
          explanation: "套牌的概率决定了电脑以多大的概率将某张卡抽选为中奖卡。",
        },
        q3: {
          q: "两轮初始奖金相同，您都在看到第 2 个信号后选卡：一轮是「快速（1秒）」，另一轮是「慢速（4秒）」。两轮的「若选对」金额相比如何？",
          opts: [
            "一样高：奖金只按看到的信号个数减少，与等了几秒无关",
            "慢速那轮更少：因为等待信号出现的秒数更长",
            "快速那轮更少：因为信号出现得更密集",
          ],
          explanation: `每多看一个信号，剩余「若选对」奖金固定减少 ${reduction}；它只与看到的信号个数有关，与等待了多少秒或信号快慢模式无关。`,
        },
        q4: {
          q: "什么操作会结束当前这一轮？",
          opts: ["把滑条点到 100%", "点击 A 或 B 的选择按钮", "看到一个信号"],
          explanation: "无论看了几个信号（哪怕 0 个）或是否点击过滑条，点击任一选择按钮就会立即结束本轮。",
        },
        q5_inc: {
          q: "关于「④ 您更相信哪个」滑条对应的额外「滑条奖金」，如果您此时觉得「卡牌 B 赢的把握大约是 70%」，怎么操作获得这笔奖金的机会最大？",
          opts: [
            "先不点滑条，等最后选完卡再一起补点",
            "点在大约 70% B 的位置，按当时的真实把握更新",
            "故意直接点到 100% B，以为这样可以赢更多奖金",
          ],
          explanation: `该奖金金额固定为 ${formatMoney(EXPERIMENT_CONFIG.beliefBonusAmount, "zh")}（另随机抽 1 轮中的 1 个时刻结算）。按当下真实把握（约 70%）点击并随时更新，拿奖机会最大；盲目点到 100% 反而可能拿不到这项奖金。`,
        },
        q5_noinc: {
          q: "关于「④ 您更相信哪个」滑条对应的额外奖金，需要满足什么条件才能拿到？",
          opts: [
            "完成整项研究即可固定获得，与滑条点在哪里无关",
            "必须把滑条点得非常接近中奖卡才能拿到",
            "点击滑条的次数越多，奖金就越多",
          ],
          explanation: "无论您在滑条上点在哪里，只要完成整项研究即可获得同等固定金额。",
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
      barRailIncHint: (amtStr) => `抽奖 +${amtStr}：按真实把握点击最易拿奖`,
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
      reportSub: "点击滑条即可记录（不可拖动）。",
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
      feedbackHeadline: (trueCard, chosenCard) =>
        `实际中奖卡：卡牌 ${trueCard} • 您的选择：卡牌 ${chosenCard}`,
      feedbackSignals: "已观察信号数：",
      feedbackNetPayoff: "若本轮被抽中的可得奖金：",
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
        `您的选择 ${chosen} · 中奖卡 ${trueCard} · 观察了 ${signals} 个信号 · 初始奖金 ${initialPrize}`,
      beliefBonusIncTitle: (r) => `滑条奖金（抽中：正式第 ${r} 轮）`,
      beliefBonusFlatTitle: "滑条完成奖金（固定金额）",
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
