import { HealthCheckerPageClient } from '@/components/health-checker/health-checker-page-client';

export const metadata = {
  title: 'AI Health Checker - MediQuick',
  description: 'Check for potential medicine interactions and health warnings with our AI tool.',
};

export default function HealthCheckerPage() {
  return <HealthCheckerPageClient />;
}
