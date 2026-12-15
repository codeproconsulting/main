export type DocumentEmailPreview = {
  kind: "preview";
  category: string;
  to: string;
  subject: string;
  text: string;
  zone: string;
  scheduledAt: string;
  expiresAt: number;
  previous: string;
  approval: string;
  caseVersion: number;
  version: number;
};
export type DocumentEmailStatus = {
  kind: "status";
  category: string;
  requestId?: string;
  requestedAt?: string;
  canCancel: boolean;
  canRequest: boolean;
  status:
    | "none"
    | "queued"
    | "cancelled"
    | "accepted"
    | "delivered"
    | "bounced"
    | "complained"
    | "failed"
    | "review"
    | "suppressed";
  nextAt?: string;
  started?: boolean;
};
export type DocumentEmailResult = DocumentEmailPreview | DocumentEmailStatus;
type Config = { from: string; secret: string; versioning: boolean };
export function documentEmailConfig(env: NodeJS.ProcessEnv): Config | null;
export function documentEmailService(options: {
  api: (path: string, method?: string, body?: unknown) => Promise<unknown>;
  database: string;
  config: Config;
  clock?: () => number;
}): {
  request: (args: {
    actorId: string;
    role: string;
    caseId: string;
    leadId: string;
    input: unknown;
  }) => Promise<DocumentEmailResult>;
};
