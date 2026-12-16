import { jobBalance, priceQuote, refreshQuote } from "@/lib/money";
import { chicagoToday, round2 } from "@/lib/format";
import type {
  Customer,
  Equipment,
  Flip,
  Job,
  JobPart,
  Part,
  PaymentMethod,
  PurchaseOrder,
  Settings,
  ShopState,
  Stage,
  Vendor,
} from "@/lib/types";

export function nid(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function mapJob(state: ShopState, jobId: string, update: (job: Job) => Job): ShopState {
  return {
    ...state,
    jobs: state.jobs.map((job) => (job.id === jobId ? { ...update(job), updatedOn: chicagoToday() } : job)),
  };
}

function adjustStock(state: ShopState, partId: string | null, delta: number): ShopState {
  if (!partId || delta === 0) return state;
  return {
    ...state,
    parts: state.parts.map((part) => (part.id === partId ? { ...part, onHand: round2(part.onHand + delta) } : part)),
  };
}

function nextPoNumber(state: ShopState): string {
  const numbers = state.purchaseOrders.map((order) => {
    const match = /PO-(\d+)/.exec(order.number);
    return match ? Number(match[1]) : 1000;
  });
  return `PO-${Math.max(1000, ...numbers, 1000) + 1}`;
}

function numberOr(value: number | undefined, fallback: number, min = 0): number {
  if (value == null || !Number.isFinite(value)) return fallback;
  return Math.max(min, value);
}

export function addVendor(state: ShopState, vendor: Vendor): ShopState {
  return { ...state, vendors: [vendor, ...state.vendors.filter((item) => item.id !== vendor.id)] };
}

export function saveSettings(state: ShopState, patch: Partial<Settings>): ShopState {
  const settings: Settings = {
    ...state.settings,
    ...patch,
    serviceModel: "mobile",
    laborRate: numberOr(patch.laborRate, state.settings.laborRate, 0),
    tripFee: numberOr(patch.tripFee, state.settings.tripFee),
    minimumCharge: numberOr(patch.minimumCharge, state.settings.minimumCharge),
    weeklyGoal: numberOr(patch.weeklyGoal, state.settings.weeklyGoal),
    hoursLabel: patch.hoursLabel?.trim() || state.settings.hoursLabel,
    serviceArea: patch.serviceArea?.trim() || state.settings.serviceArea,
  };
  return { ...state, settings, jobs: state.jobs.map((job) => refreshQuote(job, settings)) };
}

export function updateCustomer(
  state: ShopState,
  customerId: string,
  patch: Partial<Pick<Customer, "name" | "phone" | "email" | "address" | "notes">>,
): ShopState {
  const current = state.customers.find((customer) => customer.id === customerId);
  if (!current) return state;
  const name = patch.name == null ? current.name : patch.name.trim();
  if (!name) return state;
  return {
    ...state,
    customers: state.customers.map((customer) =>
      customer.id === customerId
        ? {
            ...customer,
            name,
            phone: patch.phone == null ? customer.phone : patch.phone.trim(),
            email: patch.email == null ? customer.email : patch.email.trim(),
            address: patch.address == null ? customer.address : patch.address.trim(),
            notes: patch.notes == null ? customer.notes : patch.notes.trim(),
          }
        : customer,
    ),
  };
}

export function updateEquipment(
  state: ShopState,
  equipmentId: string,
  patch: Partial<Pick<Equipment, "type" | "year" | "make" | "model" | "serial">>,
): ShopState {
  const current = state.equipment.find((item) => item.id === equipmentId);
  if (!current) return state;
  const make = patch.make == null ? current.make : patch.make.trim();
  const model = patch.model == null ? current.model : patch.model.trim();
  if (!make || !model) return state;
  return {
    ...state,
    equipment: state.equipment.map((item) =>
      item.id === equipmentId
        ? {
            ...item,
            type: patch.type == null ? item.type : patch.type.trim() || "Equipment",
            year: patch.year === undefined ? item.year : patch.year,
            make,
            model,
            serial: patch.serial == null ? item.serial : patch.serial.trim(),
          }
        : item,
    ),
  };
}

export function updateJobLine(
  state: ShopState,
  jobId: string,
  lineId: string,
  patch: Partial<Pick<JobPart, "partNumber" | "description" | "qty" | "unitPrice" | "unitCost">>,
): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  const line = job?.parts.find((item) => item.id === lineId);
  if (!job || !line || job.stage === "paid") return state;
  const qty = patch.qty == null ? line.qty : patch.qty;
  const description = patch.description == null ? line.description : patch.description.trim();
  if (!description || !Number.isFinite(qty) || qty <= 0) return state;
  const unitPrice = patch.unitPrice == null || !Number.isFinite(patch.unitPrice) ? line.unitPrice : Math.max(0, patch.unitPrice);
  const unitCost = patch.unitCost == null || !Number.isFinite(patch.unitCost) ? line.unitCost : Math.max(0, patch.unitCost);
  const next = line.partId ? adjustStock(state, line.partId, line.qty - qty) : state;
  return mapJob(next, jobId, (current) => {
    const parts = current.parts.map((item) =>
      item.id === lineId
        ? { ...item, partNumber: patch.partNumber == null ? item.partNumber : patch.partNumber.trim(), description, qty, unitPrice, unitCost }
        : item,
    );
    const priced = refreshQuote({ ...current, parts }, next.settings);
    if (priced.invoiceAmount == null) return priced;
    return { ...priced, invoiceAmount: priceQuote(priced, next.settings).total, quotedAmount: priceQuote(priced, next.settings).total };
  });
}

