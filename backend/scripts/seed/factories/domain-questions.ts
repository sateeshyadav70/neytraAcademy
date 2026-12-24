import type { DifficultyLevel, QuestionType } from "@/lib/constants";
import type { QuestionCodeSnippet } from "@/modules/question/types";
import type { SeedQuestion } from "../types";
import { buildFourOptions } from "./math-generators";

interface RawItem {
  q: string;
  a: string;
  d: string[];
  e: string;
  diff?: DifficultyLevel;
  type?: QuestionType;
  code?: QuestionCodeSnippet;
  tags?: string[];
}

function materialize(
  prefix: string,
  categorySlug: string,
  topicSlug: string,
  items: RawItem[]
): SeedQuestion[] {
  return items.map((item, i) => {
    const diff: DifficultyLevel = item.diff ?? (i % 3 === 0 ? "easy" : i % 3 === 1 ? "medium" : "hard");
    if (item.type === "true_false") {
      return {
        seedKey: `${prefix}-${i + 1}`,
        categorySlug,
        topicSlug,
        questionText: item.q,
        questionType: "true_false",
        options: [
          { id: "true", text: "True" },
          { id: "false", text: "False" },
        ],
        correctOptionId: item.a.toLowerCase() === "true" ? "true" : "false",
        explanation: item.e,
        difficulty: diff,
        tags: item.tags ?? [topicSlug, categorySlug],
        ...(item.code ? { codeSnippet: item.code } : {}),
      };
    }

    const { options, correctOptionId } = buildFourOptions(item.a, item.d, i + prefix.length);
    return {
      seedKey: `${prefix}-${i + 1}`,
      categorySlug,
      topicSlug,
      questionText: item.q,
      questionType: item.type ?? "single_choice",
      options,
      correctOptionId,
      explanation: item.e,
      difficulty: diff,
      tags: item.tags ?? [topicSlug, categorySlug],
      ...(item.code ? { codeSnippet: item.code } : {}),
    };
  });
}

function buildNumberSeries(): SeedQuestion[] {
  const series = [
    { seq: [4, 9, 16, 25], next: 36, rule: "Consecutive perfect squares: 2², 3², 4², 5², 6² = 36." },
    { seq: [3, 6, 12, 24], next: 48, rule: "Each term doubles the previous term: 24 × 2 = 48." },
    { seq: [5, 11, 17, 23], next: 29, rule: "Arithmetic progression adding +6 each step: 23 + 6 = 29." },
    { seq: [2, 5, 10, 17], next: 26, rule: "Differences increase by +2 (+3, +5, +7, +9): 17 + 9 = 26." },
    { seq: [100, 91, 82, 73], next: 64, rule: "Subtract 9 each step: 73 − 9 = 64." },
    { seq: [1, 1, 2, 3, 5, 8], next: 13, rule: "Fibonacci recurrence: 5 + 8 = 13." },
    { seq: [2, 6, 18, 54], next: 162, rule: "Geometric progression multiplying by 3: 54 × 3 = 162." },
    { seq: [7, 14, 28, 56], next: 112, rule: "Each term is multiplied by 2: 56 × 2 = 112." },
    { seq: [1, 8, 27, 64], next: 125, rule: "Consecutive cubes: 1³, 2³, 3³, 4³, 5³ = 125." },
    { seq: [12, 15, 21, 30], next: 42, rule: "Differences are multiples of 3 (+3, +6, +9, +12): 30 + 12 = 42." },
  ];
  return materialize(
    "log-ns",
    "logical-reasoning",
    "number-series",
    series.map((s) => ({
      q: `Find the next number in the series: ${s.seq.join(", ")}, ?`,
      a: String(s.next),
      d: [String(s.next + 4), String(Math.max(1, s.next - 5)), String(s.next + 11)],
      e: s.rule,
    }))
  );
}

