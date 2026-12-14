import React, { useEffect, useMemo, useState } from 'react';
import { AppPage, ArchiveDocument } from '../types/documents';
import { normalizeVietnamese } from '../utils/searchDocs';

interface DocumentDetailViewProps {
  document: ArchiveDocument;
  returnPage: AppPage;
  complianceActiveCount: number;
  onBack: () => void;
  onNavigate: (page: AppPage) => void;
  onRecordDownload: (docId: string, fileLabel: string) => void;
}

const STITCH_FIELD_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrAK9tUom51bM5ZlJYdol2M-7ELlTPybYaBJYvKB7oZDTMtxtbof1tFza7u0TaWksbB1wkAvNMZ-tMgcZAueAgGblLuJzx6b56Yskt0I0hD6cbEfkRKcZ-LTFCmGpIZQJw87dVnqaKCzFhTgpH6cyQw95RsCYj384YGEwZweeUrskDrAJKj9z3k7KJN0a2bgTys523vJgq0EPiFR75N3q4cFZGO3D26C8LCBxkIUjCCG4JuS6TitEzpXTSZL5uNuBCKh2Q';

const FALLBACK_FIELD_IMAGE_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
      <rect width="960" height="540" fill="#131D47"/>
      <rect x="40" y="40" width="880" height="460" rx="16" fill="#1E2C66" stroke="#334155" stroke-width="2"/>
      <rect x="90" y="100" width="240" height="300" rx="10" fill="#0E1633" stroke="#F48FB1" stroke-width="2"/>
      <circle cx="210" cy="210" r="46" fill="#BE185D"/>
      <rect x="150" y="290" width="120" height="16" rx="8" fill="#F48FB1"/>
      <rect x="130" y="324" width="160" height="12" rx="6" fill="#94A3B8"/>
      <rect x="380" y="110" width="480" height="36" rx="8" fill="#0E1633"/>
      <rect x="380" y="170" width="420" height="20" rx="6" fill="#2A5BAE"/>
      <rect x="380" y="210" width="460" height="20" rx="6" fill="#234F9B"/>
      <rect x="380" y="250" width="380" height="20" rx="6" fill="#234F9B"/>
      <rect x="380" y="310" width="210" height="80" rx="10" fill="#157D3C" fill-opacity="0.25" stroke="#157D3C" stroke-width="2"/>
      <text x="485" y="356" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="bold" fill="#E6F4EA">DAT CHUAN KIEM DINH</text>
      <text x="480" y="458" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#CBD5E1">Anh hien truong kiem tra — D2D Factory &amp; Xuong Xanh</text>
    </svg>`
  );

function sanitizePdfAscii(input: string): string {
  return normalizeVietnamese(input)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function createSimplePdfBlob(doc: ArchiveDocument, ownerName: string): Blob {
  const lines = [
    `D2D FACTORY - XUONG XANH | HO SO LUU TRU`,
    `Ma ho so: ${sanitizePdfAscii(doc.id)}`,
    `Tieu de: ${sanitizePdfAscii(doc.title)}`,
    `Phong ban: ${sanitizePdfAscii(doc.dept)}`,
    `Phu trach: ${sanitizePdfAscii(ownerName)}`,
    `Han hieu luc: ${sanitizePdfAscii(doc.expiry)} (${sanitizePdfAscii(doc.statusLabel)})`,
    `Thong so: ${sanitizePdfAscii(doc.metric)}`,
    `Tom tat: ${sanitizePdfAscii(doc.summary).slice(0, 95)}`,
  ];

  const textOps = lines
    .map((line, i) => `BT /F1 ${i === 0 ? 14 : 11} Tf 50 ${760 - i * 24} Td (${line}) Tj ET`)
    .join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${textOps.length} >> stream\n${textOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  window.document.body.appendChild(anchor);
  anchor.click();
  window.document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function resolveOwnerName(doc: ArchiveDocument): string {
  if (doc.id === 'HS-PL-004') return 'Lê Hoàng Nam';
  for (const entry of doc.audit) {
    if (entry.actor && !entry.actor.toLowerCase().includes('hệ thống')) {
      return entry.actor.replace(/\s*\([^)]*\)/g, '').trim();
    }
  }
  if (doc.dept === 'Nhân sự & ATLĐ') return 'Nguyễn Thị Lan';
  if (doc.dept === 'Hợp đồng & Pháp lý') return 'Lê Hoàng Nam';
  if (doc.dept === 'Khách hàng & Đơn hàng') return 'Trần Trúc Như';
  return 'Phạm Quốc Hùng';
}

function buildFileSlug(doc: ArchiveDocument): string {
  const cleanTitle = normalizeVietnamese(doc.title)
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
  return `${doc.id}_${cleanTitle || 'HoSo'}_2026_KySo.pdf`;
}

export const DocumentDetailView: React.FC<DocumentDetailViewProps> = ({
  document: doc,
  returnPage,
  complianceActiveCount,
  onBack,
  onNavigate,
  onRecordDownload,
}) => {
  const [activeTab, setActiveTab] = useState<'pdf' | 'image'>('pdf');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoom, setZoom] = useState<number>(100);
  const [toastText, setToastText] = useState<string | null>(null);
  const [imgSrc, setImgSrc] = useState<string>(STITCH_FIELD_IMAGE_URL);

  useEffect(() => {
    setActiveTab('pdf');
    setCurrentPage(1);
    setZoom(100);
    setToastText(null);
    setImgSrc(STITCH_FIELD_IMAGE_URL);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [doc.id]);

  const ownerName = useMemo(() => resolveOwnerName(doc), [doc]);
  const pdfFileName = useMemo(() => buildFileSlug(doc), [doc]);
  const isPcccSample = doc.id === 'HS-PL-004';
  const fileSizeLabel = useMemo(() => {
    if (/(\d+(?:\.\d+)?)\s*(MB|KB)/i.test(doc.metric)) {
      return doc.metric;
    }
    return 'PDF · 2.4 MB';
  }, [doc.metric]);

  const imageFileName = isPcccSample
    ? 'IMG_20261210_PCCC_XuongXanh.jpg'
    : `IMG_20261210_${doc.id}_HienTruong.jpg`;

  const statusBadgeClass =
    doc.status === 'overdue'
      ? 'bg-light-error-container text-light-on-error-container'
      : doc.status === 'expiring'
        ? 'bg-badge-urgent-bg text-badge-urgent-text'
        : 'bg-card-leave-bg text-success border border-card-leave-border';

  const returnIsExpiry = returnPage === 'expiry';

  const handleDownloadPdf = () => {
    const label = `${pdfFileName} (${fileSizeLabel.replace(/^PDF\s*·\s*/i, '')})`;
    setToastText(`Đang tải xuống hồ sơ gốc: ${label}`);
    triggerBrowserDownload(createSimplePdfBlob(doc, ownerName), pdfFileName);
    onRecordDownload(doc.id, pdfFileName);
  };

  const handleDownloadImage = () => {
    const label = `${imageFileName} (1.8 MB)`;
    setToastText(`Đang tải xuống hồ sơ gốc: ${label}`);
    const svgBlob = new Blob([decodeURIComponent(FALLBACK_FIELD_IMAGE_SVG.split(',')[1])], {
      type: 'image/svg+xml',
    });
    triggerBrowserDownload(svgBlob, imageFileName.replace(/\.jpg$/i, '.svg'));
    onRecordDownload(doc.id, imageFileName);
  };

  const pdfPages = useMemo(() => {
    if (isPcccSample) {
      return [
        {
          docNo: 'Số: 142/GP-PCCC-LA · Bản ký số hợp lệ',
          title: 'GIẤY PHÉP ĐỦ ĐIỀU KIỆN PCCC & MÔI TRƯỜNG XƯỞNG',
          content: (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Đơn vị sở hữu:
                  </span>
                  <p className="font-semibold">Công ty TNHH D2D Factory — Xưởng Xanh</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Địa điểm kiểm định:
                  </span>
                  <p className="font-semibold">Lô B4, KCN Long An (2.400 m²)</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Ngày cấp / Hiệu lực:
                  </span>
                  <p className="font-semibold tabular-nums">08/01/2026 – 08/01/2027</p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Hạng mục thẩm duyệt:
                  </span>
                  <p className="font-semibold">Hệ thống PCCC &amp; Xử lý nước thải</p>
                </div>
              </div>

              <p className="text-pretty">
                Căn cứ kết quả kiểm tra thực tế hệ thống báo cháy tự động, họng nước chữa cháy vách
                tường, bình chữa cháy tại Xưởng May A, Xưởng May B và khu vực kho nguyên phụ liệu, cơ
                quan chức năng xác nhận cơ sở đủ điều kiện an toàn vận hành sản xuất năm 2026.
              </p>

              <div className="mt-2 p-3.5 rounded border border-card-leave-border bg-card-leave-bg flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-success text-[22px]" aria-hidden="true">
                    verified
                  </span>
                  <div>
                    <p className="font-label text-label-sm text-success">CHỮ KÝ SỐ HỢP LỆ · SHA-256</p>
                    <p className="font-body text-body-sm text-light-on-surface">
                      Lê Hoàng Nam (Giám đốc) · 08/01/2026 11:00:12
                    </p>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-success">Trang 1/4</span>
              </div>
            </>
          ),
        },
        {
          docNo: 'Số: 142/GP-PCCC-LA · Phụ lục I',
          title: 'PHỤ LỤC I: DANH MỤC THIẾT BỊ PCCC ĐÃ NGHIỆM THU',
          content: (
            <>
              <p className="font-body text-body-md text-light-on-surface text-pretty">
                Bao gồm 24 bình chữa cháy bột ABC 8kg, 12 bình khí CO2 MT5, 6 họng nước chữa cháy
                vách tường và hệ thống đèn exit chỉ dẫn thoát hiểm tại Xưởng May A, Xưởng May B và
                Kho thành phẩm.
              </p>
              <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm">
                Kết quả kiểm tra áp suất đường ống: 0.65 MPa · Đạt chuẩn TCVN 3890:2023
              </div>
            </>
          ),
        },
        {
          docNo: 'Số: 142/GP-PCCC-LA · Phụ lục II',
          title: 'PHỤ LỤC II: CAM KẾT BẢO VỆ MÔI TRƯỜNG & XỬ LÝ NƯỚC THẢI',
          content: (
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              Lưu lượng xả thải trung bình 18 m³/ngày đêm, qua hệ thống xử lý đạt QCVN
              40:2011/BTNMT cột A trước khi đấu nối vào hệ thống thu gom tập trung của KCN Long An.
            </p>
          ),
        },
        {
          docNo: 'Số: 142/GP-PCCC-LA · Xác thực điện tử',
          title: 'TRANG XÁC NHẬN KÝ SỐ & DẤU PHÁP LÝ DOANH NGHIỆP',
          content: (
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              Văn bản được số hóa và lưu trữ nguyên vẹn bản gốc trên Cloudflare R2 / D1 của hệ thống
              D2D Factory. Mọi chỉnh sửa đều được ghi nhận nhật ký phiên bản.
            </p>
          ),
        },
      ];
    }

    return [
      {
        docNo: `Mã tài liệu: ${doc.id} · Bản lưu trữ điện tử`,
        title: doc.title.toUpperCase(),
        content: (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Đơn vị ban hành / lưu trữ:
                </span>
                <p className="font-semibold">Công ty TNHH D2D Factory — Xưởng Xanh</p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Phòng ban &amp; Phân nhóm:
                </span>
                <p className="font-semibold">
                  {doc.dept} {doc.group ? `· ${doc.group}` : ''}
                </p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Hạn hiệu lực / Mốc kiểm soát:
                </span>
                <p className="font-semibold tabular-nums">{doc.expiry}</p>
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Thông số định danh:
                </span>
                <p className="font-semibold">{doc.metric}</p>
              </div>
            </div>

            <p className="text-pretty">{doc.summary}</p>

            <div className="mt-2 p-3.5 rounded border border-card-leave-border bg-card-leave-bg flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-success text-[22px]" aria-hidden="true">
                  verified
                </span>
                <div>
                  <p className="font-label text-label-sm text-success">HỒ SƠ SỐ HÓA HỢP LỆ · SHA-256</p>
                  <p className="font-body text-body-sm text-light-on-surface">
                    Phụ trách: {ownerName} · {doc.subtitle}
                  </p>
                </div>
              </div>
              <span className="font-mono text-mono-sm text-success">Trang 1/4</span>
            </div>
          </>
        ),
      },
      {
        docNo: `Mã tài liệu: ${doc.id} · Phụ lục I`,
        title: 'PHỤ LỤC I: NỘI DUNG CHI TIẾT & PHẠM VI ÁP DỤNG',
        content: (
          <>
            <p className="font-body text-body-md text-light-on-surface text-pretty">
              Tài liệu thuộc danh mục quản lý tập trung của bộ phận <strong>{doc.dept}</strong> ({doc.subtitle}).
              Ngưỡng cảnh báo tự động được thiết lập nhắc trước <strong>{doc.remindDays || '30'} ngày</strong>{' '}
              qua Zalo OA và Email nội bộ trước ngày đến hạn {doc.expiry}.
            </p>
            <div className="p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm">
              Trạng thái hiện tại: {doc.statusLabel} · Chỉ số hồ sơ: {doc.metric}
            </div>
          </>
        ),
      },
      {
        docNo: `Mã tài liệu: ${doc.id} · Phụ lục II`,
        title: 'PHỤ LỤC II: NHẬT KÝ KIỂM TRA & PHÊ DUYỆT NỘI BỘ',
        content: (
          <div className="flex flex-col gap-2">
            {doc.audit.map((entry, idx) => (
              <div
                key={idx}
                className="p-3 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-0.5"
              >
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {entry.time} · {entry.actor}
                </span>
                <span className="font-body text-body-sm text-light-on-surface">{entry.action}</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        docNo: `Mã tài liệu: ${doc.id} · Xác thực điện tử`,
        title: 'TRANG XÁC NHẬN KÝ SỐ & LƯU TRỮ D2D FACTORY',
        content: (
          <p className="font-body text-body-md text-light-on-surface text-pretty">
            Văn bản {doc.id} được số hóa và lưu trữ nguyên vẹn bản gốc trên hệ thống D2D Factory —
            Xưởng Xanh. Mọi thao tác tải xuống, cập nhật và gia hạn đều được ghi nhận trong nhật ký
            phiên bản.
          </p>
        ),
      },
    ];
  }, [doc, isPcccSample, ownerName]);

  const activePageData = pdfPages[currentPage - 1] || pdfPages[0];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Fixed Top Chrome: Contextual Header + Sub-module Navbar */}
      <div className="fixed top-0 inset-x-0 z-30 bg-light-surface-container-lowest">
        {/* Contextual Header */}
        <header className="relative z-20 h-[54px] bg-navy-deepest text-dark-on-surface border-b border-dark-outline-variant px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-navy-glow text-dark-on-surface hover:bg-pill-blue font-label text-label-sm shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
              <span className="hidden sm:inline">Kho hồ sơ</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="material-symbols-outlined text-brand-pink text-[20px] shrink-0"
                aria-hidden="true"
              >
                description
              </span>
              <span className="font-title text-title-md text-dark-on-surface truncate">
                Chi tiết Hồ sơ · <span className="font-mono text-brand-pink">{doc.id}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-light-secondary text-light-on-secondary hover:bg-brand-rose-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                download
              </span>
              <span className="font-label text-label-lg hidden sm:inline">Tải hồ sơ gốc</span>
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
            onClick={() => onNavigate(returnIsExpiry ? 'archive' : returnPage)}
            aria-current={!returnIsExpiry ? 'page' : undefined}
            className={`h-full inline-flex items-center gap-2 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              !returnIsExpiry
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
            onClick={() => onNavigate('expiry')}
            aria-current={returnIsExpiry ? 'page' : undefined}
            className={`h-full inline-flex items-center gap-2 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
              returnIsExpiry
                ? 'border-light-secondary text-light-secondary'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              event_available
            </span>
            <span>Nhắc hạn &amp; Lịch tuân thủ</span>
            <span className="px-2 py-0.5 rounded-full bg-badge-urgent-bg text-badge-urgent-text font-label text-label-sm tabular-nums">
              {complianceActiveCount}
            </span>
          </button>
        </nav>
      </div>

      {/* Main Workspace */}
      <div className="pt-[102px] flex-1 flex flex-col">
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 lg:p-6 flex flex-col gap-6">
          {/* Download Confirmation Toast */}
          {toastText && (
            <div
              role="status"
              className="rounded-lg bg-card-leave-bg border border-card-leave-border p-4 flex items-center justify-between gap-2 text-success"
            >
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-body text-body-md font-medium">{toastText}</span>
              </div>
              <button
                type="button"
                onClick={() => setToastText(null)}
                aria-label="Đóng thông báo"
                className="p-1 rounded hover:bg-light-surface-container-lowest cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          {/* 2-Column Detail Layout */}
          <section
            aria-label="Xem trước và thông tin hồ sơ"
            className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
          >
            {/* Left 8 Cols: PDF & Image Previewer */}
            <div className="xl:col-span-8 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col">
              {/* Preview Mode Tabs & Controls */}
              <div className="px-4 py-2 bg-light-surface-container-low border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1" role="tablist" aria-label="Chế độ xem trước tệp">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'pdf'}
                    onClick={() => setActiveTab('pdf')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-sm transition-colors duration-150 cursor-pointer ${
                      activeTab === 'pdf'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      picture_as_pdf
                    </span>
                    <span>Xem trước PDF (4 trang)</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'image'}
                    onClick={() => setActiveTab('image')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-label text-label-sm transition-colors duration-150 cursor-pointer ${
                      activeTab === 'image'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      image
                    </span>
                    <span>Hình ảnh đính kèm (1)</span>
                  </button>
                </div>

                {/* PDF Zoom & Page Controls */}
                {activeTab === 'pdf' && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1}
                      aria-label="Trang trước"
                      className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_left
                      </span>
                    </button>
                    <span className="px-2 font-mono text-mono-sm text-light-on-surface tabular-nums">
                      Trang {currentPage} / {pdfPages.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(pdfPages.length, p + 1))}
                      disabled={currentPage >= pdfPages.length}
                      aria-label="Trang sau"
                      className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        chevron_right
                      </span>
                    </button>
                    <span className="h-4 w-px bg-light-outline-variant mx-1" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(80, z - 10))}
                      disabled={zoom <= 80}
                      aria-label="Thu nhỏ"
                      className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        remove
                      </span>
                    </button>
                    <span className="px-1.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {zoom}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(120, z + 10))}
                      disabled={zoom >= 120}
                      aria-label="Phóng to"
                      className="p-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container disabled:opacity-40 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        add
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* PDF Document Preview Area */}
              {activeTab === 'pdf' ? (
                <div className="bg-light-surface-container p-4 lg:p-6 flex flex-col items-center gap-4 overflow-x-auto">
                  <article
                    style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
                    className="w-full max-w-2xl bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 lg:p-8 flex flex-col gap-4 shadow-sm transition-transform duration-150"
                  >
                    <div className="text-center border-b border-light-outline-variant pb-4 flex flex-col gap-1">
                      <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                        CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Độc lập - Tự do - Hạnh phúc
                      </p>
                      <p className="font-mono text-mono-sm text-light-primary mt-2">
                        {activePageData.docNo}
                      </p>
                      <h2 className="font-headline text-title-lg text-light-on-surface mt-1">
                        {activePageData.title}
                      </h2>
                    </div>

                    <div className="flex flex-col gap-2 font-body text-body-md text-light-on-surface">
                      {activePageData.content}
                    </div>
                  </article>
                </div>
              ) : (
                /* Image Preview Area */
                <div className="bg-light-surface-container p-4 lg:p-6 flex flex-col gap-4">
                  <div className="rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
                    <img
                      src={imgSrc}
                      onError={() => setImgSrc(FALLBACK_FIELD_IMAGE_SVG)}
                      alt={`Ảnh chụp hiện trường đính kèm cho hồ sơ ${doc.id}`}
                      className="w-full max-h-[460px] object-cover"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-body text-body-sm font-semibold text-light-on-surface">
                        {isPcccSample
                          ? 'Ảnh hiện trường kiểm tra PCCC — Xưởng May A & B'
                          : `Ảnh hiện trường đính kèm — ${doc.title}`}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        {imageFileName} · 1920 × 1080 px · 1.8 MB
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-tertiary/40 bg-light-surface-container-lowest text-light-tertiary hover:bg-light-tertiary-container font-label text-label-sm transition-colors duration-150 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        download
                      </span>
                      <span>Tải ảnh gốc (.JPG)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right 4 Cols: Metadata, Download Actions & Version History */}
            <aside
              aria-label="Thông tin chi tiết và tải xuống hồ sơ"
              className="xl:col-span-4 flex flex-col gap-4"
            >
              <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
                  <span className="font-mono text-mono-sm px-2 py-0.5 rounded-sm bg-light-surface-container text-light-on-surface">
                    {doc.id}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${statusBadgeClass}`}
                  >
                    {doc.statusLabel}
                  </span>
                </div>

                <div>
                  <h1 className="font-headline text-title-lg text-light-on-surface text-balance">
                    {doc.title}
                  </h1>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1.5 text-pretty">
                    {doc.summary}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-2 p-3.5 rounded bg-light-surface-container-low border border-light-outline-variant">
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      Phòng ban
                    </dt>
                    <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                      {doc.dept}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      Phụ trách
                    </dt>
                    <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5">
                      {ownerName}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      Ngày hết hạn
                    </dt>
                    <dd className="font-body text-body-sm font-semibold text-badge-urgent-text mt-0.5 tabular-nums">
                      {doc.expiry}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      Nhắc trước
                    </dt>
                    <dd className="font-body text-body-sm font-semibold text-light-on-surface mt-0.5 tabular-nums">
                      {doc.remindDays || '30'} ngày
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      Tệp gốc
                    </dt>
                    <dd className="font-mono text-mono-sm text-light-on-surface mt-0.5">
                      {fileSizeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-label-sm text-light-on-surface-variant">
                      Đính kèm
                    </dt>
                    <dd className="font-mono text-mono-sm text-light-on-surface mt-0.5">
                      1 PDF + 1 JPG
                    </dd>
                  </div>
                </dl>

                {/* Primary Download Actions */}
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary font-label text-label-lg transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Tải xuống hồ sơ gốc (.PDF)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('image')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container font-label text-label-sm transition-colors duration-150 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      photo_library
                    </span>
                    <span>Xem ảnh hiện trường đính kèm</span>
                  </button>
                </div>

                {/* Version & Audit Trail */}
                <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-2">
                  <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                    Lịch sử phiên bản &amp; Tải xuống
                  </p>
                  <ol className="flex flex-col gap-2 border-l-2 border-light-outline-variant pl-3.5">
                    {doc.audit.map((entry, idx) => (
                      <li key={idx} className="flex flex-col gap-0.5">
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {entry.time} · {entry.actor}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface">
                          {entry.action}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </aside>
          </section>
        </main>
      </div>
    </div>
  );
};