export function deleteJob(state: ShopState, jobId: string): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job) return state;
  let next = state;
  for (const line of job.parts) {
    if (line.partId) next = adjustStock(next, line.partId, line.qty);
  }
  return { ...next, jobs: next.jobs.filter((item) => item.id !== jobId) };
}

export function addCustomer(state: ShopState, customer: Customer): ShopState {
  return { ...state, customers: [customer, ...state.customers] };
}

export function addEquipment(state: ShopState, equipment: Equipment): ShopState {
  return { ...state, equipment: [...state.equipment, equipment] };
}

export function logLead(
  state: ShopState,
  input: {
    jobId: string;
    customerId: string | null;
    customer: Customer | null;
    equipmentIds: string[];
    equipment: Equipment | null;
    problem: string;
    leadSource: string;
    today: string;
  },
): ShopState {
  let next = state;
  let customerId = input.customerId;
  if (input.customer) {
    next = addCustomer(next, input.customer);
    customerId = input.customer.id;
  }
  if (!customerId) return state;
  const equipmentIds = [...input.equipmentIds];
  if (input.equipment) {
    if (input.equipment.customerId !== customerId) return state;
    next = addEquipment(next, input.equipment);
    if (!equipmentIds.includes(input.equipment.id)) equipmentIds.push(input.equipment.id);
  }
  const owned = new Set(next.equipment.filter((item) => item.customerId === customerId).map((item) => item.id));
  const customer = next.customers.find((item) => item.id === customerId);
  const job: Job = {
    id: input.jobId,
    customerId,
    equipmentIds: equipmentIds.filter((id) => owned.has(id)),
    title: input.problem.trim() || "New lead",
    stage: "new",
    leadSource: input.leadSource || "Phone call",
    serviceAddress: customer?.address ?? "",
    nextReplyBy: "shop",
    nextReplySince: input.today,
    laborHours: 0,
    parts: [],
    quotedAmount: null,
    invoiceAmount: null,
    invoiceDate: null,
    payments: [],
    notes: "",
    createdOn: input.today,
    completedOn: null,
    updatedOn: input.today,
    sample: false,
  };
  return { ...next, jobs: [job, ...next.jobs] };
}

export function buildQuote(state: ShopState, jobId: string): ShopState {
  return mapJob(state, jobId, (job) => {
    if (job.invoiceAmount != null || job.stage === "paid" || job.stage === "lost") return job;
    const quoted = refreshQuote({ ...job, stage: "quoted" }, state.settings);
    return { ...quoted, stage: "quoted", nextReplyBy: "shop", nextReplySince: job.nextReplySince };
  });
}

export function startQuotedJob(
  state: ShopState,
  input: Parameters<typeof logLead>[1],
): ShopState {
  const withLead = logLead(state, input);
  if (withLead === state) return state;
  return buildQuote(withLead, input.jobId);
}

