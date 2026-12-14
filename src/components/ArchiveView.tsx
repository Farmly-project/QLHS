import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppPage, ArchiveDocument, DepartmentName } from '../types/documents';
import { computeMatchScore, searchDocsInList } from '../utils/searchDocs';

interface ArchiveViewProps {
  documents: ArchiveDocument[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: 'all' | 'expiring' | 'valid';
  onStatusFilterChange: (s: 'all' | 'expiring' | 'valid') => void;
  onAddDocument: (doc: ArchiveDocument) => void;
  onRenewDocument: (id: string) => void;
  onNavigate: (page: AppPage) => void;
  addModalOpen: boolean;
  onCloseAddModal: () => void;
  focusedDocId?: string | null;
  onOpenDetail: (doc: ArchiveDocument) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  documents,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onAddDocument,
  onRenewDocument,
  onNavigate,
  addModalOpen,
  onCloseAddModal,
  focusedDocId,
  onOpenDetail,
}) => {
  const [selectedDocId, setSelectedDocId] = useState<string>('HS-NS-018');
  const [quickUploadDept, setQuickUploadDept] = useState<DepartmentName>('Nhân sự & ATLĐ');
  const [quickUploadStatus, setQuickUploadStatus] = useState<string>(
    'Kéo thả tệp vào đây hoặc nhấn để chọn (PDF, DOCX, JPG/PNG · Tối đa 25MB)'
  );
  const [isDragging, setIsDragging] = useState(false);
  const [tableSearchOpen, setTableSearchOpen] = useState(false);

  // Modal form state
  const [newCode, setNewCode] = useState('');
  const [newDept, setNewDept] = useState<DepartmentName>('Nhân sự & ATLĐ');
  const [newTitle, setNewTitle] = useState('');
  const [newExpiry, setNewExpiry] = useState('15/06/2027');
  const [newRemind, setNewRemind] = useState('30');
  const [newFileName, setNewFileName] = useState<string | null>(null);

  const quickInputRef = useRef<HTMLInputElement>(null);
  const tableSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusedDocId) {
      setSelectedDocId(focusedDocId);
    }
  }, [focusedDocId]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tableSearchRef.current && !tableSearchRef.current.contains(e.target as Node)) {
        setTableSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleDocs = useMemo(() => {
    return documents.filter((doc) => {
      if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const score = computeMatchScore(searchQuery, [
          doc.id,
          doc.title,
          doc.subtitle,
          doc.dept,
          doc.group || '',
        ]);
        if (score <= 0) return false;
      }
      return true;
    });
  }, [documents, statusFilter, searchQuery]);

  const similarSuggestions = useMemo(() => {
    return searchDocsInList(searchQuery, documents, 6);
  }, [searchQuery, documents]);

  const selectedDoc = useMemo(() => {
    return visibleDocs.find((d) => d.id === selectedDocId) || visibleDocs[0] || null;
  }, [visibleDocs, selectedDocId]);

  const extraDocsCount = Math.max(0, documents.length - 6);
  const expiringCount = documents.filter((d) => d.status === 'expiring').length;

  const handleQuickFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    list.forEach((file, idx) => {
      const code = `HS-UP-${String(documents.length + idx + 1).padStart(3, '0')}`;
      const newDoc: ArchiveDocument = {
        id: code,
        title: file.name.replace(/\.[^.]+$/, ''),
        subtitle: `Tệp vừa tải lên (${Math.max(1, Math.round(file.size / 1024))} KB) · Nhắc trước 30 ngày`,
        dept: quickUploadDept,
        expiry: '14/12/2027',
        status: 'valid',
        statusLabel: 'Đang hiệu lực',
        metric: 'Tệp đính kèm mới',
        sensitive: false,
        remindDays: '30',
        summary: `Hồ sơ ${file.name} được tải lên trực tiếp vào kho lưu trữ phòng ${quickUploadDept}.`,
        audit: [
          {
            time: '14/12/2026 17:33',
            actor: 'Nhân sự (HR)',
            action: `Tải lên tệp ${file.name}`,
          },
        ],
      };
      onAddDocument(newDoc);
      setSelectedDocId(code);
    });
    setQuickUploadStatus(`Đã tải lên ${list.length} tệp vào ${quickUploadDept}.`);
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCode.trim() || `HS-NEW-${String(documents.length + 1).padStart(2, '0')}`;
    const doc: ArchiveDocument = {
      id: code,
      title: newTitle.trim(),
      subtitle: `${newFileName ? `${newFileName} · ` : 'Hồ sơ mới tải lên · '}Nhắc trước ${newRemind} ngày`,
      dept: newDept,
      expiry: newExpiry.trim() || '15/06/2027',
      status: 'valid',
      statusLabel: 'Đang hiệu lực',
      metric: 'Vừa cập nhật',
      sensitive: false,
      remindDays: newRemind,
      summary: `Hồ sơ mới được thêm vào kho lưu trữ phòng ${newDept} với chế độ nhắc hạn tự động.`,
      audit: [
        {
          time: '14/12/2026 17:15',
          actor: 'Người dùng hiện tại',
          action: 'Tải lên hồ sơ mới',
        },
      ],
    };
    onAddDocument(doc);
    setSelectedDocId(code);
    setNewCode('');
    setNewTitle('');
    setNewFileName(null);
    onCloseAddModal();
  };

  return (
    <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-6">
      {/* Hero Welcome & Status Banner */}
      <section
        aria-label="Tổng quan kho hồ sơ"
        className="rounded-xl bg-banner-dark text-dark-on-surface p-4 lg:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-dark-on-surface-variant">
            THỨ HAI, 14/12/2026 · KHO LƯU TRỮ TẬP TRUNG
          </span>
          <h1 className="font-headline text-headline-lg text-dark-on-surface">
            Quản lý Hồ sơ &amp; Chứng từ
          </h1>
          <p className="font-body text-body-sm text-dark-on-surface-variant">
            Lưu trữ tập trung toàn bộ hồ sơ Nhân sự &amp; ATLĐ, Hợp đồng &amp; Pháp lý, Đơn hàng PO và Chứng nhận Kiểm định QC.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-navy-glow border border-dark-outline-variant">
            <span className="material-symbols-outlined text-brand-pink text-[18px]" aria-hidden="true">
              folder_open
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">Tổng hồ sơ</span>
            <span className="font-label text-label-lg text-dark-on-surface tabular-nums">
              {128 + extraDocsCount}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-navy-glow border border-dark-outline-variant">
            <span className="material-symbols-outlined text-accent-gold text-[18px]" aria-hidden="true">
              schedule
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">Sắp hết hạn</span>
            <span className="font-label text-label-lg text-brand-pink tabular-nums">
              {3 + expiringCount}
            </span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-navy-glow border border-dark-outline-variant">
            <span className="material-symbols-outlined text-brand-pink-soft text-[18px]" aria-hidden="true">
              mail
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">CV tự động</span>
            <span className="font-label text-label-lg text-dark-on-surface tabular-nums">12</span>
          </div>
        </div>
      </section>

      {/* Sticky-Note KPI Cards */}
      <section
        aria-label="Thẻ tổng hợp theo nghiệp vụ"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 items-stretch"
      >
        <button
          type="button"
          onClick={() => onNavigate('expiry')}
          className="washi-tape text-left h-full rounded-lg bg-card-attendance-bg border border-card-attendance-border p-5 pt-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary"
        >
          <header className="flex items-start justify-between gap-2 mb-3 w-full">
            <div className="min-w-0">
              <h2 className="font-title text-title-md text-light-on-surface text-balance">
                Nhắc hạn hồ sơ (30 ngày)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                Tự động cảnh báo trước kỳ hạn
              </p>
            </div>
            <span
              role="status"
              className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-badge-urgent-bg text-badge-urgent-text font-label text-label-sm"
            >
              Cần làm sớm
            </span>
          </header>
          <div className="my-2">
            <p className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
              {3 + expiringCount}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Gồm Sổ Khám Sức khỏe (HS-NS-018) và Giấy phép PCCC sắp đến hạn gia hạn.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('hr-safety')}
          className="washi-tape text-left h-full rounded-lg bg-card-leave-bg border border-card-leave-border p-5 pt-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary"
        >
          <header className="flex items-start justify-between gap-2 mb-3 w-full">
            <div className="min-w-0">
              <h2 className="font-title text-title-md text-light-on-surface text-balance">
                Nhân sự &amp; ATLĐ
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                CV Tuyển dụng · Chứng chỉ Tổ A, B, C
              </p>
            </div>
            <span
              role="status"
              className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest text-success border border-card-leave-border font-label text-label-sm"
            >
              Đạt chuẩn Audit
            </span>
          </header>
          <div className="my-2">
            <p className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
              42
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Kết nối Cloudflare Email Routing nhận CV tự động cho Tổ May &amp; Chuẩn bị.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('legal')}
          className="washi-tape text-left h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-5 pt-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary"
        >
          <header className="flex items-start justify-between gap-2 mb-3 w-full">
            <div className="min-w-0">
              <h2 className="font-title text-title-md text-light-on-surface text-balance">
                Pháp lý, Khách hàng &amp; QC
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                Hợp đồng · Giấy phép · Đơn hàng
              </p>
            </div>
            <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-label-sm">
              Lưu trữ số
            </span>
          </header>
          <div className="my-2">
            <p className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
              86
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Hợp đồng gia công, hồ sơ khách hàng PO xuất khẩu và biên bản kiểm định.
            </p>
          </div>
        </button>
      </section>

      {/* Quick Upload Dropzone Section */}
      <section
        aria-label="Tải lên hồ sơ và chứng từ mới"
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <label
            htmlFor="quickUploadInput"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleQuickFiles(e.dataTransfer.files);
            }}
            className={`flex-1 flex flex-col sm:flex-row items-center gap-4 p-4 rounded-lg border-2 border-dashed cursor-pointer transition-colors duration-150 ${
              isDragging
                ? 'border-light-tertiary bg-light-tertiary-container/30'
                : 'border-light-outline-variant bg-light-surface-container-low hover:border-light-tertiary'
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                cloud_upload
              </span>
            </div>
            <div className="text-center sm:text-left min-w-0">
              <p className="font-title text-title-md text-light-on-surface">
                Tải lên hồ sơ, chứng từ mới
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {quickUploadStatus}
              </p>
            </div>
            <input
              ref={quickInputRef}
              id="quickUploadInput"
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
              onChange={(e) => handleQuickFiles(e.target.files)}
              className="sr-only"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              name="quickUploadDept-archive"
              aria-label="Phòng ban lưu trữ"
              value={quickUploadDept}
              onChange={(e) => setQuickUploadDept(e.target.value as DepartmentName)}
              className="px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
            >
              <option value="Nhân sự & ATLĐ">Nhân sự &amp; ATLĐ</option>
              <option value="Hợp đồng & Pháp lý">Hợp đồng &amp; Pháp lý</option>
              <option value="Khách hàng & Đơn hàng">Khách hàng &amp; Đơn hàng</option>
              <option value="QC & Kiểm định">QC &amp; Kiểm định</option>
            </select>
            <button
              type="button"
              onClick={() => quickInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                attach_file
              </span>
              <span className="font-label text-label-lg">Chọn tệp tải lên</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search & Archive Table + Detail Drawer Split */}
      <section
        aria-label="Danh sách hồ sơ và chi tiết kiểm toán"
        className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      >
        {/* Left 8 cols */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            {/* Search & Status Filter Bar */}
            <div className="p-4 border-b border-light-outline-variant bg-light-surface-container-low rounded-t-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div ref={tableSearchRef} className="relative flex-1 max-w-md">
                <span
                  className="material-symbols-outlined text-light-on-surface-variant text-[19px] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setTableSearchOpen(true)}
                  onChange={(e) => {
                    onSearchChange(e.target.value);
                    setTableSearchOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setTableSearchOpen(false);
                  }}
                  placeholder="Tìm nhanh tên hồ sơ, mã (VD: HS-NS-017)..."
                  aria-label="Tìm nhanh hồ sơ"
                  className="w-full pl-9 pr-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:ring-2 focus:ring-light-tertiary"
                />

                {tableSearchOpen && searchQuery.trim().length > 0 && (
                  <div className="absolute left-0 right-0 mt-1 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-lg z-20 overflow-hidden">
                    <div className="px-3 py-1.5 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between">
                      <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                        Hồ sơ có tên tương tự
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {similarSuggestions.length} gợi ý
                      </span>
                    </div>
                    {similarSuggestions.length > 0 ? (
                      <ul className="max-h-60 overflow-y-auto divide-y divide-light-outline-variant">
                        {similarSuggestions.map((doc) => (
                          <li key={doc.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedDocId(doc.id);
                                onSearchChange(doc.id);
                                setTableSearchOpen(false);
                              }}
                              className="w-full px-3 py-2 text-left hover:bg-sidebar-active-bg/40 transition-colors duration-150 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <span className="font-mono text-mono-sm text-light-secondary mr-2">
                                  {doc.id}
                                </span>
                                <span className="font-body text-body-sm font-medium text-light-on-surface truncate">
                                  {doc.title}
                                </span>
                              </div>
                              <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">
                                {doc.dept}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="p-3 text-center font-body text-body-sm text-light-on-surface-variant">
                        Không có hồ sơ tương tự.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Lọc theo trạng thái hạn"
                  value={statusFilter}
                  onChange={(e) =>
                    onStatusFilterChange(e.target.value as 'all' | 'expiring' | 'valid')
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
                >
                  <option value="all">Tất cả trạng thái hạn</option>
                  <option value="expiring">Sắp hết hạn (≤ 30 ngày)</option>
                  <option value="valid">Đang hiệu lực</option>
                </select>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {visibleDocs.length} / {documents.length} hồ sơ
                </span>
              </div>
            </div>

            {visibleDocs.length > 0 ? (
              <div className="overflow-x-auto rounded-b-lg">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <tr>
                      <th scope="col" className="px-4 py-3 text-light-on-surface-variant">
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          Mã hồ sơ
                        </span>
                      </th>
                      <th scope="col" className="px-4 py-3 text-light-on-surface-variant">
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          Tên hồ sơ &amp; Nhóm
                        </span>
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-light-on-surface-variant hidden md:table-cell"
                      >
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          Phòng ban
                        </span>
                      </th>
                      <th scope="col" className="px-4 py-3 text-light-on-surface-variant">
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          Nhắc hạn
                        </span>
                      </th>
                      <th scope="col" className="px-4 py-3 text-right text-light-on-surface-variant">
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          Thao tác
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {visibleDocs.map((doc) => {
                      const isSelected = selectedDoc?.id === doc.id;
                      const badgeClass =
                        doc.status === 'expiring'
                          ? 'bg-badge-urgent-bg text-badge-urgent-text'
                          : 'bg-card-leave-bg text-success border border-card-leave-border';
                      return (
                        <tr
                          key={doc.id}
                          onClick={() => setSelectedDocId(doc.id)}
                          className={`cursor-pointer transition-colors duration-150 ${
                            isSelected
                              ? 'bg-sidebar-active-bg/50'
                              : 'hover:bg-light-surface-container-low'
                          }`}
                        >
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="font-mono text-mono-sm text-light-on-surface">
                              {doc.id}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-body text-body-md font-semibold text-light-on-surface">
                              {doc.title}
                            </div>
                            <div className="font-body text-body-sm text-light-on-surface-variant">
                              {doc.subtitle}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 hidden md:table-cell">
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              {doc.dept}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${badgeClass}`}
                            >
                              {doc.statusLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDocId(doc.id);
                                onOpenDetail(doc);
                              }}
                              className="font-label text-label-lg text-text-link hover:underline cursor-pointer"
                            >
                              Chi tiết →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center gap-2">
                <span
                  className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
                  aria-hidden="true"
                >
                  folder_off
                </span>
                <p className="font-title text-title-md text-light-on-surface">
                  Không có hồ sơ phù hợp
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Thử đổi từ khóa tìm kiếm hoặc chọn lại trạng thái lọc.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols: Detail & Audit Trail Panel */}
        <aside
          aria-label="Khung xem chi tiết và nhật ký kiểm toán"
          className="xl:col-span-4 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6 flex flex-col gap-4"
        >
          {selectedDoc ? (
            <>
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-light-outline-variant">
                <div>
                  <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                    {selectedDoc.id}
                  </span>
                  <h2 className="font-headline text-title-lg text-light-on-surface mt-2">
                    {selectedDoc.title}
                  </h2>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                  Tóm tắt nghiệp vụ
                </p>
                <p className="font-body text-body-md text-light-on-surface text-pretty">
                  {selectedDoc.summary}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-2 p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Phòng ban
                  </dt>
                  <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                    {selectedDoc.dept}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Thông số cốt lõi
                  </dt>
                  <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5 tabular-nums">
                    {selectedDoc.metric}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Ngày hết hạn
                  </dt>
                  <dd className="font-body text-body-sm font-semibold text-badge-urgent-text mt-0.5 tabular-nums">
                    {selectedDoc.expiry}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Nhắc trước
                  </dt>
                  <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5 tabular-nums">
                    {selectedDoc.remindDays || '30'} ngày
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-2">
                <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                  Nhật ký kiểm toán (Audit Trail)
                </p>
                <ol className="flex flex-col gap-2 border-l-2 border-light-outline-variant pl-3.5">
                  {selectedDoc.audit.map((item, idx) => (
                    <li key={idx} className="flex flex-col gap-0.5">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        {item.time} · {item.actor}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface">
                        {item.action}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="pt-2 border-t border-light-outline-variant flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDetail(selectedDoc)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded border border-light-tertiary/40 bg-light-surface-container-lowest text-light-tertiary hover:bg-light-tertiary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary transition-colors duration-150 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    visibility
                  </span>
                  <span className="font-label text-label-lg">Xem chi tiết</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRenewDocument(selectedDoc.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary transition-colors duration-150 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    autorenew
                  </span>
                  <span className="font-label text-label-lg">Gia hạn hồ sơ</span>
                </button>
              </div>
            </>
          ) : (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Chọn một hồ sơ để xem chi tiết.
            </p>
          )}
        </aside>
      </section>

      {/* Add / Renew Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="addModalTitle"
        >
          <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="addModalTitle" className="font-headline text-headline-md text-light-on-surface">
                Thêm mới &amp; Gia hạn hồ sơ
              </h2>
              <button
                type="button"
                onClick={onCloseAddModal}
                aria-label="Đóng hộp thoại"
                className="p-1.5 rounded hover:bg-light-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleModalSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Mã tham chiếu
                  </span>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="VD: HS-PL-019"
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Phòng ban
                  </span>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as DepartmentName)}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md"
                  >
                    <option value="Nhân sự & ATLĐ">Nhân sự &amp; ATLĐ</option>
                    <option value="Hợp đồng & Pháp lý">Hợp đồng &amp; Pháp lý</option>
                    <option value="Khách hàng & Đơn hàng">Khách hàng &amp; Đơn hàng</option>
                    <option value="QC & Kiểm định">QC &amp; Kiểm định</option>
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Tên hồ sơ / Chứng từ
                </span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="VD: Giấy phép môi trường xưởng nhuộm"
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Ngày hết hạn
                  </span>
                  <input
                    type="text"
                    required
                    value={newExpiry}
                    onChange={(e) => setNewExpiry(e.target.value)}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Nhắc trước kỳ hạn
                  </span>
                  <select
                    value={newRemind}
                    onChange={(e) => setNewRemind(e.target.value)}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md"
                  >
                    <option value="7">Nhắc trước 7 ngày</option>
                    <option value="15">Nhắc trước 15 ngày</option>
                    <option value="30">Nhắc trước 30 ngày (Mặc định)</option>
                    <option value="60">Nhắc trước 60 ngày</option>
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Tệp đính kèm (PDF, DOCX, JPG/PNG)
                </span>
                <div className="flex items-center gap-2 p-3 rounded-lg border-2 border-dashed border-light-outline-variant bg-light-surface-container-low">
                  <span className="material-symbols-outlined text-light-tertiary text-[22px]" aria-hidden="true">
                    upload_file
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                    onChange={(e) => setNewFileName(e.target.files?.[0]?.name || null)}
                    className="text-body-sm text-light-on-surface file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-light-tertiary-container file:text-light-on-tertiary-container file:font-label file:text-label-sm cursor-pointer"
                  />
                </div>
              </label>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={onCloseAddModal}
                  className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow font-label text-label-lg cursor-pointer"
                >
                  Lưu hồ sơ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
