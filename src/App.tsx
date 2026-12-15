import { useEffect, useMemo, useState } from 'react';
import { AddDocumentDraft, AddDocumentModal } from './components/AddDocumentModal';
import { AppShell } from './components/AppShell';
import { ArchiveView } from './components/ArchiveView';
import { DepartmentFolderView } from './components/DepartmentFolderView';
import { DocumentDetailView } from './components/DocumentDetailView';
import { ExpiryDashboardView } from './components/ExpiryDashboardView';
import { UploadView } from './components/UploadView';
import {
  FOLDER_CONFIGS,
  INITIAL_ARCHIVE_DOCS,
  INITIAL_COMPLIANCE_ITEMS,
  INITIAL_HR_DOCS,
  INITIAL_LEGAL_DOCS,
  INITIAL_ORDER_DOCS,
  INITIAL_QC_DOCS,
  INITIAL_RECENT_UPLOADS,
} from './data/initialData';
import {
  AppPage,
  ArchiveDocument,
  ComplianceItem,
  DepartmentName,
  RecentUploadItem,
} from './types/documents';
import { searchAllDocuments, SearchSuggestionItem } from './utils/searchDocs';

const STORAGE_KEY = 'd2d_factory_state_v2';

interface PersistedState {
  archiveDocs: ArchiveDocument[];
  hrDocs: ArchiveDocument[];
  legalDocs: ArchiveDocument[];
  orderDocs: ArchiveDocument[];
  qcDocs: ArchiveDocument[];
  complianceItems: ComplianceItem[];
  recentUploads: RecentUploadItem[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.archiveDocs && parsed.complianceItems) {
        return {
          archiveDocs: parsed.archiveDocs,
          hrDocs: parsed.hrDocs || INITIAL_HR_DOCS,
          legalDocs: parsed.legalDocs || INITIAL_LEGAL_DOCS,
          orderDocs: parsed.orderDocs || INITIAL_ORDER_DOCS,
          qcDocs: parsed.qcDocs || INITIAL_QC_DOCS,
          complianceItems: parsed.complianceItems,
          recentUploads: parsed.recentUploads || INITIAL_RECENT_UPLOADS,
        };
      }
    }
  } catch {
    // Ignore storage read error
  }
  return {
    archiveDocs: INITIAL_ARCHIVE_DOCS,
    hrDocs: INITIAL_HR_DOCS,
    legalDocs: INITIAL_LEGAL_DOCS,
    orderDocs: INITIAL_ORDER_DOCS,
    qcDocs: INITIAL_QC_DOCS,
    complianceItems: INITIAL_COMPLIANCE_ITEMS,
    recentUploads: INITIAL_RECENT_UPLOADS,
  };
}

