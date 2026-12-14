import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveDocument, FolderPageConfig } from '../types/documents';
import { computeMatchScore, searchDocsInList } from '../utils/searchDocs';

interface DepartmentFolderViewProps {
  config: FolderPageConfig;
  documents: ArchiveDocument[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAddDocument: (doc: ArchiveDocument) => void;
  onRenewDocument: (id: string) => void;
  addModalOpen: boolean;
  onCloseAddModal: () => void;
  focusedDocId?: string | null;
  onOpenDetail: (doc: ArchiveDocument) => void;
}

export const DepartmentFolderView: React.FC<DepartmentFolderViewProps> = ({
  config,
  documents,
  searchQuery,
  onSearchChange,
  onAddDocument,
  onRenewDocument,
  addModalOpen,
  onCloseAddModal,
  focusedDocId,
  onOpenDetail,
}) => {
  const [subfolderFilter, setSubfolderFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'expiring' | 'valid'>('all');
  const [selectedDocId, setSelectedDocId] = useState<string>(documents[0]?.id || '');
  const [tableSearchOpen, setTableSearchOpen] = useState(false);

  // Quick upload state
  const [quickUploadGroup, setQuickUploadGroup] = useState<string>(
    config.subfolders[0]?.subfolderValue || ''
  );
  const [quickUploadStatus, setQuickUploadStatus] = useState<string>(
    `Kéo thả tệp vào đây hoặc nhấn để chọn (PDF, DOCX, JPG/PNG · Lưu vào ${config.department})`
  );
  const [isDragging, setIsDragging] = useState(false);
  const quickInputRef = useRef<HTMLInputElement>(null);

  // Modal state
  const [newCode, setNewCode] = useState('');
  const [newGroup, setNewGroup] = useState(config.subfolders[0]?.subfolderValue || '');
  const [newTitle, setNewTitle] = useState('');
  const [newExpiry, setNewExpiry] = useState(config.modalExpiryDefault);
  const [newRemind, setNewRemind] = useState('30');

  const tableSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSubfolderFilter('all');
    setStatusFilter('all');
    setSelectedDocId(focusedDocId || documents[0]?.id || '');
    const defaultGroup = config.subfolders[0]?.subfolderValue || '';
    setQuickUploadGroup(defaultGroup);
    setQuickUploadStatus(
      `Kéo thả tệp vào đây hoặc nhấn để chọn (PDF, DOCX, JPG/PNG · Lưu vào ${config.department})`
    );
    setNewGroup(defaultGroup);
    setNewExpiry(config.modalExpiryDefault);
  }, [config.page]);

  useEffect(() => {
    if (focusedDocId && documents.some((d) => d.id === focusedDocId)) {
      setSelectedDocId(focusedDocId);
    }
  }, [focusedDocId, documents]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (tableSearchRef.current && !tableSearchRef.current.contains(e.target as Node)) {
        setTableSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      if (subfolderFilter !== 'all' && doc.group !== subfolderFilter) return false;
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
  }, [documents, subfolderFilter, statusFilter, searchQuery]);

  const similarSuggestions = useMemo(() => {
    return searchDocsInList(searchQuery, documents, 6);
  }, [searchQuery, documents]);

  const selectedDoc = useMemo(() => {
    return filteredDocs.find((d) => d.id === selectedDocId) || filteredDocs[0] || null;
  }, [filteredDocs, selectedDocId]);

  const handleCardClick = (value: string) => {
    setSubfolderFilter((prev) => {
      const next = prev === value ? 'all' : value;
      if (next !== 'all') {
        setQuickUploadGroup(next);
      }
      return next;
    });
  };

  const handleQuickFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const prefixMap: Record<typeof config.page, string> = {
      'hr-safety': 'HS-NS',
      legal: 'HS-PL',
      'customer-orders': 'HS-KH',
      'qc-inspection': 'HS-QC',
    };
    const prefix = prefixMap[config.page] || 'HS-UP';
    const targetGroup = quickUploadGroup || config.subfolders[0]?.subfolderValue || config.department;
    const list = Array.from(files);

