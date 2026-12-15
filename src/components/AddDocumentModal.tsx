import React, { useEffect, useRef, useState } from 'react';
import { FOLDER_CONFIGS } from '../data/initialData';
import { ArchiveDocument, DepartmentName } from '../types/documents';

export interface AttachedFileInfo {
  name: string;
  size: string;
}

export interface AddDocumentDraft {
  dept: DepartmentName;
  group?: string;
  code?: string;
  title?: string;
  expiry?: string;
  remindDays?: string;
  files?: AttachedFileInfo[];
}

export function formatFileSize(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

const DEPT_TO_CONFIG_KEY: Record<
  DepartmentName,
  'hr-safety' | 'legal' | 'customer-orders' | 'qc-inspection'
> = {
  'Nhân sự & ATLĐ': 'hr-safety',
  'Hợp đồng & Pháp lý': 'legal',
  'Khách hàng & Đơn hàng': 'customer-orders',
  'QC & Kiểm định': 'qc-inspection',
};

const DEPT_CODE_PREFIX: Record<DepartmentName, string> = {
  'Nhân sự & ATLĐ': 'HS-NS',
  'Hợp đồng & Pháp lý': 'HS-PL',
  'Khách hàng & Đơn hàng': 'HS-KH',
  'QC & Kiểm định': 'HS-QC',
};

interface AddDocumentModalProps {
  open: boolean;
  draft: AddDocumentDraft;
  docCount: number;
  onClose: () => void;
  onSubmit: (doc: ArchiveDocument, fileNames: string[]) => void;
}

export const AddDocumentModal: React.FC<AddDocumentModalProps> = ({
  open,
  draft,
  docCount,
  onClose,
  onSubmit,
}) => {
  const [dept, setDept] = useState<DepartmentName>(draft.dept);
  const [group, setGroup] = useState<string>(draft.group || '');
  const [code, setCode] = useState<string>(draft.code || '');
  const [title, setTitle] = useState<string>(draft.title || '');
  const [expiry, setExpiry] = useState<string>(draft.expiry || '15/06/2027');
  const [remindDays, setRemindDays] = useState<string>(draft.remindDays || '30');
  const [summary, setSummary] = useState<string>('');
  const [sensitive, setSensitive] = useState<boolean>(false);
  const [selectedFiles, setSelectedFiles] = useState<AttachedFileInfo[]>(draft.files || []);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const targetDept = draft.dept;
    const folderCfg = FOLDER_CONFIGS[DEPT_TO_CONFIG_KEY[targetDept]];
    const defaultGroup = draft.group || folderCfg.subfolders[0]?.subfolderValue || '';
    const defaultCode =
      draft.code ||
      `${DEPT_CODE_PREFIX[targetDept]}-${String(docCount + 1).padStart(3, '0')}`;

    setDept(targetDept);
    setGroup(defaultGroup);
    setCode(defaultCode);
    setTitle(draft.title || '');
    setExpiry(draft.expiry || folderCfg.modalExpiryDefault || '15/06/2027');
    setRemindDays(draft.remindDays || '30');
    setSummary('');
    setSensitive(false);
    setSelectedFiles(draft.files || []);
  }, [open, draft, docCount]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeFolderConfig = FOLDER_CONFIGS[DEPT_TO_CONFIG_KEY[dept]];

  const handleDeptChange = (nextDept: DepartmentName) => {
    setDept(nextDept);
    const nextCfg = FOLDER_CONFIGS[DEPT_TO_CONFIG_KEY[nextDept]];
    setGroup(nextCfg.subfolders[0]?.subfolderValue || '');
  };

  const handleAddFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: AttachedFileInfo[] = Array.from(files).map((f) => ({
      name: f.name,
      size: formatFileSize(f.size),
    }));
    setSelectedFiles((prev) => [...prev, ...added]);
    if (!title.trim()) {
      setTitle(added[0].name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalCode =
      code.trim() || `${DEPT_CODE_PREFIX[dept]}-${String(docCount + 1).padStart(3, '0')}`;
    const primaryFile = selectedFiles[0];
    const extraLabel = selectedFiles.length > 1 ? ` (+${selectedFiles.length - 1} tệp)` : '';
    const fileLabel = primaryFile ? `${primaryFile.name}${extraLabel}` : null;
    const finalGroup = group || activeFolderConfig.subfolders[0]?.subfolderValue;

    const newDoc: ArchiveDocument = {
      id: finalCode,
      title: title.trim(),
      subtitle: `${fileLabel ? `${fileLabel} · ` : 'Hồ sơ mới tải lên · '}${finalGroup || dept}`,
      dept,
      group: finalGroup,
      expiry: expiry.trim() || '15/06/2027',
      status: 'valid',
      statusLabel: 'Đang hiệu lực',
      metric: primaryFile ? `PDF · ${primaryFile.size}` : 'Vừa cập nhật',
      sensitive,
      remindDays,
      summary:
        summary.trim() ||
        `Hồ sơ mới được lưu vào ${dept}${finalGroup ? ` (${finalGroup})` : ''} với chế độ nhắc hạn trước ${remindDays} ngày.`,
      audit: [
        {
          time: '14/12/2026 17:30',
          actor: 'Người dùng hiện tại',
          action: fileLabel
            ? `Tải lên hồ sơ mới (${fileLabel})`
            : `Thêm mới hồ sơ ${finalCode}`,
        },
      ],
    };

    onSubmit(
      newDoc,
      selectedFiles.map((f) => f.name)
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unifiedAddModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4 shadow-xl">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
          <div className="flex items-center gap-2">
            <span
              className="material-symbols-outlined text-light-secondary text-[22px]"
              aria-hidden="true"
            >
              upload_file
            </span>
            <h2
              id="unifiedAddModalTitle"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Thêm mới &amp; Tải lên hồ sơ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded hover:bg-light-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Mã tham chiếu
              </span>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="VD: HS-PL-019"
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md font-mono focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Phòng ban lưu trữ
              </span>
              <select
                value={dept}
                onChange={(e) => handleDeptChange(e.target.value as DepartmentName)}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              >
                <option value="Nhân sự & ATLĐ">Nhân sự &amp; ATLĐ</option>
                <option value="Hợp đồng & Pháp lý">Hợp đồng &amp; Pháp lý</option>
                <option value="Khách hàng & Đơn hàng">Khách hàng &amp; Đơn hàng</option>
                <option value="QC & Kiểm định">QC &amp; Kiểm định</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Phân nhóm thư mục
              </span>
              <select
                value={group}
                onChange={(e) => setGroup(e.target.value)}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              >
                {activeFolderConfig.subfolders.map((sf) => (
                  <option key={sf.id} value={sf.subfolderValue}>
                    {sf.subfolderValue}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Nhắc trước kỳ hạn
              </span>
              <select
                value={remindDays}
                onChange={(e) => setRemindDays(e.target.value)}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              >
                <option value="7">Nhắc trước 7 ngày</option>
                <option value="15">Nhắc trước 15 ngày</option>
                <option value="30">Nhắc trước 30 ngày (Mặc định)</option>
                <option value="60">Nhắc trước 60 ngày</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Tên hồ sơ / Chứng từ
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={activeFolderConfig.modalTitlePlaceholder}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Ngày hết hạn
              </span>
              <input
                type="text"
                required
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md tabular-nums focus:outline-none focus:ring-2 focus:ring-light-tertiary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Tóm tắt nội dung &amp; Ghi chú (tùy chọn)
            </span>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Mô tả ngắn phạm vi áp dụng hoặc lưu ý kiểm toán..."
              className="px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-body-md focus:outline-none focus:ring-2 focus:ring-light-tertiary"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Tệp đính kèm (PDF, DOCX, XLSX, JPG/PNG)
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="font-label text-label-sm text-text-link hover:underline cursor-pointer"
              >
                {selectedFiles.length > 0 ? '+ Chọn thêm / đổi tệp' : '+ Chọn tệp từ máy'}
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
              onChange={(e) => {
                handleAddFiles(e.target.files);
                e.target.value = '';
              }}
              className="sr-only"
            />

            {selectedFiles.length > 0 ? (
              <ul className="divide-y divide-light-outline-variant rounded-lg border border-light-outline-variant bg-light-surface-container-low overflow-hidden">
                {selectedFiles.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="material-symbols-outlined text-light-tertiary text-[18px] shrink-0"
                        aria-hidden="true"
                      >
                        description
                      </span>
                      <span className="font-body text-body-sm font-medium text-light-on-surface truncate">
                        {file.name}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                        ({file.size})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label={`Xóa tệp ${file.name}`}
                      className="p-1 rounded hover:bg-light-surface-container text-light-on-surface-variant cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 p-3 rounded-lg border-2 border-dashed border-light-outline-variant bg-light-surface-container-low hover:border-light-tertiary text-left cursor-pointer transition-colors duration-150"
              >
                <span
                  className="material-symbols-outlined text-light-tertiary text-[22px]"
                  aria-hidden="true"
                >
                  upload_file
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Nhấn để chọn tệp đính kèm từ máy tính...
                </span>
              </button>
            )}
          </div>

          <label className="flex items-start gap-2 p-3 rounded bg-light-surface-container-low border border-light-outline-variant cursor-pointer">
            <input
              type="checkbox"
              checked={sensitive}
              onChange={(e) => setSensitive(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded-sm text-light-secondary border-light-outline"
            />
            <span className="font-body text-body-sm text-light-on-surface">
              Đánh dấu tài liệu nhạy cảm (hạn chế hiển thị thông tin cá nhân).
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-navy-glow font-label text-label-lg cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                check_circle
              </span>
              <span>Lưu hồ sơ</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
