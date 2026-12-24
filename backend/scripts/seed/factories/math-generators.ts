import type { DifficultyLevel } from "@/lib/constants";
import type { QuestionOption } from "@/modules/question/types";
import type { SeedQuestion } from "../types";

/** Ensures 4 distinct options with the verified answer placed deterministically by index. */
export function buildFourOptions(
  correctValue: string,
  distractors: string[],
  seedIndex: number
): { options: QuestionOption[]; correctOptionId: string } {
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (d !== correctValue && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length === 3) break;
  }

  let fallbackCounter = 1;
  while (uniqueDistractors.length < 3) {
    const candidate = `${correctValue} (${fallbackCounter})`;
    if (!uniqueDistractors.includes(candidate)) {
      uniqueDistractors.push(candidate);
    }
    fallbackCounter += 1;
  }

  const slot = seedIndex % 4;
  const values = [...uniqueDistractors];
  values.splice(slot, 0, correctValue);
  const ids = ["a", "b", "c", "d"] as const;

  return {
    options: ids.map((id, i) => ({ id, text: values[i]! })),
    correctOptionId: ids[slot]!,
  };
}

function fmt(num: number): string {
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, "");
}

function difficultyByIndex(idx: number): DifficultyLevel {
  if (idx % 3 === 0) return "easy";
  if (idx % 3 === 1) return "medium";
  return "hard";
}

function generatePercentageQuestions(): SeedQuestion[] {
  const cases = [
    { base: 240, pct: 25, mode: "of" as const },
    { base: 450, pct: 18, mode: "of" as const },
    { base: 800, pct: 15, mode: "inc" as const },
    { base: 640, pct: 25, mode: "dec" as const },
    { base: 500, pct: 20, pct2: 10, mode: "succ_inc" as const },
    { base: 1000, pct: 10, pct2: 20, mode: "succ_dec" as const },
    { base: 1200, pct: 20, mode: "inc_dec" as const },
    { base: 360, pct: 45, mode: "of" as const },
    { base: 750, pct: 12, mode: "inc" as const },
    { base: 900, pct: 30, mode: "dec" as const },
    { base: 1500, pct: 14, mode: "of" as const },
    { base: 480, pct: 15, pct2: 20, mode: "succ_inc" as const },
  ];

  return cases.map((c, i) => {
    let questionText = "";
    let answer = 0;
    let explanation = "";

    if (c.mode === "of") {
      answer = (c.base * c.pct) / 100;
      questionText = `What is ${c.pct}% of ${c.base}?`;
      explanation = `${c.pct}% of ${c.base} = (${c.pct} / 100) × ${c.base} = ${fmt(answer)}.`;
    } else if (c.mode === "inc") {
      answer = c.base * (1 + c.pct / 100);
      questionText = `A monthly subscription priced at ${c.base} units increases by ${c.pct}%. What is the revised price?`;
      explanation = `Increase = (${c.pct}/100) × ${c.base} = ${fmt((c.base * c.pct) / 100)}. Revised price = ${c.base} + ${fmt((c.base * c.pct) / 100)} = ${fmt(answer)}.`;
    } else if (c.mode === "dec") {
      answer = c.base * (1 - c.pct / 100);
      questionText = `After a ${c.pct}% reduction, what is the new value of ${c.base}?`;
      explanation = `Reduction = ${c.pct}% of ${c.base} = ${fmt((c.base * c.pct) / 100)}. New value = ${c.base} − ${fmt((c.base * c.pct) / 100)} = ${fmt(answer)}.`;
    } else if (c.mode === "succ_inc") {
      const p2 = c.pct2 ?? 10;
      const step1 = c.base * (1 + c.pct / 100);
      answer = step1 * (1 + p2 / 100);
      questionText = `A value of ${c.base} is increased by ${c.pct}% and then increased again by ${p2}%. What is the final value?`;
      explanation = `After +${c.pct}%: ${fmt(step1)}. After +${p2}%: ${fmt(step1)} × (1 + ${p2}/100) = ${fmt(answer)}.`;
    } else if (c.mode === "succ_dec") {
      const p2 = c.pct2 ?? 10;
      const step1 = c.base * (1 - c.pct / 100);
      answer = step1 * (1 - p2 / 100);
      questionText = `A laptop listed at ${c.base} receives two successive discounts of ${c.pct}% and ${p2}%. What is the final selling price?`;
      explanation = `After ${c.pct}% discount: ${fmt(step1)}. After ${p2}% discount: ${fmt(step1)} × ${fmt(1 - p2 / 100)} = ${fmt(answer)}.`;
    } else {
      const step1 = c.base * (1 + c.pct / 100);
      answer = step1 * (1 - c.pct / 100);
      questionText = `A quantity of ${c.base} is raised by ${c.pct}% and subsequently reduced by ${c.pct}%. What is the resulting value?`;
      explanation = `Net factor = (1 + ${c.pct}/100)(1 − ${c.pct}/100) = 1 − (${c.pct}²/10000). Resulting value = ${c.base} × ${fmt(1 - (c.pct * c.pct) / 10000)} = ${fmt(answer)}.`;
    }

    const { options, correctOptionId } = buildFourOptions(
      fmt(answer),
      [fmt(answer + 12), fmt(Math.max(1, answer - 15)), fmt(answer + 24)],
      i
    );

    return {
      seedKey: `arith-pct-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "percentage",
      questionText,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation,
      difficulty: difficultyByIndex(i),
      tags: ["percentage", "arithmetic", c.mode],
    };
  });
}

function generateProfitLossQuestions(): SeedQuestion[] {
  const cases = [
    { cp: 400, profitPct: 15 },
    { cp: 650, profitPct: 20 },
    { cp: 800, lossPct: 10 },
    { cp: 1200, profitPct: 25 },
    { cp: 500, lossPct: 12 },
    { cp: 750, profitPct: 16 },
    { cp: 1500, lossPct: 8 },
    { cp: 900, profitPct: 18 },
    { cp: 1000, profitPct: 30 },
    { cp: 1600, lossPct: 15 },
    { cp: 2400, profitPct: 12.5 },
    { cp: 1100, profitPct: 22 },
  ];

  return cases.map((c, i) => {
    const isProfit = "profitPct" in c && c.profitPct !== undefined;
    const pct = isProfit ? c.profitPct! : c.lossPct!;
    const sp = isProfit ? c.cp * (1 + pct / 100) : c.cp * (1 - pct / 100);
    const askPct = i % 2 === 1;

    let questionText = "";
    let correct = "";
    let distractors: string[] = [];
    let explanation = "";

    if (askPct) {
      questionText = `A merchant buys an item for ₹${c.cp} and sells it for ₹${fmt(sp)}. What is the ${isProfit ? "profit" : "loss"} percentage?`;
      correct = `${fmt(pct)}%`;
      distractors = [`${fmt(pct + 4)}%`, `${fmt(Math.max(1, pct - 3))}%`, `${fmt(pct + 7)}%`];
      explanation = `Difference = |${fmt(sp)} − ${c.cp}| = ₹${fmt(Math.abs(sp - c.cp))}. ${isProfit ? "Profit" : "Loss"} % = (${fmt(Math.abs(sp - c.cp))} / ${c.cp}) × 100 = ${fmt(pct)}%.`;
    } else {
      questionText = `An article purchased for ₹${c.cp} is sold at a ${isProfit ? "profit" : "loss"} of ${fmt(pct)}%. Find the selling price.`;
      correct = `₹${fmt(sp)}`;
      distractors = [`₹${fmt(sp + 25)}`, `₹${fmt(Math.max(1, sp - 30))}`, `₹${fmt(sp + 50)}`];
      explanation = `SP = CP × (1 ${isProfit ? "+" : "−"} ${fmt(pct)}/100) = ${c.cp} × ${fmt(isProfit ? 1 + pct / 100 : 1 - pct / 100)} = ₹${fmt(sp)}.`;
    }

    const { options, correctOptionId } = buildFourOptions(correct, distractors, i + 1);
    return {
      seedKey: `arith-pl-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "profit-and-loss",
      questionText,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation,
      difficulty: difficultyByIndex(i),
      tags: ["profit-loss", "arithmetic", isProfit ? "profit" : "loss"],
    };
  });
}

