import React, { useEffect, useRef, useState } from 'react';
import { AppPage } from '../types/documents';
import { SearchSuggestionItem } from '../utils/searchDocs';

interface SidebarCounts {
  all: number;
  hr: number;
  legal: number;
  orders: number;
  qc: number;
  expiringBadge: number;
  complianceActive: number;
}

interface AppShellProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchSuggestions: SearchSuggestionItem[];
  onSelectSuggestion: (item: SearchSuggestionItem) => void;
  onPrimaryHeaderAction: () => void;
  counts: SidebarCounts;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  searchSuggestions,
  onSelectSuggestion,
  onPrimaryHeaderAction,
  counts,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const isExpiryPage = activePage === 'expiry';
  const isUploadPage = activePage === 'upload';

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setSidebarOpen(false);
  };

  useEffect(() => {
    setHighlightedIdx(-1);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchPlaceholder =
    activePage === 'customer-orders'
      ? 'Tìm nhanh hồ sơ, mã PO...'
      : activePage === 'qc-inspection'
        ? 'Tìm nhanh hồ sơ, mã QC...'
        : 'Tìm nhanh hồ sơ, tên tương tự...';

  const handleSelect = (item: SearchSuggestionItem) => {
    onSelectSuggestion(item);
    setDropdownOpen(false);
    setHighlightedIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setDropdownOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      setHighlightedIdx(-1);
      return;
    }
    if (!dropdownOpen || searchSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % searchSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev <= 0 ? searchSuggestions.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter' && highlightedIdx >= 0) {
      e.preventDefault();
      handleSelect(searchSuggestions[highlightedIdx]);
    }
  };

  const showDropdown = dropdownOpen && searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Fixed Top Chrome: Header + Sub-module Navbar */}
      <div className="fixed top-0 inset-x-0 z-30 bg-light-surface-container-lowest">
        {/* Topbar */}
        <header className="relative z-20 h-[54px] bg-navy-deepest text-dark-on-surface border-b border-dark-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Mở danh mục phòng ban"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-navy-glow text-dark-on-surface hover:bg-pill-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink shrink-0"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('archive')}
            className="flex items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink rounded px-1 py-0.5 min-w-0 cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-brand-pink text-[22px] shrink-0"
              aria-hidden="true"
            >
              local_florist
            </span>
            <span className="font-title text-title-md text-dark-on-surface whitespace-nowrap shrink-0">
              D2D <span className="text-brand-pink">Factory</span>
            </span>
            <span className="hidden sm:inline-block text-dark-on-surface-variant font-body text-body-sm whitespace-nowrap truncate">
              · Xưởng Xanh · Kho Hồ sơ
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Search Input with Similar Document Dropdown */}
          <div ref={searchContainerRef} className="relative">
            <div className="flex items-center gap-1 bg-navy-base border border-dark-outline-variant rounded px-2.5 py-1.5 w-44 sm:w-72 md:w-80 focus-within:ring-2 focus-within:ring-brand-pink">
              <span
                className="material-symbols-outlined text-brand-pink text-[18px] shrink-0"
                aria-hidden="true"
              >
                search
              </span>
              <label htmlFor="topbarSearchInput" className="sr-only">
                Tìm nhanh hồ sơ
              </label>
              <input
                id="topbarSearchInput"
                type="search"
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls="topbar-search-dropdown"
                aria-autocomplete="list"
                value={searchQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setDropdownOpen(true);
                }}
                onKeyDown={handleKeyDown}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent border-0 text-dark-on-surface placeholder:text-dark-on-surface-variant font-body text-body-sm py-0 px-1 focus:outline-none focus:ring-0"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setDropdownOpen(false);
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="text-dark-on-surface-variant hover:text-dark-on-surface p-0.5 rounded cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>

            {showDropdown && (
              <div
                id="topbar-search-dropdown"
                role="listbox"
                aria-label="Hồ sơ có tên tương tự"
                className="absolute right-0 mt-1.5 w-80 sm:w-[440px] max-w-[calc(100vw-2rem)] rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-xl z-50 overflow-hidden text-light-on-surface"
              >
                <div className="px-3.5 py-2 bg-light-surface-container-low border-b border-light-outline-variant flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    Hồ sơ gợi ý &amp; tên tương tự
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    {searchSuggestions.length} kết quả
                  </span>
                </div>

                {searchSuggestions.length > 0 ? (
                  <ul className="max-h-80 overflow-y-auto divide-y divide-light-outline-variant">
                    {searchSuggestions.map((item, idx) => {
                      const isHighlighted = idx === highlightedIdx;
                      const statusClass =
                        item.statusVariant === 'overdue'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : item.statusVariant === 'expiring'
                            ? 'bg-badge-urgent-bg text-badge-urgent-text'
                            : 'bg-card-leave-bg text-success border border-card-leave-border';

                      return (
                        <li key={`${item.targetPage}-${item.id}`} role="option" aria-selected={isHighlighted}>
                          <button
                            type="button"
                            onMouseEnter={() => setHighlightedIdx(idx)}
                            onClick={() => handleSelect(item)}
                            className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-3 transition-colors duration-150 cursor-pointer ${
                              isHighlighted
                                ? 'bg-sidebar-active-bg/60'
                                : 'hover:bg-light-surface-container-low'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-mono-sm text-light-secondary font-medium shrink-0">
                                  {item.id}
                                </span>
                                <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                                  · {item.dept}
                                </span>
                              </div>
                              <p className="font-body text-body-md font-semibold text-light-on-surface truncate mt-0.5">
                                {item.title}
                              </p>
                              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                                {item.subtitle}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 mt-0.5 px-2 py-0.5 rounded-full font-label text-label-sm ${statusClass}`}
                            >
                              {item.statusLabel}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="p-4 text-center flex flex-col items-center gap-1">
                    <span
                      className="material-symbols-outlined text-[24px] text-light-on-surface-variant"
                      aria-hidden="true"
                    >
                      search_off
                    </span>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Không tìm thấy hồ sơ nào có tên tương tự &ldquo;{searchQuery}&rdquo;.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onPrimaryHeaderAction}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-light-secondary text-light-on-secondary hover:bg-brand-rose-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {isUploadPage ? 'arrow_back' : 'upload_file'}
            </span>
            <span className="font-label text-label-lg hidden sm:inline">
              {isUploadPage ? 'Kho hồ sơ' : 'Thêm hồ sơ mới'}
            </span>
          </button>
        </div>
        </header>

        {/* Sub-module Bar (2 Tabs below Header) */}
        <nav
          aria-label="Thanh phân hệ"
          className="relative z-10 h-[48px] bg-light-surface-container-lowest border-b border-light-outline-variant px-4 lg:px-6 flex items-center gap-6 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => handleNavClick('archive')}
            aria-current={!isExpiryPage ? 'page' : undefined}
            className={`h-full inline-flex items-center gap-2 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              !isExpiryPage
                ? 'border-light-secondary text-light-secondary'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              folder_shared
            </span>
            <span>Kho Hồ sơ &amp; Chứng từ</span>
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('expiry')}
            aria-current={isExpiryPage ? 'page' : undefined}
            className={`h-full inline-flex items-center gap-2 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              isExpiryPage
                ? 'border-light-secondary text-light-secondary'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              event_available
            </span>
            <span>Nhắc hạn &amp; Lịch tuân thủ</span>
            <span className="px-2 py-0.5 rounded-full bg-badge-urgent-bg text-badge-urgent-text font-label text-label-sm tabular-nums">
              {counts.complianceActive}
            </span>
          </button>
        </nav>
      </div>

      {/* App Shell Body */}
      <div className="flex-1 flex relative pt-[102px] lg:pl-[240px]">
        {/* Mobile Drawer Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-navy-deepest/60 z-40 lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* Left Sidebar (Fixed below header + navbar on desktop, slide-over drawer on mobile) */}
        <aside
          aria-label="Danh mục phòng ban"
          className={`fixed top-0 bottom-0 lg:top-[102px] left-0 z-50 lg:z-20 w-[240px] shrink-0 bg-light-surface-container-low border-r border-light-outline-variant p-4 flex flex-col gap-6 overflow-y-auto transition-transform duration-250 ease-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-light-outline-variant">
            <span className="font-title text-title-md text-light-on-surface">
              Phòng ban lưu trữ
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Đóng danh mục"
              className="p-1.5 rounded hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Phân loại theo phòng ban">
            <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant px-2.5 pb-1">
              Lưu trữ theo phòng ban
            </p>

            <button
              type="button"
              onClick={() => handleNavClick('archive')}
              aria-current={activePage === 'archive' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'archive'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                  inventory_2
                </span>
                <span className="truncate">Tất cả hồ sơ</span>
              </span>
              <span
                className={`font-label text-label-sm px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                  activePage === 'archive'
                    ? 'bg-light-surface-container-lowest text-sidebar-active-text'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {counts.all}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('hr-safety')}
              aria-current={activePage === 'hr-safety' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'hr-safety'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                  badge
                </span>
                <span className="truncate">Nhân sự &amp; ATLĐ</span>
              </span>
              <span
                className={`font-label text-label-sm px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                  activePage === 'hr-safety'
                    ? 'bg-light-surface-container-lowest text-sidebar-active-text'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {counts.hr}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('legal')}
              aria-current={activePage === 'legal' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'legal'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                  gavel
                </span>
                <span className="truncate">Hợp đồng &amp; Pháp lý</span>
              </span>
              <span
                className={`font-label text-label-sm px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                  activePage === 'legal'
                    ? 'bg-light-surface-container-lowest text-sidebar-active-text'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {counts.legal}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('customer-orders')}
              aria-current={activePage === 'customer-orders' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'customer-orders'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                  shopping_bag
                </span>
                <span className="truncate">Khách hàng &amp; Đơn hàng</span>
              </span>
              <span
                className={`font-label text-label-sm px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                  activePage === 'customer-orders'
                    ? 'bg-light-surface-container-lowest text-sidebar-active-text'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {counts.orders}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('qc-inspection')}
              aria-current={activePage === 'qc-inspection' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'qc-inspection'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                  verified_user
                </span>
                <span className="truncate">QC &amp; Kiểm định</span>
              </span>
              <span
                className={`font-label text-label-sm px-2 py-0.5 rounded-full tabular-nums shrink-0 ${
                  activePage === 'qc-inspection'
                    ? 'bg-light-surface-container-lowest text-sidebar-active-text'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {counts.qc}
              </span>
            </button>
          </nav>

          <div className="pt-4 border-t border-light-outline-variant flex flex-col gap-1">
            <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant px-2.5 pb-1">
              Tác vụ &amp; Cảnh báo
            </p>

            <button
              type="button"
              onClick={() => handleNavClick('upload')}
              aria-current={activePage === 'upload' ? 'page' : undefined}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'upload'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[19px] shrink-0" aria-hidden="true">
                cloud_upload
              </span>
              <span className="truncate">Tải lên hồ sơ mới</span>
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('expiry')}
              aria-current={activePage === 'expiry' ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded text-left font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                activePage === 'expiry'
                  ? 'bg-sidebar-active-bg text-sidebar-active-text'
                  : 'text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  className="material-symbols-outlined text-badge-urgent-text text-[19px] shrink-0"
                  aria-hidden="true"
                >
                  notifications_active
                </span>
                <span className="truncate">Nhắc hạn (≤ 30 ngày)</span>
              </span>
              <span
                role="status"
                className="inline-flex items-center justify-center min-w-[24px] px-2 py-0.5 rounded-full bg-badge-urgent-bg text-badge-urgent-text font-label text-label-sm tabular-nums shrink-0"
              >
                {counts.expiringBadge}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">{children}</div>
      </div>
    </div>
  );
};
