import { formatCents } from "@/lib/utils";
import { format } from "date-fns";

interface LedgerEntry {
  id: string;
  entryType: string;
  amountCents: number;
  balanceAfter: number;
  description: string;
  createdAt: Date;
}

export function LedgerTable({ entries }: { entries: LedgerEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-gray-500 py-4 text-center">No ledger entries yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Type
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Description
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Amount
            </th>
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Balance
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {entries.map((entry) => (
            <tr key={entry.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                {format(new Date(entry.createdAt), "MMM d, yyyy HH:mm")}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-sm">
                <span className="inline-flex items-center rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">
                  {entry.entryType.replace(/_/g, " ")}
                </span>
              </td>
              <td className="px-4 py-3 text-sm text-gray-700">{entry.description}</td>
              <td className={`px-4 py-3 whitespace-nowrap text-sm text-right font-medium ${
                entry.amountCents >= 0 ? "text-green-600" : "text-red-600"
              }`}>
                {entry.amountCents >= 0 ? "+" : ""}{formatCents(entry.amountCents)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-sm text-right text-gray-900">
                {formatCents(entry.balanceAfter)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
