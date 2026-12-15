import { formatCurrency } from "./formatCurrency";

export function formatIndiaDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

export function formatIndiaTime(date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

export function generateSMS(transaction) {
  const received = transaction.transactionType === "received";
  return `${received ? "Cash Received" : "Cash Paid"}: ${formatCurrency(transaction.amount)}
Total balance: ${formatCurrency(transaction.totalBalance)}
Date: ${formatIndiaDate(transaction.transactionDate)}`;
}
