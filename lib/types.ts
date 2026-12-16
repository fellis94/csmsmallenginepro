export const SEED_VERSION = 2;

export const FLOW_STAGES = ["new", "quoted", "scheduled", "working", "done", "paid"] as const;
export const STAGES = [...FLOW_STAGES, "lost"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  new: "New",
  quoted: "Quoted",
  scheduled: "Scheduled",
  working: "Working",
  done: "Done",
  paid: "Paid",
  lost: "Lost",
};

export const PAYMENT_METHODS = ["cash", "square", "chime", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: "Cash",
  square: "Square",
  chime: "Chime",
  card: "Card",
};

export const FLIP_STAGES = ["found", "approved", "picked_up", "repaired", "listed", "sold", "passed"] as const;
export type FlipStage = (typeof FLIP_STAGES)[number];

export const FLIP_LABEL: Record<FlipStage, string> = {
  found: "Found",
  approved: "Approved",
  picked_up: "Picked up",
  repaired: "Repaired",
  listed: "Listed",
  sold: "Sold",
  passed: "Passed",
};

export const PO_STATUSES = ["draft", "sent", "received"] as const;
export type PoStatus = (typeof PO_STATUSES)[number];

export const PO_LABEL: Record<PoStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  received: "Received",
};

export const LEAD_SOURCES = [
  "Phone call",
  "Text",
  "Facebook",
  "Google",
  "Repeat customer",
  "Marketplace",
  "Referral",
] as const;

export type PartsLookupLink = {
  id: string;
  name: string;
  urlTemplate: string;
};

export function defaultPartsLookupLinks(): PartsLookupLink[] {
  return [
    {
      id: "partstree",
      name: "PartsTree",
      urlTemplate: "https://www.partstree.com/search/?term={query}&type=model",
    },
  ];
}

export type ReplyOwner = "shop" | "customer" | "none";

export type Settings = {
  shopName: string;
  laborRate: number;
  tripFee: number;
  minimumCharge: number;
  weeklyGoal: number;
  hoursLabel: string;
  serviceModel: "mobile";
  serviceArea: string;
  partsLookupLinks?: PartsLookupLink[];
  /** list uses the file's list/retail column. markup uses dealer cost times (1 + markupPercent/100). */
  priceSource?: "list" | "markup";
  markupPercent?: number;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  sample: boolean;
};

export type Equipment = {
  id: string;
  customerId: string;
  type: string;
  year: number | null;
  make: string;
  model: string;
  serial: string;
  sample: boolean;
};

export type JobPart = {
  id: string;
  partId: string | null;
  partNumber: string;
  description: string;
  qty: number;
  unitCost: number;
  unitPrice: number;
};

export type Payment = {
  id: string;
  amount: number;
  method: PaymentMethod;
  date: string;
};

export type Job = {
  id: string;
  customerId: string;
  equipmentIds: string[];
  title: string;
  stage: Stage;
  leadSource: string;
  serviceAddress: string;
  nextReplyBy: ReplyOwner;
  nextReplySince: string | null;
  laborHours: number;
  parts: JobPart[];
  quotedAmount: number | null;
  invoiceAmount: number | null;
  invoiceDate: string | null;
  payments: Payment[];
  notes: string;
  createdOn: string;
  completedOn: string | null;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  updatedOn?: string | null;
  sample: boolean;
};

export type Part = {
  id: string;
  vendorId: string;
  partNumber: string;
  description: string;
  category: string;
  dealerCost: number;
  listPrice: number;
  onHand: number;
  reorderPoint: number;
  reorderQty: number;
  leadTimeDays: number | null;
  sample: boolean;
};

export type VendorStatus = "active" | "onboarding" | "unconfirmed" | "collections";

export type Vendor = {
  id: string;
  name: string;
  aliases: string[];
  kind: string;
  website: string | null;
  address: string | null;
  orderHow: string;
  accountNumber: string | null;
  program: string | null;
  repName: string | null;
  repPhone: string | null;
  repEmail: string | null;
  secondaryContact: string | null;
  status: VendorStatus;
  terms: string;
  minimumNote: string | null;
  leadTime: string;
  cutoff: string | null;
  shippingNote: string;
  returnsNote: string | null;
  notes: string;
  confirmed: boolean;
};

export type PoLine = {
  id: string;
  partId: string | null;
  partNumber: string;
  description: string;
  qty: number;
  unitCost: number;
  jobId: string | null;
  flipId: string | null;
};

export type PurchaseOrder = {
  id: string;
  vendorId: string;
  number: string;
  status: PoStatus;
  createdOn: string;
  sentOn: string | null;
  receivedOn: string | null;
  freight: number;
  lines: PoLine[];
  notes: string;
  sample: boolean;
};

export type FlipPart = {
  id: string;
  partId: string | null;
  partNumber: string;
  description: string;
  qty: number;
  unitCost: number;
};

export type Flip = {
  id: string;
  title: string;
  stage: FlipStage;
  foundOn: string;
  soldOn: string | null;
  purchaseCost: number;
  laborHours: number;
  listedPrice: number | null;
  salePrice: number | null;
  parts: FlipPart[];
  notes: string;
  sample: boolean;
};

export type Approval = {
  id: string;
  kind: "reply" | "flip" | "invoice";
  title: string;
  detail: string;
  status: "pending" | "approved" | "passed";
  createdOn: string;
  relatedId: string | null;
  sample: boolean;
};

export type ShopState = {
  seedVersion: typeof SEED_VERSION;
  settings: Settings;
  customers: Customer[];
  equipment: Equipment[];
  jobs: Job[];
  parts: Part[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  flips: Flip[];
  approvals: Approval[];
};

export const CONFIRMED_HOURS = "9:00 AM – 5:00 PM, Monday through Saturday";

export function defaultSettings(): Settings {
  return {
    shopName: "Crafted Steel Mechanics",
    laborRate: 120,
    tripFee: 40,
    minimumCharge: 160,
    weeklyGoal: 1500,
    hoursLabel: CONFIRMED_HOURS,
    serviceModel: "mobile",
    serviceArea: "Smithville / Kearney, MO",
    partsLookupLinks: defaultPartsLookupLinks(),
    priceSource: "list",
    markupPercent: 0,
  };
}
