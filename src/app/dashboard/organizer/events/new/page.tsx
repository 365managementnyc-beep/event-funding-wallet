import { requireOrganizer } from "@/lib/auth-guard";
import { CreateEventForm } from "@/components/forms/create-event-form";

export default async function NewEventPage() {
  await requireOrganizer();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Create New Event</h1>
        <p className="text-gray-500 mt-1">Set up your event fundraiser</p>
      </div>
      <CreateEventForm />
    </div>
  );
}
