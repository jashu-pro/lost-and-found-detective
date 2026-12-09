import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ITEM_CATEGORIES = [
  "Electronics",
  "Wallets & IDs",
  "Keys & Access Cards",
  "Bags & Backpacks",
  "Books & Stationery",
  "Clothing & Accessories",
  "Water Bottles & Gear",
  "Jewelry & Watches",
  "Other",
] as const;

export const CAMPUS_LOCATIONS = [
  "Main Library (Level 1-4)",
  "Student Union & Food Court",
  "Engineering & CS Building",
  "Science & Innovation Hub",
  "Campus Recreation Center",
  "North Quad Lawn",
  "Lecture Hall Complex",
  "University Bookstore",
  "Bus Terminal & Parking A",
  "Residence Hall Common Area",
  "Other Campus Location",
] as const;

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatRelativeDate(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDateTime(iso);
  } catch {
    return iso;
  }
}

export async function withTimeout<T>(promise: Promise<T>, ms = 8000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer!);
  }
}