export function markLost(state: ShopState, jobId: string): ShopState {
  return mapJob(state, jobId, (job) => {
    if (job.invoiceAmount != null || job.stage === "paid") return job;
    return { ...job, stage: "lost", nextReplyBy: "none" };
  });
}

export function scheduleJob(state: ShopState, jobId: string, date: string, time: string): ShopState {
  if (!date) return state;
  return mapJob(state, jobId, (job) => {
    if (job.invoiceAmount != null || job.stage === "paid" || job.stage === "lost") return job;
    return refreshQuote(
      { ...job, stage: "scheduled", scheduledDate: date, scheduledTime: time || null, nextReplyBy: "none" },
      state.settings,
    );
  });
}

export function startJob(state: ShopState, jobId: string): ShopState {
  return mapJob(state, jobId, (job) => {
    if (job.stage !== "scheduled" || job.invoiceAmount != null) return job;
    return { ...job, stage: "working" };
  });
}

export function setJobEquipment(state: ShopState, jobId: string, equipmentIds: string[], equipment: Equipment | null): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job) return state;
  let next = state;
  if (equipment) {
    if (equipment.customerId !== job.customerId) return state;
    next = addEquipment(next, equipment);
  }
  const owned = new Set(next.equipment.filter((item) => item.customerId === job.customerId).map((item) => item.id));
  const ids = [...equipmentIds, ...(equipment ? [equipment.id] : [])].filter((id, index, all) => owned.has(id) && all.indexOf(id) === index);
  return mapJob(next, jobId, (current) => ({ ...current, equipmentIds: ids }));
}

export function updateJob(
  state: ShopState,
  jobId: string,
  patch: Partial<Pick<Job, "title" | "leadSource" | "serviceAddress" | "nextReplyBy" | "nextReplySince" | "laborHours" | "notes" | "scheduledDate" | "scheduledTime">>,
): ShopState {
  return mapJob(state, jobId, (job) => {
    const nextPatch = job.invoiceAmount != null ? { ...patch, laborHours: undefined } : patch;
    const next: Job = {
      ...job,
      ...nextPatch,
      laborHours: nextPatch.laborHours == null ? job.laborHours : Math.max(0, nextPatch.laborHours),
    };
    return refreshQuote(next, state.settings);
  });
}

export function addPartToJob(state: ShopState, jobId: string, partId: string, qty: number): ShopState {
  const part = state.parts.find((item) => item.id === partId);
  const job = state.jobs.find((item) => item.id === jobId);
  if (!part || !job || qty <= 0 || job.invoiceAmount != null || job.stage === "paid") return state;
  const withStock = adjustStock(state, part.id, -qty);
  return mapJob(withStock, jobId, (current) => {
    const existing = current.parts.find((line) => line.partId === part.id);
    const parts = existing
      ? current.parts.map((line) => (line.partId === part.id ? { ...line, qty: line.qty + qty } : line))
      : [
          ...current.parts,
          {
            id: nid("line"),
            partId: part.id,
            partNumber: part.partNumber,
            description: part.description,
            qty,
            unitCost: part.dealerCost,
            unitPrice: part.listPrice,
          },
        ];
    return refreshQuote({ ...current, parts }, state.settings);
  });
}

