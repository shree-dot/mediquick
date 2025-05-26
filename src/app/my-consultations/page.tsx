
import { fetchUserConsultationsAction } from "@/lib/actions";
import { ConsultationList } from "@/components/consultations/consultation-list";
import type { Metadata } from 'next';
import { getServerSessionUser } from '@/lib/auth-utils.server'; // Helper to get user on server
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { LibraryBig } from "lucide-react";

export const metadata: Metadata = {
  title: 'My Consultations - MediQuick',
  description: 'View your scheduled and past medical consultations.',
};

// This page will be a Server Component to fetch initial data
export default async function MyConsultationsPage() {
  const user = await getServerSessionUser();

  if (!user) {
    // Or redirect to login if preferred, but auth context usually handles this for client components.
    // For server component, better to be explicit.
    redirect("/login?callbackUrl=/my-consultations");
  }

  const { consultations, error } = await fetchUserConsultationsAction(user.id);

  if (error) {
    return <p className="text-center text-destructive py-10">Error fetching consultations: {error}</p>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-3xl font-bold text-primary">My Consultations</h1>
        <Button asChild>
          <Link href="/doctors">Schedule New Consultation</Link>
        </Button>
      </div>
      
      {(!consultations || consultations.length === 0) ? (
        <div className="text-center py-12 bg-card shadow-md rounded-lg">
          <LibraryBig className="mx-auto h-24 w-24 text-muted-foreground mb-6" />
          <h2 className="text-2xl font-semibold mb-4">No Consultations Yet</h2>
          <p className="text-muted-foreground mb-6">You haven't scheduled any consultations. Find a doctor to get started.</p>
          <Button asChild variant="outline">
            <Link href="/doctors">Browse Doctors</Link>
          </Button>
        </div>
      ) : (
        <ConsultationList initialConsultations={consultations} />
      )}
    </div>
  );
}

export const revalidate = 0; // Ensure data is fresh on each request