    list.forEach((file, idx) => {
      const code = `${prefix}-UP-${String(documents.length + idx + 1).padStart(2, '0')}`;
      const newDoc: ArchiveDocument = {
        id: code,
        title: file.name.replace(/\.[^.]+$/, ''),
        subtitle: `Tệp vừa tải lên (${Math.max(1, Math.round(file.size / 1024))} KB) · ${targetGroup}`,
        dept: config.department,
        group: targetGroup,
        expiry: config.modalExpiryDefault,
        status: 'valid',
        statusLabel: 'Đang hiệu lực',
        metric: 'Tệp đính kèm mới',
        sensitive: false,
        remindDays: '30',
        summary: `Hồ sơ ${file.name} được tải lên trực tiếp vào ${config.department} (${targetGroup}).`,
        audit: [
          {
            time: '14/12/2026 17:45',
            actor: 'Quản trị kho hồ sơ',
            action: `Tải lên tệp ${file.name} vào nhóm ${targetGroup}`,
          },
        ],
      };
      onAddDocument(newDoc);
      setSelectedDocId(code);
    });
    setQuickUploadStatus(`Đã tải lên ${list.length} tệp vào ${config.department} · ${targetGroup}.`);
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCode.trim() || `${config.department.slice(0, 2).toUpperCase()}-NEW`;
    const newDoc: ArchiveDocument = {
      id: code,
      title: newTitle.trim(),
      subtitle: `Hồ sơ mới · ${newGroup}`,
      dept: config.department,
      group: newGroup,
      expiry: newExpiry.trim() || config.modalExpiryDefault,
      status: 'valid',
      statusLabel: 'Đang hiệu lực',
      metric: 'Vừa cập nhật',
      remindDays: newRemind,
      summary: `Tài liệu mới được lưu vào thư mục ${newGroup} (${config.department}) với cấu hình nhắc trước ${newRemind} ngày.`,
      audit: [
        {
          time: '14/12/2026 17:20',
          actor: 'Quản trị kho hồ sơ',
          action: `Thêm mới hồ sơ ${code}`,
        },
      ],
    };
    onAddDocument(newDoc);
    setSelectedDocId(code);
    setNewCode('');
    setNewTitle('');
    onCloseAddModal();
  };

  return (
    <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-6">
      {/* Hero Banner */}
      <section
        aria-label={`Tổng quan ${config.bannerTitle}`}
        className="rounded-xl bg-banner-dark text-dark-on-surface p-4 lg:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-dark-on-surface-variant">
            THỨ HAI, 14/12/2026 · THƯ MỤC CHUYÊN BIỆT
          </span>
          <h1 className="font-headline text-headline-lg text-dark-on-surface">
            {config.bannerTitle}
          </h1>
          <p className="font-body text-body-sm text-dark-on-surface-variant">{config.bannerDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {config.metrics.map((m) => (
            <div
              key={m.label}
              className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-navy-glow border border-dark-outline-variant"
            >
              <span className={`material-symbols-outlined ${m.iconColor} text-[18px]`} aria-hidden="true">
                {m.icon}
              </span>
              <span className="font-body text-body-sm text-dark-on-surface-variant">{m.label}</span>
              <span
                className={`font-label text-label-lg tabular-nums ${
                  m.valuePink ? 'text-brand-pink' : 'text-dark-on-surface'
                }`}
              >
                {m.value}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Sub-folder Cards (Click to filter sub-folder) */}
      <section
        aria-label="Phân nhóm thư mục con"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6 items-stretch"
      >
        {config.subfolders.map((sf) => {
          const isActive = subfolderFilter === sf.subfolderValue;
          const surfaceClass =
            sf.surfaceVariant === 'attendance'
              ? 'bg-card-attendance-bg border-card-attendance-border'
              : sf.surfaceVariant === 'leave'
                ? 'bg-card-leave-bg border-card-leave-border'
                : 'bg-light-surface-container-lowest border-light-outline-variant';

          const badgeClass =
            sf.badgeVariant === 'urgent'
              ? 'bg-badge-urgent-bg text-badge-urgent-text'
              : sf.badgeVariant === 'success'
                ? 'bg-light-surface-container-lowest text-success border border-card-leave-border'
                : 'bg-light-surface-container-lowest text-light-on-surface border border-card-attendance-border';

          return (
            <button
              key={sf.id}
              type="button"
              onClick={() => handleCardClick(sf.subfolderValue)}
              className={`washi-tape text-left h-full rounded-lg border p-5 pt-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary ${surfaceClass} ${
                isActive ? 'ring-2 ring-light-secondary' : ''
              }`}
            >
              <header className="flex items-start justify-between gap-2 mb-3 w-full">
                <div className="min-w-0">
                  <h2 className="font-title text-title-md text-light-on-surface text-balance">
                    {sf.title}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                    {sf.subtitle}
                  </p>
                </div>
                <span
                  className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${badgeClass}`}
                >
                  {sf.badgeText}
                </span>
              </header>
              <div className="my-1">
                <p className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface tabular-nums">
                  {sf.count}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {sf.description}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Quick Upload Dropzone Section */}
      <section
        aria-label={`Tải lên hồ sơ vào ${config.department}`}
        className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <label
            htmlFor={`quickUploadInput-${config.page}`}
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
                Tải lên hồ sơ, chứng từ mới ({config.department})
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {quickUploadStatus}
              </p>
            </div>
            <input
              ref={quickInputRef}
              id={`quickUploadInput-${config.page}`}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
              onChange={(e) => handleQuickFiles(e.target.files)}
              className="sr-only"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              key={config.page}
              name={`quickUploadGroup-${config.page}`}
              aria-label={`Phân nhóm lưu trữ ${config.department}`}
              value={quickUploadGroup}
              onChange={(e) => setQuickUploadGroup(e.target.value)}
              className="px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
            >
              {config.subfolders.map((sf) => (
                <option key={sf.id} value={sf.subfolderValue}>
                  {config.department} · {sf.subfolderValue}
                </option>
              ))}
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

      {/* Archive Table + Detail & Audit Panel */}
      <section
        aria-label={`Danh sách ${config.bannerTitle}`}
        className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      >
        {/* Left 8 cols */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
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
                  placeholder={config.searchPlaceholder}
                  aria-label="Tìm nhanh hồ sơ trong thư mục"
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
                                {doc.group}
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
                  aria-label="Lọc theo thư mục con"
                  value={subfolderFilter}
                  onChange={(e) => setSubfolderFilter(e.target.value)}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
                >
                  <option value="all">Tất cả thư mục con</option>
                  {config.subfolders.map((sf) => (
                    <option key={sf.id} value={sf.subfolderValue}>
                      {sf.subfolderValue}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Lọc theo trạng thái hạn"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | 'expiring' | 'valid')
                  }
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="expiring">
                    {config.page === 'customer-orders'
                      ? 'Sắp đến CRD (≤ 30 ngày)'
                      : 'Sắp hết hạn (≤ 30 ngày)'}
                  </option>
                  <option value="valid">Đang hiệu lực</option>
                </select>
                <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {filteredDocs.length} / {documents.length} tài liệu
                </span>
              </div>
            </div>

            {filteredDocs.length > 0 ? (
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
                          {config.colNameHeader}
                        </span>
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-light-on-surface-variant hidden md:table-cell"
                      >
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          Phân nhóm
                        </span>
                      </th>
                      <th scope="col" className="px-4 py-3 text-light-on-surface-variant">
                        <span className="font-label text-label-sm uppercase tracking-wider">
                          {config.colExpiryHeader}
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
                    {filteredDocs.map((doc) => {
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
                              {doc.group}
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
                  Không tìm thấy hồ sơ phù hợp
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Thử xóa bộ lọc thư mục con hoặc nhập mã tài liệu khác.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 cols: Detail & Audit Trail Panel */}
        <aside
          aria-label={`Chi tiết ${config.bannerTitle}`}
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
                  {config.summaryLabel}
                </p>
                <p className="font-body text-body-md text-light-on-surface text-pretty">
                  {selectedDoc.summary}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-2 p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Phân nhóm
                  </dt>
                  <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                    {selectedDoc.group || selectedDoc.dept}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    {config.metricLabel}
                  </dt>
                  <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                    {selectedDoc.metric}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    {config.expiryLabel}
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
                  {config.auditLabel}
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
                    {config.primaryActionIcon}
                  </span>
                  <span className="font-label text-label-lg">{config.primaryActionLabel}</span>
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

      {/* Add Document Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/60"
          role="dialog"
          aria-modal="true"
          aria-labelledby="folderAddModalTitle"
        >
          <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2
                id="folderAddModalTitle"
                className="font-headline text-headline-md text-light-on-surface"
              >
                {config.modalTitle}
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
                    Mã hồ sơ
                  </span>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder={config.modalCodePlaceholder}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md font-mono"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Phân nhóm
                  </span>
                  <select
                    value={newGroup}
                    onChange={(e) => setNewGroup(e.target.value)}
                    className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md"
                  >
                    {config.subfolders.map((sf) => (
                      <option key={sf.id} value={sf.subfolderValue}>
                        {sf.subfolderValue}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {config.modalTitleLabel}
                </span>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={config.modalTitlePlaceholder}
                  className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {config.modalExpiryLabel}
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
                  Lưu vào thư mục
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