function generateTimeWorkQuestions(): SeedQuestion[] {
  const pairs: Array<[number, number]> = [
    [6, 12],
    [10, 15],
    [12, 24],
    [8, 24],
    [15, 30],
    [20, 30],
    [12, 12],
    [9, 18],
    [14, 14],
    [16, 16],
    [10, 40],
    [12, 36],
  ];

  return pairs.map(([a, b], i) => {
    const combined = (a * b) / (a + b);
    const { options, correctOptionId } = buildFourOptions(
      `${fmt(combined)} days`,
      [`${fmt(combined + 1.5)} days`, `${fmt(Math.max(1, combined - 1))} days`, `${fmt((a + b) / 2)} days`],
      i + 2
    );
    return {
      seedKey: `arith-tw-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "time-and-work",
      questionText: `Worker A can complete a project in ${a} days, and Worker B can complete the same project in ${b} days. Working together at constant rates, how many days will they take?`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `Combined 1-day work = 1/${a} + 1/${b} = (${a + b})/(${a * b}). Total time = (${a} × ${b}) / (${a} + ${b}) = ${fmt(combined)} days.`,
      difficulty: difficultyByIndex(i),
      tags: ["time-and-work", "rates", "arithmetic"],
    };
  });
}

function generateTimeDistanceQuestions(): SeedQuestion[] {
  const cases = [
    { speed: 54, timeHrs: 2.5 },
    { speed: 72, timeHrs: 3 },
    { speed: 60, timeHrs: 4.5 },
    { speed: 45, timeHrs: 4 },
    { speed: 80, timeHrs: 2.25 },
    { speed: 36, timeHrs: 5 },
    { speed: 90, timeHrs: 1.5 },
    { speed: 64, timeHrs: 3.5 },
    { speed: 48, timeHrs: 2.5 },
    { speed: 50, timeHrs: 3.2 },
    { speed: 75, timeHrs: 2.4 },
    { speed: 108, timeHrs: 1.5 },
  ];

  return cases.map((c, i) => {
    if (i % 3 === 2) {
      const ms = (c.speed * 5) / 18;
      const { options, correctOptionId } = buildFourOptions(
        `${fmt(ms)} m/s`,
        [`${fmt(ms + 5)} m/s`, `${fmt(Math.max(1, ms - 4))} m/s`, `${fmt(ms + 8)} m/s`],
        i
      );
      return {
        seedKey: `arith-td-${i + 1}`,
        categorySlug: "arithmetic-aptitude",
        topicSlug: "time-and-distance",
        questionText: `Convert a speed of ${c.speed} km/h into metres per second (m/s).`,
        questionType: "single_choice",
        options,
        correctOptionId,
        explanation: `Multiply km/h by 5/18: ${c.speed} × (5/18) = ${fmt(ms)} m/s.`,
        difficulty: difficultyByIndex(i),
        tags: ["time-distance", "unit-conversion"],
      };
    }

    const distance = c.speed * c.timeHrs;
    const { options, correctOptionId } = buildFourOptions(
      `${fmt(distance)} km`,
      [`${fmt(distance + 15)} km`, `${fmt(Math.max(1, distance - 12))} km`, `${fmt(distance + 30)} km`],
      i
    );
    return {
      seedKey: `arith-td-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "time-and-distance",
      questionText: `A vehicle travels at a uniform speed of ${c.speed} km/h for ${c.timeHrs} hours. What total distance does it cover?`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `Distance = Speed × Time = ${c.speed} × ${c.timeHrs} = ${fmt(distance)} km.`,
      difficulty: difficultyByIndex(i),
      tags: ["time-distance", "speed", "arithmetic"],
    };
  });
}

