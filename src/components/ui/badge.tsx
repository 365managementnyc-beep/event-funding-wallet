import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "info";
  className?: string;
}

const variantStyles = {
  default: "bg-gray-100 text-gray-700",
  success: "bg-green-100 text-green-700",
  warning: "bg-yellow-100 text-yellow-800",
  danger: "bg-red-100 text-red-700",
  info: "bg-blue-100 text-blue-700",
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: BadgeProps["variant"]; label: string }> = {
    DRAFT: { variant: "default", label: "Draft" },
    LIVE: { variant: "info", label: "Live" },
    FUNDED: { variant: "success", label: "Goal Reached" },
    FAILED: { variant: "danger", label: "Failed" },
    RELEASED: { variant: "success", label: "Released" },
    CANCELED: { variant: "danger", label: "Canceled" },
    COMPLETED: { variant: "success", label: "Completed" },
    UNDER_REVIEW: { variant: "warning", label: "Under Review" },
    PAID: { variant: "success", label: "Paid" },
    INITIATED: { variant: "default", label: "Pending" },
    PENDING_RELEASE: { variant: "warning", label: "Pending Release" },
    PARTIALLY_REFUNDED: { variant: "warning", label: "Partially Refunded" },
    FULLY_REFUNDED: { variant: "danger", label: "Fully Refunded" },
    DISPUTED: { variant: "danger", label: "Disputed" },
    BLOCKED: { variant: "danger", label: "Blocked" },
    ELIGIBLE: { variant: "info", label: "Eligible" },
    SCHEDULED: { variant: "warning", label: "Scheduled" },
  };

  const config = map[status] ?? { variant: "default" as const, label: status };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
