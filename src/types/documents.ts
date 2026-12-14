export type AppPage =
  | 'archive'
  | 'expiry'
  | 'upload'
  | 'hr-safety'
  | 'legal'
  | 'customer-orders'
  | 'qc-inspection'
  | 'detail';

export type DepartmentName =
  | 'Nhân sự & ATLĐ'
  | 'Hợp đồng & Pháp lý'
  | 'Khách hàng & Đơn hàng'
  | 'QC & Kiểm định';

export type DocStatus = 'valid' | 'expiring' | 'overdue';

export interface AuditEntry {
  time: string;
  actor: string;
  action: string;
}

export interface ArchiveDocument {
  id: string;
  title: string;
  subtitle: string;
  dept: DepartmentName;
  group?: string;
  expiry: string;
  status: DocStatus;
  statusLabel: string;
  metric: string;
  sensitive?: boolean;
  remindDays?: string;
  summary: string;
  audit: AuditEntry[];
}

export type ComplianceColumn = 'overdue' | 'urgent' | 'early' | 'renewed';

export interface ComplianceItem {
  id: string;
  column: ComplianceColumn;
  badgeText: string;
  title: string;
  dept: string;
  owner: string;
  expiry: string;
  remindDays: string;
  impact: string;
}

export interface RecentUploadItem {
  code: string;
  fileName: string;
  statusLabel: string;
}

export interface SubfolderCardConfig {
  id: string;
  subfolderValue: string;
  title: string;
  subtitle: string;
  badgeText: string;
  badgeVariant: 'neutral' | 'urgent' | 'success';
  count: number;
  description: string;
  surfaceVariant: 'attendance' | 'leave' | 'plain';
}

export interface FolderPageConfig {
  page: 'hr-safety' | 'legal' | 'customer-orders' | 'qc-inspection';
  department: DepartmentName;
  bannerTitle: string;
  bannerDesc: string;
  metrics: {
    icon: string;
    iconColor: string;
    label: string;
    value: string;
    valuePink?: boolean;
  }[];
  subfolders: SubfolderCardConfig[];
  searchPlaceholder: string;
  colNameHeader: string;
  colExpiryHeader: string;
  summaryLabel: string;
  metricLabel: string;
  expiryLabel: string;
  auditLabel: string;
  primaryActionIcon: string;
  primaryActionLabel: string;
  modalTitle: string;
  modalCodePlaceholder: string;
  modalTitlePlaceholder: string;
  modalExpiryDefault: string;
  modalTitleLabel: string;
  modalExpiryLabel: string;
}
