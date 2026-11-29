import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash("admin123", 10);

  const admin = await prisma.admin.upsert({
    where: { email: "admin@academy.com" },
    update: {},
    create: {
      email: "admin@academy.com",
      password: hashedPassword,
      name: "Head Coach Admin",
    },
  });

  console.log("Seeded default admin:", admin.email);

  const existingStudents = await prisma.student.count();
  if (existingStudents === 0) {
    const now = new Date();
    const inThirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const expiredTwoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

    await prisma.student.createMany({
      data: [
        {
          regNo: "BC101",
          fullName: "Aarav Sharma",
          email: "aarav.sharma@example.com",
          parentPhone: "9876543210",
          isActive: true,
          membershipValidUntil: inThirtyDays,
        },
        {
          regNo: "BC102",
          fullName: "Diya Nair",
          email: "diya.nair@example.com",
          parentPhone: "9876543211",
          isActive: true,
          membershipValidUntil: inTwoDays,
        },
        {
          regNo: "BC103",
          fullName: "Rohan Verma",
          email: "rohan.verma@example.com",
          parentPhone: "9876543212",
          isActive: true,
          membershipValidUntil: expiredTwoDaysAgo,
        },
      ],
    });

    console.log("Seeded sample students: BC101, BC102, BC103");
  }
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
