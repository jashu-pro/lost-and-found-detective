import { z } from "zod";

export const reportLostSchema = z.object({
  itemName: z
    .string()
    .trim()
    .min(2, "Item name must be at least 2 characters")
    .max(120, "Item name is too long"),
  category: z.string().trim().min(2, "Please select a category"),
  description: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters describing the item")
    .max(1500, "Description is too long"),
  colour: z.string().trim().min(2, "Please enter the primary colour").max(60),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  location: z.string().trim().min(2, "Please select or enter a location"),
  eventDateTime: z.string().min(4, "Please provide date and approximate time"),
  imageUrl: z.string().url().optional().nullable().or(z.literal("")),
  contactName: z.string().trim().min(2, "Please enter your name").max(80),
  contactEmail: z.string().trim().email("Please enter a valid email address"),
  contactPhone: z.string().trim().max(30).optional().or(z.literal("")),
  privateVerificationHint: z
    .string()
    .trim()
    .min(
      5,
      "Add a private detail only the true owner would know (kept hidden from public)"
    )
    .max(400),
});

export const reportFoundSchema = z.object({
  itemName: z
    .string()
    .trim()
    .min(2, "Item name must be at least 2 characters")
    .max(120, "Item name is too long"),
  category: z.string().trim().min(2, "Please select a category"),
  description: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters describing the item")
    .max(1500, "Description is too long"),
  colour: z.string().trim().min(2, "Please enter the primary colour").max(60),
  location: z.string().trim().min(2, "Please select or enter a location"),
  eventDateTime: z.string().min(4, "Please provide date and time"),
  imageUrl: z.string().url().optional().nullable().or(z.literal("")),
  contactName: z.string().trim().min(2, "Please enter your name").max(80),
  contactEmail: z.string().trim().email("Please enter a valid email address"),
  contactPhone: z.string().trim().max(30).optional().or(z.literal("")),
  privateVerificationHint: z
    .string()
    .trim()
    .min(
      5,
      "Add a private detail you observed (e.g. lockscreen wallpaper, sticker inside) kept hidden from claimants"
    )
    .max(400),
});

export const verificationSubmissionSchema = z.object({
  matchId: z.string().min(1, "Match ID is required"),
  claimantName: z.string().trim().min(2, "Your name is required").max(80),
  claimantEmail: z.string().trim().email("Valid email is required"),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        questionText: z.string().min(1),
        answer: z.string().trim().min(1, "Please answer all questions"),
      })
    )
    .min(1, "At least one verification answer is required"),
});

export const verificationDecisionSchema = z.object({
  attemptId: z.string().min(1),
  matchId: z.string().min(1),
  decision: z.enum(["confirmed", "rejected", "recovered"]),
});
