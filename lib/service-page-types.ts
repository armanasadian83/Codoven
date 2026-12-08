import type { ServiceId } from "./discovery";

export type ServicePageContent = {
  heroTitle: string;
  intro: string;
  positioning: string;
  audience: string;
  outcome: string;
  workflow: { title: string; description: string }[];
  useCases: { title: string; description: string }[];
  capabilities: { title: string; description: string }[];
  integrations: string[];
  deliverables: string[];
  discovery: string[];
  faqs: { question: string; answer: string }[];
  related: ServiceId[];
};
