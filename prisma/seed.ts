import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const zones = [
    { name: 'Urban', rate: 5.0, area: 'Central' },
    { name: 'Downtown', rate: 8.5, area: 'City Center' },
    { name: 'Uptown', rate: 12, area: 'North Side' },
    { name: 'Suburbs', rate: 15, area: 'Outer' },
  ];

  for (const zone of zones) {
    await prisma.deliveryZone.create({
      data: zone,
    });
  }

  console.log('Delivery zones have been seeded!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