export function addManualJobPart(
  state: ShopState,
  jobId: string,
  input: {
    partNumber: string;
    description: string;
    qty: number;
    unitPrice: number;
    unitCost: number | null;
    vendorName: string;
    saveToBook: boolean;
    orderIt: boolean;
    today: string;
  },
): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  const description = input.description.trim();
  const partNumber = input.partNumber.trim();
  if (!job || !description || input.qty <= 0 || job.invoiceAmount != null || job.stage === "paid") return state;
  let next = state;
  let partId: string | null = null;
  const cost = input.unitCost != null && Number.isFinite(input.unitCost) ? Math.max(0, input.unitCost) : 0;
  const price = Number.isFinite(input.unitPrice) ? Math.max(0, input.unitPrice) : 0;
  const vendorName = input.vendorName.trim();
  if (input.saveToBook || input.orderIt) {
    let vendor = vendorName
      ? next.vendors.find((item) => item.name.toLowerCase() === vendorName.toLowerCase())
      : undefined;
    if (!vendor && (input.saveToBook || input.orderIt)) {
      const created: Vendor = {
        id: nid("ven"),
        name: vendorName || (input.orderIt ? "Supplier" : "Price book"),
        aliases: [],
        kind: "Supplier",
        website: null,
        address: null,
        orderHow: "",
        accountNumber: null,
        program: null,
        repName: null,
        repPhone: null,
        repEmail: null,
        secondaryContact: null,
        status: "active",
        terms: "",
        minimumNote: null,
        leadTime: "",
        cutoff: null,
        shippingNote: "",
        returnsNote: null,
        notes: "",
        confirmed: true,
      };
      next = addVendor(next, created);
      vendor = created;
    }
    if (vendor) {
      const existing = next.parts.find(
        (part) => part.vendorId === vendor.id && partNumber && part.partNumber.toLowerCase() === partNumber.toLowerCase(),
      );
      if (existing) partId = existing.id;
      else {
        partId = nid("part");
        next = addManualPart(next, {
          id: partId,
          vendorId: vendor.id,
          partNumber: partNumber || description.slice(0, 24),
          description,
          category: "Manual",
          dealerCost: cost,
          listPrice: price,
          onHand: 0,
          reorderPoint: 0,
          reorderQty: 1,
          leadTimeDays: null,
          sample: false,
        });
      }
    }
  }
  const alreadyStocked = state.parts.some((part) => part.id === partId);
  if (alreadyStocked && partId && !input.orderIt) next = adjustStock(next, partId, -input.qty);
  if (input.orderIt && partId) next = addPartToVendorDraft(next, partId, input.qty, jobId, input.today);
  return mapJob(next, jobId, (current) =>
    refreshQuote(
      {
        ...current,
        parts: [
          ...current.parts,
          { id: nid("line"), partId, partNumber, description, qty: input.qty, unitCost: cost, unitPrice: price },
        ],
      },
      next.settings,
    ),
  );
}

export function removeJobPart(state: ShopState, jobId: string, lineId: string): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job || job.invoiceAmount != null) return state;
  const line = job.parts.find((item) => item.id === lineId);
  if (!line) return state;
  const withStock = adjustStock(state, line.partId, line.qty);
  return mapJob(withStock, jobId, (current) =>
    refreshQuote({ ...current, parts: current.parts.filter((item) => item.id !== lineId) }, state.settings),
  );
}

export function convertToInvoice(state: ShopState, jobId: string, today: string): ShopState {
  return mapJob(state, jobId, (job) => {
    if (job.stage === "paid" || job.invoiceAmount != null) return job;
    const total = refreshQuote({ ...job, stage: "quoted" }, state.settings).quotedAmount ?? 0;
    return {
      ...job,
      stage: "done",
      quotedAmount: job.quotedAmount ?? total,
      invoiceAmount: total,
      invoiceDate: job.invoiceDate ?? today,
      completedOn: job.completedOn ?? today,
    };
  });
}

export function reopenQuote(state: ShopState, jobId: string): ShopState {
  return mapJob(state, jobId, (job) => {
    if (job.payments.length > 0 || job.invoiceAmount == null) return job;
    return refreshQuote({ ...job, stage: "quoted", invoiceAmount: null, invoiceDate: null }, state.settings);
  });
}

export function markPaid(state: ShopState, jobId: string, method: PaymentMethod, today: string): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job || job.invoiceAmount == null) return state;
  const paid = job.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = round2(job.invoiceAmount - paid);
  if (balance <= 0) return state;
  return mapJob(state, jobId, (current) => ({
    ...current,
    stage: "paid",
    completedOn: current.completedOn ?? today,
    payments: [...current.payments, { id: nid("pay"), amount: balance, method, date: today }],
  }));
}

function clearLost(state: ShopState, jobId: string): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job || job.stage !== "lost") return state;
  return mapJob(state, jobId, (current) => ({ ...current, stage: "new" }));
}

