/** Future server boundary. These are contracts, not connected production adapters. */
import type { Closeout, EventRecord, Guidance, Payment, Placement, Quote } from '../domain/types';
export type RevisionToken = { expectedRevision: number; idempotencyKey: string };
export type SavedEvent = { event: EventRecord; revision: number };
export interface EventGateway {
  list(signal?: AbortSignal): Promise<SavedEvent[]>;
  get(id: string, signal?: AbortSignal): Promise<SavedEvent>;
  create(
    brief: Pick<
      EventRecord,
      | 'name'
      | 'type'
      | 'date'
      | 'guests'
      | 'budget'
      | 'externalVenue'
      | 'branch'
      | 'packageName'
      | 'zones'
      | 'venue'
      | 'width'
      | 'height'
      | 'motif'
      | 'notes'
      | 'designRequest'
      | 'referenceNotes'
      | 'referenceTags'
      | 'contactName'
      | 'contactEmail'
      | 'contactPhone'
      | 'contactConsent'
    >,
  ): Promise<SavedEvent>;
  saveDesign(id: string, placements: Placement[], token: RevisionToken): Promise<SavedEvent>;
  issueQuote(id: string, token: RevisionToken): Promise<Quote>;
  approveQuote(id: string, quoteVersion: number, token: RevisionToken): Promise<SavedEvent>;
  acceptQuote(id: string, quoteVersion: number, token: RevisionToken): Promise<SavedEvent>;
  confirmAgreement(
    id: string,
    agreementVersion: number,
    documentHash: string,
    token: RevisionToken,
  ): Promise<SavedEvent>;
  acceptAmendment(id: string, amendmentId: string, token: RevisionToken): Promise<SavedEvent>;
}
export interface OperationsGateway {
  recordPayment(
    eventId: string,
    entry: Pick<Payment, 'amount' | 'type' | 'reference' | 'date'>,
    token: RevisionToken,
  ): Promise<SavedEvent>;
  verifyPayment(
    eventId: string,
    paymentId: string,
    evidenceId: string,
    token: RevisionToken,
  ): Promise<SavedEvent>;
  setReservation(
    eventId: string,
    reservation: NonNullable<EventRecord['reservation']>,
    token: RevisionToken,
  ): Promise<SavedEvent>;
  recordDelivery(
    eventId: string,
    delivery: Closeout,
    evidenceIds: string[],
    token: RevisionToken,
  ): Promise<SavedEvent>;
}
export interface GuidanceGateway {
  listApproved(eventId: string, signal?: AbortSignal): Promise<Guidance[]>;
  review(
    candidateId: string,
    decision: Pick<Guidance, 'title' | 'state' | 'finish'>,
    token: RevisionToken,
  ): Promise<Guidance>;
  recordDecision(
    eventId: string,
    guidanceId: string,
    version: number,
    action: 'Previewed' | 'Applied' | 'Dismissed',
    token: RevisionToken,
  ): Promise<void>;
}
export type CatalogEvidence = {
  itemId: string;
  ruleId?: string;
  catalogRevision: number;
  excerpt: string;
};
export type ParsedBrief = {
  fields: Partial<Pick<EventRecord, 'type' | 'guests' | 'budget' | 'motif' | 'notes'>>;
  uncertainFields: string[];
  evidence: CatalogEvidence[];
};
export interface IntelligenceGateway {
  interpret(
    input: { text: string; privateReferenceIds: string[] },
    signal?: AbortSignal,
  ): Promise<ParsedBrief>;
  explain(
    input: { eventId: string; question: string },
    signal?: AbortSignal,
  ): Promise<{ text: string; evidence: CatalogEvidence[] }>;
  requestConcept(
    input: { eventId: string; confirmedDesignVersion: number; referenceConsent: boolean },
    token: RevisionToken,
  ): Promise<{ jobId: string; status: 'queued' }>;
  conceptStatus(
    jobId: string,
    signal?: AbortSignal,
  ): Promise<{
    status: 'queued' | 'running' | 'complete' | 'failed';
    privateImageUrl?: string;
    expiresAt?: string;
  }>;
}
export interface PrivateFileGateway {
  requestUpload(input: {
    eventId: string;
    filename: string;
    contentType: 'image/jpeg' | 'image/png' | 'image/webp';
    byteSize: number;
  }): Promise<{ fileId: string; signedUploadUrl: string; expiresAt: string }>;
  signedReadUrl(fileId: string, signal?: AbortSignal): Promise<{ url: string; expiresAt: string }>;
}
