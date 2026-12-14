import React, { useMemo, useState } from 'react';
import { ComplianceColumn, ComplianceItem } from '../types/documents';
import { normalizeVietnamese } from '../utils/searchDocs';

interface ExpiryDashboardViewProps {
  items: ComplianceItem[];
  searchQuery: string;
  onRenewItem: (id: string) => void;
  onUpdateRemindDays: (id: string, days: string) => void;
  onResetSampleData: () => void;
  onOpenDetail: (id: string) => void;
}

export const ExpiryDashboardView: React.FC<ExpiryDashboardViewProps> = ({
  items,
  searchQuery,
  onRenewItem,
  onUpdateRemindDays,
  onResetSampleData,
  onOpenDetail,
}) => {
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [notifyToastVisible, setNotifyToastVisible] = useState(false);

  const activeItems = useMemo(() => {
    return items.filter((it) => {
      if (it.column === 'renewed') return false;
      if (!searchQuery.trim()) return true;
      const q = normalizeVietnamese(searchQuery);
      return (
        normalizeVietnamese(it.id).includes(q) ||
        normalizeVietnamese(it.title).includes(q) ||
        normalizeVietnamese(it.owner).includes(q) ||
        normalizeVietnamese(it.dept).includes(q)
      );
    });
  }, [items, searchQuery]);

  const overdueList = activeItems.filter((it) => it.column === 'overdue');
  const urgentList = activeItems.filter((it) => it.column === 'urgent');
  const earlyList = activeItems.filter((it) => it.column === 'early');

  const overdueAll = items.filter((it) => it.column === 'overdue');
  const dueSoonAll = items.filter((it) => it.column === 'urgent' || it.column === 'early');
  const totalDocsBaseline = 19;
  const compliantCount = totalDocsBaseline - overdueAll.length;
  const complianceRate = ((compliantCount / totalDocsBaseline) * 100).toFixed(1) + '%';

  const activeModalItem = useMemo(
    () => items.find((it) => it.id === activeItemId) || null,
    [items, activeItemId]
  );

  const decItems = activeItems.filter((it) => it.expiry.includes('/12/2026'));
  const janItems = activeItems.filter((it) => it.expiry.includes('/01/2027'));

  const renderCard = (item: ComplianceItem) => {
    let badgeClasses = 'bg-badge-urgent-bg text-badge-urgent-text';
    if (item.column === 'urgent') {
      badgeClasses = 'bg-light-secondary-container text-light-on-secondary-container';
    } else if (item.column === 'early') {
      badgeClasses = 'bg-light-tertiary-container text-light-on-tertiary-container';
    }

    return (
      <article
        key={item.id}
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">{item.id}</span>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${badgeClasses}`}
          >
            {item.badgeText}
          </span>
        </div>
        <h3 className="font-title text-title-md text-light-on-surface text-balance">
          {item.title}
        </h3>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {item.dept} · Phụ trách: {item.owner} · Hạn:{' '}
          <span className="tabular-nums">{item.expiry}</span>
        </p>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setActiveItemId(item.id);
              setNotifyToastVisible(false);
            }}
            className="px-3 py-1.5 rounded border border-light-tertiary/40 bg-light-surface-container-lowest text-light-tertiary hover:bg-light-tertiary-container font-label text-label-sm transition-colors duration-150 cursor-pointer"
          >
            Xem chi tiết
          </button>
          <button
            type="button"
            onClick={() => onRenewItem(item.id)}
            className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow font-label text-label-sm transition-colors duration-150 cursor-pointer"
          >
            Gia hạn +1 năm
          </button>
        </div>
      </article>
    );
  };

  const columns: {
    key: ComplianceColumn;
    title: string;
    subtitle: string;
    topBorder: string;
    list: ComplianceItem[];
    emptyText: string;
  }[] = [
    {
      key: 'overdue',
      title: 'Đã quá hạn',
      subtitle: 'Cần gia hạn hoặc cập nhật biên bản thay thế ngay',
      topBorder: 'border-t-2 border-t-light-error',
      list: overdueList,
      emptyText: 'Không có hồ sơ quá hạn.',
    },
    {
      key: 'urgent',
      title: 'Khẩn cấp (≤ 15 ngày)',
      subtitle: 'Sắp chạm ngưỡng hạn hợp đồng, CRD hoặc audit',
      topBorder: 'border-t-2 border-t-warning',
      list: urgentList,
      emptyText: 'Không có hồ sơ khẩn cấp.',
    },
    {
      key: 'early',
      title: 'Nhắc sớm (16 – 30 ngày)',
      subtitle: 'Chuẩn bị hồ sơ kiểm định và gia hạn định kỳ',
      topBorder: 'border-t-2 border-t-light-tertiary',
      list: earlyList,
      emptyText: 'Không có hồ sơ nhắc sớm.',
    },
  ];

  return (
    <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-4">
      {/* 4 Top KPI Summary Cards */}
      <section
        aria-label="Tổng quan tuân thủ và hạn hiệu lực"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
      >
        <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant border-b-2 border-b-light-tertiary rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Tổng hồ sơ hiển thị
            </span>
            <span className="material-symbols-outlined text-light-on-surface-variant text-[20px]" aria-hidden="true">
              description
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {totalDocsBaseline}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            19/19 hồ sơ được phép xem (BGĐ)
          </p>
        </div>

        <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Đã quá hạn
            </span>
            <span className="material-symbols-outlined text-light-error text-[20px]" aria-hidden="true">
              error_outline
            </span>
          </div>
          <p className="font-headline text-headline-lg text-light-error tabular-nums">
            {overdueAll.length}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Cần gia hạn hoặc bổ sung ngay
          </p>
        </div>

        <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Sắp đến hạn (≤ 30 ngày)
            </span>
            <span className="material-symbols-outlined text-warning text-[20px]" aria-hidden="true">
              schedule
            </span>
          </div>
          <p className="font-headline text-headline-lg text-warning tabular-nums">
            {dueSoonAll.length}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Tự động nhắc trước 30 / 15 / 7 ngày
          </p>
        </div>

        <div className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
              Đạt chuẩn &amp; còn hiệu lực
            </span>
            <span className="material-symbols-outlined text-success text-[20px]" aria-hidden="true">
              verified_user
            </span>
          </div>
          <p className="font-headline text-headline-lg text-success tabular-nums">
            {complianceRate}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {compliantCount}/19 hồ sơ không quá hạn
          </p>
        </div>
      </section>

      {/* Overdue Alert Banner Strip */}
      <section
        aria-label="Cảnh báo quá hạn"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2"
      >
        <div className="flex items-start gap-2">
          <span
            className="material-symbols-outlined text-light-error text-[20px] shrink-0 mt-0.5"
            aria-hidden="true"
          >
            notifications_active
          </span>
          <p className="font-body text-body-md text-light-on-surface text-pretty">
            <strong className="font-semibold">
              Cảnh báo quá hạn ({overdueAll.length}):
            </strong>{' '}
            {overdueAll.length > 0
              ? overdueAll.map((o) => `${o.id} (${o.title})`).join('; ') + '.'
              : 'Tất cả hồ sơ quá hạn đã được gia hạn.'}{' '}
            Có <strong className="font-semibold">{dueSoonAll.length}</strong> hồ sơ khác sắp đến
            hạn trong 30 ngày.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 pl-7">
          <button
            type="button"
            onClick={() => setCalendarOpen(true)}
            className="px-3.5 py-1.5 rounded border border-light-tertiary/40 bg-light-surface-container-lowest text-light-tertiary hover:bg-light-tertiary-container font-label text-label-sm transition-colors duration-150 cursor-pointer"
          >
            Mở lịch nhắc hạn
          </button>
          <button
            type="button"
            onClick={onResetSampleData}
            className="px-2 py-1.5 text-light-tertiary hover:underline font-label text-label-sm cursor-pointer"
          >
            Khôi phục dữ liệu mẫu
          </button>
        </div>
      </section>

      {/* 3-Column Compliance Kanban Board */}
      <section
        aria-label="Bảng phân loại hồ sơ quá hạn và sắp hết hạn"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start"
      >
        {columns.map((col) => (
          <div
            key={col.key}
            className={`bg-light-surface-container-low border border-light-outline-variant ${col.topBorder} rounded-lg p-4 flex flex-col gap-2`}
          >
            <div className="flex items-start justify-between gap-2 pb-1">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-title text-title-md text-light-on-surface">{col.title}</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {col.subtitle}
                </p>
              </div>
              <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm tabular-nums shrink-0">
                {col.list.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {col.list.length > 0 ? (
                col.list.map(renderCard)
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant py-2">
                  {col.emptyText}
                </p>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Detail Modal */}
      {activeModalItem && (
        <div
          className="fixed inset-0 z-50 bg-navy-deepest/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modalDocTitle"
        >
          <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-mono-sm text-light-secondary">
                  {activeModalItem.id}
                </span>
                <h3 id="modalDocTitle" className="font-title text-title-lg text-light-on-surface">
                  {activeModalItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveItemId(null)}
                aria-label="Đóng chi tiết"
                className="p-1.5 rounded hover:bg-light-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant">
              {activeModalItem.impact}
            </p>

            <dl className="grid grid-cols-2 gap-2 bg-light-surface-container-low p-4 rounded-lg border border-light-outline-variant">
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Phòng ban
                </dt>
                <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                  {activeModalItem.dept}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Phụ trách
                </dt>
                <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                  {activeModalItem.owner}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Ngày hết hạn
                </dt>
                <dd className="font-body text-body-sm font-semibold text-light-error mt-0.5 tabular-nums">
                  {activeModalItem.expiry}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Kênh nhắc
                </dt>
                <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                  Zalo OA + Email
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="remindDaysSelect"
                className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant"
              >
                Cấu hình ngưỡng nhắc trước kỳ hạn
              </label>
              <select
                id="remindDaysSelect"
                value={activeModalItem.remindDays}
                onChange={(e) => onUpdateRemindDays(activeModalItem.id, e.target.value)}
                className="w-full px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-sm text-light-on-surface"
              >
                <option value="7">Nhắc trước 7 ngày</option>
                <option value="15">Nhắc trước 15 ngày</option>
                <option value="30">Nhắc trước 30 ngày (Mặc định)</option>
                <option value="60">Nhắc trước 60 ngày</option>
              </select>
            </div>

            {notifyToastVisible && (
              <div className="p-3 rounded bg-card-leave-bg border border-card-leave-border text-success font-body text-body-sm">
                Đã gửi thông báo nhắc hạn qua Zalo OA &amp; Email đến người phụ trách.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
              <button
                type="button"
                onClick={() => {
                  const targetId = activeModalItem.id;
                  setActiveItemId(null);
                  onOpenDetail(targetId);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-tertiary/40 bg-light-surface-container-lowest text-light-tertiary hover:bg-light-tertiary-container font-label text-label-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  description
                </span>
                <span>Mở chi tiết &amp; tệp</span>
              </button>
              <button
                type="button"
                onClick={() => setNotifyToastVisible(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  send
                </span>
                <span>Gửi nhắc ngay</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onRenewItem(activeModalItem.id);
                  setActiveItemId(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow font-label text-label-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  autorenew
                </span>
                <span>Gia hạn +1 năm</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Modal */}
      {calendarOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-deepest/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="calendarModalTitle"
        >
          <div className="w-full max-w-2xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2 pb-2 border-b border-light-outline-variant">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-light-primary text-[22px]" aria-hidden="true">
                  calendar_month
                </span>
                <h3 id="calendarModalTitle" className="font-title text-title-lg text-light-on-surface">
                  Lịch nhắc hạn &amp; Tuân thủ theo tháng
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCalendarOpen(false)}
                aria-label="Đóng lịch nhắc hạn"
                className="p-1.5 rounded hover:bg-light-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2">
                <h4 className="font-title text-title-md text-light-on-surface pb-1 border-b border-light-outline-variant">
                  Tháng 12/2026 ({decItems.length} hồ sơ)
                </h4>
                <ul className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface">
                  {decItems.length > 0 ? (
                    decItems.map((it) => (
                      <li key={it.id}>
                        <strong
                          className={`font-mono text-mono-sm ${
                            it.column === 'overdue' ? 'text-light-error' : 'text-warning'
                          }`}
                        >
                          {it.expiry.slice(0, 5)}
                        </strong>{' '}
                        · {it.id} ({it.title.split('—')[0].trim()})
                      </li>
                    ))
                  ) : (
                    <li className="text-light-on-surface-variant">
                      Không còn hồ sơ đến hạn trong tháng 12/2026.
                    </li>
                  )}
                </ul>
              </div>
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-2">
                <h4 className="font-title text-title-md text-light-on-surface pb-1 border-b border-light-outline-variant">
                  Tháng 01/2027 ({janItems.length} hồ sơ)
                </h4>
                <ul className="flex flex-col gap-2 font-body text-body-sm text-light-on-surface">
                  {janItems.length > 0 ? (
                    janItems.map((it) => (
                      <li key={it.id}>
                        <strong className="font-mono text-mono-sm text-light-tertiary">
                          {it.expiry.slice(0, 5)}
                        </strong>{' '}
                        · {it.id} ({it.title.split('—')[0].trim()})
                      </li>
                    ))
                  ) : (
                    <li className="text-light-on-surface-variant">
                      Không còn hồ sơ đến hạn trong tháng 01/2027.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