function generateTrainQuestions(): SeedQuestion[] {
  const cases = [
    { trainLen: 150, platformLen: 150, speedKmh: 54 },
    { trainLen: 180, platformLen: 220, speedKmh: 72 },
    { trainLen: 200, platformLen: 300, speedKmh: 90 },
    { trainLen: 120, platformLen: 180, speedKmh: 36 },
    { trainLen: 240, platformLen: 160, speedKmh: 72 },
    { trainLen: 160, platformLen: 240, speedKmh: 54 },
    { trainLen: 250, platformLen: 250, speedKmh: 90 },
    { trainLen: 140, platformLen: 160, speedKmh: 36 },
    { trainLen: 300, platformLen: 200, speedKmh: 72 },
    { trainLen: 180, platformLen: 120, speedKmh: 54 },
    { trainLen: 210, platformLen: 290, speedKmh: 90 },
    { trainLen: 175, platformLen: 225, speedKmh: 72 },
  ];

  return cases.map((c, i) => {
    const speedMs = (c.speedKmh * 5) / 18;
    const totalLen = c.trainLen + c.platformLen;
    const timeSec = totalLen / speedMs;

    const { options, correctOptionId } = buildFourOptions(
      `${fmt(timeSec)} seconds`,
      [
        `${fmt(timeSec + 4)} seconds`,
        `${fmt(Math.max(1, timeSec - 5))} seconds`,
        `${fmt(timeSec + 10)} seconds`,
      ],
      i + 3
    );

    return {
      seedKey: `arith-train-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "problems-on-trains",
      questionText: `A ${c.trainLen}-metre train running at ${c.speedKmh} km/h crosses a ${c.platformLen}-metre platform completely. How many seconds does it take?`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `Speed = ${c.speedKmh} × (5/18) = ${fmt(speedMs)} m/s. Total distance = ${c.trainLen} + ${c.platformLen} = ${totalLen} m. Time = ${totalLen} / ${fmt(speedMs)} = ${fmt(timeSec)} seconds.`,
      difficulty: difficultyByIndex(i),
      tags: ["trains", "relative-speed", "arithmetic"],
    };
  });
}

function generateAverageQuestions(): SeedQuestion[] {
  const sets = [
    [12, 18, 24, 30, 36],
    [14, 22, 26, 34, 44],
    [10, 20, 30, 40, 50, 60],
    [15, 25, 35, 45],
    [40, 50, 60, 70, 80],
    [8, 16, 24, 32, 40],
    [21, 27, 33, 39, 45],
    [52, 58, 64, 70, 76],
    [11, 17, 23, 29, 35, 41],
    [100, 120, 140, 160],
    [19, 25, 31, 37, 43],
    [65, 75, 85, 95, 105],
  ];

  return sets.map((nums, i) => {
    const sum = nums.reduce((acc, n) => acc + n, 0);
    const avg = sum / nums.length;
    const { options, correctOptionId } = buildFourOptions(
      fmt(avg),
      [fmt(avg + 3), fmt(Math.max(1, avg - 2)), fmt(avg + 6)],
      i
    );

    return {
      seedKey: `arith-avg-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "average",
      questionText: `Find the arithmetic mean of the dataset: ${nums.join(", ")}.`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `Sum = ${sum}. Count = ${nums.length}. Average = ${sum} / ${nums.length} = ${fmt(avg)}.`,
      difficulty: difficultyByIndex(i),
      tags: ["average", "mean", "arithmetic"],
    };
  });
}

