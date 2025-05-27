
// prisma/seed.ts
import { PrismaClient, OrderStatus, ConsultationStatus } from '@prisma/client';
import { faker } from '@faker-js/faker'; // Ensure this is installed: npm install --save-dev @faker-js/faker

const prisma = new PrismaClient();

const USER_COUNT = 10;
const DOCTOR_COUNT = 5; // Should match the number of rates in doctorPrescriptionRates
const ORDERS_PER_USER_MIN = 2;
const ORDERS_PER_USER_MAX = 7;
const ITEMS_PER_ORDER_MIN = 1;
const ITEMS_PER_ORDER_MAX = 4;


const medicinesData = [
  {
    id: 'med_paracetamol_500',
    name: 'Paracetamol 500mg Tablets',
    price: 2.50,
    manufacturer: 'HealthyPharm Ltd.',
    description: 'Relieves pain and reduces fever. Common for headaches, colds, and flu.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="paracetamol tablets"
    stock: 100,
  },
  {
    id: 'med_ibuprofen_200',
    name: 'Ibuprofen 200mg Capsules',
    price: 3.75,
    manufacturer: 'Wellness Inc.',
    description: 'Anti-inflammatory drug for pain relief, fever reduction, and swelling.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="ibuprofen capsules"
    stock: 75,
  },
  {
    id: 'med_amoxicillin_syrup',
    name: 'Amoxicillin 250mg Syrup',
    price: 5.20,
    manufacturer: 'MediCore Labs',
    description: 'Antibiotic used to treat a wide variety of bacterial infections.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="amoxicillin syrup antibiotic"
    stock: 50,
  },
  {
    id: 'med_loratadine_10',
    name: 'Loratadine 10mg Tablets',
    price: 4.80,
    manufacturer: 'AllergyRelief Co.',
    description: 'Antihistamine used to relieve allergy symptoms.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="loratadine allergy pills"
    stock: 120,
  },
  {
    id: 'med_vitamin_c_1000',
    name: 'Vitamin C 1000mg Effervescent',
    price: 6.10,
    manufacturer: 'NutriBoost',
    description: 'Supports the immune system. Dissolves in water.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="vitamin c effervescent"
    stock: 200,
  },
  {
    id: 'med_antacid_chew',
    name: 'Antacid Chewable Tablets',
    price: 3.00,
    manufacturer: 'GastroWell',
    description: 'Fast relief from heartburn and acid indigestion.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="antacid chewable tablets"
    stock: 90,
  },
  {
    id: 'med_cough_syrup_hl',
    name: 'Cough Syrup - Honey Lemon',
    price: 4.50,
    manufacturer: 'SootheAway',
    description: 'Non-drowsy formula for relieving coughs.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="cough syrup bottle"
    stock: 60,
  },
  {
    id: 'med_band_aids_assorted',
    name: 'Band-Aids (Assorted Sizes)',
    price: 2.15,
    manufacturer: 'FirstAid Essentials',
    description: 'Pack of 50 sterile adhesive bandages for minor cuts and scrapes.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="bandages box"
    stock: 250,
  },
  {
    id: 'med_metformin_500',
    name: 'Metformin 500mg',
    price: 7.00,
    manufacturer: 'DiaCare Pharma',
    description: 'Oral diabetes medicine that helps control blood sugar levels.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="metformin diabetes pills"
    stock: 80,
  },
  {
    id: 'med_omeprazole_20',
    name: 'Omeprazole 20mg Capsules',
    price: 4.25,
    manufacturer: 'AcidReflux Solutions',
    description: 'Proton pump inhibitor used to reduce stomach acid.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="omeprazole capsules"
    stock: 110,
  }
];

const doctorSpecialties = ["General Physician", "Cardiologist", "Pediatrician", "Dermatologist", "Neurologist", "Endocrinologist"];

// Define target prescription rates for each doctor (index-based)
// Ensure this array has a length equal to DOCTOR_COUNT
const doctorPrescriptionTargetRates = [0.65, 0.80, 0.50, 0.90, 0.55]; 

function getRandomMedicines(count: number, availableMedicines: typeof medicinesData) {
  const shuffled = [...availableMedicines].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
}

