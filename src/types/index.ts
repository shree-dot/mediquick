
export interface Medicine {
  id: string;
  name: string;
  price: number;
  manufacturer: string;
  description: string;
  imageUrl: string;
  stock: number;
}

export interface CartItem extends Medicine {
  quantity: number;
}

export interface ShippingDetails {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface Order {
  id: string;
  userId?: string | null;
  user?: { email: string; id: string }; // Added for consistency if joining from user
  items: CartItem[];
  shippingDetails: ShippingDetails;
  totalAmount: number;
  orderDate: string; // ISO string date
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  prescriptionId?: string | null;
}

// --- Types for Insights ---
export interface BestSellingMedicineReportItem {
  medicineId: string;
  name: string;
  manufacturer: string;
  totalQuantitySold: number;
  imageUrl?: string;
}

export interface ProductAffinityReportItem {
  medicineId: string;
  name: string;
  coPurchaseCount: number;
  imageUrl?: string;
}

export interface DoctorActivityReportItem {
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string;
  totalConsultations: number;
  completedConsultations: number;
  prescriptionsWritten: number;
  prescriptionRate: number; // Percentage
}

export interface OrderStatusDistributionItem {
  status: Order['status'];
  count: number;
}


// --- Types for Doctor Consultation Flow ---
export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  email: string;
}

export type ConsultationStatus = 'Scheduled' | 'Completed' | 'CancelledByPatient' | 'CancelledByDoctor';

export interface Consultation {
  id: string;
  userId: string;
  user?: { email: string; id: string };
  doctorId: string;
  doctor: Doctor;
  scheduledTime: string; // ISO string date
  status: ConsultationStatus;
  notes?: string;
  createdAt: string; // ISO string date
  updatedAt: string; // ISO string date
  prescriptionId?: string | null;
  prescription?: Prescription | null; // For including the actual prescription object
}

export interface PrescriptionItemDetails extends Medicine {
  dosage: string;
  duration: string;
  quantityPrescribed: number;
  notes?: string;
}


export interface Prescription {
  id: string;
  consultationId: string;
  doctorId: string;
  doctorName: string;
  userId: string;
  patientEmail: string;
  issueDate: string; // ISO string date
  notes?: string;
  items: PrescriptionItemDetails[];
}
