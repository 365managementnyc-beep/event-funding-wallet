import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create admin user
  const adminPassword = await bcrypt.hash("admin123456", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@eventfundingwallet.com" },
    update: {},
    create: {
      name: "Platform Admin",
      email: "admin@eventfundingwallet.com",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });
  console.log("Admin created:", admin.email);

  // Create organizer user
  const organizerPassword = await bcrypt.hash("organizer123", 12);
  const organizer = await prisma.user.upsert({
    where: { email: "organizer@example.com" },
    update: {},
    create: {
      name: "Jane Organizer",
      email: "organizer@example.com",
      passwordHash: organizerPassword,
      role: "ORGANIZER",
    },
  });

  const profile = await prisma.organizerProfile.upsert({
    where: { userId: organizer.id },
    update: {},
    create: {
      userId: organizer.id,
      displayName: "Jane Organizer",
      bio: "Community event organizer passionate about bringing people together.",
      verified: true,
    },
  });
  console.log("Organizer created:", organizer.email);

  // Create sample event
  const event = await prisma.event.upsert({
    where: { slug: "summer-community-picnic-demo" },
    update: {},
    create: {
      organizerProfileId: profile.id,
      title: "Summer Community Picnic",
      slug: "summer-community-picnic-demo",
      description:
        "Join us for our annual summer community picnic! We need to raise funds for the venue, catering, entertainment, and decorations. Every contribution helps make this event special for our neighborhood.",
      category: "community",
      targetAmount: 500000, // $5,000
      minimumViableAmount: 250000, // $2,500
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      eventDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days
      releaseRule: "RELEASE_WHEN_GOAL_HIT",
      status: "LIVE",
      platformFeeBps: 500,
      eventGoal: {
        create: {},
      },
    },
  });
  console.log("Event created:", event.title);

  // Create contributor
  const contributorPassword = await bcrypt.hash("contributor123", 12);
  await prisma.user.upsert({
    where: { email: "contributor@example.com" },
    update: {},
    create: {
      name: "John Contributor",
      email: "contributor@example.com",
      passwordHash: contributorPassword,
      role: "CONTRIBUTOR",
    },
  });
  console.log("Contributor created: contributor@example.com");

  console.log("\n--- Seed Complete ---");
  console.log("Admin login: admin@eventfundingwallet.com / admin123456");
  console.log("Organizer login: organizer@example.com / organizer123");
  console.log("Contributor login: contributor@example.com / contributor123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