async function main() {
  console.log(`Start seeding ...`);

  console.log('Deleting existing data...');
  // Delete in order of dependency to avoid foreign key constraint errors
  await prisma.orderItem.deleteMany();
  await prisma.prescriptionItem.deleteMany();
  await prisma.order.deleteMany(); // Orders might link to prescriptions
  await prisma.prescription.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.user.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.medicine.deleteMany();
  console.log('Existing data deleted.');

  // Seed Medicines
  console.log('Seeding medicines...');
  const createdMedicines = [];
  for (const medData of medicinesData) {
    const medicine = await prisma.medicine.create({ data: medData });
    createdMedicines.push(medicine);
    console.log(`Created medicine: ${medicine.name} (ID: ${medicine.id})`);
  }
  console.log('Medicines seeded.');

  // Seed Doctors
  console.log('Seeding doctors...');
  const createdDoctors = [];
  for (let i = 0; i < DOCTOR_COUNT; i++) {
    const doctor = await prisma.doctor.create({
      data: {
        name: `Dr. ${faker.person.firstName()} ${faker.person.lastName()}`,
        specialty: faker.helpers.arrayElement(doctorSpecialties),
        email: faker.internet.email({firstName: 'doc', lastName: (i+1).toString()}).toLowerCase(),
      },
    });
    createdDoctors.push(doctor);
    console.log(`Created doctor: ${doctor.name} - ${doctor.specialty}`);
  }
  console.log('Doctors seeded.');
  
  // Seed Users
  console.log('Seeding users...');
  const createdUsers = [];
  for (let i = 0; i < USER_COUNT; i++) {
    const user = await prisma.user.create({
      data: { email: faker.internet.email({firstName: 'user', lastName: (i+1).toString()}).toLowerCase() },
    });
    createdUsers.push(user);
    console.log(`Created user: ${user.email}`);
  }
  console.log('Users seeded.');

  // Seed General Orders (not linked to prescriptions initially)
  console.log('Seeding general orders and order items...');
  for (const user of createdUsers) {
    const numOrders = faker.number.int({ min: ORDERS_PER_USER_MIN, max: ORDERS_PER_USER_MAX });
    for (let i = 0; i < numOrders; i++) {
      const numItemsInOrder = faker.number.int({ min: ITEMS_PER_ORDER_MIN, max: ITEMS_PER_ORDER_MAX });
      const orderMedicines = getRandomMedicines(numItemsInOrder, createdMedicines);
      if (orderMedicines.length === 0) continue;

      const orderItemsCreateInput = orderMedicines.map(med => ({
        medicineId: med.id,
        quantity: faker.number.int({ min: 1, max: 3 }),
        price: med.price, // Price at time of purchase
      }));
      const totalAmount = orderItemsCreateInput.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const randomStatusValues = Object.values(OrderStatus);
      const randomStatus = randomStatusValues[Math.floor(Math.random() * randomStatusValues.length)];

      await prisma.order.create({
        data: {
          userId: user.id,
          orderDate: faker.date.past({ years: 1 }),
          status: randomStatus,
          totalAmount: parseFloat(totalAmount.toFixed(2)),
          shippingName: faker.person.fullName(),
          shippingPhone: faker.phone.number('##########'),
          shippingEmail: user.email,
          shippingAddress: faker.location.streetAddress(),
          shippingCity: faker.location.city(),
          shippingState: faker.location.state({ abbreviated: true }),
          shippingPinCode: faker.location.zipCode('######'),
          items: { create: orderItemsCreateInput },
        },
      });
    }
  }
  console.log('General orders and order items seeded.');

  // Seed Consultations and Prescriptions with better distribution
  console.log('Seeding consultations and prescriptions for better reporting...');
  const consultationsPerDoctorGoal = Math.floor((USER_COUNT * 2.5) / DOCTOR_COUNT); // Aim for ~2.5 consultations per user, distributed

  for (let doctorIndex = 0; doctorIndex < createdDoctors.length; doctorIndex++) {
    const doctor = createdDoctors[doctorIndex];
    let completedConsultationsForThisDoctor = 0;

    for (let i = 0; i < consultationsPerDoctorGoal; i++) {
      const user = createdUsers[Math.floor(Math.random() * createdUsers.length)]; // Random user for this consultation
      
      // More controlled status distribution per doctor
      let consultationStatus: ConsultationStatus;
      // Aim for ~70-80% completed, rest scheduled/cancelled
      if (i < Math.floor(consultationsPerDoctorGoal * 0.75) ) { 
        consultationStatus = ConsultationStatus.Completed;
        completedConsultationsForThisDoctor++;
      } else if (i < Math.floor(consultationsPerDoctorGoal * 0.9)) {
        consultationStatus = ConsultationStatus.Scheduled;
      } else {
        consultationStatus = faker.helpers.arrayElement([ConsultationStatus.CancelledByDoctor, ConsultationStatus.CancelledByPatient]);
      }
      
      const consultation = await prisma.consultation.create({
        data: {
          userId: user.id,
          doctorId: doctor.id,
          scheduledTime: faker.date.between({ from: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000), to: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000) }),
          status: consultationStatus,
          notes: consultationStatus === 'Completed' ? faker.lorem.sentence() : undefined,
        },
      });
      console.log(`Created consultation ${consultation.id} for user ${user.email} with Dr. ${doctor.name}. Status: ${consultation.status}`);

      // Create prescription based on target rate for this doctor
      const targetRate = doctorPrescriptionTargetRates[doctorIndex];
      const shouldCreatePrescription = consultation.status === 'Completed' && Math.random() < targetRate;

      if (shouldCreatePrescription) {
        const numPrescriptionItems = faker.number.int({ min: 1, max: 3 });
        const prescriptionMedicines = getRandomMedicines(numPrescriptionItems, createdMedicines);
        if (prescriptionMedicines.length === 0) continue;

        const prescriptionItemsCreateInput = prescriptionMedicines.map(med => ({
          medicineId: med.id,
          dosage: `Take ${faker.number.int({ min: 1, max: 2 })} unit(s) ${faker.number.int({ min: 1, max: 3 })} times a day.`,
          duration: `${faker.number.int({ min: 3, max: 14 })} days`,
          quantity: faker.number.int({ min: 1, max: 3 }) * (med.name.includes('Tablet') || med.name.includes('Capsule') ? 10 : (med.name.includes('Syrup') ? 1 : 5)),
          notes: Math.random() < 0.3 ? faker.lorem.sentence() : undefined,
        }));

        const prescription = await prisma.prescription.create({
          data: {
            consultationId: consultation.id,
            doctorId: doctor.id,
            userId: user.id,
            issueDate: consultation.scheduledTime,
            notes: Math.random() < 0.5 ? faker.lorem.paragraph() : undefined,
            items: { create: prescriptionItemsCreateInput },
          },
        });
        console.log(`Created prescription ${prescription.id} for Dr. ${doctor.name}'s consultation ${consultation.id}.`);

        // Chance to create an order from this prescription
        if (Math.random() < 0.75) { // 75% chance
            const orderTotalAmount = prescriptionMedicines.reduce((sum, med, index) => sum + (med.price * prescriptionItemsCreateInput[index].quantity), 0);
            await prisma.order.create({
                data: {
                    userId: user.id,
                    prescriptionId: prescription.id,
                    orderDate: faker.date.between({ from: consultation.scheduledTime, to: new Date(new Date(consultation.scheduledTime).getTime() + 7 * 24 * 60 * 60 * 1000) }),
                    status: faker.helpers.arrayElement([OrderStatus.Pending, OrderStatus.Shipped, OrderStatus.Delivered]),
                    totalAmount: parseFloat(orderTotalAmount.toFixed(2)),
                    shippingName: faker.person.fullName(),
                    shippingPhone: faker.phone.number('##########'),
                    shippingEmail: user.email,
                    shippingAddress: faker.location.streetAddress(),
                    shippingCity: faker.location.city(),
                    shippingState: faker.location.state({ abbreviated: true }),
                    shippingPinCode: faker.location.zipCode('######'),
                    items: {
                        create: prescriptionItemsCreateInput.map(pItem => {
                            const medDetails = createdMedicines.find(m => m.id === pItem.medicineId);
                            if (!medDetails) throw new Error(`Medicine details not found for ID: ${pItem.medicineId}`);
                            return {
                                medicineId: pItem.medicineId,
                                quantity: pItem.quantity,
                                price: medDetails.price,
                            };
                        }),
                    },
                },
            });
            console.log(`Created order from prescription ${prescription.id} for user ${user.email}.`);
        }
      }
    }
    console.log(`Dr. ${doctor.name} had ${completedConsultationsForThisDoctor} completed consultations out of ${consultationsPerDoctorGoal} total created for them.`);
  }
  console.log('Consultations and prescriptions seeded with varied rates.');
  console.log(`Seeding finished.`);
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

