import type { SeedDiscussion } from "../types";

const SAMPLE_NAMES = [
  "Ananya K.",
  "Rohan S.",
  "Meera P.",
  "Karthik R.",
  "Priya N.",
  "Siddharth M.",
  "Divya T.",
  "Arjun V.",
  "Sneha B.",
  "Vikram D.",
];

export function generateSeedDiscussions(questionSeedKeys: string[]): SeedDiscussion[] {
  const discussions: SeedDiscussion[] = [];
  // Pick first 40 distinct questions across topics for realistic threads + 20 replies = 60 discussions
  const targetKeys = questionSeedKeys.slice(0, 40);

  targetKeys.forEach((qKey, idx) => {
    const rootKey = `disc-root-${idx + 1}`;
    const author = SAMPLE_NAMES[idx % SAMPLE_NAMES.length]!;
    const messages = [
      "Good refresher question. Writing down the ratio first makes the mental calculation much faster.",
      "Double-check the units before plugging numbers into the formula — that trap caught me initially.",
      "Breaking this into two smaller steps helped me solve it in under 30 seconds without a calculator.",
      "Classic placement exam pattern. Worth bookmarking for final revision.",
      "The explanation is very clear — checking the complement/shortcut saved a lot of time here.",
    ];

    discussions.push({
      seedKey: rootKey,
      questionSeedKey: qKey,
      displayName: author,
      message: messages[idx % messages.length]!,
    });

    if (idx % 2 === 0) {
      const replyAuthor = SAMPLE_NAMES[(idx + 3) % SAMPLE_NAMES.length]!;
      discussions.push({
        seedKey: `disc-reply-${idx + 1}`,
        questionSeedKey: qKey,
        displayName: replyAuthor,
        message: "Agreed! I verified it using the reverse check and got the exact same answer.",
        parentSeedKey: rootKey,
      });
    }
  });

  return discussions;
}
