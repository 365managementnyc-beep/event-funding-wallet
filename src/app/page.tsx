import Link from "next/link";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { EventCard } from "@/components/events/event-card";

export default async function HomePage() {
  const events = await prisma.event.findMany({
    where: { status: { in: ["LIVE", "FUNDED"] } },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="max-w-2xl">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight">
              Fund Your Events,{" "}
              <span className="text-indigo-200">Together</span>
            </h1>
            <p className="mt-6 text-lg text-indigo-100 leading-relaxed">
              Create event fundraisers, collect contributions from friends and family, and release
              funds when your goal is reached. Secure, transparent, and seamless.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Link href="/register">
                <Button size="lg" className="bg-white text-indigo-700 hover:bg-indigo-50 w-full sm:w-auto">
                  Start Fundraising
                </Button>
              </Link>
              <Link href="#events">
                <Button size="lg" variant="ghost" className="text-white hover:bg-white/10 w-full sm:w-auto">
                  Browse Events →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900">How It Works</h2>
          <p className="mt-4 text-center text-gray-500 max-w-2xl mx-auto">
            A simple three-step process to fund your event
          </p>
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: "1",
                title: "Create Your Event",
                description: "Set your funding goal, deadline, and share your event story. It only takes a few minutes.",
              },
              {
                step: "2",
                title: "Share & Collect",
                description: "Share your event link. Contributors can fund with any amount through secure Stripe payments.",
              },
              {
                step: "3",
                title: "Reach Goal & Get Funded",
                description: "Once your goal is reached, funds are released to you. If not, contributors get fully refunded.",
              },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xl font-bold">
                  {item.step}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">{item.title}</h3>
                <p className="mt-2 text-gray-500">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Events */}
      <section id="events" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-gray-900">Live Events</h2>
          <p className="mt-2 text-gray-500">Support events that matter</p>

          {events.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="mt-10 text-center py-16 bg-white rounded-xl border border-gray-200">
              <p className="text-gray-500">No live events yet. Be the first to create one!</p>
              <Link href="/register" className="mt-4 inline-block">
                <Button>Create Event</Button>
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