export function generateDomainQuestions(): SeedQuestion[] {
  const all: SeedQuestion[] = [];

  // VERBAL ABILITY (50)
  all.push(
    ...materialize("va-syn", "verbal-ability", "synonyms", [
      { q: "Choose the closest synonym for 'PRAGMATIC'.", a: "Practical", d: ["Idealistic", "Erratic", "Timid"], e: "'Pragmatic' means dealing with things sensibly and realistically." },
      { q: "Choose the closest synonym for 'LUCID'.", a: "Clear", d: ["Obscure", "Hostile", "Brief"], e: "'Lucid' describes expression that is easy to understand and clear." },
      { q: "Choose the closest synonym for 'MITIGATE'.", a: "Alleviate", d: ["Worsen", "Postpone", "Ignore"], e: "'Mitigate' means to make less severe or painful." },
      { q: "Choose the closest synonym for 'CONCISE'.", a: "Succinct", d: ["Verbose", "Vague", "Rigid"], e: "'Concise' means conveying much in few words." },
      { q: "Choose the closest synonym for 'RESILIENT'.", a: "Adaptable", d: ["Fragile", "Static", "Careless"], e: "'Resilient' implies recovering quickly from difficulty." },
      { q: "Choose the closest synonym for 'DILIGENT'.", a: "Industrious", d: ["Indolent", "Impulsive", "Skeptical"], e: "'Diligent' means showing steady, careful effort." },
      { q: "Choose the closest synonym for 'AMBIGUOUS'.", a: "Unclear", d: ["Definite", "Explicit", "Measured"], e: "'Ambiguous' means open to multiple interpretations." },
      { q: "Choose the closest synonym for 'ROBUST'.", a: "Sturdy", d: ["Weak", "Flimsy", "Temporary"], e: "'Robust' means strong and able to withstand adverse conditions." },
      { q: "Choose the closest synonym for 'CORROBORATE'.", a: "Confirm", d: ["Refute", "Delay", "Conceal"], e: "'Corroborate' means to support or verify a statement with evidence." },
      { q: "Choose the closest synonym for 'EPHEMERAL'.", a: "Short-lived", d: ["Permanent", "Ancient", "Frequent"], e: "'Ephemeral' means lasting for a very short time." },
    ])
  );

  all.push(
    ...materialize("va-ant", "verbal-ability", "antonyms", [
      { q: "Choose the best antonym for 'EXPAND'.", a: "Contract", d: ["Extend", "Magnify", "Amplify"], e: "'Contract' is the direct opposite of growing larger." },
      { q: "Choose the best antonym for 'SCARCE'.", a: "Abundant", d: ["Rare", "Limited", "Sparse"], e: "'Abundant' means existing in large quantities." },
      { q: "Choose the best antonym for 'TRANSPARENT'.", a: "Opaque", d: ["Clear", "Candid", "Open"], e: "'Opaque' prevents light or clarity from passing through." },
      { q: "Choose the best antonym for 'BENIGN'.", a: "Harmful", d: ["Gentle", "Mild", "Kind"], e: "'Benign' means harmless; its opposite is harmful." },
      { q: "Choose the best antonym for 'FRUGAL'.", a: "Extravagant", d: ["Thrifty", "Economical", "Prudent"], e: "'Extravagant' describes excessive spending." },
      { q: "Choose the best antonym for 'ACCELERATE'.", a: "Decelerate", d: ["Hasten", "Expedite", "Propel"], e: "'Decelerate' means to reduce speed." },
      { q: "Choose the best antonym for 'VOLUNTARY'.", a: "Mandatory", d: ["Optional", "Willing", "Elective"], e: "'Mandatory' means required rather than freely chosen." },
      { q: "Choose the best antonym for 'OPTIMISTIC'.", a: "Pessimistic", d: ["Hopeful", "Buoyant", "Positive"], e: "'Pessimistic' expects unfavorable outcomes." },
      { q: "Choose the best antonym for 'CONVERGE'.", a: "Diverge", d: ["Merge", "Unite", "Gather"], e: "'Diverge' means moving apart from a common point." },
      { q: "Choose the best antonym for 'METICULOUS'.", a: "Careless", d: ["Thorough", "Exact", "Precise"], e: "'Careless' contrasts with careful attention to detail." },
    ])
  );

  all.push(
    ...materialize("va-sc", "verbal-ability", "sentence-correction", [
      { q: "Select the grammatically correct sentence.", a: "Neither the manager nor the analysts were available.", d: ["Neither the manager nor the analysts was available.", "Neither the manager nor the analysts is available.", "Neither the manager or the analysts were available."], e: "With 'neither...nor', the verb agrees with the nearer subject ('analysts' -> plural 'were')." },
      { q: "Choose the correct verb form: 'The quality of the reports ___ improved significantly.'", a: "has", d: ["have", "were", "are"], e: "The singular subject is 'quality', not 'reports'." },
      { q: "Choose the best correction: 'She insisted to finish the audit before Friday.'", a: "She insisted on finishing the audit before Friday.", d: ["She insisted for finish the audit before Friday.", "She insisted in finishing the audit before Friday.", "She insisted finish the audit before Friday."], e: "'Insist' takes the preposition 'on' followed by a gerund." },
      { q: "Select the sentence with proper parallel structure.", a: "The role requires writing tests, reviewing code, and documenting APIs.", d: ["The role requires writing tests, to review code, and documenting APIs.", "The role requires to write tests, reviewing code, and API documentation.", "The role requires write tests, reviewing code, and to document APIs."], e: "All three items use matching gerund phrases." },
      { q: "Pick the correctly punctuated sentence.", a: "However, the migration succeeded without downtime.", d: ["However the migration succeeded, without downtime.", "However; the migration succeeded without downtime.", "However: the migration succeeded without downtime."], e: "An introductory conjunctive adverb is followed by a comma." },
      { q: "Choose the correct pronoun: 'Between you and ___, this estimate looks optimistic.'", a: "me", d: ["I", "myself", "mine"], e: "Prepositions take object pronouns ('me', not 'I')." },
      { q: "Fill the blank: 'Each of the candidates ___ submitted a portfolio.'", a: "has", d: ["have", "were", "are"], e: "'Each' is grammatically singular." },
      { q: "Identify the error-free sentence.", a: "If I had seen the alert earlier, I would have rolled back.", d: ["If I would have seen the alert earlier, I would have rolled back.", "If I saw the alert earlier, I would have rolled back.", "If I had seen the alert earlier, I will roll back."], e: "Third conditional uses 'if + past perfect, would have + past participle'." },
      { q: "Choose the right preposition: 'The service is compliant ___ the new policy.'", a: "with", d: ["to", "for", "at"], e: "The standard collocation is 'compliant with'." },
      { q: "Pick the correct usage: 'Fewer' vs 'Less'.", a: "Fewer errors occurred after we added strict typing.", d: ["Less errors occurred after we added strict typing.", "Fewer latency was observed after caching.", "Less bugs were reported this sprint."], e: "'Fewer' modifies countable plural nouns such as 'errors'." },
    ])
  );

  all.push(
    ...materialize("va-idm", "verbal-ability", "idioms-and-phrases", [
      { q: "What does the idiom 'break the ice' mean?", a: "Ease initial tension in a conversation", d: ["Cancel a meeting abruptly", "Cause a technical outage", "Delay a decision"], e: "To break the ice is to make people feel comfortable at the start." },
      { q: "What does 'hit the nail on the head' signify?", a: "Describe a situation accurately", d: ["Work carelessly", "Ignore feedback", "Overestimate costs"], e: "It means pinpointing the exact point or cause." },
      { q: "What does 'cut corners' mean?", a: "Do something cheaply or superficially to save effort", d: ["Take a shorter commute", "Automate a workflow", "Refactor safely"], e: "Cutting corners lowers quality to save time or cost." },
      { q: "What does 'on the same page' imply?", a: "In shared agreement or understanding", d: ["Reading the same book", "Competing for credit", "Working remotely"], e: "Teams on the same page share a common understanding." },
      { q: "What does 'burn the midnight oil' mean?", a: "Work or study late into the night", d: ["Waste energy", "Cancel a project", "Travel early"], e: "It refers to staying up late working diligently." },
      { q: "What does 'a blessing in disguise' describe?", a: "An apparent setback that turns out beneficial", d: ["An unexpected gift", "A clear triumph", "A secret plan"], e: "Something that initially seems bad later produces a good outcome." },
      { q: "What does 'back to the drawing board' mean?", a: "Restart planning after a failed attempt", d: ["Present a finished design", "Approve a budget", "Skip design review"], e: "It signals returning to redesign an approach." },
      { q: "What does 'once in a blue moon' mean?", a: "Very rarely", d: ["Every month", "Daily", "Predictably"], e: "Used for events that almost never happen." },
      { q: "What does 'call it a day' mean?", a: "Stop working for the rest of the day", d: ["Schedule a morning meeting", "Launch a product", "Decline an offer"], e: "Indicates wrapping up work for the day." },
      { q: "What does 'piece of cake' describe?", a: "A task that is very easy", d: ["A complex problem", "An expensive feature", "A risky deployment"], e: "Informal idiom meaning effortless or simple." },
    ])
  );

  all.push(
    ...materialize("va-ows", "verbal-ability", "one-word-substitution", [
      { q: "One word for 'a person who speaks several languages':", a: "Polyglot", d: ["Monologue", "Linguist", "Critic"], e: "'Polyglot' specifically denotes fluency in multiple languages." },
      { q: "One word for 'something that can be easily broken':", a: "Fragile", d: ["Durable", "Malleable", "Portable"], e: "'Fragile' means delicate and easily damaged." },
      { q: "One word for 'a remedy believed to cure all ailments':", a: "Panacea", d: ["Placebo", "Antidote", "Vaccine"], e: "'Panacea' denotes a universal cure or solution." },
      { q: "One word for 'existing everywhere at the same time':", a: "Ubiquitous", d: ["Rare", "Local", "Finite"], e: "'Ubiquitous' means omnipresent or found everywhere." },
      { q: "One word for 'writing that cannot be read':", a: "Illegible", d: ["Illiterate", "Implicit", "Invalid"], e: "'Illegible' refers to unreadable handwriting or print." },
      { q: "One word for 'a speech delivered without preparation':", a: "Extempore", d: ["Oration", "Monologue", "Epilogue"], e: "'Extempore' means spoken spontaneously without rehearsal." },
      { q: "One word for 'an exact copy of a document':", a: "Facsimile", d: ["Draft", "Parody", "Summary"], e: "'Facsimile' refers to an exact reproduction." },
      { q: "One word for 'one who loves books':", a: "Bibliophile", d: ["Biographer", "Archivist", "Editor"], e: "'Bibliophile' literally means book lover." },
      { q: "One word for 'incapable of being corrected':", a: "Incorrigible", d: ["Infallible", "Inevitably", "Invisible"], e: "'Incorrigible' means impossible to reform or correct." },
      { q: "One word for 'lasting forever or indefinitely':", a: "Perpetual", d: ["Seasonal", "Periodic", "Fleeting"], e: "'Perpetual' means continuing without interruption." },
    ])
  );

  // LOGICAL REASONING (50)
  all.push(...buildNumberSeries());

  all.push(
    ...materialize("log-syl", "logical-reasoning", "syllogism", [
      { q: "Statements: All servers are machines. All machines consume power. Conclusion I: All servers consume power.", a: "Valid (Follows)", d: ["Invalid", "Contradictory", "Cannot be determined"], e: "Transitivity holds: Servers ⊆ Machines ⊆ Power consumers." },
      { q: "Statements: Some routers are switches. All switches are devices. Conclusion: Some routers are devices.", a: "Valid (Follows)", d: ["Invalid", "Always false", "Requires extra premise"], e: "The routers that are switches must also be devices." },
      { q: "Statements: No tablet is a printer. All printers are hardware. Conclusion: No tablet is hardware.", a: "Invalid (Does not follow)", d: ["Valid", "Always true", "Tautology"], e: "Tablets can still be other kinds of hardware." },
      { q: "Statements: All engineers are learners. Some learners are mentors. Conclusion: Some engineers are mentors.", a: "Invalid (Does not follow)", d: ["Valid", "Certainly true", "Deductively necessary"], e: "The mentor learners might be completely outside the engineers set." },
      { q: "Statements: All files in Folder X are encrypted. Report.pdf is in Folder X. Conclusion: Report.pdf is encrypted.", a: "Valid (Follows)", d: ["Invalid", "Uncertain", "Partially true"], e: "Direct universal instantiation." },
      { q: "Statements: Some APIs are public. No public item is private. Conclusion: Some APIs are not private.", a: "Valid (Follows)", d: ["Invalid", "Undecidable", "False"], e: "Those APIs that are public cannot be private." },
      { q: "Statements: All caches improve speed. Redis is a cache. Conclusion: Redis improves speed.", a: "Valid (Follows)", d: ["Invalid", "Only sometimes", "Unrelated"], e: "Modus ponens / universal rule applies directly." },
      { q: "Statements: Some logs are warnings. Some warnings are critical. Conclusion: All logs are critical.", a: "Invalid (Does not follow)", d: ["Valid", "Necessarily true", "Equivalent"], e: "Two 'some' premises cannot yield a universal conclusion." },
      { q: "Statements: No bug is harmless. Some alerts are bugs. Conclusion: Some alerts are not harmless.", a: "Valid (Follows)", d: ["Invalid", "Contradiction", "Insufficient data"], e: "Alerts that are bugs inherit the property of not being harmless." },
      { q: "Statements: All A are B. All B are C. Conclusion: All C are A.", a: "Invalid (Converse error)", d: ["Valid", "Equivalent", "Always true"], e: "Subset chains do not reverse automatically." },
    ])
  );

  all.push(
    ...materialize("log-ls", "logical-reasoning", "letter-and-symbol-series", [
      { q: "Find the next term: A, C, E, G, ?", a: "I", d: ["H", "J", "K"], e: "Alphabet advances by +2 positions each step (1, 3, 5, 7, 9 -> I)." },
      { q: "Find the next term: Z, X, V, T, ?", a: "R", d: ["S", "Q", "P"], e: "Alphabet decreases by 2 positions each step." },
      { q: "Find the next term: AB, CD, EF, GH, ?", a: "IJ", d: ["HI", "JK", "IK"], e: "Consecutive non-overlapping letter pairs." },
      { q: "Find the next term: B2, D4, F6, H8, ?", a: "J10", d: ["I9", "K11", "J9"], e: "Letter advances +2, number advances +2." },
      { q: "Find the next term: A, D, G, J, ?", a: "M", d: ["L", "N", "K"], e: "Each letter jumps +3 positions (1, 4, 7, 10, 13 -> M)." },
      { q: "Find the next symbol pattern: @#, #@, @@#, #@@, ?", a: "@@@#", d: ["#@@@", "@#@#", "##@@"], e: "Count of leading '@' increases every alternate step." },
      { q: "Find the missing term: M, N, O, L, R, I, V, ?", a: "E", d: ["F", "G", "D"], e: "Alternating series: odd terms M(+2)O(+3)R(+4)V; even terms N(-2)L(-3)I(-4)E." },
      { q: "Find the next term: C, F, I, L, O, ?", a: "R", d: ["Q", "S", "P"], e: "Every step adds +3 in the alphabet." },
      { q: "Find the next term: 1A, 4B, 9C, 16D, ?", a: "25E", d: ["20E", "25F", "24E"], e: "Number is n², letter is the n-th letter." },
      { q: "Find the next term: P, R, T, V, X, ?", a: "Z", d: ["Y", "W", "A"], e: "Advances +2 each step ending at Z." },
    ])
  );

  all.push(
    ...materialize("log-sa", "logical-reasoning", "statement-and-assumption", [
      { q: "Statement: 'Please lock the lab door when leaving after 8 PM.' Key assumption?", a: "Security is a concern after 8 PM", d: ["Everyone works after 8 PM", "The door locks itself", "No one uses the lab before 8 PM"], e: "The request presupposes unlocked doors pose a risk after hours." },
      { q: "Statement: 'Use automated backups daily to avoid permanent data loss.' Key assumption?", a: "Data loss can occur without regular backups", d: ["Backups never fail", "Storage is free", "Manual backups are illegal"], e: "The advice relies on the risk of losing unbacked data." },
      { q: "Statement: 'City metro service will extend hours during the festival weekend.' Key assumption?", a: "Passenger demand is expected to rise during the weekend", d: ["No one uses buses", "Fares will drop to zero", "Maintenance is halted forever"], e: "Extended hours assume higher ridership." },
      { q: "Statement: 'Read the API documentation before filing a bug report.' Key assumption?", a: "Some reported issues may be usage misunderstandings", d: ["APIs have zero bugs", "Users refuse to read", "Bugs cannot be reproduced"], e: "Reading docs filters out expected behavior reported as bugs." },
      { q: "Statement: 'Drink enough water during summer workouts.' Key assumption?", a: "Exercise in heat increases dehydration risk", d: ["Water replaces sleep", "Winter requires zero water", "Sports drinks are harmful"], e: "Hydration advice assumes fluid loss during warm exercise." },
      { q: "Statement: 'Keep passwords at least 12 characters long.' Key assumption?", a: "Longer passwords are harder to guess or brute-force", d: ["Short passwords are always leaked today", "Users remember random 40-char strings", "Two-factor auth is useless"], e: "Length increases entropy against brute-force attacks." },
      { q: "Statement: 'Submit expense receipts by the 5th of next month for reimbursement.' Key assumption?", a: "Finance needs receipts before processing payouts", d: ["Employees never spend money", "Reimbursements are optional", "Banks close after the 5th"], e: "A deadline assumes receipts are required inputs for processing." },
      { q: "Statement: 'Add unit tests before refactoring legacy modules.' Key assumption?", a: "Tests help catch unintended behavior changes", d: ["Legacy code has no bugs", "Tests guarantee zero outages", "Refactoring takes no time"], e: "Regression safety motivates writing tests first." },
      { q: "Statement: 'Turn off monitors before leaving the office.' Key assumption?", a: "Turning off monitors saves electricity", d: ["Monitors break if left on for 1 hour", "Offices have no power bills", "Laptops have no screens"], e: "The directive assumes measurable energy savings." },
      { q: "Statement: 'Book train tickets early for holiday travel.' Key assumption?", a: "Seats tend to sell out as holiday dates approach", d: ["Trains never run late", "Tickets are free early", "Flights stop operating"], e: "Early booking assumes limited seat availability." },
    ])
  );

  all.push(
    ...materialize("log-ld", "logical-reasoning", "logical-deduction", [
      { q: "If A > B, B > C, and C > D, who is the smallest?", a: "D", d: ["A", "B", "C"], e: "Strict ordering is A > B > C > D, so D is smallest." },
      { q: "In a sprint of 5 tasks, T1 must precede T2, and T2 must precede T3. Which order is valid?", a: "T1, T2, T3", d: ["T2, T1, T3", "T3, T2, T1", "T1, T3, T2"], e: "Dependency edges T1 → T2 → T3 require T1 before T2 before T3." },
      { q: "True or False: If 'P implies Q' is true and Q is false, then P must be false.", a: "true", d: [], e: "This is the valid deductive rule Modus Tollens.", type: "true_false" },
      { q: "Five runners finish a race. Maya beat Dev, Dev beat Kabir, and Riya beat Maya. Who finished first?", a: "Riya", d: ["Maya", "Dev", "Kabir"], e: "Order: Riya > Maya > Dev > Kabir." },
      { q: "A server is restarted only if CPU stays above 90% for 5 mins. It was NOT restarted. What follows?", a: "CPU did not stay above 90% for 5 mins", d: ["CPU was 0%", "Memory leaked", "The server crashed"], e: "By contrapositive logic, if the necessary condition triggers restart and no restart happened, the condition was false (assuming 'if and only if' trigger)." },
      { q: "Which statement is logically equivalent to 'If it rains, the match is paused'?", a: "If the match is not paused, it is not raining", d: ["If it does not rain, the match is played", "If the match is paused, it rained", "Rain never pauses matches"], e: "Contrapositive (¬Q → ¬P) is always logically equivalent to (P → Q)." },
      { q: "Anu is taller than Bela. Bela is taller than Charu. Dev is taller than Anu. Who is second tallest?", a: "Anu", d: ["Dev", "Bela", "Charu"], e: "Order: Dev > Anu > Bela > Charu." },
      { q: "Every box labeled 'RED' contains at least one pen. Box 4 is labeled 'RED'. What is guaranteed?", a: "Box 4 contains at least one pen", d: ["Box 4 has only pens", "Box 4 has 5 pens", "Other boxes are empty"], e: "Direct application of the given rule." },
      { q: "If today is Wednesday, what day of the week will it be 17 days later?", a: "Saturday", d: ["Friday", "Sunday", "Thursday"], e: "17 mod 7 = 3. Wednesday + 3 days = Saturday." },
      { q: "True or False: In classical logic, a statement cannot be both true and false in the same context.", a: "true", d: [], e: "Law of Non-Contradiction.", type: "true_false" },
    ])
  );

  // VERBAL REASONING (50)
  all.push(
    ...materialize("vr-br", "verbal-reasoning", "blood-relations", [
      { q: "Asha is Ravi's mother. Ravi is Meera's brother. How is Asha related to Meera?", a: "Mother", d: ["Sister", "Aunt", "Grandmother"], e: "Since Ravi and Meera are siblings, Ravi's mother is also Meera's mother." },
      { q: "Kiran points to a man and says, 'He is the only son of my father.' Who is the man if Kiran is female?", a: "Her brother", d: ["Her father", "Her cousin", "Her uncle"], e: "Her father's only son is her brother." },
      { q: "Arjun is the brother of Priya. Priya is the mother of Rohan. How is Arjun related to Rohan?", a: "Maternal uncle", d: ["Grandfather", "Brother", "Father"], e: "Mother's brother is maternal uncle." },
      { q: "Sonia is the daughter of Vikram. Vikram is the son of Mohan. How is Mohan related to Sonia?", a: "Grandfather", d: ["Father", "Uncle", "Brother"], e: "Father's father is grandfather." },
      { q: "Neha is the wife of Amit. Amit is the brother of Karan. How is Karan related to Neha?", a: "Brother-in-law", d: ["Father-in-law", "Cousin", "Uncle"], e: "Husband's brother is brother-in-law." },
      { q: "Dev is the father of Tara. Tara is the sister of Kabir. How is Dev related to Kabir?", a: "Father", d: ["Uncle", "Grandfather", "Brother"], e: "Sister's father is Kabir's father." },
      { q: "A man says, 'My mother's brother is Rajesh.' How is Rajesh related to the man?", a: "Maternal uncle", d: ["Paternal uncle", "Brother", "Grandfather"], e: "Mother's brother is maternal uncle." },
      { q: "Leela is the granddaughter of Hari. Hari has only one child, Ramesh. How is Ramesh related to Leela?", a: "Father", d: ["Uncle", "Brother", "Grandfather"], e: "Since Ramesh is Hari's only child, Ramesh is Leela's father." },
      { q: "Ritu and Suman are sisters. Ritu's son is Aman. How is Suman related to Aman?", a: "Maternal aunt", d: ["Mother", "Grandmother", "Sister"], e: "Mother's sister is maternal aunt." },
      { q: "If X is the sister of Y, and Y is the father of Z, how is X related to Z?", a: "Paternal aunt", d: ["Maternal aunt", "Sister", "Grandmother"], e: "Father's sister is paternal aunt." },
    ])
  );

  all.push(
    ...materialize("vr-cd", "verbal-reasoning", "coding-and-decoding", [
      { q: "In a Caesar +1 cipher, 'CAT' is written as 'DBU'. How is 'DOG' coded?", a: "EPH", d: ["EPG", "FQI", "CNF"], e: "Shift each letter forward by +1: D→E, O→P, G→H." },
      { q: "If 'CODE' is coded as 'DPFE' (+1 shift), what is 'DATA'?", a: "EBUB", d: ["DBTB", "ECUC", "CZSZ"], e: "D→E, A→B, T→U, A→B." },
      { q: "If A=1, B=2, ..., Z=26, what is the sum of letters in 'ACE'?", a: "9", d: ["8", "10", "12"], e: "A(1) + C(3) + E(5) = 9." },
      { q: "If 'APPLE' is reversed to 'ELPPA', how is 'LOGIC' written?", a: "CIGOL", d: ["CGOLI", "COLIG", "OGICL"], e: "Direct reversal of 'LOGIC' gives 'CIGOL'." },
      { q: "In a +2 shift cipher, what does 'A' encode to?", a: "C", d: ["B", "D", "E"], e: "A(1) + 2 = C(3)." },
      { q: "If 'NODE' is coded as '14-15-4-5', how is 'API' coded?", a: "1-16-9", d: ["1-15-9", "2-16-9", "1-16-8"], e: "A=1, P=16, I=9." },
      { q: "In a -1 shift cipher, 'GJSF' decodes to:", a: "FIRE", d: ["HKSG", "FIRD", "GIRE"], e: "Shift backward by 1: G→F, J→I, S→R, F→E." },
      { q: "If 'BLUE' is coded as 'CMVF', what is the shift applied?", a: "+1 forward shift", d: ["+2 forward shift", "-1 backward shift", "Reversal"], e: "B→C, L→M, U→V, E→F is +1." },
      { q: "Using A=1..Z=26, what is the numerical sum of 'BED'?", a: "11", d: ["10", "12", "9"], e: "B(2) + E(5) + D(4) = 11." },
      { q: "If 'SKY' is written as 'UWA' (+2 shift wrapping past Z), what is 'ZEB'?", a: "BGD", d: ["BFC", "AGD", "CFD"], e: "Z→B, E→G, B→D with wrap-around." },
    ])
  );

  all.push(
    ...materialize("vr-ds", "verbal-reasoning", "direction-sense", [
      { q: "Walk 3 km North, then 4 km East. What is the shortest distance from the start?", a: "5 km", d: ["7 km", "6 km", "4 km"], e: "By Pythagoras: sqrt(3² + 4²) = sqrt(25) = 5 km." },
      { q: "Facing North, turn 90° clockwise, then 90° clockwise again. Which direction are you facing?", a: "South", d: ["East", "West", "North"], e: "North → East → South." },
      { q: "Walk 6 km East, then 8 km North. Find the shortest distance to origin.", a: "10 km", d: ["14 km", "12 km", "9 km"], e: "sqrt(6² + 8²) = sqrt(100) = 10 km." },
      { q: "Facing West, turn 90° counter-clockwise. Which direction do you face?", a: "South", d: ["North", "East", "West"], e: "Turning left from West points South." },
      { q: "A runner moves 5 km South, then 5 km North. How far is the runner from start?", a: "0 km", d: ["10 km", "5 km", "2.5 km"], e: "Opposite displacements cancel out." },
      { q: "Facing East, you turn 180°. Which direction are you facing?", a: "West", d: ["North", "South", "East"], e: "A 180° turn reverses heading from East to West." },
      { q: "Walk 9 km East, then 12 km South. Shortest distance back to start?", a: "15 km", d: ["21 km", "18 km", "13 km"], e: "sqrt(9² + 12²) = sqrt(225) = 15 km." },
      { q: "Facing South, turn right (90° clockwise). Which direction is ahead?", a: "West", d: ["East", "North", "South"], e: "Right turn from South faces West." },
      { q: "Walk 10 m North, 10 m East, 10 m South. Where are you relative to start?", a: "10 m East", d: ["10 m North", "10 m West", "At origin"], e: "North and South cancel; 10 m East remains." },
      { q: "If North-East becomes North after rotating counter-clockwise, by how many degrees did it rotate?", a: "45°", d: ["90°", "135°", "60°"], e: "NE to N is one 45° step counter-clockwise." },
    ])
  );

  all.push(
    ...materialize("vr-sea", "verbal-reasoning", "seating-arrangement", [
      { q: "Five people A, B, C, D, E sit in a row. C is in the middle. A is immediately left of C. Who is at position 2?", a: "A", d: ["B", "C", "D"], e: "Middle is position 3 (C), so immediately left is position 2 (A)." },
      { q: "Four friends sit around a circular table facing center. P sits opposite R. If P is North, where is R?", a: "South", d: ["East", "West", "North-East"], e: "Directly opposite North is South." },
      { q: "In a line of 6 students, Rohan is 3rd from the left. What is his position from the right?", a: "4th", d: ["3rd", "5th", "2nd"], e: "Position from right = Total − Left + 1 = 6 − 3 + 1 = 4th." },
      { q: "In a row of 10 chairs, Maya sits 2nd from the right. What is her position from the left?", a: "9th", d: ["8th", "10th", "7th"], e: "10 − 2 + 1 = 9th from the left." },
      { q: "Three friends A, B, and C sit in a straight row. If C is not at either end, who must sit in the middle?", a: "C", d: ["A", "B", "Cannot be determined"], e: "In a row of three, excluding both ends leaves only the middle seat for C." },
      { q: "Six people sit equally spaced around a round table facing center. Who is directly opposite seat 1?", a: "Seat 4", d: ["Seat 3", "Seat 5", "Seat 6"], e: "Opposite seat = 1 + 6/2 = 4." },
      { q: "Eight people sit in a circle. Seat 2 is directly opposite which seat?", a: "Seat 6", d: ["Seat 5", "Seat 7", "Seat 8"], e: "2 + 8/2 = 6." },
      { q: "If X sits immediately between Y and Z in a line, how many distinct orders of (Y, X, Z) satisfy this?", a: "2 (YXZ and ZXY)", d: ["1", "3", "6"], e: "X is fixed in the middle; Y and Z can swap sides." },
      { q: "Facing a row, Anita is 4th from the front and 6th from the back. How many people are in the row?", a: "9", d: ["10", "11", "8"], e: "Total = 4 + 6 − 1 = 9." },
      { q: "In a circular table facing center, moving clockwise from East leads to which direction?", a: "South", d: ["North", "West", "North-East"], e: "Clockwise order: N → E → S → W." },
    ])
  );

  all.push(
    ...materialize("vr-ce", "verbal-reasoning", "cause-and-effect", [
      { q: "Event A: Heavy monsoon rains flooded highways. Event B: Morning commute delays tripled. Relationship?", a: "A is the cause and B is the effect", d: ["B is the cause and A is the effect", "Both independent", "Unrelated"], e: "Flooded highways directly slow commuter traffic." },
      { q: "Event A: Database connection pool was exhausted. Event B: API returned HTTP 503 errors. Relationship?", a: "A is the cause and B is the effect", d: ["B caused A", "No relation", "Opposite effects"], e: "Without DB connections, handlers fail with 503." },
      { q: "Event A: Students revised formulas before the test. Event B: Average mock test score rose 15%. Relationship?", a: "A likely caused B", d: ["B caused A", "Coincidental impossibility", "Both negative"], e: "Preparation improves test outcomes." },
      { q: "Event A: An office replaced old bulbs with LEDs. Event B: Monthly electricity bill dropped. Relationship?", a: "A is the cause and B is the effect", d: ["B caused A", "No connection", "A increased cost"], e: "LED lighting consumes less power." },
      { q: "Event A: Company doubled server RAM. Event B: Employee café changed its menu. Relationship?", a: "Two independent events", d: ["A caused B", "B caused A", "Mutual cause"], e: "Server specs and café menu are unrelated." },
      { q: "Event A: City planted trees along avenues. Event B: Average sidewalk shade increased. Relationship?", a: "A is the cause and B is the effect", d: ["B caused A", "Independent", "Contradictory"], e: "Trees directly produce canopy shade." },
      { q: "Event A: Traffic signals stopped working at an intersection. Event B: Congestion built rapidly. Relationship?", a: "A is the cause and B is the effect", d: ["B caused A", "Unrelated", "Reverse causation"], e: "Signal outage disrupts flow and causes buildup." },
      { q: "Event A: Redis cache hit ratio fell to 0%. Event B: Primary DB CPU jumped sharply. Relationship?", a: "A is the cause and B is the effect", d: ["B caused A", "Independent", "No CPU impact"], e: "Every request misses cache and hits the database." },
      { q: "Event A: Wheat prices rose globally. Event B: Bread prices increased locally. Relationship?", a: "A is likely the cause of B", d: ["B caused global wheat shortage", "Completely unrelated", "Opposite"], e: "Input commodity costs feed into retail prices." },
      { q: "Event A: Strict rate limiting was enabled. Event B: Automated scraping bursts were blocked with 429. Relationship?", a: "A is the cause and B is the effect", d: ["B caused A", "No effect", "HTTP 200 blocks"], e: "Rate limiters intentionally return 429 above threshold." },
    ])
  );

  // NON-VERBAL REASONING (50)
  all.push(
    ...materialize("nvr-cd", "non-verbal-reasoning", "cube-and-dice", [
      { q: "A painted cube is cut into 27 identical smaller cubes (n=3). How many have 3 faces painted?", a: "8", d: ["6", "12", "1"], e: "Always the 8 corner cubes." },
      { q: "A painted cube is cut into 27 small cubes (n=3). How many have 0 faces painted?", a: "1", d: ["0", "6", "8"], e: "(n − 2)³ = (3 − 2)³ = 1 interior cube." },
      { q: "A painted cube is cut into 64 small cubes (n=4). How many have 2 faces painted?", a: "24", d: ["16", "12", "32"], e: "12 × (n − 2) = 12 × 2 = 24." },
      { q: "A painted cube is cut into 64 small cubes (n=4). How many have 1 face painted?", a: "24", d: ["16", "8", "36"], e: "6 × (n − 2)² = 6 × 4 = 24." },
      { q: "A painted cube is cut into 125 small cubes (n=5). How many have 0 faces painted?", a: "27", d: ["9", "18", "36"], e: "(5 − 2)³ = 3³ = 27." },
      { q: "On a standard die where opposite faces sum to 7, which number is opposite 2?", a: "5", d: ["4", "6", "3"], e: "7 − 2 = 5." },
      { q: "On a standard die (opposite sum = 7), which face is opposite 1?", a: "6", d: ["5", "4", "2"], e: "7 − 1 = 6." },
      { q: "How many edges does a cube have?", a: "12", d: ["8", "6", "16"], e: "A cube has 6 faces, 8 vertices, and 12 edges." },
      { q: "How many total small cubes result from cutting a cube with n=4 divisions per edge?", a: "64", d: ["16", "48", "32"], e: "n³ = 4³ = 64." },
      { q: "A painted cube with n=5 has how many small cubes with exactly 2 faces painted?", a: "36", d: ["24", "48", "30"], e: "12 × (5 − 2) = 36." },
    ])
  );

  all.push(
    ...materialize("nvr-mw", "non-verbal-reasoning", "mirror-and-water-images", [
      { q: "In a vertical mirror placed to the right, which axis flips?", a: "Left-Right (horizontal)", d: ["Top-Bottom (vertical)", "Both axes", "Neither"], e: "Vertical mirrors cause lateral inversion." },
      { q: "In a horizontal water surface below an object, which axis flips?", a: "Top-Bottom (vertical)", d: ["Left-Right (horizontal)", "Diagonal", "None"], e: "Water reflections invert vertically." },
      { q: "Which uppercase letter looks identical in a vertical mirror?", a: "A", d: ["F", "L", "R"], e: "'A' has vertical symmetry." },
      { q: "Which uppercase letter looks identical in a horizontal water reflection?", a: "E", d: ["A", "T", "V"], e: "'E' has horizontal line symmetry." },
      { q: "If an analog clock shows 3:00, what time does its vertical mirror image show?", a: "9:00", d: ["3:00", "6:00", "12:00"], e: "Mirror time = 12:00 − 3:00 = 9:00." },
      { q: "If a clock shows 4:20, what time does its vertical mirror image show?", a: "7:40", d: ["8:40", "7:20", "6:40"], e: "11:60 − 4:20 = 7:40." },
      { q: "Which digit appears the same in both a vertical mirror and water reflection?", a: "8", d: ["2", "4", "7"], e: "8 (and 0) is symmetric across both axes." },
      { q: "True or False: The word 'MOM' remains identical in a vertical mirror image.", a: "true", d: [], e: "Each letter M, O, M is vertically symmetric and palindromic.", type: "true_false" },
      { q: "What is the vertical mirror image of 'b' (lowercase)?", a: "d", d: ["p", "q", "b"], e: "Flipping 'b' horizontally produces 'd'." },
      { q: "What is the water reflection of 'p' (lowercase)?", a: "b", d: ["q", "d", "p"], e: "Flipping 'p' vertically yields 'b'." },
    ])
  );

  all.push(
    ...materialize("nvr-pr", "non-verbal-reasoning", "pattern-rotation", [
      { q: "An arrow points North. After rotating 90° clockwise three times, where does it point?", a: "West", d: ["East", "South", "North"], e: "270° clockwise from North points West." },
      { q: "A shape rotated 360° ends up in which orientation?", a: "Original orientation", d: ["Inverted 180°", "Rotated 90°", "Mirrored"], e: "A full 360° turn returns to the starting position." },
      { q: "What is the order of rotational symmetry of a square?", a: "4", d: ["2", "3", "8"], e: "Matches itself every 90° (360/90 = 4)." },
      { q: "What is the order of rotational symmetry of an equilateral triangle?", a: "3", d: ["2", "6", "4"], e: "Matches itself every 120°." },
      { q: "Rotating a figure 45° clockwise 4 times equals a single rotation of:", a: "180°", d: ["90°", "135°", "225°"], e: "4 × 45° = 180°." },
      { q: "If a clock hand moves from 12 to 2, how many degrees did it rotate?", a: "60°", d: ["30°", "45°", "90°"], e: "Each hour mark spans 360/12 = 30°; 2 marks = 60°." },
      { q: "Two consecutive 90° counter-clockwise rotations equal:", a: "180°", d: ["90°", "270°", "0°"], e: "90 + 90 = 180°." },
      { q: "What is the rotational symmetry angle of a regular hexagon?", a: "60°", d: ["45°", "90°", "120°"], e: "360° / 6 = 60°." },
      { q: "An arrow points South-East. Rotate 135° counter-clockwise. Final direction?", a: "North", d: ["East", "West", "South"], e: "SE(135°) − 135° = 0° (North)." },
      { q: "True or False: Rotating a 2D shape changes its area.", a: "false", d: [], e: "Rotation is a rigid transformation preserving area and angles.", type: "true_false" },
    ])
  );

  all.push(
    ...materialize("nvr-pf", "non-verbal-reasoning", "paper-folding-logic", [
      { q: "A sheet of paper is folded in half 3 times. How many layers thick is it?", a: "8", d: ["6", "4", "16"], e: "2³ = 8 layers." },
      { q: "A square sheet is folded once in half and 1 hole is punched through the middle away from the fold. How many holes when unfolded?", a: "2", d: ["1", "4", "3"], e: "Each layer gets 1 hole: 2¹ = 2." },
      { q: "A sheet is folded in half twice (quarters) and 1 hole is punched in the interior. How many holes appear when unfolded?", a: "4", d: ["2", "8", "3"], e: "2² = 4 symmetric holes." },
      { q: "How many folds are required to obtain 16 layers?", a: "4", d: ["3", "5", "8"], e: "Each complete halving fold doubles the layers: 2⁴ = 16 layers." },
      { q: "If you fold a square paper diagonally once, what shape is formed?", a: "Right isosceles triangle", d: ["Rectangle", "Rhombus", "Pentagon"], e: "Diagonal bisects a square into two congruent right isosceles triangles." },
      { q: "Folding a paper creates a crease acting as what geometric element when unfolded?", a: "Line of symmetry", d: ["Tangent", "Arc", "Vertex"], e: "A fold maps points by reflection across the crease." },
      { q: "A paper folded 5 times has how many layers?", a: "32", d: ["25", "16", "64"], e: "Each complete halving fold doubles the layers: 2⁵ = 32 layers." },
      { q: "A square folded into 4 quarters has 2 distinct interior holes punched. Total holes unfolded?", a: "8", d: ["4", "6", "16"], e: "2 holes × 4 layers = 8 holes." },
      { q: "If a single circular punch sits strictly on the crease of a single fold, how many holes appear unfolded?", a: "1", d: ["2", "4", "0"], e: "A punch centered on the crease forms one continuous hole." },
      { q: "True or False: Paper folding doubles layers with every complete halving fold.", a: "true", d: [], e: "Layers follow 2^k.", type: "true_false" },
    ])
  );

  all.push(
    ...materialize("nvr-cf", "non-verbal-reasoning", "counting-figures", [
      { q: "How many total squares exist in a 2×2 grid?", a: "5", d: ["4", "6", "8"], e: "1² + 2² = 1 + 4 = 5 squares." },
      { q: "How many total squares exist in a 3×3 grid?", a: "14", d: ["9", "12", "15"], e: "1² + 2² + 3² = 1 + 4 + 9 = 14." },
      { q: "How many total squares exist in a 4×4 grid?", a: "30", d: ["16", "24", "32"], e: "1 + 4 + 9 + 16 = 30." },
      { q: "How many total rectangles (including squares) exist in a 2×2 grid?", a: "9", d: ["6", "8", "12"], e: "(2×3/2)² = 3² = 9." },
      { q: "How many total rectangles (including squares) exist in a 3×3 grid?", a: "36", d: ["18", "27", "42"], e: "(3×4/2)² = 6² = 36." },
      { q: "How many diagonals does a convex hexagon (6 sides) have?", a: "9", d: ["6", "8", "12"], e: "n(n − 3)/2 = 6×3/2 = 9." },
      { q: "How many diagonals does a pentagon (5 sides) have?", a: "5", d: ["4", "6", "10"], e: "5×(5 − 3)/2 = 5." },
      { q: "How many triangles are formed by drawing both diagonals of a square (counting composite ones too)?", a: "8", d: ["4", "6", "10"], e: "4 small triangles + 4 large half-square triangles = 8." },
      { q: "How many total squares are on a standard 8×8 chessboard?", a: "204", d: ["64", "128", "216"], e: "n(n+1)(2n+1)/6 = 8×9×17/6 = 204." },
      { q: "How many sides does an octagon have?", a: "8", d: ["6", "7", "10"], e: "'Octa-' signifies eight." },
    ])
  );

  // GENERAL KNOWLEDGE (50)
  all.push(
    ...materialize("gk-sci", "general-knowledge", "basic-general-science", [
      { q: "What is the SI unit of electric current?", a: "Ampere", d: ["Volt", "Ohm", "Watt"], e: "Electric current is measured in amperes (A)." },
      { q: "What is the chemical symbol for Gold?", a: "Au", d: ["Ag", "Gd", "Go"], e: "Derived from Latin 'aurum'." },
      { q: "Approximately what is the speed of light in vacuum?", a: "3 × 10⁸ m/s", d: ["3 × 10⁶ m/s", "3 × 10⁵ m/s", "3 × 10¹⁰ m/s"], e: "Exact defined value is 299,792,458 m/s." },
      { q: "Which organelle is commonly called the powerhouse of the cell?", a: "Mitochondria", d: ["Ribosome", "Nucleus", "Golgi apparatus"], e: "Mitochondria generate most of the cell's ATP." },
      { q: "What is the SI unit of force?", a: "Newton", d: ["Joule", "Pascal", "Watt"], e: "1 N = 1 kg·m/s²." },
      { q: "Which gas makes up roughly 78% of Earth's atmosphere?", a: "Nitrogen", d: ["Oxygen", "Carbon Dioxide", "Argon"], e: "Dry air is ~78% nitrogen and ~21% oxygen." },
      { q: "What is the pH of pure neutral water at 25°C?", a: "7", d: ["0", "5", "14"], e: "Neutral aqueous solutions have pH 7." },
      { q: "Which planet is closest to the Sun?", a: "Mercury", d: ["Venus", "Mars", "Earth"], e: "Mercury orbits innermost in the solar system." },
      { q: "What is the SI unit of electrical resistance?", a: "Ohm", d: ["Ampere", "Farad", "Henry"], e: "Electrical resistance is measured in ohms (symbol Ω), equal to V/A." },
      { q: "Which blood cells primarily fight infection?", a: "White blood cells", d: ["Red blood cells", "Platelets", "Plasma"], e: "Leukocytes form the core of the immune response." },
    ])
  );

  all.push(
    ...materialize("gk-geo", "general-knowledge", "world-geography", [
      { q: "Which is the largest ocean on Earth by surface area?", a: "Pacific Ocean", d: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean"], e: "The Pacific covers roughly one-third of Earth's surface." },
      { q: "Which mountain range separates Europe and Asia traditionally?", a: "Ural Mountains", d: ["Alps", "Andes", "Rockies"], e: "The Ural range forms the conventional boundary." },
      { q: "What is the longest river in South America?", a: "Amazon", d: ["Paraná", "Orinoco", "Magdalena"], e: "The Amazon is also the largest river by discharge." },
      { q: "At 0° longitude lies which reference meridian?", a: "Prime Meridian", d: ["Equator", "Tropic of Cancer", "International Date Line"], e: "Runs through Greenwich, London." },
      { q: "Which continent contains the Sahara Desert?", a: "Africa", d: ["Asia", "Australia", "South America"], e: "The Sahara spans Northern Africa." },
      { q: "What is the capital city of Japan?", a: "Tokyo", d: ["Kyoto", "Osaka", "Nagoya"], e: "Tokyo has been Japan's capital since 1868." },
      { q: "Which strait connects the Mediterranean Sea to the Atlantic Ocean?", a: "Strait of Gibraltar", d: ["Bering Strait", "Strait of Hormuz", "Strait of Malacca"], e: "Lies between southern Spain and northern Morocco." },
      { q: "How many continents are conventionally recognized worldwide?", a: "7", d: ["5", "6", "8"], e: "Africa, Antarctica, Asia, Europe, North America, Australia/Oceania, South America." },
      { q: "What is the highest peak above sea level?", a: "Mount Everest", d: ["K2", "Kangchenjunga", "Kilimanjaro"], e: "Everest stands in the Himalayas." },
      { q: "Which latitude line divides the Earth into Northern and Southern Hemispheres?", a: "Equator", d: ["Prime Meridian", "Tropic of Capricorn", "Arctic Circle"], e: "0° latitude." },
    ])
  );

  all.push(
    ...materialize("gk-eco", "general-knowledge", "economics-fundamentals", [
      { q: "What does GDP stand for?", a: "Gross Domestic Product", d: ["Global Development Plan", "General Demand Price", "Gross Deficit Policy"], e: "Measures total market value of final goods and services produced within a country." },
      { q: "Inflation describes a sustained increase in what?", a: "General price level", d: ["Employment rate", "Productivity", "Exports"], e: "Reduces purchasing power of currency over time." },
      { q: "Which policy is controlled by a central bank using interest rates and money supply?", a: "Monetary policy", d: ["Fiscal policy", "Trade tariff", "Industrial policy"], e: "Government taxation/spending is fiscal policy." },
      { q: "According to the law of demand, if price rises (ceteris paribus), quantity demanded:", a: "Decreases", d: ["Increases", "Remains fixed", "Doubles"], e: "Inverse relationship between price and quantity demanded." },
      { q: "A market with a single dominant seller is called a:", a: "Monopoly", d: ["Oligopoly", "Perfect competition", "Cartel"], e: "Mono = one seller." },
      { q: "What does CPI measure?", a: "Consumer Price Index", d: ["Corporate Profit Income", "Capital Production Indicator", "Currency Parity Index"], e: "Tracks average change in retail basket prices." },
      { q: "When government expenditure exceeds revenue in a fiscal year, it creates a:", a: "Fiscal deficit", d: ["Trade surplus", "Budget surplus", "Deflation"], e: "Deficit = spending > revenue." },
      { q: "What is the cost of the next best alternative forgone when making a choice?", a: "Opportunity cost", d: ["Sunk cost", "Fixed cost", "Marginal revenue"], e: "Fundamental concept in economic decision making." },
      { q: "A period of two consecutive quarters of negative GDP growth is widely referred to as a:", a: "Recession", d: ["Boom", "Hyperinflation", "Stagflation"], e: "Common technical rule-of-thumb definition." },
      { q: "Liquidity refers to how quickly an asset can be converted into:", a: "Cash without major value loss", d: ["Real estate", "Debt", "Inventory"], e: "Cash itself is the most liquid asset." },
    ])
  );

  all.push(
    ...materialize("gk-tech", "general-knowledge", "technology-milestones", [
      { q: "Who is credited with inventing the World Wide Web in 1989?", a: "Tim Berners-Lee", d: ["Vint Cerf", "Dennis Ritchie", "Linus Torvalds"], e: "Proposed at CERN along with HTTP, HTML, and URLs." },
      { q: "Who created the Linux kernel in 1991?", a: "Linus Torvalds", d: ["Richard Stallman", "Ken Thompson", "Brian Kernighan"], e: "Announced as an open-source Unix-like kernel." },
      { q: "Who designed the C programming language at Bell Labs?", a: "Dennis Ritchie", d: ["Bjarne Stroustrup", "James Gosling", "Guido van Rossum"], e: "Developed alongside Unix in the early 1970s." },
      { q: "Which protocol secures HTTP traffic using encryption?", a: "TLS (HTTPS)", d: ["FTP", "Telnet", "SNMP"], e: "Transport Layer Security encrypts HTTP connections." },
      { q: "What does DNS translate domain names into?", a: "IP addresses", d: ["MAC addresses", "SQL queries", "HTML pages"], e: "Domain Name System maps hostnames to numeric IPs." },
      { q: "What does JSON stand for?", a: "JavaScript Object Notation", d: ["Java Serialized Object Network", "Joint System Output Node", "JavaScript Online Naming"], e: "Lightweight text-based data interchange format." },
      { q: "Which standard defines the UTF-8 character encoding?", a: "Unicode", d: ["ASCII-only", "EBCDIC", "MIME"], e: "UTF-8 encodes all Unicode code points backward-compatibly with ASCII." },
      { q: "Who created the Python programming language?", a: "Guido van Rossum", d: ["Brendan Eich", "Anders Hejlsberg", "Rob Pike"], e: "First released in 1991." },
      { q: "In what year was ECMAScript (JavaScript) initially created?", a: "1995", d: ["1989", "2001", "2008"], e: "Created by Brendan Eich in 1995." },
      { q: "What does HTTP status code 404 indicate?", a: "Not Found", d: ["Unauthorized", "Server Error", "Created"], e: "Standard client error code for missing resources." },
    ])
  );

  all.push(
    ...materialize("gk-org", "general-knowledge", "world-organizations", [
      { q: "Where is the headquarters of the United Nations located?", a: "New York City", d: ["Geneva", "Vienna", "Paris"], e: "UN HQ is in Manhattan, New York." },
      { q: "Where is the World Health Organization (WHO) headquartered?", a: "Geneva, Switzerland", d: ["London", "Brussels", "New York"], e: "WHO coordinates international public health from Geneva." },
      { q: "Which organization manages global trade rules and disputes?", a: "WTO", d: ["IMF", "WHO", "UNESCO"], e: "World Trade Organization." },
      { q: "Where is UNESCO headquartered?", a: "Paris, France", d: ["Rome", "Geneva", "Vienna"], e: "UN Educational, Scientific and Cultural Organization." },
      { q: "Which city hosts the headquarters of the International Monetary Fund (IMF)?", a: "Washington, D.C.", d: ["Geneva", "Frankfurt", "Tokyo"], e: "Co-located with the World Bank Group." },
      { q: "What does NATO stand for?", a: "North Atlantic Treaty Organization", d: ["National Aviation Trade Office", "Northern Alliance Tech Org", "Naval Atlantic Treaty Order"], e: "Intergovernmental defense alliance founded in 1949." },
      { q: "Where is the International Court of Justice located?", a: "The Hague, Netherlands", d: ["Geneva", "Vienna", "Strasbourg"], e: "Housed at the Peace Palace in The Hague." },
      { q: "Which organization oversees international civil aviation standards?", a: "ICAO", d: ["ILO", "FAO", "IMO"], e: "International Civil Aviation Organization, headquartered in Montreal." },
      { q: "What does FAO stand for?", a: "Food and Agriculture Organization", d: ["Financial Audit Office", "Federal Aviation Org", "Foreign Affairs Office"], e: "UN agency headquartered in Rome." },
      { q: "Which institution defines core open web standards like HTML and CSS guidelines?", a: "W3C", d: ["IEEE-802", "IANA", "ISO-9000"], e: "World Wide Web Consortium." },
    ])
  );

  // COMPUTER SCIENCE (50)
  all.push(
    ...materialize("cs-dbms", "computer-science", "dbms", [
      { q: "Which ACID property guarantees that a transaction executes completely or not at all?", a: "Atomicity", d: ["Consistency", "Isolation", "Durability"], e: "Atomicity prevents partial commits." },
      { q: "Which normal form eliminates partial dependency on a composite primary key?", a: "2NF", d: ["1NF", "3NF", "BCNF"], e: "Second Normal Form removes partial functional dependencies." },
      { q: "Which index structure is most widely used for range queries in relational databases and MongoDB?", a: "B-Tree / B+Tree", d: ["Hash table only", "Stack", "Bloom filter"], e: "Balanced trees keep keys sorted for O(log n) lookup and range scans." },
      { q: "True or False: Adding more indexes always speeds up write-heavy workloads.", a: "false", d: [], e: "Every insert/update/delete must also maintain affected indexes.", type: "true_false" },
      { q: "What anomaly occurs when a transaction reads uncommitted data from another transaction?", a: "Dirty read", d: ["Phantom read", "Deadlock", "Lost update"], e: "Prevented by READ COMMITTED or stricter isolation levels." },
      { q: "What does a foreign key enforce in relational databases?", a: "Referential integrity", d: ["Encryption", "Compression", "Sharding"], e: "Ensures child references point to valid parent rows." },
      { q: "Which isolation level prevents dirty reads, non-repeatable reads, and phantom reads?", a: "Serializable", d: ["Read Uncommitted", "Read Committed", "Repeatable Read"], e: "Strictest standard SQL isolation level." },
      { q: "In MongoDB, what does `.lean()` return on a Mongoose read query?", a: "Plain JavaScript objects instead of full Mongoose documents", d: ["Encrypted records", "Sorted cursors only", "Deleted documents"], e: "Skips document hydration overhead, improving read throughput." },
      { q: "What is the purpose of Write-Ahead Logging (WAL)?", a: "Ensure durability and crash recovery", d: ["Compress JSON responses", "Cache HTML", "Shard tables automatically"], e: "Changes are appended to a durable log before modifying data pages." },
      { q: "Which normal form removes transitive dependencies of non-prime attributes on the primary key?", a: "3NF", d: ["1NF", "2NF", "0NF"], e: "Every non-key attribute depends only on the key." },
    ])
  );

  all.push(
    ...materialize("cs-os", "computer-science", "operating-systems", [
      { q: "Which of the following is NOT one of Coffman's four necessary deadlock conditions?", a: "Preemption", d: ["Mutual Exclusion", "Hold and Wait", "Circular Wait"], e: "Deadlock requires *No* Preemption." },
      { q: "Which CPU scheduling algorithm minimizes average waiting time (theoretically)?", a: "Shortest Job First (SJF)", d: ["Round Robin", "FCFS", "Random"], e: "Requires knowing burst lengths ahead of time." },
      { q: "What does a TLB (Translation Lookaside Buffer) cache?", a: "Virtual-to-physical page translations", d: ["Disk sectors", "TCP sockets", "User passwords"], e: "Speeds up address translation." },
      { q: "What is thrashing in virtual memory systems?", a: "Excessive paging where the OS spends more time swapping than executing", d: ["CPU overclocking", "Network packet loss", "Disk formatting"], e: "Occurs when working sets exceed available RAM." },
      { q: "True or False: Threads within the same process share the same address space.", a: "true", d: [], e: "They share code, data, and heap, while keeping separate stacks and registers.", type: "true_false" },
      { q: "What synchronization primitive allows up to N concurrent accesses to a resource?", a: "Counting Semaphore", d: ["Binary lock", "Spin barrier", "Pipe"], e: "Maintains an integer permit count." },
      { q: "Which page replacement algorithm evicts the page unused for the longest duration?", a: "LRU (Least Recently Used)", d: ["FIFO", "LIFO", "MRU"], e: "Approximates optimal temporal locality." },
      { q: "What occurs when a program accesses a memory page currently not loaded in physical RAM?", a: "Page fault", d: ["Segfault always", "Bus error", "Stack overflow"], e: "The OS fetches the missing page from backing store." },
      { q: "Which scheduling algorithm assigns a fixed time quantum to each ready process?", a: "Round Robin", d: ["SJF", "FCFS", "Priority non-preemptive"], e: "Designed for fair time-sharing systems." },
      { q: "What is a zombie process in Unix-like systems?", a: "A terminated process whose exit status hasn't been reaped by its parent", d: ["An infinite loop", "A kernel daemon", "A swapped-out thread"], e: "Remains in the process table until `wait()` is called." },
    ])
  );

  all.push(
    ...materialize("cs-net", "computer-science", "computer-networks", [
      { q: "Which layer of the OSI model handles routing and IP addressing?", a: "Network layer (Layer 3)", d: ["Transport layer", "Data Link layer", "Session layer"], e: "Routers operate at Layer 3." },
      { q: "Which protocol is connection-oriented and guarantees ordered, reliable delivery?", a: "TCP", d: ["UDP", "ICMP", "ARP"], e: "Uses 3-way handshake, sequence numbers, and ACKs." },
      { q: "What HTTP method is designed to be safe and idempotent for reading resources?", a: "GET", d: ["POST", "PATCH", "CONNECT"], e: "GET requests should not modify server state." },
      { q: "Which HTTP status code indicates 'Too Many Requests' from rate limiting?", a: "429", d: ["401", "403", "502"], e: "Often accompanied by a Retry-After header." },
      { q: "True or False: UDP performs a three-way handshake before sending datagrams.", a: "false", d: [], e: "UDP is connectionless with minimal header overhead.", type: "true_false" },
      { q: "What default TCP port does HTTPS use?", a: "443", d: ["80", "22", "5432"], e: "HTTP uses 80; HTTPS uses 443." },
      { q: "Which protocol automatically assigns IP addresses to devices on a LAN?", a: "DHCP", d: ["DNS", "HTTP", "SSH"], e: "Dynamic Host Configuration Protocol." },
      { q: "What HTTP header helps browsers prevent MIME-type sniffing?", a: "X-Content-Type-Options: nosniff", d: ["X-Powered-By", "Cache-Control", "ETag"], e: "Instructs browsers to obey the declared Content-Type." },
      { q: "What does a 304 HTTP status code mean?", a: "Not Modified (use cached copy)", d: ["Moved Permanently", "Forbidden", "Gateway Timeout"], e: "Returned on conditional GET when ETag/Last-Modified matches." },
      { q: "Which OSI layer performs TLS encryption in the HTTPS stack conceptual view?", a: "Presentation / above Transport", d: ["Physical layer", "Data Link layer", "ARP layer"], e: "Conceptually provides secure encoding/encryption above TCP." },
    ])
  );

  all.push(
    ...materialize("cs-dsa", "computer-science", "data-structures-and-algorithms", [
      { q: "What is the worst-case time complexity of binary search on a sorted array of size n?", a: "O(log n)", d: ["O(n)", "O(1)", "O(n log n)"], e: "Search interval halves every step." },
      { q: "Which data structure operates on FIFO (First-In, First-Out) order?", a: "Queue", d: ["Stack", "Heap", "Binary Tree"], e: "Elements exit in arrival order." },
      { q: "Which sorting algorithm has guaranteed O(n log n) worst-case time complexity?", a: "Merge Sort", d: ["Quick Sort", "Bubble Sort", "Insertion Sort"], e: "Splits evenly and merges in linear time per level." },
      { q: "What is the average-case lookup time complexity of a well-sized hash map?", a: "O(1)", d: ["O(log n)", "O(n)", "O(n²)"], e: "Hashing maps keys directly to buckets." },
      { q: "Which traversal of a Binary Search Tree yields keys in sorted ascending order?", a: "In-order traversal", d: ["Pre-order", "Post-order", "Level-order"], e: "Visits Left → Root → Right." },
      { q: "Which data structure is typically used to implement Breadth-First Search (BFS)?", a: "Queue", d: ["Stack", "Disjoint Set", "Trie"], e: "Explores vertices level by level." },
      { q: "What is the worst-case time complexity of inserting into a sorted singly linked list?", a: "O(n)", d: ["O(1)", "O(log n)", "O(n log n)"], e: "May traverse the entire list to find position." },
      { q: "Which algorithm computes shortest paths in a graph with non-negative edge weights?", a: "Dijkstra's algorithm", d: ["Kruskal's", "DFS", "Counting Sort"], e: "Greedy relaxation using a priority queue." },
      { q: "True or False: A stack supports LIFO (Last-In, First-Out) semantics.", a: "true", d: [], e: "Push and pop happen at the top.", type: "true_false" },
      { q: "What space complexity does an iterative binary search use?", a: "O(1)", d: ["O(log n)", "O(n)", "O(n²)"], e: "Only a few pointer variables are maintained." },
    ])
  );

  all.push(
    ...materialize("cs-sd", "computer-science", "system-design-fundamentals", [
      { q: "In the Cache-Aside pattern, what happens on a cache miss?", a: "App reads from DB, populates cache, and returns data", d: ["App returns 404", "DB flushes cache", "App retries forever"], e: "Lazy population on demand." },
      { q: "Why should Redis `KEYS *` be avoided in production?", a: "It is O(N) blocking on Redis's single-threaded event loop", d: ["It deletes data", "It uses too little RAM", "It disables TLS"], e: "Use namespace versioning or SCAN instead." },
      { q: "What is the main advantage of namespace-versioned cache keys over wildcard deletion?", a: "O(1) atomic invalidation via INCR", d: ["Zero TTL usage", "Infinite memory", "Bypasses JSON"], e: "Old keys expire safely via TTL." },
      { q: "What is horizontal scaling (scaling out)?", a: "Adding more server instances behind a load balancer", d: ["Adding RAM to one host", "Deleting indexes", "Minifying CSS"], e: "Distributes load across multiple nodes." },
      { q: "What problem does a circuit breaker prevent?", a: "Cascading failures when downstream dependencies degrade", d: ["SQL syntax errors", "CSS flicker", "Browser cookies"], e: "Fails fast and allows recovery windows." },
      { q: "What does idempotency mean for a REST endpoint?", a: "Repeating the same request produces the same final state", d: ["Requests run in parallel", "Endpoint caches forever", "Zero validation"], e: "Critical for safe retries on test submission or payments." },
      { q: "True or False: Rate limiting protects APIs from abuse and accidental traffic spikes.", a: "true", d: [], e: "Caps requests per client/window and emits HTTP 429.", type: "true_false" },
      { q: "What is a key benefit of cursor/keyset pagination over huge offsets?", a: "Avoids scanning and discarding thousands of skipped rows", d: ["Works without indexes", "Disables sorting", "Returns random rows"], e: "Maintains consistent latency at deep pages." },
      { q: "Where should server-only secrets like database credentials be stored?", a: "Server environment variables / secret manager", d: ["NEXT_PUBLIC_ vars", "Git repository", "Browser localStorage"], e: "Never expose secrets to client bundles." },
      { q: "What is the purpose of a health check endpoint reporting degraded dependencies?", a: "Distinguish total outage from partial fallback mode", d: ["Expose stack traces", "Restart browsers", "Bypass auth"], e: "Allows monitors to alert when Redis is down while MongoDB still serves traffic." },
    ])
  );

  // PROGRAMMING (50)
  all.push(
    ...materialize("pg-js", "programming", "javascript", [
      {
        q: "What is the output of this JavaScript snippet?",
        type: "code_output",
        code: { language: "javascript", code: "console.log(typeof null, typeof []);" },
        a: "object object",
        d: ["null array", "null object", "undefined object"],
        e: "In JavaScript, `typeof null` is a historical quirk returning 'object', and arrays are also objects.",
      },
      {
        q: "What order are the logs printed?",
        type: "code_output",
        code: { language: "javascript", code: "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');" },
        a: "A D C B",
        d: ["A B C D", "A D B C", "A C D B"],
        e: "Synchronous logs run first (A, D), then microtasks (Promise -> C), then macrotasks (setTimeout -> B).",
      },
      {
        q: "What does this expression evaluate to?",
        type: "code_output",
        code: { language: "javascript", code: "const nums = [1, 2, 3];\nconst out = nums.map(n => n * 2).filter(n => n > 2);\nconsole.log(out.join(','));" },
        a: "4,6",
        d: ["2,4,6", "4", "2,6"],
        e: "map produces [2,4,6]; filter(>2) produces [4,6].",
      },
      {
        q: "What is logged by this closure?",
        type: "code_output",
        code: { language: "javascript", code: "function counter() {\n  let c = 0;\n  return () => ++c;\n}\nconst next = counter();\nconsole.log(next(), next());" },
        a: "1 2",
        d: ["0 1", "1 1", "2 2"],
        e: "The returned function closes over `c`, incrementing it on each call.",
      },
      {
        q: "What does `Array.isArray([])` return?",
        type: "true_false",
        a: "true",
        d: [],
        e: "`Array.isArray` reliably distinguishes arrays from plain objects.",
      },
      {
        q: "What is the result of `0 === false` and `0 == false`?",
        type: "code_output",
        code: { language: "javascript", code: "console.log(0 === false, 0 == false);" },
        a: "false true",
        d: ["true true", "false false", "true false"],
        e: "Strict equality checks type too (false); loose equality coerces false to 0 (true).",
      },
      {
        q: "What is printed for object destructuring default?",
        type: "code_output",
        code: { language: "javascript", code: "const { a = 10, b = 20 } = { a: undefined, b: null };\nconsole.log(a, b);" },
        a: "10 null",
        d: ["10 20", "undefined null", "undefined 20"],
        e: "Defaults trigger only for `undefined`, not `null`.",
      },
      {
        q: "What is the output using `Set`?",
        type: "code_output",
        code: { language: "javascript", code: "console.log(new Set([1, 2, 2, 3, 1]).size);" },
        a: "3",
        d: ["5", "4", "2"],
        e: "Set stores unique values: {1, 2, 3}.",
      },
      {
        q: "Which keyword declares a block-scoped variable that cannot be reassigned?", a: "const", d: ["var", "let", "static"], e: "`const` prevents rebinding (though referenced objects remain mutable unless frozen)." },
      {
        q: "What is printed by `[1, 2, 3].reduce((acc, x) => acc + x, 10)`?",
        type: "code_output",
        code: { language: "javascript", code: "console.log([1, 2, 3].reduce((acc, x) => acc + x, 10));" },
        a: "16",
        d: ["6", "10", "13"],
        e: "10 + 1 + 2 + 3 = 16.",
      },
    ])
  );

  all.push(
    ...materialize("pg-py", "programming", "python", [
      {
        q: "What does this Python slice output?",
        type: "code_output",
        code: { language: "python", code: "items = [10, 20, 30, 40, 50]\nprint(items[1:4])" },
        a: "[20, 30, 40]",
        d: ["[10, 20, 30]", "[20, 30, 40, 50]", "[20, 30]"],
        e: "Python slices are start-inclusive, end-exclusive.",
      },
      {
        q: "What is printed by this list comprehension?",
        type: "code_output",
        code: { language: "python", code: "print([x * x for x in range(4) if x % 2 == 1])" },
        a: "[1, 9]",
        d: ["[0, 1, 4, 9]", "[1, 3]", "[4, 16]"],
        e: "Odd numbers in 0..3 are 1 and 3; squares are 1 and 9.",
      },
      {
        q: "What is the output of string reversal?",
        type: "code_output",
        code: { language: "python", code: "print('prep'[::-1])" },
        a: "perp",
        d: ["prep", "pre", "erpp"],
        e: "Step -1 reverses the string.",
      },
      {
        q: "True or False: Python tuples are mutable sequences that allow in-place item reassignment.",
        type: "true_false",
        a: "false",
        d: [],
        e: "Tuples are immutable sequences; lists are mutable.",
      },
      {
        q: "What is the result of floor division `7 // 2` in Python 3?",
        type: "code_output",
        code: { language: "python", code: "print(7 // 2, 7 / 2)" },
        a: "3 3.5",
        d: ["3.5 3.5", "3 3", "4 3.5"],
        e: "`//` performs floor division; `/` performs true float division.",
      },
      {
        q: "What does `dict.get('k', 42)` return when `'k'` is absent?",
        type: "code_output",
        code: { language: "python", code: "d = {'a': 1}\nprint(d.get('k', 42))" },
        a: "42",
        d: ["None", "KeyError", "0"],
        e: "`get` returns the provided default when the key is missing.",
      },
      {
        q: "What is printed?",
        type: "code_output",
        code: { language: "python", code: "a = [1, 2]\nb = a\nb.append(3)\nprint(len(a))" },
        a: "3",
        d: ["2", "1", "Error"],
        e: "`b` references the exact same list object as `a`.",
      },
      {
        q: "What does `bool([])` evaluate to in Python?",
        type: "code_output",
        code: { language: "python", code: "print(bool([]), bool([0]))" },
        a: "False True",
        d: ["False False", "True True", "True False"],
        e: "An empty list is falsy; a non-empty list containing 0 is truthy.",
      },
      {
        q: "What keyword defines a generator function that lazily yields values?", a: "yield", d: ["return", "async", "emit"], e: "`yield` pauses execution and resumes on next iteration." },
      {
        q: "What is the output of `len(set('banana'))`?",
        type: "code_output",
        code: { language: "python", code: "print(len(set('banana')))" },
        a: "3",
        d: ["6", "4", "2"],
        e: "Unique letters are {'b', 'a', 'n'} -> length 3.",
      },
    ])
  );

  all.push(
    ...materialize("pg-java", "programming", "java", [
      {
        q: "What does `System.out.println(1 + 2 + \"3\")` print in Java?",
        type: "code_output",
        code: { language: "java", code: "System.out.println(1 + 2 + \"3\");" },
        a: "33",
        d: ["123", "6", "3 3"],
        e: "Left-to-right: integer addition 1+2=3 first, then string concatenation with '3' -> '33'.",
      },
      {
        q: "Which keyword prevents a Java class from being subclassed?", a: "final", d: ["static", "abstract", "private"], e: "A `final` class cannot be extended." },
      {
        q: "Which collection preserves insertion order and disallows duplicate elements?", a: "LinkedHashSet", d: ["HashSet", "TreeSet", "ArrayList"], e: "LinkedHashSet maintains a linked list alongside hash buckets." },
      {
        q: "True or False: `String` objects in Java are immutable.", a: "true", d: [], e: "Operations return new String instances rather than mutating characters in place.", type: "true_false" },
      {
        q: "Which block always executes whether an exception occurs or not (unless JVM exits)?", a: "finally", d: ["catch", "throw", "default"], e: "Used for guaranteed resource cleanup (or try-with-resources)." },
      {
        q: "Which operator checks object content equality for Java Strings properly?", a: ".equals()", d: ["==", "!=", "instanceof"], e: "`==` compares references; `.equals()` compares character contents." },
      {
        q: "What is the default value of an `int` instance field in a Java class?", a: "0", d: ["null", "-1", "undefined"], e: "Primitive numeric fields default to 0." },
      {
        q: "Which OOP principle allows a subclass to provide a specific implementation of a superclass method?", a: "Method overriding", d: ["Encapsulation", "Method overloading", "Composition"], e: "Resolved via dynamic dispatch at runtime." },
      {
        q: "What is the size of a Java `int` primitive?", a: "32 bits", d: ["16 bits", "64 bits", "8 bits"], e: "Java specifies fixed platform-independent primitive sizes." },
      {
        q: "Which interface defines a single abstract method and can be implemented with a lambda?", a: "Functional interface", d: ["Marker interface", "Serializable", "Cloneable"], e: "Annotated optionally with `@FunctionalInterface`." },
    ])
  );

  all.push(
    ...materialize("pg-c", "programming", "c-programming", [
      {
        q: "What does this C code print?",
        type: "code_output",
        code: { language: "c", code: "int x = 5;\nprintf(\"%d\", x++ + ++x);" },
        a: "Undefined behavior",
        d: ["12", "11", "10"],
        e: "Modifying `x` twice without a sequence point is undefined behavior in C.",
      },
      {
        q: "What is printed by array indexing via pointer?",
        type: "code_output",
        code: { language: "c", code: "int a[3] = {10, 20, 30};\nprintf(\"%d\", *(a + 2));" },
        a: "30",
        d: ["20", "10", "Garbage value"],
        e: "`*(a + 2)` is equivalent to `a[2]`, which is 30.",
      },
      {
        q: "Which standard function allocates zero-initialized heap memory in C?", a: "calloc", d: ["malloc", "realloc", "free"], e: "`calloc(n, size)` zeroes all allocated bytes." },
      {
        q: "What terminates a C-style character string?", a: "Null character '\\0'", d: ["Newline '\\n'", "EOF", "Space ' '"], e: "Functions like `strlen` stop at the first '\\0'." },
      {
        q: "What is the output of bitwise AND `6 & 3`?",
        type: "code_output",
        code: { language: "c", code: "printf(\"%d\", 6 & 3);" },
        a: "2",
        d: ["7", "1", "0"],
        e: "Binary 110 & 011 = 010 (decimal 2).",
      },
      {
        q: "What storage class keeps a local variable's value across function calls?", a: "static", d: ["auto", "register", "extern"], e: "Static locals have static storage duration." },
      {
        q: "What is the value of `sizeof(char)` guaranteed by the C standard?", a: "1 byte", d: ["2 bytes", "4 bytes", "Compiler dependent"], e: "By definition in C, `sizeof(char) == 1`." },
      {
        q: "Which function releases dynamically allocated memory back to the heap?", a: "free()", d: ["delete()", "clear()", "unset()"], e: "Pairs with malloc/calloc/realloc." },
      {
        q: "True or False: In C, `a[i]` is equivalent to `i[a]`.", a: "true", d: [], e: "Both lower to `*(a + i)`.", type: "true_false" },
      {
        q: "What does `5 / 2` evaluate to in C when both operands are `int`?", a: "2", d: ["2.5", "3", "2.0"], e: "Integer division truncates the fractional part." },
    ])
  );

  all.push(
    ...materialize("pg-sql", "programming", "sql-and-queries", [
      { q: "Which clause filters aggregated groups produced by `GROUP BY`?", a: "HAVING", d: ["WHERE", "ORDER BY", "DISTINCT"], e: "`WHERE` filters rows before grouping; `HAVING` filters groups afterward." },
      { q: "Which JOIN returns all rows from the left table and matched rows from the right (or NULL)?", a: "LEFT JOIN", d: ["INNER JOIN", "RIGHT JOIN", "CROSS JOIN"], e: "Preserves unmatched left-side rows." },
      { q: "How should you test whether column `deleted_at` is NULL in SQL?", a: "deleted_at IS NULL", d: ["deleted_at = NULL", "deleted_at == NULL", "deleted_at != ''"], e: "Comparisons with `=` against NULL yield UNKNOWN." },
      { q: "What is the difference between `UNION` and `UNION ALL`?", a: "UNION removes duplicates; UNION ALL keeps all rows", d: ["UNION ALL sorts faster and drops NULLs", "No difference", "UNION drops columns"], e: "UNION ALL avoids deduplication overhead." },
      { q: "Which aggregate function counts non-NULL values in a column `email`?", a: "COUNT(email)", d: ["COUNT(*)", "SUM(email)", "LEN(email)"], e: "`COUNT(col)` skips NULLs; `COUNT(*)` counts all rows." },
      { q: "Which SQL command removes all rows from a table rapidly without dropping its schema?", a: "TRUNCATE TABLE", d: ["DROP TABLE", "ALTER TABLE", "REVOKE"], e: "Structure and indexes remain intact." },
      { q: "Which constraint guarantees every non-NULL value in a column is distinct?", a: "UNIQUE", d: ["CHECK", "DEFAULT", "INDEX"], e: "Enforced via a unique index." },
      { q: "True or False: `ORDER BY col DESC` places larger numeric values first.", a: "true", d: [], e: "DESC means descending order.", type: "true_false" },
      { q: "What does `LIMIT 10 OFFSET 20` retrieve?", a: "Rows 21 through 30", d: ["Rows 1 through 20", "Rows 11 through 20", "Rows 20 through 29"], e: "Skips 20 rows, then returns the next 10." },
      { q: "Which keyword retrieves only distinct combinations of selected columns?", a: "DISTINCT", d: ["UNIQUE", "GROUP", "ONLY"], e: "`SELECT DISTINCT ...`" },
    ])
  );

  // ENGINEERING (50)
  all.push(
    ...materialize("eng-de", "engineering", "digital-electronics", [
      { q: "What is the binary equivalent of decimal 13?", a: "1101", d: ["1011", "1110", "1001"], e: "8 + 4 + 0 + 1 = 13 -> 1101." },
      { q: "Which logic gate outputs HIGH (1) only when both inputs differ?", a: "XOR", d: ["AND", "OR", "NAND"], e: "Exclusive OR: 0^1=1, 1^0=1." },
      { q: "Which gates are called universal gates?", a: "NAND and NOR", d: ["AND and OR", "XOR and XNOR", "NOT and AND"], e: "Any Boolean function can be built solely from NAND or NOR." },
      { q: "According to De Morgan's theorem, `!(A + B)` equals:", a: "!A · !B", d: ["!A + !B", "A · B", "!(A · B)"], e: "Complement of OR equals AND of complements." },
      { q: "How many distinct states can a 4-bit binary number represent?", a: "16", d: ["8", "32", "15"], e: "2⁴ = 16 states (0 to 15)." },
      { q: "What is the hexadecimal equivalent of binary `1111`?", a: "F", d: ["E", "10", "D"], e: "8+4+2+1 = 15 = F." },
      { q: "Which sequential element stores a single bit of state?", a: "Flip-flop", d: ["Multiplexer", "Decoder", "Adder"], e: "Edge-triggered bistable storage element." },
      { q: "What is 1010 + 0101 in binary?", a: "1111", d: ["1011", "1100", "10000"], e: "10 + 5 = 15 -> 1111." },
      { q: "What does a 4:1 multiplexer require for its select lines?", a: "2 select lines", d: ["1 select line", "4 select lines", "3 select lines"], e: "log2(4) = 2." },
      { q: "True or False: In Boolean algebra, A + 1 = 1.", a: "true", d: [], e: "Annulment / identity property of OR.", type: "true_false" },
    ])
  );

  all.push(
    ...materialize("eng-ec", "engineering", "electrical-circuits", [
      { q: "A 12 V battery connects across a 4 Ω resistor. What current flows (Ohm's law)?", a: "3 A", d: ["4 A", "2 A", "48 A"], e: "I = V / R = 12 / 4 = 3 A." },
      { q: "Two 10 Ω resistors are connected in parallel. What is the equivalent resistance?", a: "5 Ω", d: ["20 Ω", "10 Ω", "2.5 Ω"], e: "R_eq = (10 × 10)/(10 + 10) = 5 Ω." },
      { q: "Two 6 Ω resistors are connected in series. What is the equivalent resistance?", a: "12 Ω", d: ["3 Ω", "6 Ω", "36 Ω"], e: "Series resistances add directly: 6 + 6 = 12 Ω." },
      { q: "What power is dissipated by a 2 A current through a 5 Ω resistor?", a: "20 W", d: ["10 W", "25 W", "50 W"], e: "P = I²R = 4 × 5 = 20 W." },
      { q: "Kirchhoff's Current Law (KCL) is based on conservation of:", a: "Electric charge", d: ["Energy", "Momentum", "Mass"], e: "Sum of currents entering a node equals sum leaving." },
      { q: "Kirchhoff's Voltage Law (KVL) is based on conservation of:", a: "Energy", d: ["Charge", "Torque", "Frequency"], e: "Net voltage change around a closed loop is zero." },
      { q: "A 24 V source supplies 0.5 A. What is the power delivered?", a: "12 W", d: ["48 W", "6 W", "24 W"], e: "P = V × I = 24 × 0.5 = 12 W." },
      { q: "Three identical 9 Ω resistors are in parallel. Equivalent resistance?", a: "3 Ω", d: ["27 Ω", "4.5 Ω", "1 Ω"], e: "9 / 3 = 3 Ω." },
      { q: "What is the SI unit of capacitance?", a: "Farad", d: ["Henry", "Ohm", "Tesla"], e: "1 F = 1 C/V." },
      { q: "True or False: In a series circuit, the same current flows through every component.", a: "true", d: [], e: "There is only one path for charge flow.", type: "true_false" },
    ])
  );

  all.push(
    ...materialize("eng-mech", "engineering", "engineering-mechanics", [
      { q: "What is the kinetic energy of a 2 kg mass moving at 6 m/s?", a: "36 J", d: ["12 J", "18 J", "72 J"], e: "KE = 0.5 × 2 × 6² = 36 J." },
      { q: "What force accelerates a 5 kg object at 4 m/s²?", a: "20 N", d: ["9 N", "1.25 N", "40 N"], e: "F = m × a = 5 × 4 = 20 N." },
      { q: "What is the momentum of a 4 kg body moving at 3 m/s?", a: "12 kg·m/s", d: ["7 kg·m/s", "18 kg·m/s", "6 kg·m/s"], e: "p = m × v = 4 × 3 = 12 kg·m/s." },
      { q: "A force of 10 N acts perpendicular to a 0.5 m lever arm. What is the torque?", a: "5 N·m", d: ["20 N·m", "10 N·m", "2.5 N·m"], e: "τ = r × F = 0.5 × 10 = 5 N·m." },
      { q: "What is the work done moving a block 8 m under a parallel force of 15 N?", a: "120 J", d: ["23 J", "60 J", "240 J"], e: "W = F × d = 15 × 8 = 120 J." },
      { q: "What is the SI unit of pressure (stress)?", a: "Pascal (N/m²)", d: ["Newton", "Joule", "Watt"], e: "Force divided by area." },
      { q: "A body in static equilibrium has net force equal to:", a: "Zero", d: ["Mass × g", "Positive constant", "Velocity"], e: "Both net force and net torque are zero." },
      { q: "Which law states that every action has an equal and opposite reaction?", a: "Newton's Third Law", d: ["First Law", "Second Law", "Hooke's Law"], e: "Applies to force pairs on interacting bodies." },
      { q: "What is the potential energy of a 3 kg object at 10 m height (g = 10 m/s²)?", a: "300 J", d: ["30 J", "150 J", "600 J"], e: "PE = mgh = 3 × 10 × 10 = 300 J." },
      { q: "True or False: Power equals work done per unit time.", a: "true", d: [], e: "1 Watt = 1 Joule / second.", type: "true_false" },
    ])
  );

  all.push(
    ...materialize("eng-th", "engineering", "thermodynamics", [
      { q: "What is the Carnot efficiency between T_hot = 600 K and T_cold = 300 K?", a: "50%", d: ["25%", "75%", "40%"], e: "η = 1 − (300/600) = 0.5 = 50%." },
      { q: "Which thermodynamic law establishes conservation of energy?", a: "First Law", d: ["Zeroth Law", "Second Law", "Third Law"], e: "ΔU = Q − W." },
      { q: "Which thermodynamic law defines thermal equilibrium and temperature?", a: "Zeroth Law", d: ["First Law", "Second Law", "Third Law"], e: "Transitivity of thermal equilibrium." },
      { q: "What is a process occurring at constant temperature called?", a: "Isothermal", d: ["Adiabatic", "Isobaric", "Isochoric"], e: "Iso-thermal = same temperature." },
      { q: "What is a process with zero heat transfer across the boundary?", a: "Adiabatic", d: ["Isothermal", "Isobaric", "Isochoric"], e: "An adiabatic process exchanges no heat (Q = 0) with its surroundings." },
      { q: "What is a process occurring at constant pressure called?", a: "Isobaric", d: ["Isochoric", "Adiabatic", "Isothermal"], e: "Baric relates to pressure." },
      { q: "What is the Carnot efficiency between 500 K and 400 K?", a: "20%", d: ["80%", "25%", "10%"], e: "η = 1 − (400/500) = 0.2 = 20%." },
      { q: "According to the Second Law, total entropy of an isolated system:", a: "Never decreases", d: ["Always equals zero", "Decreases over time", "Is constant for real processes"], e: "ΔS_universe ≥ 0." },
      { q: "What does an isochoric process keep constant?", a: "Volume", d: ["Temperature", "Pressure", "Entropy"], e: "Therefore boundary work PdV = 0." },
      { q: "True or False: No real heat engine operating between two temperatures can exceed Carnot efficiency.", a: "true", d: [], e: "Carnot theorem sets the upper thermodynamic bound.", type: "true_false" },
    ])
  );

  all.push(
    ...materialize("eng-cs", "engineering", "control-systems", [
      { q: "For a unity negative feedback system with G(s) = 4, what is the closed-loop gain?", a: "0.8", d: ["4", "0.25", "1.25"], e: "T = G / (1 + G) = 4 / 5 = 0.8." },
      { q: "For a second-order system, what damping ratio ζ = 1 represents?", a: "Critically damped", d: ["Underdamped", "Overdamped", "Undamped"], e: "Fastest response without oscillation." },
      { q: "When is a continuous-time LTI system BIBO stable in the s-plane?", a: "All closed-loop poles lie strictly in the left half-plane", d: ["Poles lie in the right half-plane", "Poles lie on the origin", "No zeros exist"], e: "Real parts of all poles must be negative." },
      { q: "What does negative feedback typically improve in a control loop?", a: "Stability and disturbance rejection", d: ["Instability", "Noise amplification", "Open-loop sensitivity"], e: "Reduces sensitivity to parameter drift." },
      { q: "In a PID controller, which term reacts to accumulated past error?", a: "Integral (I)", d: ["Proportional (P)", "Derivative (D)", "Feedforward"], e: "Eliminates steady-state error for step inputs." },
      { q: "In a PID controller, which term anticipates future error using rate of change?", a: "Derivative (D)", d: ["Integral (I)", "Proportional (P)", "Bias"], e: "Adds damping to reduce overshoot." },
      { q: "What is ζ = 0 in a second-order system?", a: "Undamped (sustained oscillation)", d: ["Critically damped", "Overdamped", "Zero gain"], e: "Poles lie on the imaginary axis." },
      { q: "Which graphical plot shows magnitude (dB) and phase vs frequency?", a: "Bode plot", d: ["Root locus", "Time step plot", "Histogram"], e: "Directly displays gain and phase margins." },
      { q: "For unity feedback G(s) = 9, what is the closed-loop gain?", a: "0.9", d: ["0.1", "9", "1.1"], e: "9 / (1 + 9) = 0.9." },
      { q: "True or False: Increasing phase margin generally improves relative stability.", a: "true", d: [], e: "Larger phase margin provides greater buffer against oscillation.", type: "true_false" },
    ])
  );

  return all;
}
