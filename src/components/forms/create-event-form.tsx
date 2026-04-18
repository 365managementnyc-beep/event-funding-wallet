"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createEventSchema, type CreateEventInput } from "@/lib/validators/event";
import { createEventAction } from "@/app/actions/events";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/form-fields";

const CATEGORIES = [
  { value: "wedding", label: "Wedding" },
  { value: "birthday", label: "Birthday" },
  { value: "graduation", label: "Graduation" },
  { value: "charity", label: "Charity" },
  { value: "community", label: "Community" },
  { value: "sports", label: "Sports" },
  { value: "music", label: "Music & Arts" },
  { value: "education", label: "Education" },
  { value: "memorial", label: "Memorial" },
  { value: "other", label: "Other" },
];

const RELEASE_RULES = [
  { value: "RELEASE_WHEN_GOAL_HIT", label: "When goal is reached" },
  { value: "RELEASE_ON_DATE", label: "On a specific date" },
  { value: "RELEASE_AFTER_ADMIN_APPROVAL", label: "After admin approval" },
  { value: "RELEASE_AFTER_EVENT_COMPLETED", label: "After event is completed" },
];

export function CreateEventForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      releaseRule: "RELEASE_WHEN_GOAL_HIT",
    },
  });

  const selectedRule = watch("releaseRule");

  async function onSubmit(data: CreateEventInput) {
    setLoading(true);
    try {
      const result = await createEventAction(data);
      if (result.error) {
        if (typeof result.error === "string") {
          toast.error(result.error);
        } else {
          toast.error("Please fix the form errors");
        }
        return;
      }
      toast.success("Event created! You can now publish it.");
      router.push(`/dashboard/organizer/events/${result.eventId}`);
    } catch {
      toast.error("Failed to create event");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <Input
        label="Event Title"
        id="title"
        placeholder="Summer Wedding Celebration"
        error={errors.title?.message}
        {...register("title")}
      />

      <Textarea
        label="Description"
        id="description"
        placeholder="Tell contributors what this event is about..."
        rows={5}
        error={errors.description?.message}
        {...register("description")}
      />

      <Select
        label="Category"
        id="category"
        options={[{ value: "", label: "Select a category" }, ...CATEGORIES]}
        error={errors.category?.message}
        {...register("category")}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Funding Goal ($)"
          id="targetAmount"
          type="number"
          min="1"
          step="1"
          placeholder="5000"
          error={errors.targetAmount?.message}
          {...register("targetAmount", { valueAsNumber: true })}
        />

        <Input
          label="Minimum Viable Amount ($) — Optional"
          id="minimumViableAmount"
          type="number"
          min="0"
          step="1"
          placeholder="2500"
          error={errors.minimumViableAmount?.message}
          {...register("minimumViableAmount", { valueAsNumber: true })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Funding Deadline"
          id="deadline"
          type="datetime-local"
          error={errors.deadline?.message}
          {...register("deadline")}
        />

        <Input
          label="Event Date (optional)"
          id="eventDate"
          type="datetime-local"
          error={errors.eventDate?.message}
          {...register("eventDate")}
        />
      </div>

      <Select
        label="Payout Release Rule"
        id="releaseRule"
        options={RELEASE_RULES}
        error={errors.releaseRule?.message}
        {...register("releaseRule")}
      />

      {selectedRule === "RELEASE_ON_DATE" && (
        <Input
          label="Release Date"
          id="releaseDate"
          type="datetime-local"
          error={errors.releaseDate?.message}
          {...register("releaseDate")}
        />
      )}

      <Input
        label="Cover Image URL (optional)"
        id="coverImage"
        type="url"
        placeholder="https://example.com/image.jpg"
        error={errors.coverImage?.message}
        {...register("coverImage")}
      />

      <div className="pt-4">
        <Button type="submit" size="lg" loading={loading}>
          Create Event
        </Button>
      </div>
    </form>
  );
}
