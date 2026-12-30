export const RESEARCH_PAPER_CATEGORIES = [
  "Generative AI",
  "Agentic AI",
  "RAG & Knowledge",
  "Reasoning & Prompting",
  "Safety & Alignment",
  "Multimodal",
] as const;

export type ResearchPaperCategory = (typeof RESEARCH_PAPER_CATEGORIES)[number];

export type ResearchPaperItem = {
  id: string;
  title: string;
  authors: string;
  category: ResearchPaperCategory;
  year: number;
  venue: string;
  summary: string;
  tags: string[];
  arxivId?: string;
  sourceUrl?: string;
  pdfUrl?: string;
  downloadUrl: string;
  hasUploadedPdf: boolean;
  pdfFileName?: string;
  pdfSizeBytes?: number;
  origin: "curated" | "uploaded";
  createdAt: string;
};

function arxivPaper(input: {
  id: string;
  arxivId: string;
  title: string;
  authors: string;
  category: ResearchPaperCategory;
  year: number;
  venue: string;
  summary: string;
  tags: string[];
}): ResearchPaperItem {
  const pdfUrl = `https://arxiv.org/pdf/${input.arxivId}.pdf`;
  return {
    id: input.id,
    title: input.title,
    authors: input.authors,
    category: input.category,
    year: input.year,
    venue: input.venue,
    summary: input.summary,
    tags: input.tags,
    arxivId: input.arxivId,
    sourceUrl: `https://arxiv.org/abs/${input.arxivId}`,
    pdfUrl,
    downloadUrl: pdfUrl,
    hasUploadedPdf: false,
    origin: "curated",
    createdAt: `${input.year}-01-01T00:00:00.000Z`,
  };
}

/**
 * Curated foundational papers across Generative AI, Agentic AI, RAG, Reasoning,
 * and Safety. Every arXiv ID below maps directly to its published PDF on arxiv.org.
 */
