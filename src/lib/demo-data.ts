import {
  PublicItem,
  MatchRecord,
  NotificationRecord,
  VerificationQuestion,
  VerificationAttempt,
  AgentLogRecord,
} from "@/types";

export const DEMO_LOST_ITEMS: PublicItem[] = [
  {
    id: "demo-lost-1",
    type: "lost",
    user_id: null,
    item_name: "Space Grey MacBook Pro 14-inch",
    category: "Electronics",
    description:
      "14-inch MacBook Pro in a matte black hard-shell case. Has a small university robotics club sticker on the bottom corner.",
    colour: "Space Grey",
    brand: "Apple",
    location: "Main Library (Level 1-4)",
    event_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    image_url:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80",
    ai_analysis: {
      objectType: "Laptop",
      primaryColors: ["Space Grey", "Black"],
      shape: "Rectangular clamshell",
      brandMarkings: ["Apple"],
      distinguishingFeatures: ["Matte shell", "Corner sticker"],
      condition: "Good",
      summary: "14-inch dark grey laptop with protective shell.",
    },
    status: "potential_match",
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 17).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 17).toISOString(),
  },
  {
    id: "demo-lost-2",
    type: "lost",
    user_id: null,
    item_name: "Navy Insulated Hydro Flask (32 oz)",
    category: "Water Bottles & Gear",
    description:
      "Deep navy 32 oz stainless steel water bottle with a black straw lid and a minor dent near the base.",
    colour: "Navy Blue",
    brand: "Hydro Flask",
    location: "Campus Recreation Center",
    event_at: new Date(Date.now() - 1000 * 60 * 60 * 40).toISOString(),
    image_url:
      "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80",
    status: "open",
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 39).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 39).toISOString(),
  },
  {
    id: "demo-lost-3",
    type: "lost",
    user_id: null,
    item_name: "Sony WH-1000XM5 Headphones",
    category: "Electronics",
    description:
      "Silver over-ear wireless noise-cancelling headphones inside a dark fabric zip case.",
    colour: "Silver",
    brand: "Sony",
    location: "Engineering & CS Building",
    event_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    image_url:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    status: "recovered",
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 70).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

export const DEMO_FOUND_ITEMS: PublicItem[] = [
  {
    id: "demo-found-1",
    type: "found",
    user_id: null,
    item_name: "Apple Laptop with Black Protective Case",
    category: "Electronics",
    description:
      "Found on a 3rd floor study table near the quiet zone windows. Has a dark protective sleeve/shell and a small sticker.",
    colour: "Grey / Black",
    brand: "Apple",
    location: "Main Library (Level 1-4)",
    event_at: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    image_url:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80",
    ai_analysis: {
      objectType: "Laptop",
      primaryColors: ["Grey", "Black"],
      shape: "Rectangular laptop",
      brandMarkings: ["Apple"],
      distinguishingFeatures: ["Dark case", "Study desk context"],
      condition: "Very good",
      summary: "Silver/grey laptop found at library desk.",
    },
    status: "potential_match",
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
  },
  {
    id: "demo-found-2",
    type: "found",
    user_id: null,
    item_name: "Brown Leather Cardholder Wallet",
    category: "Wallets & IDs",
    description:
      "Slim brown leather cardholder found near the coffee counter. Contains a campus transit pass.",
    colour: "Brown",
    brand: null,
    location: "Student Union & Food Court",
    event_at: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(),
    image_url:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80",
    status: "open",
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(),
  },
];

export const DEMO_MATCHES: MatchRecord[] = [
  {
    id: "demo-match-1",
    lost_item_id: "demo-lost-1",
    found_item_id: "demo-found-1",
    overall_score: 89,
    image_score: 86,
    description_score: 88,
    category_score: 100,
    location_score: 100,
    time_score: 85,
    explanation:
      "Both reports describe a 14-inch Apple MacBook in a dark/black protective shell with a sticker, lost and found on the same day at Main Library (Level 1-4).",
    image_evidence:
      "Visual analysis detected a Space Grey/Silver Apple laptop with a dark protective shell in both images.",
    status: "verification_requested",
    verification_status: "pending",
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    lost_item: DEMO_LOST_ITEMS[0],
    found_item: DEMO_FOUND_ITEMS[0],
  },
];

export const DEMO_VERIFICATION_QUESTIONS: Record<string, VerificationQuestion[]> = {
  "demo-match-1": [
    {
      id: "demo-q-1",
      match_id: "demo-match-1",
      question_text:
        "What is the exact text or emblem on the small sticker on the laptop case?",
      source: "ai_generated",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    },
    {
      id: "demo-q-2",
      match_id: "demo-match-1",
      question_text:
        "What lockscreen wallpaper or user account initials appear when the lid is opened?",
      source: "reporter_private",
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    },
  ],
};

export const DEMO_PRIVATE_ANSWERS: Record<string, string> = {
  "demo-lost-1": "Robotics Club emblem sticker on bottom-right, lockscreen is a mountain night sky",
  "demo-found-1": "Sticker says Robotics Club, lockscreen shows dark mountain stars",
};

export const DEMO_VERIFICATION_ATTEMPTS: VerificationAttempt[] = [];

export const DEMO_NOTIFICATIONS: NotificationRecord[] = [
  {
    id: "demo-notif-1",
    user_id: null,
    match_id: "demo-match-1",
    type: "potential_match",
    title: "Potential AI Match Discovered (89% heuristic score)",
    message:
      "Your reported Space Grey MacBook Pro 14-inch may match a laptop found at Main Library (Level 1-4).",
    is_read: false,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: "demo-notif-2",
    user_id: null,
    match_id: "demo-match-1",
    type: "verification_request",
    title: "Ownership Verification Ready",
    message:
      "2 private verification questions have been prepared for match demo-match-1. Complete verification to unlock handoff.",
    is_read: false,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 11).toISOString(),
  },
  {
    id: "demo-notif-3",
    user_id: null,
    match_id: null,
    type: "recovery_update",
    title: "Item Successfully Recovered",
    message:
      "Sony WH-1000XM5 Headphones were marked as recovered at Engineering & CS Building.",
    is_read: true,
    is_demo: true,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

export const DEMO_AGENT_LOGS: AgentLogRecord[] = [];