/** Move a job to `stage`, with the same quote, schedule, invoice, and payment updates as the step buttons. */
export function setJobStage(
  state: ShopState,
  jobId: string,
  stage: Stage,
  today: string,
  method: PaymentMethod = "cash",
): ShopState {
  const job = state.jobs.find((item) => item.id === jobId);
  if (!job || job.stage === stage) return state;

  if (stage === "paid") {
    const invoiced = job.invoiceAmount == null ? convertToInvoice(state, jobId, today) : state;
    const current = invoiced.jobs.find((item) => item.id === jobId);
    if (!current) return invoiced;
    if (jobBalance(current) > 0) return markPaid(invoiced, jobId, method, today);
    if (current.stage === "paid") return invoiced;
    return mapJob(invoiced, jobId, (item) => ({
      ...item,
      stage: "paid",
      completedOn: item.completedOn ?? today,
    }));
  }

  if (stage === "done") return convertToInvoice(state, jobId, today);

  const onTheBooks = job.invoiceAmount != null || job.stage === "paid";
  if (stage === "lost") return markLost(state, jobId);
  if (onTheBooks) return state;

  if (stage === "quoted") return buildQuote(clearLost(state, jobId), jobId);
  if (stage === "scheduled") {
    const ready = clearLost(state, jobId);
    const current = ready.jobs.find((item) => item.id === jobId) ?? job;
    return scheduleJob(ready, jobId, current.scheduledDate || today, current.scheduledTime ?? "");
  }
  if (stage === "working") {
    if (job.stage === "scheduled") return startJob(state, jobId);
    return mapJob(state, jobId, (current) => ({ ...current, stage: "working" }));
  }

  return mapJob(state, jobId, (current) => refreshQuote({ ...current, stage: "new" }, state.settings));
}

export function resolveApproval(state: ShopState, approvalId: string, status: "approved" | "passed", today: string): ShopState {
  const approval = state.approvals.find((item) => item.id === approvalId);
  if (!approval || approval.status !== "pending") return state;
  let next: ShopState = {
    ...state,
    approvals: state.approvals.map((item) => (item.id === approvalId ? { ...item, status } : item)),
  };
  if (!approval.relatedId) return next;
  if (approval.kind === "flip") {
    next = {
      ...next,
      flips: next.flips.map((flip) => {
        if (flip.id !== approval.relatedId) return flip;
        if (status === "passed") return { ...flip, stage: "passed" };
        return flip.stage === "found" ? { ...flip, stage: "approved" } : flip;
      }),
    };
  }
  if (approval.kind === "reply" && status === "approved") {
    next = mapJob(next, approval.relatedId, (job) => ({ ...job, nextReplyBy: "customer", nextReplySince: today }));
  }
  if (approval.kind === "invoice" && status === "approved") {
    next = convertToInvoice(next, approval.relatedId, today);
  }
  return next;
}

export function addPartToVendorDraft(state: ShopState, partId: string, qty: number, jobId: string | null, today: string): ShopState {
  const part = state.parts.find((item) => item.id === partId);
  if (!part || qty <= 0) return state;
  const existingDraft = state.purchaseOrders.find((order) => order.vendorId === part.vendorId && order.status === "draft");
  const draft: PurchaseOrder = existingDraft ?? {
    id: nid("po"),
    vendorId: part.vendorId,
    number: nextPoNumber(state),
    status: "draft",
    createdOn: today,
    sentOn: null,
    receivedOn: null,
    freight: 0,
    lines: [],
    notes: "",
    sample: false,
  };
  const orders = existingDraft ? state.purchaseOrders : [draft, ...state.purchaseOrders];
  return {
    ...state,
    purchaseOrders: orders.map((order) => {
      if (order.id !== draft.id) return order;
      const existing = order.lines.find((line) => line.partId === part.id && line.jobId === jobId);
      const lines = existing
        ? order.lines.map((line) => (line.id === existing.id ? { ...line, qty: line.qty + qty } : line))
        : [
            ...order.lines,
            {
              id: nid("pol"),
              partId: part.id,
              partNumber: part.partNumber,
              description: part.description,
              qty,
              unitCost: part.dealerCost,
              jobId,
              flipId: null,
            },
          ];
      return { ...order, lines };
    }),
  };
}

export function markPoSent(state: ShopState, poId: string, today: string): ShopState {
  return {
    ...state,
    purchaseOrders: state.purchaseOrders.map((order) => {
      if (order.id !== poId || order.status !== "draft" || order.lines.length === 0) return order;
      return { ...order, status: "sent", sentOn: today };
    }),
  };
}

