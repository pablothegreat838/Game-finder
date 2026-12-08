export type FindReport = {
  id: string;
  name: string;
  price: number;
  upc: string;
  store: string;
  photoDataUrl?: string;
  submittedAt: string;
};

const reports: FindReport[] = [];

export function saveFindReport(report: FindReport): void {
  reports.push(report);
}
