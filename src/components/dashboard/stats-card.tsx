import { formatCents } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface StatsCardProps {
  label: string;
  value: number;
  isCurrency?: boolean;
  trend?: string;
}

export function StatsCard({ label, value, isCurrency = true, trend }: StatsCardProps) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">
          {isCurrency ? formatCents(value) : value.toLocaleString()}
        </p>
        {trend && <p className="text-xs text-gray-400 mt-1">{trend}</p>}
      </CardContent>
    </Card>
  );
}
