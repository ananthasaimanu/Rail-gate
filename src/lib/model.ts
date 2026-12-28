export type Status = "open" | "closed" | "likely" | "unknown";

export interface Gate {
  id: string;
  name: string;
  code: string;
  locality: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  status: Status;
  /** Minutes since the sample status was reported (demo data only). */
  demoAge: number;
  /** Display order: the six Bengaluru examples come first. */
  rank: number;
}

export const STATUS_LABELS: Record<Status, string> = {
  open: "Open",
  closed: "Closed",
  likely: "Likely closed",
  unknown: "Status unknown",
};
