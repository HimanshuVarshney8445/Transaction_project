import { formatIndiaDate, formatIndiaTime } from "../utils/generateSMS";

const statusLabels = {
  not_started: ["Not Started", "bg-slate-100 text-slate-600"],
  pending_confirmation: ["Pending Confirmation", "bg-amber-100 text-amber-700"],
  marked_sent: ["Marked Sent", "bg-emerald-100 text-emerald-700"],
};

export default function TransactionTable({ transactions, onDelete, compact = false }) {
  if (!transactions?.length) {
    return <div className="py-12 text-center text-sm text-slate-500">No transactions found.</div>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wide text-slate-400">
            <th className="px-5 py-3">Transaction</th>
            {!compact && <th className="px-5 py-3">ID</th>}
            <th className="px-5 py-3">Person</th>
            {!compact && <th className="px-5 py-3">Description</th>}
            <th className="px-5 py-3 text-right">Amount</th>
            <th className="px-5 py-3">Date & Time</th>
            <th className="px-5 py-3">SMS</th>
            {!compact && <th className="px-5 py-3"></th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((item) => {
            const status = statusLabels[item.smsStatus] || statusLabels.not_started;
            return (
              <tr key={item._id} className="border-b border-slate-100 last:border-0">
                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      item.transactionType === "received"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {item.transactionType === "received" ? "Received" : "Paid"}
                  </span>
                </td>
                {!compact && <td className="px-5 py-4 font-mono text-xs text-slate-400">{item._id.slice(-8)}</td>}
                <td className="px-5 py-4 font-semibold text-slate-800">{item.personName}</td>
                {!compact && <td className="max-w-xs truncate px-5 py-4 text-sm text-slate-500">{item.description}</td>}
                <td className={`px-5 py-4 text-right font-bold ${item.transactionType === "received" ? "text-emerald-600" : "text-red-600"}`}>
                  {item.transactionType === "received" ? "+" : "-"}₹{Number(item.amount).toLocaleString("en-IN")}
                </td>
                <td className="px-5 py-4 text-sm text-slate-600">
                  <div>{formatIndiaDate(item.transactionDate)}</div>
                  <div className="mt-0.5 text-xs text-slate-400">{formatIndiaTime(item.transactionDate)}</div>
                </td>
                <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${status[1]}`}>{status[0]}</span></td>
                {!compact && (
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => onDelete?.(item._id)} className="text-xs font-bold text-slate-400 hover:text-red-600">Delete</button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
