
"use client";

import type { Consultation } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarDays, Clock, User, Stethoscope, Edit3, FileText } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import React from "react";

interface ConsultationListProps {
  initialConsultations: Consultation[];
  // We might add functionality to refetch or update status later
}

export function ConsultationList({ initialConsultations }: ConsultationListProps) {
  const [consultations, setConsultations] = React.useState(initialConsultations);

  // This is a placeholder if we want to update status dynamically later without full page reload.
  // For now, the seed script and revalidation on the page handle status updates on reload.

  const getStatusVariant = (status: Consultation['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Completed': return 'default'; // Greenish or primary
      case 'Scheduled': return 'secondary'; // Bluish or neutral
      case 'CancelledByPatient':
      case 'CancelledByDoctor': return 'destructive'; // Reddish
      default: return 'outline';
    }
  };
  const statusColorClass = (status: Consultation['status']): string => {
    switch (status) {
      case 'Completed': return 'text-green-600 border-green-600';
      case 'Scheduled': return 'text-blue-600 border-blue-600';
      case 'CancelledByPatient':
      case 'CancelledByDoctor': return 'text-red-600 border-red-600';
      default: return 'text-muted-foreground border-muted-foreground';
    }
  };


  if (!consultations || consultations.length === 0) {
    return <p className="text-center text-muted-foreground">You have no consultations scheduled or past.</p>;
  }

  return (
    <div className="space-y-6">
      {consultations.map((consultation) => (
        <Card key={consultation.id} className="shadow-lg hover:shadow-xl transition-shadow">
          <CardHeader className="flex flex-col sm:flex-row justify-between items-start gap-2">
            <div>
              <CardTitle className="text-xl mb-1">Consultation with {consultation.doctor.name}</CardTitle>
              <CardDescription className="text-sm text-muted-foreground">
                Specialty: {consultation.doctor.specialty}
              </CardDescription>
            </div>
            <Badge variant={getStatusVariant(consultation.status)} className={`font-semibold ${statusColorClass(consultation.status)}`}>
              {consultation.status.replace(/([A-Z])/g, ' $1').trim()} {/* Add space before caps */}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center text-sm">
              <CalendarDays className="mr-2 h-4 w-4 text-primary" />
              <strong>Date:</strong>&nbsp;{format(new Date(consultation.scheduledTime), "PPP")}
            </div>
            <div className="flex items-center text-sm">
              <Clock className="mr-2 h-4 w-4 text-primary" />
              <strong>Time:</strong>&nbsp;{format(new Date(consultation.scheduledTime), "p")}
            </div>
            {consultation.notes && (
              <div className="text-sm">
                <strong>Doctor's Notes:</strong>
                <p className="text-muted-foreground bg-muted/50 p-2 rounded-md mt-1">{consultation.notes}</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row justify-end items-center gap-2 pt-4 border-t">
            {/* For Doctor role (not implemented yet) */}
            {/* <Button variant="outline" size="sm" asChild><Link href={`/consultations/${consultation.id}/manage`}>Manage</Link></Button> */}
            
            {consultation.status === 'Scheduled' && (
                 <p className="text-xs text-muted-foreground mr-auto">Awaiting consultation.</p>
                 // Could add a "Cancel" button here for the user
            )}

            {consultation.status === 'Completed' && !consultation.prescriptionId && (
              <Button variant="outline" size="sm" asChild className="bg-blue-500 hover:bg-blue-600 text-white">
                <Link href={`/consultations/${consultation.id}/prescription`}>
                  <Edit3 className="mr-2 h-4 w-4" /> Write Prescription (Doctor View)
                </Link>
              </Button>
            )}
            {consultation.status === 'Completed' && consultation.prescriptionId && (
              <Button variant="default" size="sm" asChild>
                <Link href={`/prescriptions/${consultation.prescriptionId}`}>
                  <FileText className="mr-2 h-4 w-4" /> View Prescription
                </Link>
              </Button>
            )}
             {consultation.status !== 'Completed' && consultation.status !== 'Scheduled' && (
                 <p className="text-xs text-destructive mr-auto">This consultation was cancelled.</p>
            )}
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