export function markPoReceived(state: ShopState, poId: string, today: string): ShopState {
  const order = state.purchaseOrders.find((item) => item.id === poId);
  if (!order || order.status !== "sent") return state;
  let parts = state.parts;
  for (const line of order.lines) {
    const index = parts.findIndex(
      (part) => part.id === line.partId || (part.vendorId === order.vendorId && part.partNumber === line.partNumber),
    );
    if (index === -1) continue;
    parts = parts.map((part, partIndex) => (partIndex === index ? { ...part, onHand: round2(part.onHand + line.qty) } : part));
  }
  return {
    ...state,
    parts,
    purchaseOrders: state.purchaseOrders.map((item) =>
      item.id === poId ? { ...item, status: "received", receivedOn: today, sentOn: item.sentOn ?? today } : item,
    ),
  };
}

export function reorderLowStock(state: ShopState, today: string): ShopState {
  return state.parts.reduce((next, part) => {
    if (part.onHand > part.reorderPoint) return next;
    return addPartToVendorDraft(next, part.id, Math.max(part.reorderQty, 1), null, today);
  }, state);
}

export function updatePart(
  state: ShopState,
  partId: string,
  patch: { onHand?: number; reorderPoint?: number; reorderQty?: number },
): ShopState {
  return {
    ...state,
    parts: state.parts.map((part) => {
      if (part.id !== partId) return part;
      return {
        ...part,
        onHand: patch.onHand == null || !Number.isFinite(patch.onHand) ? part.onHand : patch.onHand,
        reorderPoint: patch.reorderPoint == null ? part.reorderPoint : Math.max(0, patch.reorderPoint),
        reorderQty: patch.reorderQty == null ? part.reorderQty : Math.max(0, patch.reorderQty),
      };
    }),
  };
}

export function addManualPart(state: ShopState, part: Part): ShopState {
  return { ...state, parts: [part, ...state.parts] };
}

export function addFlip(state: ShopState, flip: Flip): ShopState {
  return { ...state, flips: [flip, ...state.flips] };
}

export function updateFlip(
  state: ShopState,
  flipId: string,
  patch: Partial<Pick<Flip, "title" | "stage" | "purchaseCost" | "laborHours" | "listedPrice" | "salePrice" | "notes" | "soldOn">>,
  today: string,
): ShopState {
  return {
    ...state,
    flips: state.flips.map((flip) => {
      if (flip.id !== flipId) return flip;
      const next = { ...flip, ...patch };
      if (next.stage === "sold") {
        next.soldOn = next.soldOn ?? today;
        if (next.salePrice == null) next.salePrice = next.listedPrice;
      }
      if (patch.purchaseCost != null) next.purchaseCost = Math.max(0, patch.purchaseCost);
      if (patch.laborHours != null) next.laborHours = Math.max(0, patch.laborHours);
      return next;
    }),
  };
}

export function addPartToFlip(state: ShopState, flipId: string, partId: string, qty: number): ShopState {
  const part = state.parts.find((item) => item.id === partId);
  const flip = state.flips.find((item) => item.id === flipId);
  if (!part || !flip || qty <= 0 || flip.stage === "sold" || flip.stage === "passed") return state;
  const withStock = adjustStock(state, part.id, -qty);
  return {
    ...withStock,
    flips: withStock.flips.map((item) => {
      if (item.id !== flipId) return item;
      const existing = item.parts.find((line) => line.partId === part.id);
      const parts = existing
        ? item.parts.map((line) => (line.partId === part.id ? { ...line, qty: line.qty + qty } : line))
        : [
            ...item.parts,
            {
              id: nid("fpart"),
              partId: part.id,
              partNumber: part.partNumber,
              description: part.description,
              qty,
              unitCost: part.dealerCost,
            },
          ];
      return { ...item, parts };
    }),
  };
}

export function startQuote(
  state: ShopState,
  input: {
    jobId: string;
    customerId: string | null;
    customer: Customer | null;
    equipmentIds: string[];
    equipment: Equipment | null;
    problem: string;
    leadSource: string;
    today: string;
    partId: string | null;
    qty: number;
  },
): ShopState {
  let next = logLead(state, input);
  next = mapJob(next, input.jobId, (job) => refreshQuote({ ...job, stage: "quoted", laborHours: 1 }, next.settings));
  if (input.partId) next = addPartToJob(next, input.jobId, input.partId, Math.max(1, input.qty));
  return next;
}