export default function App() {
  const initial = loadInitialState();

  const [activePage, setActivePage] = useState<AppPage>('archive');
  const [detailDocId, setDetailDocId] = useState<string | null>(null);
  const [detailReturnPage, setDetailReturnPage] = useState<AppPage>('archive');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedDocId, setFocusedDocId] = useState<string | null>(null);
  const [archiveStatusFilter, setArchiveStatusFilter] = useState<'all' | 'expiring' | 'valid'>(
    'all'
  );

  const [archiveDocs, setArchiveDocs] = useState<ArchiveDocument[]>(initial.archiveDocs);
  const [hrDocs, setHrDocs] = useState<ArchiveDocument[]>(initial.hrDocs);
  const [legalDocs, setLegalDocs] = useState<ArchiveDocument[]>(initial.legalDocs);
  const [orderDocs, setOrderDocs] = useState<ArchiveDocument[]>(initial.orderDocs);
  const [qcDocs, setQcDocs] = useState<ArchiveDocument[]>(initial.qcDocs);
  const [complianceItems, setComplianceItems] = useState<ComplianceItem[]>(initial.complianceItems);
  const [recentUploads, setRecentUploads] = useState<RecentUploadItem[]>(initial.recentUploads);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalDraft, setAddModalDraft] = useState<AddDocumentDraft>({
    dept: 'Nhân sự & ATLĐ',
  });

  useEffect(() => {
    try {
      const payload: PersistedState = {
        archiveDocs,
        hrDocs,
        legalDocs,
        orderDocs,
        qcDocs,
        complianceItems,
        recentUploads,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write error
    }
  }, [archiveDocs, hrDocs, legalDocs, orderDocs, qcDocs, complianceItems, recentUploads]);

  const searchSuggestions = useMemo(() => {
    return searchAllDocuments(searchQuery, {
      archiveDocs,
      hrDocs,
      legalDocs,
      orderDocs,
      qcDocs,
      complianceItems,
    });
  }, [searchQuery, archiveDocs, hrDocs, legalDocs, orderDocs, qcDocs, complianceItems]);

  const handleNavigate = (page: AppPage) => {
    setActivePage(page);
    setAddModalOpen(false);
    setSearchQuery('');
    setFocusedDocId(null);
  };

  const openDocumentDetail = (docId: string, fromPage: AppPage) => {
    setDetailDocId(docId);
    setDetailReturnPage(fromPage);
    setActivePage('detail');
    setAddModalOpen(false);
  };

  const handleSelectSuggestion = (item: SearchSuggestionItem) => {
    setActivePage(item.targetPage);
    setFocusedDocId(item.id);
    setArchiveStatusFilter('all');
    setSearchQuery(item.targetPage === 'expiry' ? item.id : '');
  };

  const pageToDefaultDept = (page: AppPage): DepartmentName => {
    if (page === 'hr-safety') return 'Nhân sự & ATLĐ';
    if (page === 'legal') return 'Hợp đồng & Pháp lý';
    if (page === 'customer-orders') return 'Khách hàng & Đơn hàng';
    if (page === 'qc-inspection') return 'QC & Kiểm định';
    return 'Nhân sự & ATLĐ';
  };

  const openAddModalWithDraft = (draft?: AddDocumentDraft) => {
    setAddModalDraft(
      draft || {
        dept: pageToDefaultDept(activePage),
      }
    );
    setAddModalOpen(true);
  };

  const handlePrimaryHeaderAction = () => {
    if (activePage === 'upload') {
      handleNavigate('archive');
    } else {
      openAddModalWithDraft();
    }
  };

  const appendToDeptFolder = (doc: ArchiveDocument) => {
    if (doc.dept === 'Nhân sự & ATLĐ') {
      setHrDocs((prev) => [doc, ...prev]);
    } else if (doc.dept === 'Hợp đồng & Pháp lý') {
      setLegalDocs((prev) => [doc, ...prev]);
    } else if (doc.dept === 'Khách hàng & Đơn hàng') {
      setOrderDocs((prev) => [doc, ...prev]);
    } else if (doc.dept === 'QC & Kiểm định') {
      setQcDocs((prev) => [doc, ...prev]);
    }
  };

  const handleAddDocument = (doc: ArchiveDocument) => {
    setArchiveDocs((prev) => [doc, ...prev]);
    appendToDeptFolder(doc);
  };

  const handleModalSubmit = (doc: ArchiveDocument, fileNames: string[]) => {
    handleAddDocument(doc);
    setFocusedDocId(doc.id);
    if (fileNames.length > 0) {
      setRecentUploads((prev) => [
        { code: doc.id, fileName: fileNames[0], statusLabel: 'Vừa tải lên' },
        ...prev,
      ]);
    }
    setAddModalOpen(false);
  };

  const handleUploadSubmit = (doc: ArchiveDocument, fileName: string) => {
    handleAddDocument(doc);
    setRecentUploads((prev) => [
      { code: doc.id, fileName, statusLabel: 'Vừa tải lên' },
      ...prev,
    ]);
  };

  const renewInList = (
    list: ArchiveDocument[],
    id: string,
    actor: string,
    actionText: string,
    newStatusLabel = 'Đã gia hạn'
  ): ArchiveDocument[] =>
    list.map((d) =>
      d.id === id
        ? {
            ...d,
            status: 'valid',
            statusLabel: newStatusLabel,
            expiry: d.expiry === 'Không giới hạn' ? 'Không giới hạn' : '30/12/2027',
            audit: [{ time: '14/12/2026 17:16', actor, action: actionText }, ...d.audit],
          }
        : d
    );

  const handleRenewArchiveDoc = (id: string) => {
    const actor = 'Nhân sự (HR)';
    setArchiveDocs((prev) => renewInList(prev, id, actor, 'Gia hạn hiệu lực đến 30/12/2027'));
    setHrDocs((prev) => renewInList(prev, id, actor, 'Gia hạn hiệu lực đến 30/12/2027'));
    setLegalDocs((prev) => renewInList(prev, id, actor, 'Gia hạn hiệu lực đến 30/12/2027'));
    setOrderDocs((prev) =>
      renewInList(prev, id, actor, 'Xác nhận hoàn tất giao hàng đúng hạn CRD', 'Đã hoàn tất')
    );
    setQcDocs((prev) => renewInList(prev, id, actor, 'Cập nhật chứng nhận mới đến 30/12/2027'));
  };

  const handleRenewComplianceItem = (id: string) => {
    setComplianceItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, column: 'renewed' } : it))
    );
    handleRenewArchiveDoc(id);
  };

  const handleUpdateRemindDays = (id: string, days: string) => {
    setComplianceItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, remindDays: days } : it))
    );
  };

  const handleResetComplianceSample = () => {
    setComplianceItems(INITIAL_COMPLIANCE_ITEMS);
    setSearchQuery('');
  };

  const handleRecordDownload = (id: string, fileLabel: string) => {
    const appendAudit = (list: ArchiveDocument[]): ArchiveDocument[] =>
      list.map((d) =>
        d.id === id
          ? {
              ...d,
              audit: [
                {
                  time: '14/12/2026 17:50',
                  actor: 'Người dùng hệ thống',
                  action: `Tải xuống tệp gốc (${fileLabel})`,
                },
                ...d.audit,
              ],
            }
          : d
      );
    setArchiveDocs(appendAudit);
    setHrDocs(appendAudit);
    setLegalDocs(appendAudit);
    setOrderDocs(appendAudit);
    setQcDocs(appendAudit);
  };

  const activeComplianceCount = complianceItems.filter((it) => it.column !== 'renewed').length;

  const detailDocument = useMemo<ArchiveDocument | null>(() => {
    if (!detailDocId) return null;
    const allLists = [legalDocs, archiveDocs, hrDocs, orderDocs, qcDocs];
    for (const list of allLists) {
      const found = list.find((d) => d.id === detailDocId);
      if (found) return found;
    }
    const comp = complianceItems.find((c) => c.id === detailDocId);
    if (comp) {
      return {
        id: comp.id,
        title: comp.title,
        subtitle: `${comp.dept} · Phụ trách ${comp.owner}`,
        dept: comp.dept.includes('Nhân sự')
          ? 'Nhân sự & ATLĐ'
          : comp.dept.includes('Khách hàng')
            ? 'Khách hàng & Đơn hàng'
            : comp.dept.includes('QC')
              ? 'QC & Kiểm định'
              : 'Hợp đồng & Pháp lý',
        expiry: comp.expiry,
        status:
          comp.column === 'overdue'
            ? 'overdue'
            : comp.column === 'renewed'
              ? 'valid'
              : 'expiring',
        statusLabel: comp.badgeText,
        metric: 'Bản gốc + PDF ký số',
        remindDays: comp.remindDays,
        summary: comp.impact,
        audit: [
          {
            time: '10/12/2026 14:30',
            actor: 'Hệ thống Nhắc hạn',
            action: `Kích hoạt nhắc hạn ${comp.remindDays} ngày trước ngày ${comp.expiry}`,
          },
          {
            time: '08/01/2026 11:00',
            actor: comp.owner,
            action: 'Tải lên bản gốc PDF ký số (v2.1 · 2.4 MB)',
          },
        ],
      };
    }
    return null;
  }, [detailDocId, legalDocs, archiveDocs, hrDocs, orderDocs, qcDocs, complianceItems]);

  const sidebarCounts = {
    all: archiveDocs.length,
    hr:
      activePage === 'archive'
        ? archiveDocs.filter((d) => d.dept === 'Nhân sự & ATLĐ').length
        : 13 + hrDocs.length,
    legal:
      activePage === 'archive'
        ? archiveDocs.filter((d) => d.dept === 'Hợp đồng & Pháp lý').length
        : 23 + legalDocs.length,
    orders:
      activePage === 'archive'
        ? archiveDocs.filter((d) => d.dept === 'Khách hàng & Đơn hàng').length
        : 10 + orderDocs.length,
    qc:
      activePage === 'archive'
        ? archiveDocs.filter((d) => d.dept === 'QC & Kiểm định').length
        : 7 + qcDocs.length,
    expiringBadge:
      activePage === 'expiry'
        ? activeComplianceCount
        : archiveDocs.filter((d) => d.status === 'expiring').length,
    complianceActive: activeComplianceCount,
  };

  if (activePage === 'detail' && detailDocument) {
    return (
      <DocumentDetailView
        document={detailDocument}
        returnPage={detailReturnPage}
        complianceActiveCount={activeComplianceCount}
        onBack={() => handleNavigate(detailReturnPage)}
        onNavigate={handleNavigate}
        onRecordDownload={handleRecordDownload}
      />
    );
  }

  return (
    <AppShell
      activePage={activePage}
      onNavigate={handleNavigate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchSuggestions={searchSuggestions}
      onSelectSuggestion={handleSelectSuggestion}
      onPrimaryHeaderAction={handlePrimaryHeaderAction}
      counts={sidebarCounts}
    >
      {(activePage === 'archive' || (activePage === 'detail' && !detailDocument)) && (
        <ArchiveView
          documents={archiveDocs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={archiveStatusFilter}
          onStatusFilterChange={setArchiveStatusFilter}
          onRenewDocument={handleRenewArchiveDoc}
          onNavigate={handleNavigate}
          onOpenAddModal={openAddModalWithDraft}
          focusedDocId={focusedDocId}
          onOpenDetail={(doc) => openDocumentDetail(doc.id, 'archive')}
        />
      )}

      {activePage === 'expiry' && (
        <ExpiryDashboardView
          items={complianceItems}
          searchQuery={searchQuery}
          onRenewItem={handleRenewComplianceItem}
          onUpdateRemindDays={handleUpdateRemindDays}
          onResetSampleData={handleResetComplianceSample}
          onOpenDetail={(id) => openDocumentDetail(id, 'expiry')}
        />
      )}

      {activePage === 'upload' && (
        <UploadView
          recentUploads={recentUploads}
          onSubmitUpload={handleUploadSubmit}
          onNavigate={handleNavigate}
        />
      )}

      {activePage === 'hr-safety' && (
        <DepartmentFolderView
          config={FOLDER_CONFIGS['hr-safety']}
          documents={hrDocs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRenewDocument={handleRenewArchiveDoc}
          onOpenAddModal={openAddModalWithDraft}
          focusedDocId={focusedDocId}
          onOpenDetail={(doc) => openDocumentDetail(doc.id, 'hr-safety')}
        />
      )}

      {activePage === 'legal' && (
        <DepartmentFolderView
          config={FOLDER_CONFIGS.legal}
          documents={legalDocs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRenewDocument={handleRenewArchiveDoc}
          onOpenAddModal={openAddModalWithDraft}
          focusedDocId={focusedDocId}
          onOpenDetail={(doc) => openDocumentDetail(doc.id, 'legal')}
        />
      )}

      {activePage === 'customer-orders' && (
        <DepartmentFolderView
          config={FOLDER_CONFIGS['customer-orders']}
          documents={orderDocs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRenewDocument={handleRenewArchiveDoc}
          onOpenAddModal={openAddModalWithDraft}
          focusedDocId={focusedDocId}
          onOpenDetail={(doc) => openDocumentDetail(doc.id, 'customer-orders')}
        />
      )}

      {activePage === 'qc-inspection' && (
        <DepartmentFolderView
          config={FOLDER_CONFIGS['qc-inspection']}
          documents={qcDocs}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onRenewDocument={handleRenewArchiveDoc}
          onOpenAddModal={openAddModalWithDraft}
          focusedDocId={focusedDocId}
          onOpenDetail={(doc) => openDocumentDetail(doc.id, 'qc-inspection')}
        />
      )}

      <AddDocumentModal
        open={addModalOpen}
        draft={addModalDraft}
        docCount={archiveDocs.length}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleModalSubmit}
      />
    </AppShell>
  );
}
