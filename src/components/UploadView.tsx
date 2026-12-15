import React, { useState } from 'react';
import {
  AppPage,
  ArchiveDocument,
  DepartmentName,
  RecentUploadItem,
} from '../types/documents';

interface QueuedFile {
  name: string;
  size: string;
}

interface RolePermRow {
  id: string;
  label: string;
  canView: boolean;
  canEdit: boolean;
  semibold?: boolean;
  medium?: boolean;
}

interface UploadViewProps {
  recentUploads: RecentUploadItem[];
  onSubmitUpload: (doc: ArchiveDocument, fileName: string) => void;
  onNavigate: (page: AppPage) => void;
}

export const UploadView: React.FC<UploadViewProps> = ({
  recentUploads,
  onSubmitUpload,
  onNavigate,
}) => {
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([
    { name: 'Chung_nhan_huan_luyen_ATLD_To_May_A.pdf', size: '1.8 MB' },
  ]);
  const [isDragging, setIsDragging] = useState(false);

  const [docCode, setDocCode] = useState('HS-NS-019');
  const [docDept, setDocDept] = useState<DepartmentName>('Nhân sự & ATLĐ');
  const [docTitle, setDocTitle] = useState('Chứng nhận huấn luyện ATLĐ Tổ May A - Đợt 2');
  const [issueDate, setIssueDate] = useState('14/12/2026');
  const [expiryDate, setExpiryDate] = useState('14/12/2027');
  const [remindDays, setRemindDays] = useState('30');
  const [summary, setSummary] = useState(
    'Lưu trữ chứng chỉ vận hành thiết bị và huấn luyện ATLĐ phục vụ kiểm tra liên ngành và Audit khách hàng.'
  );
  const [sensitiveFlag, setSensitiveFlag] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const [roleRows, setRoleRows] = useState<RolePermRow[]>([
    { id: 'director', label: 'Ban Giám đốc (Sếp)', canView: true, canEdit: true, semibold: true },
    { id: 'hr', label: 'Nhân sự (HR)', canView: true, canEdit: true, medium: true },
    { id: 'vp', label: 'Quản lý / Kế hoạch (VP)', canView: true, canEdit: false },
    { id: 'qc', label: 'QC & Kiểm định', canView: false, canEdit: false },
  ]);

  const appendFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: QueuedFile[] = Array.from(files).map((file) => {
      const kb = Math.max(1, Math.round(file.size / 1024));
      const sizeStr = kb > 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB';
      return { name: file.name, size: sizeStr };
    });
    setQueuedFiles((prev) => [...prev, ...added]);
    if (
      !docTitle.trim() ||
      docTitle === 'Chứng nhận huấn luyện ATLĐ Tổ May A - Đợt 2'
    ) {
      setDocTitle(added[0].name.replace(/\.[^.]+$/, ''));
    }
    setUploadSuccess(false);
  };

  const removeFile = (idx: number) => {
    setQueuedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const togglePerm = (id: string, field: 'canView' | 'canEdit') => {
    setRoleRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: !row[field] } : row))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = docCode.trim() || 'HS-NEW-01';
    const fileName = queuedFiles[0] ? queuedFiles[0].name : `${docTitle.trim()}.pdf`;

    const newDoc: ArchiveDocument = {
      id: code,
      title: docTitle.trim(),
      subtitle: `${fileName} · Ngày cấp ${issueDate}`,
      dept: docDept,
      expiry: expiryDate.trim() || '14/12/2027',
      status: 'valid',
      statusLabel: 'Đang hiệu lực',
      metric: queuedFiles[0] ? queuedFiles[0].size : 'PDF ký số',
      sensitive: sensitiveFlag,
      remindDays,
      summary: summary.trim(),
      audit: [
        {
          time: '14/12/2026 17:45',
          actor: 'Nhân sự (HR)',
          action: `Số hóa & tải lên tệp ${fileName} (nhắc trước ${remindDays} ngày)`,
        },
      ],
    };

    onSubmitUpload(newDoc, fileName);
    setUploadSuccess(true);
  };

  return (
    <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-6">
      {/* Hero Banner */}
      <section
        aria-label="Tiêu đề trang tải lên hồ sơ"
        className="rounded-xl bg-banner-dark text-dark-on-surface p-4 lg:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase tracking-wider text-dark-on-surface-variant">
            THỨ HAI, 14/12/2026 · SỐ HÓA &amp; LƯU TRỮ CHỨNG TỪ
          </span>
          <h1 className="font-headline text-headline-lg text-dark-on-surface">
            Tải lên Hồ sơ &amp; Chứng từ mới
          </h1>
          <p className="font-body text-body-sm text-dark-on-surface-variant">
            Gắn mã tham chiếu, chọn phòng ban lưu trữ, cài đặt ngày hết hạn để kích hoạt nhắc hạn
            tự động và phân quyền xem.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-navy-glow border border-dark-outline-variant">
            <span className="material-symbols-outlined text-brand-pink text-[18px]" aria-hidden="true">
              description
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">Định dạng</span>
            <span className="font-label text-label-lg text-dark-on-surface">
              PDF · DOCX · JPG
            </span>
          </div>
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-md bg-navy-glow border border-dark-outline-variant">
            <span className="material-symbols-outlined text-accent-gold text-[18px]" aria-hidden="true">
              notifications
            </span>
            <span className="font-body text-body-sm text-dark-on-surface-variant">
              Nhắc mặc định
            </span>
            <span className="font-label text-label-lg text-brand-pink tabular-nums">30 ngày</span>
          </div>
        </div>
      </section>

      {/* Upload Form & Permission Split */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Dropzone + File Queue + Metadata Fields */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          {/* Dropzone Card */}
          <section
            aria-label="Chọn tệp tải lên"
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-title-lg text-light-on-surface">
              1. Chọn hoặc kéo thả tệp chứng từ
            </h2>

            <label
              htmlFor="fileUploadInput"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                appendFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center text-center gap-2 p-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors duration-150 ${
                isDragging
                  ? 'border-light-tertiary bg-light-tertiary-container/30'
                  : 'border-light-outline-variant bg-light-surface-container-low hover:border-light-tertiary'
              }`}
            >
              <div className="w-14 h-14 rounded-full bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  cloud_upload
                </span>
              </div>
              <p className="font-title text-title-md text-light-on-surface">
                Kéo thả tệp vào đây hoặc nhấn để duyệt máy tính
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Hỗ trợ PDF, DOCX, XLSX, JPG/PNG (tối đa 25MB/tệp) · Cho phép tải lên nhiều phiên bản
              </p>
              <span className="mt-2 inline-flex items-center gap-1 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  folder_open
                </span>
                <span>Chọn tệp từ máy</span>
              </span>
              <input
                id="fileUploadInput"
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                onChange={(e) => appendFiles(e.target.files)}
                className="sr-only"
              />
            </label>

            {/* Queued Files List */}
            <div className="flex flex-col gap-1">
              <p className="font-label text-label-sm uppercase tracking-wider text-light-on-surface-variant">
                Tệp đã chọn để tải lên
              </p>
              <ul className="divide-y divide-light-outline-variant rounded-lg border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">
                {queuedFiles.length === 0 ? (
                  <li className="p-3 text-center font-body text-body-sm text-light-on-surface-variant">
                    Chưa có tệp nào được chọn.
                  </li>
                ) : (
                  queuedFiles.map((f, idx) => (
                    <li key={`${f.name}-${idx}`} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="material-symbols-outlined text-light-tertiary text-[20px] shrink-0"
                          aria-hidden="true"
                        >
                          description
                        </span>
                        <div className="min-w-0">
                          <p className="font-body text-body-sm font-medium text-light-on-surface truncate">
                            {f.name}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {f.size}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        aria-label="Xóa tệp"
                        className="p-1 rounded hover:bg-light-surface-container text-light-on-surface-variant cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </section>

          {/* Metadata Form Card */}
          <section
            aria-label="Thông tin định danh và thời hạn hồ sơ"
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-title-lg text-light-on-surface">
              2. Thông tin mã hồ sơ &amp; Nhắc hạn
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Mã tham chiếu
                </span>
                <input
                  type="text"
                  required
                  value={docCode}
                  onChange={(e) => setDocCode(e.target.value)}
                  className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md font-mono text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Phòng ban lưu trữ
                </span>
                <select
                  value={docDept}
                  onChange={(e) => setDocDept(e.target.value as DepartmentName)}
                  className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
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
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="VD: Chứng nhận huấn luyện an toàn lao động Tổ May A - Đợt 2"
                className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Ngày cấp / Ký
                </span>
                <input
                  type="text"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Ngày hết hạn
                </span>
                <input
                  type="text"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Nhắc trước (ngày)
                </span>
                <select
                  value={remindDays}
                  onChange={(e) => setRemindDays(e.target.value)}
                  className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
                >
                  <option value="7">7 ngày</option>
                  <option value="15">15 ngày</option>
                  <option value="30">30 ngày (Mặc định)</option>
                  <option value="60">60 ngày</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Tóm tắt nghiệp vụ
              </span>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="px-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              />
            </label>
          </section>
        </div>

        {/* Right 5 cols: Access Permissions + Recent Uploads + Submit */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* Permission Settings Card */}
          <section
            aria-label="Phân quyền xem hồ sơ"
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-title-lg text-light-on-surface">
              3. Phân quyền xem &amp; Bảo mật
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Thiết lập vai trò được phép xem hoặc cập nhật phiên bản mới cho tài liệu này.
            </p>

            <div className="rounded-lg border border-light-outline-variant overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-light-on-surface-variant font-label text-label-sm uppercase tracking-wider"
                    >
                      Vai trò
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center text-light-on-surface-variant font-label text-label-sm uppercase tracking-wider"
                    >
                      Xem
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center text-light-on-surface-variant font-label text-label-sm uppercase tracking-wider"
                    >
                      Sửa
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {roleRows.map((row) => (
                    <tr key={row.id}>
                      <td
                        className={`px-3.5 py-2.5 font-body text-body-sm text-light-on-surface ${
                          row.semibold ? 'font-semibold' : row.medium ? 'font-medium' : ''
                        }`}
                      >
                        {row.label}
                      </td>
                      <td className="px-3.5 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={row.canView}
                          onChange={() => togglePerm(row.id, 'canView')}
                          className="w-4 h-4 rounded-sm text-light-secondary border-light-outline"
                          aria-label={`${row.label} xem`}
                        />
                      </td>
                      <td className="px-3.5 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={row.canEdit}
                          onChange={() => togglePerm(row.id, 'canEdit')}
                          className="w-4 h-4 rounded-sm text-light-secondary border-light-outline"
                          aria-label={`${row.label} sửa`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <label className="flex items-start gap-2 p-3 rounded bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
              <input
                type="checkbox"
                checked={sensitiveFlag}
                onChange={(e) => setSensitiveFlag(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded-sm text-light-secondary border-light-outline"
              />
              <span className="font-body text-body-sm text-light-on-surface">
                Đánh dấu tài liệu nhạy cảm (tự động ẩn thông tin CCCD, SĐT, CV với VP &amp; Tổ
                trưởng).
              </span>
            </label>

            {uploadSuccess && (
              <div className="p-3.5 rounded bg-card-leave-bg border border-card-leave-border text-success font-body text-body-sm">
                Đã tải lên và lưu hồ sơ vào kho lưu trữ thành công. Nhật ký kiểm toán đã được ghi
                nhận.
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-tertiary transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                check_circle
              </span>
              <span className="font-label text-label-lg">Lưu &amp; Tải lên kho hồ sơ</span>
            </button>
          </section>

          {/* Recent Uploads Card */}
          <section
            aria-label="Hồ sơ vừa tải lên gần đây"
            className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-4 lg:p-6 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-light-on-surface">
                Lịch sử tải lên gần đây
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('archive')}
                className="font-label text-label-sm px-2.5 py-1 rounded bg-light-tertiary-container text-light-on-tertiary-container hover:underline cursor-pointer"
              >
                Mở kho →
              </button>
            </div>
            <ul className="divide-y divide-light-outline-variant">
              {recentUploads.map((item, idx) => (
                <li key={`${item.code}-${idx}`} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-mono-sm text-light-on-surface">{item.code}</p>
                    <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                      {item.fileName}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-card-leave-bg text-success border border-card-leave-border font-label text-label-sm">
                    {item.statusLabel}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </form>
    </main>
  );
};
