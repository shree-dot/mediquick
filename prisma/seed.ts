
// prisma/seed.ts
import { PrismaClient, OrderStatus, ConsultationStatus } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

const USER_COUNT = 5;
const DOCTOR_COUNT = 3;
const ORDERS_PER_USER_MIN = 3;
const ORDERS_PER_USER_MAX = 8;
const ITEMS_PER_ORDER_MIN = 1;
const ITEMS_PER_ORDER_MAX = 5;
const CONSULTATIONS_PER_USER_MIN = 0;
const CONSULTATIONS_PER_USER_MAX = 2;


const medicinesData = [
  {
    id: 'med_paracetamol_500',
    name: 'Paracetamol 500mg Tablets',
    price: 2.50,
    manufacturer: 'HealthyPharm Ltd.',
    description: 'Relieves pain and reduces fever. Common for headaches, colds, and flu.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="medicine pills"
    stock: 100,
  },
  {
    id: 'med_ibuprofen_200',
    name: 'Ibuprofen 200mg Capsules',
    price: 3.75,
    manufacturer: 'Wellness Inc.',
    description: 'Anti-inflammatory drug for pain relief, fever reduction, and swelling.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="medicine capsules"
    stock: 75,
  },
  {
    id: 'med_amoxicillin_syrup',
    name: 'Amoxicillin 250mg Syrup',
    price: 5.20,
    manufacturer: 'MediCore Labs',
    description: 'Antibiotic used to treat a wide variety of bacterial infections.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="medicine syrup"
    stock: 50,
  },
  {
    id: 'med_loratadine_10',
    name: 'Loratadine 10mg Tablets',
    price: 4.80,
    manufacturer: 'AllergyRelief Co.',
    description: 'Antihistamine used to relieve allergy symptoms.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="allergy pills"
    stock: 120,
  },
  {
    id: 'med_vitamin_c_1000',
    name: 'Vitamin C 1000mg Effervescent',
    price: 6.10,
    manufacturer: 'NutriBoost',
    description: 'Supports the immune system. Dissolves in water.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="vitamin tablets"
    stock: 200,
  },
  {
    id: 'med_antacid_chew',
    name: 'Antacid Chewable Tablets',
    price: 3.00,
    manufacturer: 'GastroWell',
    description: 'Fast relief from heartburn and acid indigestion.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="antacid tablets"
    stock: 90,
  },
  {
    id: 'med_cough_syrup_hl',
    name: 'Cough Syrup - Honey Lemon',
    price: 4.50,
    manufacturer: 'SootheAway',
    description: 'Non-drowsy formula for relieving coughs.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="cough syrup"
    stock: 60,
  },
  {
    id: 'med_band_aids_assorted',
    name: 'Band-Aids (Assorted Sizes)',
    price: 2.15,
    manufacturer: 'FirstAid Essentials',
    description: 'Pack of 50 sterile adhesive bandages for minor cuts and scrapes.',
    imageUrl: 'https://placehold.co/600x400.png', // data-ai-hint="bandages first aid"
    stock: 250,
  },
];

const doctorSpecialties = ["General Physician", "Cardiologist", "Pediatrician", "Dermatologist", "Neurologist"];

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
    console.log(`Created medicine: ${medicine.name}`);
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

  // Seed Orders and OrderItems
  console.log('Seeding orders and order items...');
  for (const user of createdUsers) {
    const numOrders = faker.number.int({ min: ORDERS_PER_USER_MIN, max: ORDERS_PER_USER_MAX });
    for (let i = 0; i < numOrders; i++) {
      const numItemsInOrder = faker.number.int({ min: ITEMS_PER_ORDER_MIN, max: ITEMS_PER_ORDER_MAX });
      const orderMedicines = getRandomMedicines(numItemsInOrder, createdMedicines);
      if (orderMedicines.length === 0) continue;

      const orderItemsCreateInput = orderMedicines.map(med => ({
        medicineId: med.id,
        quantity: faker.number.int({ min: 1, max: 3 }),
        price: med.price,
      }));
      const totalAmount = orderItemsCreateInput.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const randomStatusValues = Object.values(OrderStatus);
      const randomStatus = randomStatusValues[Math.floor(Math.random() * randomStatusValues.length)];

      const order = await prisma.order.create({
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
      console.log(`Created order ${order.id} for user ${user.email} with ${orderItemsCreateInput.length} item(s).`);
    }
  }
  console.log('Orders and order items seeded.');

  // Seed Consultations and Prescriptions
  console.log('Seeding consultations and prescriptions...');
  for (const user of createdUsers) {
    const numConsultations = faker.number.int({ min: CONSULTATIONS_PER_USER_MIN, max: CONSULTATIONS_PER_USER_MAX });
    for (let i = 0; i < numConsultations; i++) {
      const doctor = faker.helpers.arrayElement(createdDoctors);
      const consultationStatusValues = Object.values(ConsultationStatus);
      const randomConsultationStatus = consultationStatusValues[Math.floor(Math.random() * consultationStatusValues.length)];

      const consultation = await prisma.consultation.create({
        data: {
          userId: user.id,
          doctorId: doctor.id,
          scheduledTime: faker.date.between({ from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), to: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) }), // +/- 30 days
          status: randomConsultationStatus,
          notes: randomConsultationStatus === 'Completed' ? faker.lorem.sentence() : undefined,
        },
      });
      console.log(`Created consultation ${consultation.id} for user ${user.email} with Dr. ${doctor.name}.`);

      // Create a prescription for some completed consultations
      if (consultation.status === 'Completed' && Math.random() < 0.7) { // 70% chance of prescription if completed
        const numPrescriptionItems = faker.number.int({ min: 1, max: 3 });
        const prescriptionMedicines = getRandomMedicines(numPrescriptionItems, createdMedicines);
        if (prescriptionMedicines.length === 0) continue;

        const prescriptionItemsCreateInput = prescriptionMedicines.map(med => ({
          medicineId: med.id,
          dosage: `Take ${faker.number.int({ min: 1, max: 2 })} unit(s) ${faker.number.int({ min: 1, max: 3 })} times a day.`,
          duration: `${faker.number.int({ min: 3, max: 14 })} days`,
          quantity: faker.number.int({ min: 1, max: 3 }) * (med.name.includes('Tablet') || med.name.includes('Capsule') ? 10 : 1), // Adjust quantity based on type
          notes: Math.random() < 0.3 ? faker.lorem.sentence() : undefined,
        }));

        await prisma.prescription.create({
          data: {
            consultationId: consultation.id,
            doctorId: doctor.id,
            userId: user.id,
            issueDate: consultation.scheduledTime, // or a bit after
            notes: Math.random() < 0.5 ? faker.lorem.paragraph() : undefined,
            items: {
              create: prescriptionItemsCreateInput,
            },
          },
        });
        console.log(`Created prescription for consultation ${consultation.id}.`);
      }
    }
  }
  console.log('Consultations and prescriptions seeded.');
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

    