function generateRatioQuestions(): SeedQuestion[] {
  const cases = [
    { total: 1000, a: 2, b: 3, pick: "first" as const },
    { total: 1200, a: 3, b: 5, pick: "second" as const },
    { total: 1800, a: 4, b: 5, pick: "first" as const },
    { total: 2100, a: 2, b: 5, pick: "second" as const },
    { total: 1500, a: 1, b: 4, pick: "second" as const },
    { total: 2400, a: 5, b: 7, pick: "first" as const },
    { total: 960, a: 3, b: 5, pick: "first" as const },
    { total: 1400, a: 3, b: 4, pick: "second" as const },
    { total: 2700, a: 4, b: 5, pick: "second" as const },
    { total: 1600, a: 3, b: 5, pick: "first" as const },
    { total: 3300, a: 4, b: 7, pick: "first" as const },
    { total: 2000, a: 3, b: 7, pick: "second" as const },
  ];

  return cases.map((c, i) => {
    const part = c.pick === "first" ? c.a : c.b;
    const share = (part / (c.a + c.b)) * c.total;
    const { options, correctOptionId } = buildFourOptions(
      `₹${fmt(share)}`,
      [`₹${fmt(share + 100)}`, `₹${fmt(Math.max(10, share - 80))}`, `₹${fmt(c.total - share)}`],
      i + 1
    );

    return {
      seedKey: `arith-ratio-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "ratio-and-proportion",
      questionText: `A bonus pool of ₹${c.total} is divided between two teams in the ratio ${c.a}:${c.b}. What is the ${c.pick} team's share?`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `Total ratio parts = ${c.a} + ${c.b} = ${c.a + c.b}. The ${c.pick} share = (${part}/${c.a + c.b}) × ${c.total} = ₹${fmt(share)}.`,
      difficulty: difficultyByIndex(i),
      tags: ["ratio", "proportion", "arithmetic"],
    };
  });
}

function generateSimpleInterestQuestions(): SeedQuestion[] {
  const cases = [
    { p: 1000, r: 5, t: 2 },
    { p: 2500, r: 8, t: 3 },
    { p: 4000, r: 6, t: 2 },
    { p: 5000, r: 7, t: 4 },
    { p: 1500, r: 10, t: 3 },
    { p: 3200, r: 5, t: 4 },
    { p: 6000, r: 8, t: 2 },
    { p: 2000, r: 9, t: 3 },
    { p: 8000, r: 6, t: 3 },
    { p: 3500, r: 4, t: 5 },
    { p: 4500, r: 10, t: 2 },
    { p: 7500, r: 8, t: 4 },
  ];

  return cases.map((c, i) => {
    const si = (c.p * c.r * c.t) / 100;
    const askAmount = i % 2 === 1;
    const answer = askAmount ? c.p + si : si;

    const { options, correctOptionId } = buildFourOptions(
      `₹${fmt(answer)}`,
      [`₹${fmt(answer + 120)}`, `₹${fmt(Math.max(10, answer - 90))}`, `₹${fmt(answer + 240)}`],
      i + 2
    );

    return {
      seedKey: `arith-si-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "simple-interest",
      questionText: askAmount
        ? `Find the total maturity amount when ₹${c.p} is invested at ${c.r}% per annum simple interest for ${c.t} years.`
        : `Calculate the simple interest earned on ₹${c.p} at ${c.r}% per annum for ${c.t} years.`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `SI = (${c.p} × ${c.r} × ${c.t}) / 100 = ₹${fmt(si)}.${askAmount ? ` Maturity amount = ${c.p} + ${fmt(si)} = ₹${fmt(answer)}.` : ""}`,
      difficulty: difficultyByIndex(i),
      tags: ["simple-interest", "finance", "arithmetic"],
    };
  });
}

function generateCompoundInterestQuestions(): SeedQuestion[] {
  const cases = [
    { p: 1000, r: 10, t: 2 },
    { p: 2000, r: 10, t: 2 },
    { p: 5000, r: 10, t: 2 },
    { p: 4000, r: 5, t: 2 },
    { p: 1000, r: 10, t: 3 },
    { p: 8000, r: 5, t: 2 },
    { p: 2500, r: 20, t: 2 },
    { p: 10000, r: 10, t: 2 },
    { p: 2000, r: 5, t: 2 },
    { p: 1000, r: 20, t: 2 },
    { p: 5000, r: 20, t: 2 },
    { p: 4000, r: 10, t: 3 },
  ];

  return cases.map((c, i) => {
    const amount = c.p * Math.pow(1 + c.r / 100, c.t);
    const ci = amount - c.p;
    const { options, correctOptionId } = buildFourOptions(
      `₹${fmt(ci)}`,
      [
        `₹${fmt((c.p * c.r * c.t) / 100)}`,
        `₹${fmt(ci + 60)}`,
        `₹${fmt(Math.max(10, ci - 45))}`,
      ],
      i
    );

    return {
      seedKey: `arith-ci-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "compound-interest",
      questionText: `What is the compound interest on ₹${c.p} at ${c.r}% per annum compounded annually for ${c.t} years?`,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: `Amount = ${c.p} × (1 + ${c.r}/100)^${c.t} = ₹${fmt(amount)}. Compound Interest = ${fmt(amount)} − ${c.p} = ₹${fmt(ci)}.`,
      difficulty: difficultyByIndex(i),
      tags: ["compound-interest", "finance", "arithmetic"],
    };
  });
}

