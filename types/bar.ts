// Planning contract only. A draft never changes the approved public edition.
export type BarChange = {
  id: string;
  barId: string;
  baseVersion: number;
  proposed: Omit<Bar, "changes" | "rating" | "version">;
  submittedBy: string;
  submittedAt: string;
  state: "pending" | "approved" | "rejected";
  checkedAt?: string;
  checkedBy?: string;
  note?: string;
};

export type Bar = {
  id: string;
  name: string;
  city: string;
  address: string;
  version: number;
  taps: { number: string; drinkId?: string; updatedAt: string }[];
  menu: { drinkId: string; priceCny?: number; volumeMl?: number; available: boolean; checkedAt: string }[];
  events: { name: string; startsAt: string; endsAt: string }[];
  rating: { count: number; average: number | null };
  approvedPhotoIds: string[];
  changes: Pick<BarChange, "id" | "checkedAt" | "baseVersion">[];
};
