export type Role = 'customer' | 'owner';
export type View =
  'overview' | 'events' | 'create' | 'studio' | 'quotes' | 'agreements' | 'analytics' | 'payments';
export type Placement = {
  id: string;
  itemId: string;
  x: number;
  y: number;
  rotation: number;
  customColor?: string;
  chairColor?: string;
  cushionColor?: string;
  chairCount?: number;
  tableNumber?: number;
  locked?: boolean;
  finish?:
    | 'Ivory'
    | 'Sage'
    | 'Blush'
    | 'Champagne'
    | 'Terracotta'
    | 'Dusty Rose'
    | 'Dusty Blue'
    | 'Forest'
    | 'Bordeaux'
    | 'Midnight';
  legacyFootprint?: boolean;
};
export type RoomZone = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};
export type CatalogItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  width: number;
  height: number;
  seats: number;
  shape: 'circle' | 'rect';
  color: string;
  description: string;
};
export type QuoteLine = { itemId: string; label: string; quantity: number; unitPrice: number };
export type Snapshot = {
  version: number;
  width: number;
  height: number;
  zones?: RoomZone[];
  placements: Placement[];
};
export type ReviewStatus = 'Verified' | 'Pending' | 'Disputed';
export type Closeout = {
  date: string;
  status: ReviewStatus;
  actual: Placement[];
  evidence: string;
  cause: string;
  extraCost?: number;
  costs?: { materials: number; labor: number; transport: number };
};
export type GuidanceLog = {
  id: string;
  version: number;
  action: 'Previewed' | 'Applied' | 'Dismissed';
  at: string;
  items: string[];
};
export type Quote = {
  snapshot?: Snapshot;
  brief?: {
    name: string;
    date: string;
    guests: number;
    venue: string;
    type: string;
    motif: string;
  };
  reply?: 'Revision requested' | 'Declined';
  comment?: string;
  understood?: boolean;
  version: number;
  designVersion: number;
  lines: QuoteLine[];
  total: number;
  ownerApproved: boolean;
  customerAccepted: boolean;
  createdAt: string;
};
export type Agreement = {
  version: number;
  quote: Quote;
  design: {
    version: number;
    width: number;
    height: number;
    zones?: RoomZone[];
    placements: Placement[];
  };
  ownerSigned: boolean;
  customerSigned: boolean;
  signedAt?: string;
};
export type Amendment = {
  id: string;
  baseVersion: number;
  requestedOn?: string;
  changedPlacements?: Placement[];
  exception?: string;
  action?: 'Add' | 'Remove';
  itemId: string;
  quantity: number;
  placements: Placement[];
  reason: string;
  initiator: Role;
  reviewedReason: string;
  status: 'pending' | 'approved' | 'accepted' | 'declined';
  delta: number;
  createdAt: string;
};
export type Payment = {
  id: string;
  amount: number;
  type: 'Reservation fee' | 'Installment' | 'Balance';
  reference: string;
  verified: boolean;
  date: string;
};
export type DesignOption = {
  id: string;
  baseVersion: number;
  itemId: string;
  quantity: number;
  placements: Placement[];
  price: number;
  discount: number;
  labor: number;
  transport: number;
  status: 'Offered' | 'Applied' | 'Dismissed' | 'Superseded';
  at: string;
};
export type EventRecord = {
  options?: DesignOption[];
  id: string;
  name: string;
  type: string;
  date: string;
  guests: number;
  budget: number;
  venue: string;
  width: number;
  height: number;
  zones?: RoomZone[];
  branch?: string;
  externalVenue?: string;
  packageName?: string;
  designRequest?: string;
  requestReviewed?: string;
  referenceTags?: string;
  referenceNotes?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  contactConsent?: boolean;
  venueUse?: string;
  inspirationLinks?: string[];
  preferredContact?: 'Email' | 'Phone' | 'Either';
  remotePhotoIds?: string[];
  remoteVersion?: number;
  syncDirty?: boolean;
  submissionReference?: string;
  reservation?: {
    date: string;
    venue: string;
    branch: string;
    status: 'Held' | 'Confirmed' | 'Released';
    note: string;
    at: string;
  };
  motif: string;
  palette?: string[];
  notes: string;
  briefConfirmed: boolean;
  inquiryDate?: string;
  closeout?: Closeout;
  guidanceLog?: GuidanceLog[];
  placements: Placement[];
  designVersion: number;
  quote?: Quote;
  agreement?: Agreement;
  baseline?: Agreement;
  amendments: Amendment[];
  payments: Payment[];
  activity: { text: string; at: string }[];
};
export type Guidance = {
  id: string;
  title: string;
  items: string[];
  count: number;
  population: number;
  period: string;
  publishedAt: string;
  version?: number;
  state?: 'Published' | 'Rejected' | 'Withdrawn';
  sources?: string[];
  basis?: string;
  finish?: Placement['finish'];
};
export type AppState = {
  schema: 1;
  measuredCatalog?: boolean;
  guidance?: Guidance[];
  guidanceHistory?: Guidance[];
  events: EventRecord[];
  selectedId: string;
  role: Role;
};
