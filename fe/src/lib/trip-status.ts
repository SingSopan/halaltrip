import type { TripStatus } from "@/src/types/api";

export const tripStatusLabels: Record<TripStatus, string> = {
  planning: "Dalam perencanaan",
  active: "Sedang berlangsung",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};
