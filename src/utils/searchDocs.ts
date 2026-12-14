import { AppPage, ArchiveDocument, ComplianceItem } from '../types/documents';

export interface SearchSuggestionItem {
  id: string;
  title: string;
  subtitle: string;
  dept: string;
  statusLabel: string;
  statusVariant: 'valid' | 'expiring' | 'overdue';
  targetPage: AppPage;
  score: number;
}

export function normalizeVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function computeMatchScore(query: string, fields: string[]): number {
  const normQuery = normalizeVietnamese(query);
  if (!normQuery) return 0;

  const tokens = normQuery.split(/\s+/).filter(Boolean);
  const combined = fields.map(normalizeVietnamese).join(' ');
  const idNorm = normalizeVietnamese(fields[0] || '');
  const titleNorm = normalizeVietnamese(fields[1] || '');

  // Exact or prefix code match gets top priority
  if (idNorm === normQuery) return 100;
  if (idNorm.startsWith(normQuery)) return 90;
  if (titleNorm.startsWith(normQuery)) return 85;
  if (titleNorm.includes(normQuery)) return 75;

  // All query tokens appear anywhere across fields
  const allTokensMatch = tokens.every((t) => combined.includes(t));
  if (allTokensMatch) return 60;

  // Partial token overlap for "similar name" matching
  const matchedTokens = tokens.filter((t) => t.length >= 2 && combined.includes(t));
  if (matchedTokens.length > 0) {
    return Math.round((matchedTokens.length / tokens.length) * 45);
  }

  // Substring similarity on individual words in title
  const titleWords = titleNorm.split(/\s+/);
  let fuzzyHits = 0;
  for (const qt of tokens) {
    if (qt.length < 2) continue;
    if (titleWords.some((w) => w.includes(qt.slice(0, Math.max(2, qt.length - 1))))) {
      fuzzyHits++;
    }
  }
  if (fuzzyHits > 0) {
    return 20 + fuzzyHits * 5;
  }

  return 0;
}

export function getDeptTargetPage(dept: string): AppPage {
  if (dept === 'Nhân sự & ATLĐ') return 'hr-safety';
  if (dept === 'Hợp đồng & Pháp lý') return 'legal';
  if (dept === 'Khách hàng & Đơn hàng') return 'customer-orders';
  if (dept === 'QC & Kiểm định') return 'qc-inspection';
  return 'archive';
}

export function searchAllDocuments(
  query: string,
  sources: {
    archiveDocs: ArchiveDocument[];
    hrDocs: ArchiveDocument[];
    legalDocs: ArchiveDocument[];
    orderDocs: ArchiveDocument[];
    qcDocs: ArchiveDocument[];
    complianceItems: ComplianceItem[];
  },
  limit = 8
): SearchSuggestionItem[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const map = new Map<string, SearchSuggestionItem>();

  const registerDoc = (doc: ArchiveDocument, page: AppPage) => {
    const score = computeMatchScore(trimmed, [
      doc.id,
      doc.title,
      doc.subtitle,
      doc.dept,
      doc.group || '',
    ]);
    if (score <= 0) return;

    const existing = map.get(doc.id);
    if (!existing || score > existing.score) {
      map.set(doc.id, {
        id: doc.id,
        title: doc.title,
        subtitle: doc.subtitle,
        dept: doc.dept,
        statusLabel: doc.statusLabel,
        statusVariant:
          doc.status === 'overdue'
            ? 'overdue'
            : doc.status === 'expiring'
              ? 'expiring'
              : 'valid',
        targetPage: page,
        score,
      });
    }
  };

  sources.hrDocs.forEach((d) => registerDoc(d, 'hr-safety'));
  sources.legalDocs.forEach((d) => registerDoc(d, 'legal'));
  sources.orderDocs.forEach((d) => registerDoc(d, 'customer-orders'));
  sources.qcDocs.forEach((d) => registerDoc(d, 'qc-inspection'));
  sources.archiveDocs.forEach((d) => registerDoc(d, 'archive'));

  sources.complianceItems.forEach((it) => {
    if (it.column === 'renewed') return;
    const score = computeMatchScore(trimmed, [it.id, it.title, it.dept, it.owner]);
    if (score <= 0) return;
    if (!map.has(it.id)) {
      map.set(it.id, {
        id: it.id,
        title: it.title,
        subtitle: `${it.dept} · Phụ trách: ${it.owner}`,
        dept: it.dept,
        statusLabel: it.badgeText,
        statusVariant: it.column === 'overdue' ? 'overdue' : 'expiring',
        targetPage: 'expiry',
        score,
      });
    }
  });

  return Array.from(map.values())
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, limit);
}

export function searchDocsInList(
  query: string,
  docs: ArchiveDocument[],
  limit = 6
): ArchiveDocument[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  return docs
    .map((doc) => ({
      doc,
      score: computeMatchScore(trimmed, [
        doc.id,
        doc.title,
        doc.subtitle,
        doc.dept,
        doc.group || '',
      ]),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.doc);
}
