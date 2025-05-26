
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
  userId?: string | null; // Nullable if guest orders are allowed
  items: CartItem[];
  shippingDetails: ShippingDetails;
  totalAmount: number;
  orderDate: string; // ISO string date
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  prescriptionId?: string | null;
}

// --- New Types for Insights ---
export interface BestSellingMedicineReportItem {
  medicineId: string;
  name: string;
  manufacturer: string;
  totalQuantitySold: number;
  imageUrl?: string; // Optional, for display
}

export interface ProductAffinityReportItem {
  medicineId: string;
  name: string;
  coPurchaseCount: number;
  imageUrl?: string; // Optional, for display
}

// --- New Types for Doctor Consultation Flow ---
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
  user?: { email: string; id: string }; // Basic user info
  doctorId: string;
  doctor: Doctor; // Full doctor info
  scheduledTime: string; // ISO string date
  status: ConsultationStatus;
  notes?: string;
  createdAt: string; // ISO string date
  updatedAt: string; // ISO string date
  prescriptionId?: string | null;
}

export interface PrescriptionItemDetails extends Medicine {
  dosage: string;
  duration: string;
  quantityPrescribed: number; // How many units are prescribed
  notes?: string;
}


export interface Prescription {
  id: string;
  consultationId: string;
  doctorId: string;
  doctorName: string; // Denormalized for easier display
  userId: string;
  patientEmail: string; // Denormalized for easier display
  issueDate: string; // ISO string date
  notes?: string;
  items: PrescriptionItemDetails[];
}
