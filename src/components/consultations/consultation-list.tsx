
"use client";

import type { Consultation, ConsultationStatus as AppConsultationStatus } from "@/types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarDays, Clock, Stethoscope, Edit3, FileText, Pencil } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { updateConsultationStatusAction } from '@/lib/actions';

interface ConsultationListProps {
  initialConsultations: Consultation[];
}

export function ConsultationList({ initialConsultations }: ConsultationListProps) {
  const [consultations, setConsultations] = React.useState<Consultation[]>(initialConsultations);
  const [isLoadingStatusUpdate, setIsLoadingStatusUpdate] = React.useState<string | null>(null); // Store ID of consultation being updated

  const handleStatusUpdate = async (consultationId: string, newStatus: AppConsultationStatus) => {
    const originalConsultation = consultations.find(c => c.id === consultationId);
    if (!originalConsultation || originalConsultation.status === newStatus) return;

    setIsLoadingStatusUpdate(consultationId);

    const result = await updateConsultationStatusAction(consultationId, newStatus);

    if (result.success && result.consultation) {
      setConsultations(prevConsultations =>
        prevConsultations.map(c => (c.id === consultationId ? result.consultation : c) as Consultation)
          .sort((a,b) => new Date(b.scheduledTime).getTime() - new Date(a.scheduledTime).getTime())
      );
      toast({
        title: "Status Updated",
        description: `Consultation status changed to ${newStatus}.`,
        variant: "default",
      });
    } else {
      toast({
        title: "Update Failed",
        description: result.error || `Could not update status for consultation.`,
        variant: "destructive",
      });
      // Optionally revert optimistic update or re-fetch data if using optimistic updates
    }
    setIsLoadingStatusUpdate(null);
  };

  const getStatusVariant = (status: Consultation['status']): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'Completed': return 'default';
      case 'Scheduled': return 'secondary';
      case 'CancelledByPatient':
      case 'CancelledByDoctor': return 'destructive';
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

  const availableStatuses: AppConsultationStatus[] = ['Scheduled', 'Completed', 'CancelledByPatient', 'CancelledByDoctor'];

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
              <CardDescription className="text-sm text-muted-foreground flex items-center">
                <Stethoscope className="mr-1.5 h-4 w-4 text-primary" /> {consultation.doctor.specialty}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
                 <Badge variant={getStatusVariant(consultation.status)} className={`font-semibold ${statusColorClass(consultation.status)}`}>
                    {consultation.status.replace(/([A-Z])/g, ' $1').trim()}
                </Badge>
            </div>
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
          <CardFooter className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t">
            <div className="flex items-center gap-2 text-sm">
              <Pencil className="h-4 w-4 text-muted-foreground" />
              <span>Status:</span>
              <Select
                value={consultation.status}
                onValueChange={(newStatus) => handleStatusUpdate(consultation.id, newStatus as AppConsultationStatus)}
                disabled={isLoadingStatusUpdate === consultation.id}
              >
                <SelectTrigger className="w-[180px] h-9 text-xs" aria-label={`Update status for consultation with ${consultation.doctor.name}`}>
                  <SelectValue placeholder="Update status" />
                </SelectTrigger>
                <SelectContent>
                  {availableStatuses.map(status => (
                    <SelectItem key={status} value={status} className="text-xs">
                      {status.replace(/([A-Z])/g, ' $1').trim()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
               {isLoadingStatusUpdate === consultation.id && <span className="text-xs text-muted-foreground">Updating...</span>}
            </div>

            <div className="flex gap-2">
              {consultation.status === 'Completed' ? (
                consultation.prescriptionId ? (
                  <Button variant="default" size="sm" asChild>
                    <Link href={`/prescriptions/${consultation.prescriptionId}`}>
                      <FileText className="mr-2 h-4 w-4" /> View Prescription
                    </Link>
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" asChild className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    <Link href={`/consultations/${consultation.id}/prescription`}>
                      <Edit3 className="mr-2 h-4 w-4" /> Write Prescription
                    </Link>
                  </Button>
                )
              ) : consultation.status === 'Scheduled' ? (
                <p className="text-xs text-muted-foreground">Awaiting consultation.</p>
              ) : (
                <p className="text-xs text-destructive">This consultation was cancelled.</p>
              )}
            </div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}


    