function generateProbabilityQuestions(): SeedQuestion[] {
  const bank: Array<{ q: string; correct: string; distractors: string[]; exp: string; diff: DifficultyLevel }> = [
    { q: "A fair six-sided die is rolled once. What is the probability of getting an even number?", correct: "1/2", distractors: ["1/3", "1/6", "2/3"], exp: "Even outcomes are {2, 4, 6} (3 out of 6). Probability = 3/6 = 1/2.", diff: "easy" },
    { q: "Two fair coins are tossed simultaneously. What is the probability of getting exactly two heads?", correct: "1/4", distractors: ["1/2", "3/4", "1/3"], exp: "Sample space = {HH, HT, TH, TT}. Only HH is favorable, so P = 1/4.", diff: "easy" },
    { q: "A card is drawn at random from a standard 52-card deck. What is the probability that it is a Spade?", correct: "1/4", distractors: ["1/13", "1/2", "3/13"], exp: "There are 13 Spades in 52 cards: 13/52 = 1/4.", diff: "easy" },
    { q: "A bag contains 4 red, 6 blue, and 2 green balls. What is the probability of picking a red ball?", correct: "1/3", distractors: ["1/4", "1/2", "1/6"], exp: "Total = 12 balls. Red = 4. Probability = 4/12 = 1/3.", diff: "easy" },
    { q: "A fair die is rolled once. What is the probability of rolling a number greater than 4?", correct: "1/3", distractors: ["1/2", "2/3", "1/6"], exp: "Favorable outcomes are {5, 6}, so 2/6 = 1/3.", diff: "easy" },
    { q: "Two fair dice are rolled together. What is the probability that the sum equals 7?", correct: "1/6", distractors: ["1/12", "5/36", "7/36"], exp: "Six pairs sum to 7 out of 36 outcomes: (1,6),(2,5),(3,4),(4,3),(5,2),(6,1) => 6/36 = 1/6.", diff: "medium" },
    { q: "A card is drawn from a 52-card deck. What is the probability of drawing a King?", correct: "1/13", distractors: ["1/26", "4/13", "1/4"], exp: "There are 4 Kings in 52 cards: 4/52 = 1/13.", diff: "easy" },
    { q: "Three fair coins are tossed. What is the probability of getting at least one head?", correct: "7/8", distractors: ["3/4", "1/2", "5/8"], exp: "Complement is all tails (1/8). So P(at least one head) = 1 − 1/8 = 7/8.", diff: "medium" },
    { q: "A box has 3 white and 5 black tokens. Two tokens are drawn without replacement. What is the probability both are white?", correct: "3/28", distractors: ["9/64", "3/14", "1/8"], exp: "P = (3/8) × (2/7) = 6/56 = 3/28.", diff: "hard" },
    { q: "If P(A) = 0.35, what is the probability of the complementary event P(not A)?", correct: "0.65", distractors: ["0.35", "0.75", "0.55"], exp: "P(not A) = 1 − P(A) = 1 − 0.35 = 0.65.", diff: "easy" },
    { q: "A letter is selected randomly from the word 'PROBABILITY'. What is the probability it is the letter B?", correct: "2/11", distractors: ["1/11", "3/11", "2/10"], exp: "'PROBABILITY' has 11 letters and contains B twice: 2/11.", diff: "medium" },
    { q: "Two independent events have probabilities 0.4 and 0.5. What is the probability both occur?", correct: "0.20", distractors: ["0.90", "0.45", "0.10"], exp: "For independent events, P(A and B) = P(A) × P(B) = 0.4 × 0.5 = 0.20.", diff: "medium" },
  ];

  return bank.map((item, i) => {
    const { options, correctOptionId } = buildFourOptions(item.correct, item.distractors, i + 1);
    return {
      seedKey: `arith-prob-${i + 1}`,
      categorySlug: "arithmetic-aptitude",
      topicSlug: "probability",
      questionText: item.q,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: item.exp,
      difficulty: item.diff,
      tags: ["probability", "combinatorics", "arithmetic"],
    };
  });
}

