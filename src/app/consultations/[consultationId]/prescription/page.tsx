
import { PrescriptionForm } from "@/components/prescriptions/prescription-form";
import { fetchConsultationDetailsAction, getAllMedicinesAction } from "@/lib/actions";
import { getServerSessionUser } from "@/lib/auth-utils.server"; // Assuming you might want to verify doctor role later
import { redirect } from "next/navigation";
import type { Metadata } from 'next';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface CreatePrescriptionPageProps {
  params: { consultationId: string };
}

// export async function generateMetadata({ params }: CreatePrescriptionPageProps): Promise<Metadata> {
//   // In a real app, you might fetch consultation details to customize title
//   return {
//     title: `Write Prescription for Consultation ${params.consultationId} - MediQuick`,
//   };
// }


export default async function CreatePrescriptionPage({ params }: CreatePrescriptionPageProps) {
  // In a real app, you'd verify if the logged-in user is the doctor for this consultation
  // For now, we'll assume access is granted if logged in.
  const user = await getServerSessionUser(); 
  if (!user) {
    redirect(`/login?callbackUrl=/consultations/${params.consultationId}/prescription`);
  }

  const consultationResult = await fetchConsultationDetailsAction(params.consultationId);
  const medicinesResult = await getAllMedicinesAction();

  if (!consultationResult.success || !consultationResult.consultation) {
    return (
        <div className="container mx-auto py-8">
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
                Could not load consultation details: {consultationResult.error || "Consultation not found."}
            </AlertDescription>
        </Alert>
        </div>
    );
  }
  
  if (consultationResult.consultation.prescriptionId) {
     return (
        <div className="container mx-auto py-8">
         <Alert variant="default">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Prescription Exists</AlertTitle>
            <AlertDescription>
                A prescription has already been written for this consultation. 
                <Link href={`/prescriptions/${consultationResult.consultation.prescriptionId}`} className="underline ml-1">View Prescription</Link>
            </AlertDescription>
        </Alert>
        </div>
    );
  }
  
  if (consultationResult.consultation.status !== 'Completed') {
    return (
       <div className="container mx-auto py-8">
        <Alert variant="destructive">
           <AlertCircle className="h-4 w-4" />
           <AlertTitle>Consultation Not Completed</AlertTitle>
           <AlertDescription>
               A prescription can only be written for a completed consultation. This consultation is currently marked as '{consultationResult.consultation.status}'.
           </AlertDescription>
       </Alert>
       </div>
   );
 }


  if (!medicinesResult.success || !medicinesResult.data) {
     return (
        <div className="container mx-auto py-8">
         <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
                Could not load medicines list: {medicinesResult.error || "No medicines available."}
            </AlertDescription>
        </Alert>
        </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-2 text-primary">Write Prescription</h1>
      <p className="text-muted-foreground mb-6">
        For consultation with: <strong>{consultationResult.consultation.user?.email}</strong> <br/>
        Scheduled on: {new Date(consultationResult.consultation.scheduledTime).toLocaleDateString()} with Dr. <strong>{consultationResult.consultation.doctor.name}</strong>
      </p>
      <PrescriptionForm
        consultationId={params.consultationId}
        doctorId={consultationResult.consultation.doctorId} // Assuming doctor who did consultation writes prescription
        patientId={consultationResult.consultation.userId}
        availableMedicines={medicinesResult.data}
      />
    </div>
  );
}

export const revalidate = 0;
