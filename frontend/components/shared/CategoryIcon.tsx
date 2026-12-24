import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  Calculator,
  Code2,
  Cpu,
  Globe,
  MessageSquareText,
  Shapes,
  Wrench,
} from "lucide-react";

const ICON_MAP = {
  Calculator,
  BarChart3,
  BookOpen,
  BrainCircuit,
  MessageSquareText,
  Shapes,
  Globe,
  Cpu,
  Code2,
  Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? BookOpen;
  return <Icon className={className} aria-hidden="true" />;
}