export const CURATED_RESEARCH_PAPERS: ResearchPaperItem[] = [
  arxivPaper({
    id: "curated-graphrag",
    arxivId: "2404.16130",
    title: "From Local to Global: A Graph RAG Approach to Query-Focused Summarization",
    authors: "Darren Edge, Ha Trinh, Newman Cheng, Joshua Bradley, Alex Chao, Apurva Mody, Steven Truitt, Jonathan Larson",
    category: "RAG & Knowledge",
    year: 2024,
    venue: "Microsoft Research / arXiv",
    summary:
      "Introduces GraphRAG, combining LLM-generated knowledge graphs and community summaries to answer global sense-making questions over large private text corpora where naive vector RAG falls short.",
    tags: ["GraphRAG", "Knowledge Graphs", "Summarization"],
  }),
  arxivPaper({
    id: "curated-autogen",
    arxivId: "2308.08155",
    title: "AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation",
    authors: "Qingyun Wu, Gagan Bansal, Jieyu Zhang, Yiran Wu, Beibin Li, Erkang Zhu, Li Jiang, Xiaoyun Zhang, Shaokun Zhang, Jiale Liu, Ahmed Awadallah, Ryen White, Doug Burger, Chi Wang",
    category: "Agentic AI",
    year: 2023,
    venue: "COLM / arXiv",
    summary:
      "Presents a flexible framework for building LLM applications with multiple customizable, conversable agents that collaborate through natural language, tool use, and human-in-the-loop feedback.",
    tags: ["Multi-Agent", "Orchestration", "Frameworks"],
  }),
  arxivPaper({
    id: "curated-dpo",
    arxivId: "2305.18290",
    title: "Direct Preference Optimization: Your Language Model is Secretly a Reward Model",
    authors: "Rafael Rafailov, Archit Sharma, Eric Mitchell, Stefano Ermon, Christopher D. Manning, Chelsea Finn",
    category: "Generative AI",
    year: 2023,
    venue: "NeurIPS 2023",
    summary:
      "Shows how to align language models directly from human preference pairs using a simple classification objective — eliminating the need for a separate reward model and unstable RLHF/PPO training.",
    tags: ["Alignment", "RLHF", "Post-Training"],
  }),
  arxivPaper({
    id: "curated-tot",
    arxivId: "2305.10601",
    title: "Tree of Thoughts: Deliberate Problem Solving with Large Language Models",
    authors: "Shunyu Yao, Dian Yu, Jeffrey Zhao, Izhak Shafran, Thomas L. Griffiths, Yuan Cao, Karthik Narasimhan",
    category: "Reasoning & Prompting",
    year: 2023,
    venue: "NeurIPS 2023",
    summary:
      "Generalizes Chain-of-Thought by exploring multiple coherent reasoning paths as a search tree with self-evaluation, lookahead, and backtracking for hard planning and puzzle tasks.",
    tags: ["Search", "Planning", "Prompting"],
  }),
  arxivPaper({
    id: "curated-generative-agents",
    arxivId: "2304.03442",
    title: "Generative Agents: Interactive Simulacra of Human Behavior",
    authors: "Joon Sung Park, Joseph C. O'Brien, Carrie J. Cai, Meredith Ringel Morris, Percy Liang, Michael S. Bernstein",
    category: "Agentic AI",
    year: 2023,
    venue: "UIST 2023",
    summary:
      "Designs believable autonomous agents equipped with a memory stream, reflection synthesis, and hierarchical planning that interact organically inside an open-ended sandbox town.",
    tags: ["Memory", "Simulation", "Autonomy"],
  }),
  arxivPaper({
    id: "curated-reflexion",
    arxivId: "2303.11366",
    title: "Reflexion: Language Agents with Verbal Reinforcement Learning",
    authors: "Noah Shinn, Federico Cassano, Edward Berman, Ashwin Gopinath, Karthik Narasimhan, Shunyu Yao",
    category: "Agentic AI",
    year: 2023,
    venue: "NeurIPS 2023",
    summary:
      "Enables LLM agents to learn from mistakes via verbal self-reflection stored in episodic memory instead of gradient weight updates — dramatically improving coding and reasoning benchmarks.",
    tags: ["Self-Reflection", "Memory", "Agents"],
  }),
  arxivPaper({
    id: "curated-toolformer",
    arxivId: "2302.04761",
    title: "Toolformer: Language Models Can Teach Themselves to Use Tools",
    authors: "Timo Schick, Jane Dwivedi-Yu, Roberto Dessi, Roberta Raileanu, Maria Lomeli, Luke Zettlemoyer, Nicola Cancedda, Thomas Scialom",
    category: "Agentic AI",
    year: 2023,
    venue: "NeurIPS 2023",
    summary:
      "Trains language models in a self-supervised way to decide which external APIs (calculator, search, calendar, translation) to call, when to call them, and how to integrate the outputs.",
    tags: ["Tool Use", "APIs", "Function Calling"],
  }),
  arxivPaper({
    id: "curated-constitutional-ai",
    arxivId: "2212.08073",
    title: "Constitutional AI: Harmlessness from AI Feedback",
    authors: "Yuntao Bai, Saurav Kadavath, Sandipan Kundu, Amanda Askell, Jackson Kernion, Andy Jones, Anna Chen, Anna Goldie, et al.",
    category: "Safety & Alignment",
    year: 2022,
    venue: "Anthropic / arXiv",
    summary:
      "Introduces RLAIF (Reinforcement Learning from AI Feedback), guiding a model to critique and revise its own outputs using a written set of principles (a constitution) for safer behavior.",
    tags: ["RLAIF", "Safety", "Alignment"],
  }),
  arxivPaper({
    id: "curated-react",
    arxivId: "2210.03629",
    title: "ReAct: Synergizing Reasoning and Acting in Language Models",
    authors: "Shunyu Yao, Jeffrey Zhao, Dian Yu, Nan Du, Izhak Shafran, Karthik Narasimhan, Yuan Cao",
    category: "Agentic AI",
    year: 2022,
    venue: "ICLR 2023",
    summary:
      "The foundational pattern behind modern AI agents: interleaving Thought, Action, and Observation traces so LLMs can reason dynamically while querying tools and environments to reduce hallucinations.",
    tags: ["ReAct", "Reasoning", "Tool Use"],
  }),
  arxivPaper({
    id: "curated-cot",
    arxivId: "2201.11903",
    title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models",
    authors: "Jason Wei, Xuezhi Wang, Dale Schuurmans, Maarten Bosma, Brian Ichter, Fei Xia, Ed Chi, Quoc Le, Denny Zhou",
    category: "Reasoning & Prompting",
    year: 2022,
    venue: "NeurIPS 2022",
    summary:
      "Demonstrates that providing a few intermediate step-by-step reasoning exemplars unlocks strong arithmetic, commonsense, and symbolic reasoning in large language models.",
    tags: ["CoT", "Prompting", "Emergent Reasoning"],
  }),
  arxivPaper({
    id: "curated-rag",
    arxivId: "2005.11401",
    title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
    authors: "Patrick Lewis, Ethan Perez, Aleksandra Piktus, Fabio Petroni, Vladimir Karpukhin, Naman Goyal, Heinrich Kuttler, Mike Lewis, Wen-tau Yih, Tim Rocktaschel, Sebastian Riedel, Douwe Kiela",
    category: "RAG & Knowledge",
    year: 2020,
    venue: "NeurIPS 2020",
    summary:
      "Pairs a pre-trained parametric sequence-to-sequence generator with a dense non-parametric retrieval index over Wikipedia, grounding answers with verifiable external knowledge.",
    tags: ["RAG", "Retrieval", "Grounding"],
  }),
  arxivPaper({
    id: "curated-attention",
    arxivId: "1706.03762",
    title: "Attention Is All You Need",
    authors: "Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Lukasz Kaiser, Illia Polosukhin",
    category: "Generative AI",
    year: 2017,
    venue: "NeurIPS 2017",
    summary:
      "Introduces the Transformer architecture built purely on multi-head self-attention, replacing recurrent and convolutional layers and laying the foundation for modern LLMs and generative AI.",
    tags: ["Transformers", "Self-Attention", "Foundational"],
  }),
];

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildBibtex(paper: ResearchPaperItem): string {
  const firstAuthor = (paper.authors.split(",")[0] ?? "author")
    .trim()
    .split(/\s+/)
    .at(-1)
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, "") || "paper";
  const key = `${firstAuthor}${paper.year}${paper.title.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? ""}`;
  return [
    `@article{${key},`,
    `  title={${paper.title}},`,
    `  author={${paper.authors}},`,
    `  year={${paper.year}},`,
    paper.arxivId ? `  journal={arXiv preprint arXiv:${paper.arxivId}},` : `  journal={${paper.venue}},`,
    paper.sourceUrl || paper.pdfUrl ? `  url={${paper.sourceUrl ?? paper.pdfUrl}},` : "",
    `}`,
  ]
    .filter(Boolean)
    .join("\n");
}
