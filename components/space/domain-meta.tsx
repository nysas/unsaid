import { Briefcase, Coffee, Cpu, GraduationCap, Heart, House, Sprout, Wallet, type LucideIcon } from "lucide-react";
import { Tag } from "@/components/chip";
import { domains, type Domain } from "@/lib/content";

export const domainIcons: Record<Domain, LucideIcon> = {
  relationships: Heart,
  family: House,
  education: GraduationCap,
  career: Briefcase,
  technology: Cpu,
  money: Wallet,
  lifestyle: Coffee,
  growth: Sprout,
};

export const domainBlurbs: Record<Domain, string> = {
  relationships: "Crushes, breakups, falling out, finding your people.",
  family: "Expectations, distance, conflict and care at home.",
  education: "Exams, courses, campus life and choosing a path.",
  career: "First jobs, burnout, switching tracks, office politics.",
  technology: "Screens, socials, online life and digital overwhelm.",
  money: "Budgets, debt, earning, and money talk with others.",
  lifestyle: "Health habits, sleep, moving cities, everyday living.",
  growth: "Confidence, purpose, habits and becoming yourself.",
};

export const domainList = Object.keys(domains) as Domain[];

export const isDomain = (value: unknown): value is Domain => typeof value === "string" && value in domains;

export function DomainTag({ domain, size = "sm" }: { domain: Domain; size?: "sm" | "md" }) {
  const Icon = domainIcons[domain];
  return (
    <Tag size={size} icon={<Icon aria-hidden />}>
      {domains[domain]}
    </Tag>
  );
}