function generateDataInterpretationQuestions(): SeedQuestion[] {
  const result: SeedQuestion[] = [];

  // 1. Table Charts (10)
  const regionalTable = {
    caption: "Regional Unit Sales (in thousands)",
    headers: ["Region", "2023", "2024", "2025"],
    rows: [
      ["North", "40", "50", "60"],
      ["South", "30", "45", "55"],
      ["East", "20", "25", "40"],
      ["West", "50", "60", "75"],
    ],
  };
  const tcItems = [
    { q: "What was the total unit sales across all four regions in 2024 (in thousands)?", a: "180", d: ["170", "190", "200"], e: "2024 sum = 50 + 45 + 25 + 60 = 180 thousand." },
    { q: "Which region achieved the highest total sales across 2023–2025?", a: "West", d: ["North", "South", "East"], e: "West = 50+60+75 = 185, North = 150, South = 130, East = 85." },
    { q: "What is North region's percentage increase from 2023 to 2025?", a: "50%", d: ["40%", "33.3%", "60%"], e: "((60 - 40) / 40) × 100 = 50%." },
    { q: "What was the combined sales of East and South in 2025 (in thousands)?", a: "95", d: ["85", "105", "90"], e: "East (40) + South (55) = 95 thousand." },
    { q: "What was the average annual sales of West across the three years (in thousands)?", a: "61.67", d: ["60", "65", "58.33"], e: "(50 + 60 + 75) / 3 = 185 / 3 = 61.67 thousand." },
    { q: "By how many thousand units did total sales grow from 2023 to 2025?", a: "90", d: ["80", "95", "100"], e: "2023 total = 140; 2025 total = 230. Growth = 230 - 140 = 90 thousand." },
    { q: "What is the ratio of North sales to South sales in 2023?", a: "4:3", d: ["3:4", "5:4", "2:1"], e: "North (40) : South (30) = 4:3." },
    { q: "Which region doubled its sales between 2023 and 2025?", a: "East", d: ["North", "South", "West"], e: "East grew from 20 to 40, which is exactly 2× (100% increase)." },
    { q: "What percentage of 2023 total sales came from the East region?", a: "14.29%", d: ["18%", "12.5%", "20%"], e: "(20 / 140) × 100 ≈ 14.29%." },
    { q: "What is the difference between West and East sales in 2024 (in thousands)?", a: "35", d: ["30", "40", "25"], e: "60 − 25 = 35 thousand." },
  ];
  tcItems.forEach((item, i) => {
    const { options, correctOptionId } = buildFourOptions(item.a, item.d, i);
    result.push({
      seedKey: `di-tc-${i + 1}`,
      categorySlug: "data-interpretation",
      topicSlug: "table-charts",
      questionText: item.q,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: item.e,
      difficulty: difficultyByIndex(i),
      tags: ["data-interpretation", "table"],
      tableData: regionalTable,
    });
  });

  // 2. Quarterly Revenue Analysis (10)
  const qRevTable = {
    caption: "Quarterly Business Revenue (₹ Lakhs) — Fictional Sample",
    headers: ["Division", "Q1", "Q2", "Q3", "Q4"],
    rows: [
      ["Cloud", "120", "150", "180", "210"],
      ["Analytics", "80", "90", "100", "130"],
      ["Support", "60", "60", "75", "85"],
    ],
  };
  const qrItems = [
    { q: "What is the total revenue of the Cloud division for the full year (₹ Lakhs)?", a: "660", d: ["630", "690", "600"], e: "120 + 150 + 180 + 210 = 660." },
    { q: "What is the Q1 total across all three divisions?", a: "260", d: ["240", "280", "250"], e: "120 + 80 + 60 = 260." },
    { q: "What is Cloud's QoQ growth percentage from Q1 to Q2?", a: "25%", d: ["20%", "30%", "15%"], e: "((150 - 120) / 120) × 100 = 25%." },
    { q: "What is the annual average quarterly revenue of Analytics (₹ Lakhs)?", a: "100", d: ["95", "105", "110"], e: "(80 + 90 + 100 + 130) / 4 = 400 / 4 = 100." },
    { q: "Which quarter generated the highest combined revenue?", a: "Q4", d: ["Q1", "Q2", "Q3"], e: "Q4 = 210 + 130 + 85 = 425 lakhs." },
    { q: "What is the percentage increase in Support revenue from Q2 to Q3?", a: "25%", d: ["20%", "15%", "30%"], e: "((75 - 60) / 60) × 100 = 25%." },
    { q: "What is the difference between Cloud and Support revenue in Q4 (₹ Lakhs)?", a: "125", d: ["115", "135", "120"], e: "210 − 85 = 125 lakhs." },
    { q: "What is the total revenue in Q3 across all divisions?", a: "355", d: ["340", "365", "350"], e: "180 + 100 + 75 = 355." },
    { q: "What is Analytics' percentage growth from Q3 to Q4?", a: "30%", d: ["25%", "20%", "35%"], e: "((130 - 100) / 100) × 100 = 30%." },
    { q: "What is the ratio of Cloud to Analytics revenue in Q1?", a: "3:2", d: ["2:3", "4:3", "5:3"], e: "120 : 80 simplifies to 3:2." },
  ];
  qrItems.forEach((item, i) => {
    const { options, correctOptionId } = buildFourOptions(item.a, item.d, i + 1);
    result.push({
      seedKey: `di-qr-${i + 1}`,
      categorySlug: "data-interpretation",
      topicSlug: "quarterly-revenue-analysis",
      questionText: item.q,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: item.e,
      difficulty: difficultyByIndex(i),
      tags: ["data-interpretation", "revenue"],
      tableData: qRevTable,
    });
  });

  // 3. Production Output Tables (10)
  const prodTable = {
    caption: "Plant Monthly Output & Defective Units — Sample Data",
    headers: ["Plant", "Produced", "Defective"],
    rows: [
      ["Alpha", "2000", "40"],
      ["Beta", "1500", "45"],
      ["Gamma", "2500", "50"],
      ["Delta", "1000", "30"],
    ],
  };
  const prItems = [
    { q: "What is the defect rate of Plant Alpha?", a: "2%", d: ["3%", "1.5%", "2.5%"], e: "(40 / 2000) × 100 = 2%." },
    { q: "What is the defect rate of Plant Beta?", a: "3%", d: ["2%", "4%", "2.5%"], e: "(45 / 1500) × 100 = 3%." },
    { q: "What is the total number of non-defective units produced by Plant Gamma?", a: "2450", d: ["2400", "2460", "2475"], e: "2500 − 50 = 2450." },
    { q: "What is the total units produced across all four plants?", a: "7000", d: ["6500", "7500", "6800"], e: "2000 + 1500 + 2500 + 1000 = 7000." },
    { q: "What is the total defective count across all four plants?", a: "165", d: ["155", "175", "160"], e: "40 + 45 + 50 + 30 = 165." },
    { q: "Which plant has the lowest defect rate?", a: "Alpha & Gamma (tied at 2%)", d: ["Beta", "Delta", "Alpha alone"], e: "Alpha = 2%, Gamma = 2%, Beta = 3%, Delta = 3%." },
    { q: "What is the defect rate of Plant Delta?", a: "3%", d: ["2%", "3.5%", "4%"], e: "(30 / 1000) × 100 = 3%." },
    { q: "What share of total production comes from Gamma?", a: "35.71%", d: ["32%", "40%", "28.57%"], e: "(2500 / 7000) × 100 ≈ 35.71%." },
    { q: "What is the ratio of produced units at Alpha to Delta?", a: "2:1", d: ["3:1", "5:2", "3:2"], e: "2000 : 1000 = 2:1." },
    { q: "If Beta reduces defects by 20%, how many defective units remain?", a: "36", d: ["35", "40", "32"], e: "45 × 0.8 = 36 defective units." },
  ];
  prItems.forEach((item, i) => {
    const { options, correctOptionId } = buildFourOptions(item.a, item.d, i + 2);
    result.push({
      seedKey: `di-pr-${i + 1}`,
      categorySlug: "data-interpretation",
      topicSlug: "production-output-tables",
      questionText: item.q,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: item.e,
      difficulty: difficultyByIndex(i),
      tags: ["data-interpretation", "production"],
      tableData: prodTable,
    });
  });

  // 4. Survey Distribution (10)
  const surveyTable = {
    caption: "Developer Tooling Survey (n = 500 Respondents) — Fictional",
    headers: ["Cohort", "Prefer CLI", "Prefer GUI", "Both Equally"],
    rows: [
      ["Students", "60", "80", "60"],
      ["Mid-level", "90", "40", "70"],
      ["Senior", "50", "20", "30"],
    ],
  };
  const svItems = [
    { q: "How many respondents in total prefer CLI exclusively?", a: "200", d: ["180", "220", "190"], e: "60 + 90 + 50 = 200." },
    { q: "What percentage of Students prefer GUI?", a: "40%", d: ["30%", "35%", "45%"], e: "Students total = 200; GUI = 80 => 80/200 = 40%." },
    { q: "How many Senior respondents took part in the survey?", a: "100", d: ["90", "110", "120"], e: "50 + 20 + 30 = 100." },
    { q: "What percentage of all 500 respondents chose 'Both Equally'?", a: "32%", d: ["28%", "35%", "30%"], e: "60 + 70 + 30 = 160; 160/500 = 32%." },
    { q: "What is the ratio of Mid-level CLI users to GUI users?", a: "9:4", d: ["4:9", "3:2", "2:1"], e: "90 : 40 simplifies to 9:4." },
    { q: "Which cohort has the highest share preferring CLI?", a: "Senior (50%)", d: ["Mid-level (45%)", "Students (30%)", "All equal"], e: "Senior = 50/100 = 50%; Mid-level = 90/200 = 45%; Students = 60/200 = 30%." },
    { q: "What is the total count of respondents preferring GUI?", a: "140", d: ["130", "150", "160"], e: "80 + 40 + 20 = 140." },
    { q: "What percentage of total respondents are Students?", a: "40%", d: ["35%", "45%", "50%"], e: "200 / 500 = 40%." },
    { q: "How many more Mid-level respondents prefer CLI than GUI?", a: "50", d: ["40", "60", "45"], e: "90 − 40 = 50." },
    { q: "What fraction of Senior respondents chose 'GUI'?", a: "1/5", d: ["1/4", "1/10", "3/10"], e: "20 / 100 = 1/5." },
  ];
  svItems.forEach((item, i) => {
    const { options, correctOptionId } = buildFourOptions(item.a, item.d, i);
    result.push({
      seedKey: `di-sv-${i + 1}`,
      categorySlug: "data-interpretation",
      topicSlug: "survey-distribution",
      questionText: item.q,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: item.e,
      difficulty: difficultyByIndex(i),
      tags: ["data-interpretation", "survey"],
      tableData: surveyTable,
    });
  });

  // 5. Budget Allocation Tables (10)
  const budgetTable = {
    caption: "Department Budget vs Actual Spend (₹ Lakhs)",
    headers: ["Department", "Budget", "Actual"],
    rows: [
      ["Engineering", "400", "440"],
      ["Marketing", "250", "225"],
      ["Operations", "300", "315"],
      ["Training", "150", "120"],
    ],
  };
  const bgItems = [
    { q: "What is the total planned budget across all four departments (₹ Lakhs)?", a: "1100", d: ["1050", "1150", "1200"], e: "400 + 250 + 300 + 150 = 1100." },
    { q: "What is the total actual spend across all four departments (₹ Lakhs)?", a: "1100", d: ["1080", "1120", "1090"], e: "440 + 225 + 315 + 120 = 1100." },
    { q: "What is Engineering's budget variance percentage?", a: "+10%", d: ["+8%", "+12%", "-10%"], e: "((440 - 400) / 400) × 100 = +10%." },
    { q: "What is Marketing's budget variance percentage?", a: "-10%", d: ["-8%", "-12%", "+10%"], e: "((225 - 250) / 250) × 100 = -10%." },
    { q: "Which department had the largest percentage underspend?", a: "Training (-20%)", d: ["Marketing (-10%)", "Operations (+5%)", "Engineering (+10%)"], e: "Training: (120 - 150)/150 = -20%." },
    { q: "What is Operations' overspend in ₹ Lakhs?", a: "15", d: ["10", "20", "25"], e: "315 − 300 = 15 lakhs." },
    { q: "What percentage of the total actual spend went to Engineering?", a: "40%", d: ["36%", "44%", "38%"], e: "(440 / 1100) × 100 = 40%." },
    { q: "What is the net variance across the entire company?", a: "₹0 Lakhs (on budget)", d: ["+₹20 Lakhs", "-₹20 Lakhs", "+₹15 Lakhs"], e: "Actual total (1100) equals Budget total (1100)." },
    { q: "What is the ratio of Training actual spend to Engineering actual spend?", a: "3:11", d: ["3:10", "4:11", "1:4"], e: "120 : 440 divides by 40 => 3:11." },
    { q: "How much did Marketing and Training together save against budget (₹ Lakhs)?", a: "55", d: ["45", "50", "60"], e: "Marketing saved 25; Training saved 30. Total saved = 55 lakhs." },
  ];
  bgItems.forEach((item, i) => {
    const { options, correctOptionId } = buildFourOptions(item.a, item.d, i + 3);
    result.push({
      seedKey: `di-bg-${i + 1}`,
      categorySlug: "data-interpretation",
      topicSlug: "budget-allocation-tables",
      questionText: item.q,
      questionType: "single_choice",
      options,
      correctOptionId,
      explanation: item.e,
      difficulty: difficultyByIndex(i),
      tags: ["data-interpretation", "budget"],
      tableData: budgetTable,
    });
  });

  return result;
}

export function generateMathAndDIQuestions(): SeedQuestion[] {
  return [
    ...generatePercentageQuestions(),
    ...generateProfitLossQuestions(),
    ...generateTimeWorkQuestions(),
    ...generateTimeDistanceQuestions(),
    ...generateTrainQuestions(),
    ...generateAverageQuestions(),
    ...generateRatioQuestions(),
    ...generateSimpleInterestQuestions(),
    ...generateCompoundInterestQuestions(),
    ...generateProbabilityQuestions(),
    ...generateDataInterpretationQuestions(),
  ];
}
