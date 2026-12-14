import { MessageSquareText, Send } from "lucide-react";

export default function SMSPreview({ ownerPhone, message, onMessageChange, onSend, onMarkSent, transactionId }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-900 text-white">
          <MessageSquareText size={19} />
        </div>
        <div>
          <h2 className="font-bold text-slate-900">SMS Preview</h2>
          <p className="text-xs text-slate-500">To: {ownerPhone || "Owner number not configured"}</p>
        </div>
      </div>
      <textarea
        value={message}
        onChange={(event) => onMessageChange(event.target.value)}
        rows={8}
        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
      />
      <button
        type="button"
        onClick={onSend}
        disabled={!ownerPhone}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        <Send size={17} /> Send SMS
      </button>
      {transactionId && (
        <button
          type="button"
          onClick={onMarkSent}
          className="mt-3 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          Mark as sent manually
        </button>
      )}
      <p className="mt-3 text-xs leading-5 text-slate-500">
        Opening SMS does not confirm delivery. Manual confirmation does not verify actual delivery.
      </p>
    </section>
  );
}
