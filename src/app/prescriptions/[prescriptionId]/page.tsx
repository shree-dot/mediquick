
import { PrescriptionView } from "@/components/prescriptions/prescription-view";
import { fetchPrescriptionDetailsAction } from "@/lib/actions";
import { getServerSessionUser } from "@/lib/auth-utils.server";
import type { Metadata } from 'next';
import { redirect } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface ViewPrescriptionPageProps {
  params: { prescriptionId: string };
}

// export async function generateMetadata({ params }: ViewPrescriptionPageProps): Promise<Metadata> {
//   // Fetch prescription details to customize title
//   return {
//     title: `View Prescription ${params.prescriptionId} - MediQuick`,
//   };
// }

export default async function ViewPrescriptionPage({ params }: ViewPrescriptionPageProps) {
  const user = await getServerSessionUser();
  if (!user) {
    redirect(`/login?callbackUrl=/prescriptions/${params.prescriptionId}`);
  }

  const result = await fetchPrescriptionDetailsAction(params.prescriptionId);

  if (!result.success || !result.prescription) {
     return (
        <div className="container mx-auto py-8">
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
                Could not load prescription: {result.error || "Prescription not found."}
            </AlertDescription>
        </Alert>
        </div>
    );
  }

  // Optional: Add authorization check if the logged-in user is the patient or the doctor for this prescription
  if (result.prescription.userId !== user.id /* && result.prescription.doctorId !== user.doctorId (if doctors can login) */) {
     return (
        <div className="container mx-auto py-8">
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Unauthorized</AlertTitle>
            <AlertDescription>
                You are not authorized to view this prescription.
            </AlertDescription>
        </Alert>
        </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <PrescriptionView prescription={result.prescription} />
    </div>
  );
}

export const revalidate = 0;
