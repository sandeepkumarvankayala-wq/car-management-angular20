export type CarStatus = 'Draft' | 'Submitted' | 'Assigned' | 'Containment' | 'Root Cause' | 'Corrective Action' | 'Verification' | 'Closed';
export type Severity = 'Low' | 'Medium' | 'High' | 'Critical';

export interface CarRecord {
  id: string;
  title: string;
  description: string;
  plant: string;
  line: string;
  status: CarStatus;
  severity: Severity;
  owner: string;
  approver: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  attachments: string[];
  history: { label: string; date: string; detail: string }[];
}
