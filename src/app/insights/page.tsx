
import { InsightsPageClient } from "@/components/insights/insights-page-client";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Insights - MediQuick',
  description: 'View sales insights, best-selling products, and product affinity reports.',
};

export default function InsightsPage() {
  return <InsightsPageClient />;
}
