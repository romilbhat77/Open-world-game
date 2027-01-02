import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOOK_CATEGORIES,
  BookCategory,
  BookMeta,
  getBookChapter,
  getOfflineBookById,
  LibraryProgress,
  loadLibraryProgress,
  queryOfflineBooks,
  saveLibraryProgress,
  TOTAL_LIBRARY_BOOKS,
} from '../game/libraryCatalog';

type LibraryTab = 'gutenberg' | 'archive' | 'all' | 'offline' | 'bookmarked' | 'my_books';
type PaperTheme = 'cream' | 'sepia' | 'night';

const CUSTOM_BOOKS_KEY = 'unruled_custom_books_v1';
const BOOK_NOTES_KEY = 'unruled_book_notes_v1';

interface CustomBookRecord {
  id: string;
  title: string;
  author: string;
  category: string;
  pages: string[];
  updatedAt: number;
}

function loadCustomBooks(): CustomBookRecord[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_BOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomBookRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomBooks(list: CustomBookRecord[]): void {
  try {
    window.localStorage.setItem(CUSTOM_BOOKS_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

function loadBookNotes(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(BOOK_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveBookNotes(map: Record<string, string>): void {
  try {
    window.localStorage.setItem(BOOK_NOTES_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

interface GlobalBookRecord {
  uid: string;
  source: 'gutenberg' | 'archive' | 'openlibrary';
  sourceId: string;
  title: string;
  author: string;
  year: number | null;
  language: string;
  subjects: string[];
  coverUrl: string | null;
  hasFullText: boolean;
  iaId?: string;
  downloadCount?: number;
}

interface FullTextPagePayload {
  title: string;
  author: string;
  source: 'gutenberg' | 'archive' | 'openlibrary';
  sourceId: string;
  page: number;
  totalPages: number;
  totalWords: number;
  content: string;
  chapters: Array<{ title: string; page: number }>;
}

const GLOBAL_BOOKMARKS_KEY = 'unruled_global_bookmarks_v1';

interface SavedGlobalBookmark {
  record: GlobalBookRecord;
  page: number;
  totalPages?: number;
}

function loadGlobalBookmarks(): Record<string, SavedGlobalBookmark> {
  try {
    const raw = window.localStorage.getItem(GLOBAL_BOOKMARKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, SavedGlobalBookmark>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveGlobalBookmarks(map: Record<string, SavedGlobalBookmark>): void {
  try {
    window.localStorage.setItem(GLOBAL_BOOKMARKS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

const PAPER_STYLES: Record<PaperTheme, { bg: string; bar: string; text: string; muted: string; border: string; btn: string }> = {
  cream: {
    bg: 'bg-[#f7f1e3]',
    bar: 'bg-[#ede4cf]',
    text: 'text-[#1f1914]',
    muted: 'text-[#6e5740]',
    border: 'border-[#d8ccb2]',
    btn: 'border-[#a68c67] bg-[#f7f1e3] text-[#3b2a19] hover:bg-white',
  },
  sepia: {
    bg: 'bg-[#efe1c6]',
    bar: 'bg-[#e2d0ad]',
    text: 'text-[#2b1e12]',
    muted: 'text-[#6d4f32]',
    border: 'border-[#c8b08a]',
    btn: 'border-[#9c7b50] bg-[#f4e8d1] text-[#3a2614] hover:bg-[#fbf4e6]',
  },
  night: {
    bg: 'bg-[#171a21]',
    bar: 'bg-[#11141a]',
    text: 'text-[#e5e9f0]',
    muted: 'text-[#9aa5b8]',
    border: 'border-[#2e3442]',
    btn: 'border-[#444e63] bg-[#222733] text-[#e5e9f0] hover:bg-[#2d3342]',
  },
};

const SOURCE_BADGE: Record<GlobalBookRecord['source'], { label: string; color: string }> = {
  gutenberg: { label: 'Gutenberg Full', color: 'bg-[#0f766e] text-[#ecfdf5]' },
  archive: { label: 'Archive Full', color: 'bg-[#92400e] text-[#fef3c7]' },
  openlibrary: { label: 'Open Library', color: 'bg-[#1d4ed8] text-[#eff6ff]' },
};

const QUICK_TOPICS = ['Love', 'Drama', 'Psychology', 'Science', 'Shakespeare', 'India', 'History', 'Philosophy'];

const OFFLINE_PAGE_SIZE = 36;

interface BookCoverProps {
  src: string | null;
  title: string;
  fallbackLabel: string;
  className?: string;
}

const BookCoverImage: React.FC<BookCoverProps> = ({ src, title, fallbackLabel, className = 'h-24 w-16' }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex shrink-0 flex-col items-center justify-center rounded-md bg-[#3c2d1f] p-1 text-center text-[9px] font-bold text-[#fde68a] ${className}`}
      >
        {fallbackLabel}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={title}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-md bg-[#120e0a] object-cover shadow ${className}`}
    />
  );
};

interface LibraryReaderModalProps {
  open: boolean;
  sourceLabel?: string;
  onClose: () => void;
}

export const LibraryReaderModal: React.FC<LibraryReaderModalProps> = ({
  open,
  sourceLabel = 'Grand Library',
  onClose,
}) => {
  const [tab, setTab] = useState<LibraryTab>('gutenberg');
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [searchPage, setSearchPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<BookCategory | 'All'>('All');
  const [offlinePage, setOfflinePage] = useState(1);
  const [offlineJump, setOfflineJump] = useState('1');

  const [globalResults, setGlobalResults] = useState<GlobalBookRecord[]>([]);
  const [totalEstimated, setTotalEstimated] = useState<number>(36_279_827);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [offlineBook, setOfflineBook] = useState<BookMeta | null>(null);
  const [activeGlobalBook, setActiveGlobalBook] = useState<GlobalBookRecord | null>(null);
  const [fullTextData, setFullTextData] = useState<FullTextPagePayload | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);
  const [bookError, setBookError] = useState<string | null>(null);

  const [pageIdx, setPageIdx] = useState(0);
  const [jumpInput, setJumpInput] = useState('1');
  const [fontSize, setFontSize] = useState<number>(16);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('cream');

  const [progress, setProgress] = useState<LibraryProgress>(() => loadLibraryProgress());
  const [globalBookmarks, setGlobalBookmarks] = useState<Record<string, SavedGlobalBookmark>>(() =>
    loadGlobalBookmarks(),
  );
  const [customBooks, setCustomBooks] = useState<CustomBookRecord[]>(() => loadCustomBooks());
  const [bookNotes, setBookNotes] = useState<Record<string, string>>(() => loadBookNotes());
  const [activeCustomBook, setActiveCustomBook] = useState<CustomBookRecord | null>(null);
  const [writingOpen, setWritingOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('Romil');
  const [newCat, setNewCat] = useState('Personal Journal');
  const [newContent, setNewContent] = useState('');
  const [editingPage, setEditingPage] = useState(false);
  const [pageDraft, setPageDraft] = useState('');

  const searchAbortRef = useRef<AbortController | null>(null);
  const bookAbortRef = useRef<AbortController | null>(null);

  const fetchGlobalCatalog = useCallback(async (activeTab: LibraryTab, qText: string, pageNum: number) => {
    if (activeTab === 'offline' || activeTab === 'bookmarked' || activeTab === 'my_books') return;
    searchAbortRef.current?.abort();
    const ctrl = new AbortController();
    searchAbortRef.current = ctrl;

    setSearching(true);
    setSearchError(null);
    try {
      const src = activeTab === 'all' ? 'all' : activeTab;
      const params = new URLSearchParams({
        source: src,
        page: String(pageNum),
      });
      if (qText.trim()) params.set('q', qText.trim());
      const resp = await fetch(`/api/books/search?${params.toString()}`, { signal: ctrl.signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const json = (await resp.json()) as {
        totalEstimated?: number;
        results?: GlobalBookRecord[];
      };
      if (ctrl.signal.aborted) return;
      setGlobalResults(Array.isArray(json.results) ? json.results : []);
      if (typeof json.totalEstimated === 'number' && json.totalEstimated > 0) {
        setTotalEstimated(json.totalEstimated);
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setSearchError('Live worldwide catalog is busy right now. Tap Retry, or read all 1,01,200 instant offline books.');
      setGlobalResults([]);
    } finally {
      if (!ctrl.signal.aborted) setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (tab !== 'offline' && tab !== 'bookmarked' && tab !== 'my_books') {
      void fetchGlobalCatalog(tab, submittedQuery, searchPage);
    }
    return () => {
      searchAbortRef.current?.abort();
    };
  }, [open, tab, submittedQuery, searchPage, fetchGlobalCatalog]);

  const fetchFullTextPage = useCallback(async (record: GlobalBookRecord, targetPage: number) => {
    bookAbortRef.current?.abort();
    const ctrl = new AbortController();
    bookAbortRef.current = ctrl;

    setLoadingBook(true);
    setBookError(null);
    try {
      const params = new URLSearchParams({
        source: record.source,
        id: record.sourceId,
        title: record.title,
        author: record.author,
        page: String(Math.max(0, targetPage)),
        pageSize: '2100',
      });
      if (record.iaId) params.set('iaId', record.iaId);
      const resp = await fetch(`/api/books/fulltext?${params.toString()}`, { signal: ctrl.signal });
      const json = (await resp.json()) as FullTextPagePayload & { error?: string };
      if (ctrl.signal.aborted) return;
      if (!resp.ok || json.error) {
        throw new Error(json.error || 'Could not stream full book text.');
      }
      setFullTextData(json);
      setPageIdx(json.page);
      setJumpInput(String(json.page + 1));
      setGlobalBookmarks((prev) => {
        if (!prev[record.uid]) return prev;
        const next = {
          ...prev,
          [record.uid]: { record, page: json.page, totalPages: json.totalPages },
        };
        saveGlobalBookmarks(next);
        return next;
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setBookError(err instanceof Error ? err.message : 'Unable to stream full book text right now.');
    } finally {
      if (!ctrl.signal.aborted) setLoadingBook(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (offlineBook || activeGlobalBook) {
          bookAbortRef.current?.abort();
          setOfflineBook(null);
          setActiveGlobalBook(null);
          setFullTextData(null);
          setBookError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, offlineBook, activeGlobalBook, onClose]);

  const offlineData = useMemo(() => {
    if (tab !== 'offline') return { items: [] as BookMeta[], totalMatches: TOTAL_LIBRARY_BOOKS, totalPages: 1 };
    return queryOfflineBooks({
      query: submittedQuery,
      category: selectedCategory,
      page: offlinePage,
      pageSize: OFFLINE_PAGE_SIZE,
    });
  }, [tab, submittedQuery, selectedCategory, offlinePage]);

  if (!open) return null;

  const isReading = Boolean(offlineBook || activeGlobalBook || activeCustomBook);
  const paper = PAPER_STYLES[paperTheme];

  const openGlobalBook = (record: GlobalBookRecord) => {
    setOfflineBook(null);
    setActiveGlobalBook(record);
    setFullTextData(null);
    const savedPage = globalBookmarks[record.uid]?.page ?? 0;
    void fetchFullTextPage(record, savedPage);
  };

  const openOfflineBook = (book: BookMeta) => {
    bookAbortRef.current?.abort();
    setActiveGlobalBook(null);
    setFullTextData(null);
    setBookError(null);
    setOfflineBook(book);
    const savedPage = progress.lastRead[book.id] ?? 0;
    const safe = Math.max(0, Math.min(book.pages - 1, savedPage));
    setPageIdx(safe);
    setJumpInput(String(safe + 1));
  };

  const handleGlobalPageChange = (nextPage: number) => {
    if (!activeGlobalBook) return;
    const maxP = fullTextData ? Math.max(0, fullTextData.totalPages - 1) : 0;
    const safe = Math.max(0, Math.min(maxP, nextPage));
    void fetchFullTextPage(activeGlobalBook, safe);
  };

  const handleOfflinePageChange = (nextPage: number) => {
    if (!offlineBook) return;
    const safe = Math.max(0, Math.min(offlineBook.pages - 1, nextPage));
    setPageIdx(safe);
    setJumpInput(String(safe + 1));
    setProgress((prev) => {
      const updated: LibraryProgress = {
        ...prev,
        lastRead: { ...prev.lastRead, [offlineBook.id]: safe },
      };
      saveLibraryProgress(updated);
      return updated;
    });
  };

  const toggleOfflineBookmark = (bookId: number) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(bookId);
      const updated: LibraryProgress = {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== bookId)
          : [...prev.bookmarks, bookId],
      };
      saveLibraryProgress(updated);
      return updated;
    });
  };

  const toggleGlobalBookmark = (record: GlobalBookRecord) => {
    setGlobalBookmarks((prev) => {
      const next = { ...prev };
      if (next[record.uid]) {
        delete next[record.uid];
      } else {
        next[record.uid] = {
          record,
          page: pageIdx,
          totalPages: fullTextData?.totalPages,
        };
      }
      saveGlobalBookmarks(next);
      return next;
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    setSearchPage(1);
    setOfflinePage(1);
    setOfflineJump('1');
    setSubmittedQuery(cleaned);
    if (tab !== 'offline' && tab !== 'bookmarked' && tab !== 'my_books') {
      void fetchGlobalCatalog(tab, cleaned, 1);
    }
  };

  const handleSaveNewBook = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const body = newContent.trim();
    if (!title || !body) return;
    const pages = body
      .split(/\n---+\n/g)
      .map((p) => p.trim())
      .filter(Boolean);
    const created: CustomBookRecord = {
      id: `custom_${Date.now()}`,
      title,
      author: newAuthor.trim() || 'Player Author',
      category: newCat.trim() || 'Personal Journal',
      pages: pages.length > 0 ? pages : [body],
      updatedAt: Date.now(),
    };
    const next = [created, ...customBooks];
    setCustomBooks(next);
    saveCustomBooks(next);
    setNewTitle('');
    setNewContent('');
    setWritingOpen(false);
    setTab('my_books');
    setActiveCustomBook(created);
    setPageIdx(0);
    setJumpInput('1');
  };

  const handleDeleteCustomBook = (id: string) => {
    const next = customBooks.filter((b) => b.id !== id);
    setCustomBooks(next);
    saveCustomBooks(next);
    if (activeCustomBook?.id === id) setActiveCustomBook(null);
  };

  const activeNoteKey = activeCustomBook
    ? `custom:${activeCustomBook.id}:${pageIdx}`
    : activeGlobalBook
      ? `global:${activeGlobalBook.uid}:${pageIdx}`
      : offlineBook
        ? `offline:${offlineBook.id}:${pageIdx}`
        : '';

  const handleSavePageEdit = () => {
    if (activeCustomBook) {
      const updatedPages = [...activeCustomBook.pages];
      updatedPages[pageIdx] = pageDraft;
      const updated: CustomBookRecord = { ...activeCustomBook, pages: updatedPages, updatedAt: Date.now() };
      const nextList = customBooks.map((b) => (b.id === updated.id ? updated : b));
      setCustomBooks(nextList);
      saveCustomBooks(nextList);
      setActiveCustomBook(updated);
    } else if (activeNoteKey) {
      const nextNotes = { ...bookNotes, [activeNoteKey]: pageDraft };
      setBookNotes(nextNotes);
      saveBookNotes(nextNotes);
    }
    setEditingPage(false);
  };

  const chapter = offlineBook ? getBookChapter(offlineBook, pageIdx) : null;
  const totalPages = activeCustomBook
    ? Math.max(1, activeCustomBook.pages.length)
    : activeGlobalBook
      ? fullTextData?.totalPages ?? 1
      : offlineBook?.pages ?? 1;
  const progressPct = totalPages > 0 ? Math.round(((pageIdx + 1) / totalPages) * 100) : 0;
  const headerSubtitle =
    tab === 'offline'
      ? `${sourceLabel} · 1.01 Lakh+ (${TOTAL_LIBRARY_BOOKS.toLocaleString()}) Instant Offline Books`
      : tab === 'gutenberg'
        ? `${sourceLabel} · 79,800+ Complete Public-Domain Classics`
        : `${sourceLabel} · ${(totalEstimated / 10_000_000).toFixed(1)} Cr+ Worldwide Books`;
  const totalBookmarkCount = progress.bookmarks.length + Object.keys(globalBookmarks).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/92 p-2 sm:p-5"
      role="dialog"
      aria-label="World Digital Library Reader"
    >
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#d6b98b]/40 bg-[#1a1612] text-[#f5efe6] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6b98b]/20 bg-[#261e16] px-4 py-3">
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#e5b869] tabular-nums">
              {headerSubtitle}
            </div>
            <h2 className="truncate text-base font-bold text-[#faf4ea]">
              {activeGlobalBook
                ? fullTextData?.title || activeGlobalBook.title
                : offlineBook
                  ? offlineBook.title
                  : 'Read Every Page — Global & 1 Lakh+ Offline Library'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {isReading && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    activeGlobalBook
                      ? toggleGlobalBookmark(activeGlobalBook)
                      : offlineBook && toggleOfflineBookmark(offlineBook.id)
                  }
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    (activeGlobalBook && Boolean(globalBookmarks[activeGlobalBook.uid])) ||
                    (offlineBook && progress.bookmarks.includes(offlineBook.id))
                      ? 'border-[#e5b869] bg-[#e5b869]/20 text-[#fde68a]'
                      : 'border-[#f5efe6]/20 bg-[#33291f] text-[#e7ddd0] hover:bg-[#443628]'
                  }`}
                >
                  {(activeGlobalBook && globalBookmarks[activeGlobalBook.uid]) ||
                  (offlineBook && progress.bookmarks.includes(offlineBook.id))
                    ? 'Bookmarked'
                    : 'Bookmark'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const initial = activeCustomBook
                      ? activeCustomBook.pages[pageIdx] ?? ''
                      : bookNotes[activeNoteKey] ?? '';
                    setPageDraft(initial);
                    setEditingPage((v) => !v);
                  }}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    editingPage
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                      : 'border-[#e5b869]/40 bg-[#33291f] text-[#fde68a] hover:bg-[#443628]'
                  }`}
                >
                  {editingPage ? 'Cancel Edit' : activeCustomBook ? 'Edit Page' : 'Write Note'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bookAbortRef.current?.abort();
                    setOfflineBook(null);
                    setActiveGlobalBook(null);
                    setActiveCustomBook(null);
                    setFullTextData(null);
                    setBookError(null);
                    setEditingPage(false);
                  }}
                  className="cursor-pointer rounded-lg border border-[#f5efe6]/20 bg-[#33291f] px-3 py-1.5 text-xs font-semibold text-[#f5efe6] hover:bg-[#443628]"
                >
                  All Shelves
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg bg-[#9f1239] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#be123c]"
            >
              Close (Esc)
            </button>
          </div>
        </div>

        {/* FULL-PAGE READER */}
        {isReading ? (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <aside className="flex w-full shrink-0 flex-col gap-3 border-b border-[#d6b98b]/20 bg-[#211a14] p-3.5 md:w-64 md:border-r md:border-b-0">
              <div className="rounded-xl border border-[#d6b98b]/25 bg-[#2d231b] p-3 text-[#faf4ea]">
                <div className="flex items-center gap-2">
                  {activeGlobalBook ? (
                    <BookCoverImage
                      src={activeGlobalBook.coverUrl}
                      title={activeGlobalBook.title}
                      fallbackLabel={activeGlobalBook.language}
                      className="h-14 w-10"
                    />
                  ) : offlineBook ? (
                    <div
                      className="flex h-14 w-10 shrink-0 items-center justify-center rounded text-[9px] font-bold text-white shadow"
                      style={{ backgroundColor: offlineBook.accent }}
                    >
                      {offlineBook.shelf}
                    </div>
                  ) : null}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold">
                      {activeGlobalBook ? fullTextData?.title || activeGlobalBook.title : offlineBook?.title}
                    </div>
                    <div className="truncate text-[11px] text-[#d6cab9]">
                      {activeGlobalBook ? fullTextData?.author || activeGlobalBook.author : offlineBook?.author}
                    </div>
                  </div>
                </div>
                {fullTextData ? (
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums text-[#e5b869]">
                    <span>{fullTextData.totalPages.toLocaleString()} pages</span>
                    <span>{fullTextData.totalWords.toLocaleString()} words</span>
                  </div>
                ) : offlineBook ? (
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums text-[#e5b869]">
                    <span>{offlineBook.category}</span>
                    <span>{offlineBook.pages} pages</span>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  {(['cream', 'sepia', 'night'] as PaperTheme[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPaperTheme(t)}
                      className={`cursor-pointer rounded border px-2 py-1 text-[10px] font-bold capitalize ${
                        paperTheme === t
                          ? 'border-[#e5b869] bg-[#e5b869]/25 text-[#fde68a]'
                          : 'border-[#f5efe6]/15 bg-[#2a221a] text-[#d6cab9]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.max(12, s - 2))}
                    className="cursor-pointer rounded border border-[#f5efe6]/15 bg-[#2a221a] px-2 py-1 text-[10px] font-bold text-[#f5efe6]"
                    aria-label="Decrease font size"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSize((s) => Math.min(24, s + 2))}
                    className="cursor-pointer rounded border border-[#f5efe6]/15 bg-[#2a221a] px-2 py-1 text-[10px] font-bold text-[#f5efe6]"
                    aria-label="Increase font size"
                  >
                    A+
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#d6b98b]">
                  {activeGlobalBook ? 'Chapters & Sections' : 'Pages & Chapters'}
                </div>
                {activeGlobalBook ? (
                  fullTextData && fullTextData.chapters.length > 0 ? (
                    <div className="space-y-1">
                      {fullTextData.chapters.map((ch, idx) => (
                        <button
                          key={`${ch.page}-${idx}`}
                          type="button"
                          onClick={() => handleGlobalPageChange(ch.page)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] ${
                            pageIdx >= ch.page &&
                            (idx === fullTextData.chapters.length - 1 ||
                              pageIdx < fullTextData.chapters[idx + 1].page)
                              ? 'border-[#e5b869] bg-[#e5b869]/20 font-bold text-[#fde68a]'
                              : 'border-[#f5efe6]/10 bg-[#2a221a] text-[#d6cab9] hover:bg-[#362c22]'
                          }`}
                        >
                          <span className="truncate">{ch.title}</span>
                          <span className="shrink-0 font-mono text-[9px] tabular-nums opacity-75">
                            p.{ch.page + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-[#f5efe6]/10 bg-[#2a221a] p-2.5 text-[11px] text-[#c7baa7]">
                      Use the page jumper below to flip directly to any page from 1 to {totalPages.toLocaleString()}.
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-2 gap-1.5 md:grid-cols-1">
                    {Array.from({ length: offlineBook?.pages ?? 0 }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleOfflinePageChange(i)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                          i === pageIdx
                            ? 'border-[#e5b869] bg-[#e5b869]/20 font-bold text-[#fde68a]'
                            : 'border-[#f5efe6]/10 bg-[#2a221a] text-[#d6cab9] hover:bg-[#362c22]'
                        }`}
                      >
                        Page {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </aside>

            <main className={`flex min-h-0 flex-1 flex-col ${paper.bg} ${paper.text}`}>
              <div className="h-1 w-full bg-black/10">
                <div className="h-full bg-[#b45309] transition-all" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-12 sm:py-8">
                <div className="mx-auto max-w-2xl">
                  {loadingBook ? (
                    <div className={`py-20 text-center text-sm font-medium ${paper.muted}`}>
                      Streaming complete book text &amp; paginating every page...
                    </div>
                  ) : bookError ? (
                    <div className="rounded-xl border border-[#b91c1c]/40 bg-[#fef2f2] p-5 text-sm text-[#7f1d1d]">
                      <div className="font-bold">Full text stream unavailable</div>
                      <p className="mt-1">{bookError}</p>
                      <div className="mt-3 flex gap-2">
                        {activeGlobalBook && (
                          <button
                            type="button"
                            onClick={() => void fetchFullTextPage(activeGlobalBook, pageIdx)}
                            className="cursor-pointer rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Retry Stream
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setActiveGlobalBook(null);
                            setBookError(null);
                            setTab('offline');
                          }}
                          className="cursor-pointer rounded-lg bg-[#9f1239] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Open 1L+ Offline Shelf
                        </button>
                      </div>
                    </div>
                  ) : activeGlobalBook && fullTextData ? (
                    <>
                      <div className={`flex items-center justify-between text-[11px] font-bold uppercase tracking-widest ${paper.muted}`}>
                        <span>{SOURCE_BADGE[activeGlobalBook.source].label}</span>
                        <span className="font-mono tabular-nums">
                          Page {pageIdx + 1} of {fullTextData.totalPages.toLocaleString()} ({progressPct}%)
                        </span>
                      </div>
                      <h3 className="mt-1 text-xl font-bold sm:text-2xl" style={{ fontFamily: 'Georgia, serif' }}>
                        {fullTextData.title}
                      </h3>
                      <div className={`mt-0.5 text-xs font-medium ${paper.muted}`}>by {fullTextData.author}</div>
                      <hr className={`my-4 ${paper.border}`} />
                      <div
                        className="space-y-4 whitespace-pre-wrap leading-relaxed"
                        style={{ fontFamily: 'Georgia, serif', fontSize: `${fontSize}px` }}
                      >
                        {fullTextData.content.split(/\n\n+/).map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                      </div>
                    </>
                  ) : activeCustomBook ? (
                    <>
                      <div className={`flex items-center justify-between text-[11px] font-bold uppercase tracking-widest ${paper.muted}`}>
                        <span>My Written Book · {activeCustomBook.category}</span>
                        <span className="font-mono tabular-nums">
                          Page {pageIdx + 1} of {activeCustomBook.pages.length}
                        </span>
                      </div>
                      <h3 className="mt-1 text-2xl font-bold" style={{ fontFamily: 'Georgia, serif' }}>
                        {activeCustomBook.title}
                      </h3>
                      <div className={`mt-0.5 text-xs font-medium ${paper.muted}`}>by {activeCustomBook.author}</div>
                      <hr className={`my-4 ${paper.border}`} />
                      {editingPage ? (
                        <div className="space-y-3">
                          <textarea
                            value={pageDraft}
                            onChange={(e) => setPageDraft(e.target.value)}
                            rows={14}
                            className="w-full rounded-xl border border-[#a68c67] bg-white/90 p-3 text-sm text-[#1f1914] focus:outline-none"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={handleSavePageEdit}
                              className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                            >
                              Save Page
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const updated: CustomBookRecord = {
                                  ...activeCustomBook,
                                  pages: [...activeCustomBook.pages, ''],
                                  updatedAt: Date.now(),
                                };
                                const nextList = customBooks.map((b) => (b.id === updated.id ? updated : b));
                                setCustomBooks(nextList);
                                saveCustomBooks(nextList);
                                setActiveCustomBook(updated);
                                setPageIdx(updated.pages.length - 1);
                                setPageDraft('');
                              }}
                              className="cursor-pointer rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-500"
                            >
                              + Add New Page
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="space-y-4 whitespace-pre-wrap leading-relaxed"
                          style={{ fontFamily: 'Georgia, serif', fontSize: `${fontSize}px` }}
                        >
                          {(activeCustomBook.pages[pageIdx] ?? '').split(/\n\n+/).map((para, idx) => (
                            <p key={idx}>{para}</p>
                          ))}
                        </div>
                      )}
                    </>
                  ) : offlineBook && chapter ? (
                    <>
                      <div className={`text-[11px] font-bold uppercase tracking-widest ${paper.muted}`}>
                        Chapter {chapter.number} · {chapter.title}
                      </div>
                      <h3 className="mt-1 text-2xl font-bold" style={{ fontFamily: 'Georgia, serif' }}>
                        {offlineBook.title}
                      </h3>
                      <div className={`mt-0.5 text-xs font-medium ${paper.muted}`}>by {offlineBook.author}</div>
                      <hr className={`my-4 ${paper.border}`} />
                      <div
                        className="space-y-4 leading-relaxed"
                        style={{ fontFamily: 'Georgia, serif', fontSize: `${fontSize}px` }}
                      >
                        {chapter.paragraphs.map((para, i) => (
                          <p key={i}>{para}</p>
                        ))}
                      </div>
                    </>
                  ) : null}
                  {!activeCustomBook && (editingPage || bookNotes[activeNoteKey]) && (
                    <div className={`mt-6 rounded-xl border p-3.5 ${paper.border} ${paper.bar}`}>
                      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        Your Saved Page Note
                      </div>
                      {editingPage ? (
                        <div className="space-y-2">
                          <textarea
                            value={pageDraft}
                            onChange={(e) => setPageDraft(e.target.value)}
                            rows={4}
                            placeholder="Write your notes, edits, or reflections for this page..."
                            className="w-full rounded-lg border border-[#a68c67] bg-white/95 p-2.5 text-xs text-[#1f1914] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleSavePageEdit}
                            className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            Save Note to LocalStorage
                          </button>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap text-xs">{bookNotes[activeNoteKey]}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className={`flex flex-wrap items-center justify-between gap-2 border-t ${paper.border} ${paper.bar} px-4 py-2.5 sm:px-6`}>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pageIdx <= 0 || loadingBook}
                    onClick={() => (activeGlobalBook ? handleGlobalPageChange(0) : handleOfflinePageChange(0))}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${paper.btn}`}
                  >
                    First
                  </button>
                  <button
                    type="button"
                    disabled={pageIdx <= 0 || loadingBook}
                    onClick={() =>
                      activeGlobalBook ? handleGlobalPageChange(pageIdx - 1) : handleOfflinePageChange(pageIdx - 1)
                    }
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${paper.btn}`}
                  >
                    Prev
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = Number(jumpInput);
                    if (Number.isFinite(parsed)) {
                      if (activeGlobalBook) handleGlobalPageChange(Math.floor(parsed) - 1);
                      else handleOfflinePageChange(Math.floor(parsed) - 1);
                    }
                  }}
                  className="flex items-center gap-1.5 font-mono text-xs font-bold tabular-nums"
                >
                  <span>Page</span>
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    className={`w-16 rounded border ${paper.border} bg-white/80 px-1.5 py-1 text-center text-xs text-[#1f1914]`}
                    aria-label="Go to page number"
                  />
                  <span>/ {totalPages.toLocaleString()}</span>
                  <button type="submit" className={`cursor-pointer rounded border px-2 py-1 text-[10px] font-bold ${paper.btn}`}>
                    Go
                  </button>
                </form>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pageIdx >= totalPages - 1 || loadingBook}
                    onClick={() =>
                      activeGlobalBook ? handleGlobalPageChange(pageIdx + 1) : handleOfflinePageChange(pageIdx + 1)
                    }
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${paper.btn}`}
                  >
                    Next
                  </button>
                  <button
                    type="button"
                    disabled={pageIdx >= totalPages - 1 || loadingBook}
                    onClick={() =>
                      activeGlobalBook
                        ? handleGlobalPageChange(totalPages - 1)
                        : handleOfflinePageChange(totalPages - 1)
                    }
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${paper.btn}`}
                  >
                    Last
                  </button>
                </div>
              </div>
            </main>
          </div>
        ) : (
          /* BROWSE & SEARCH SHELVES */
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex gap-1.5 overflow-x-auto border-b border-[#d6b98b]/18 bg-[#211a14] px-4 py-2.5">
              {(
                [
                  { id: 'gutenberg', label: 'Full-Text Classics (79K+)' },
                  { id: 'archive', label: 'World Archive Full (4.2 Cr+)' },
                  { id: 'all', label: 'Global Catalog (3.6+ Cr)' },
                  { id: 'offline', label: 'Offline Shelf (1.01 Lakh+)' },
                  { id: 'bookmarked', label: `Bookmarked (${totalBookmarkCount})` },
                  { id: 'my_books', label: `My Written Books (${customBooks.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setWritingOpen(false);
                    setSearchPage(1);
                    setOfflinePage(1);
                    setOfflineJump('1');
                  }}
                  className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    tab === t.id
                      ? 'border-[#e5b869] bg-[#e5b869]/22 text-[#fde68a]'
                      : 'border-[#f5efe6]/12 bg-[#2a221a] text-[#d6cab9] hover:bg-[#382d23]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setTab('my_books');
                  setWritingOpen(true);
                }}
                className="ml-auto shrink-0 cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                + Write New Book
              </button>
            </div>

            <div className="border-b border-[#d6b98b]/15 bg-[#1c1611] px-4 py-2.5">
              <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    tab === 'offline'
                      ? 'Search 1,01,200 offline books (programming, psychology, love, drama, science, #id)...'
                      : 'Search worldwide books by title, author, or topic (e.g. Love, Shakespeare, Physics)...'
                  }
                  className="flex-1 rounded-lg border border-[#d6b98b]/30 bg-[#14100d] px-3 py-2 text-xs text-[#faf4ea] placeholder:text-[#9c8c79] focus:border-[#e5b869] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSubmittedQuery('');
                      setSearchPage(1);
                      setOfflinePage(1);
                      setOfflineJump('1');
                    }}
                    className="cursor-pointer rounded-lg border border-[#f5efe6]/20 bg-[#2a221a] px-3 py-2 text-xs font-semibold text-[#e7ddd0]"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-[#d97706] px-4 py-2 text-xs font-bold text-[#14100d] hover:bg-[#f59e0b]"
                >
                  Search Books
                </button>
              </form>

              {tab !== 'offline' && tab !== 'bookmarked' ? (
                <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => {
                        setQuery(topic);
                        setSubmittedQuery(topic);
                        setSearchPage(1);
                      }}
                      className="shrink-0 cursor-pointer rounded border border-[#f5efe6]/12 bg-[#272019] px-2.5 py-0.5 text-[10px] font-semibold text-[#e5d5bf] hover:border-[#e5b869]/60"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              ) : tab === 'offline' ? (
                <div className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                  {(['All', ...BOOK_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setOfflinePage(1);
                        setOfflineJump('1');
                      }}
                      className={`shrink-0 cursor-pointer rounded border px-2.5 py-0.5 text-[10px] font-semibold ${
                        selectedCategory === cat
                          ? 'border-[#e5b869] bg-[#e5b869]/20 text-[#fde68a]'
                          : 'border-[#f5efe6]/12 bg-[#2a221a] text-[#d6cab9]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {tab === 'bookmarked' ? (
                <div className="space-y-4">
                  {Object.keys(globalBookmarks).length === 0 && progress.bookmarks.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[#bfa88f]">
                      No bookmarked books yet. Open any book and tap Bookmark to save your page.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {Object.values(globalBookmarks).map(({ record, page, totalPages: tp }) => (
                        <button
                          key={record.uid}
                          type="button"
                          onClick={() => openGlobalBook(record)}
                          className="flex cursor-pointer gap-3 rounded-xl border border-[#e5b869]/30 bg-[#241d17] p-3 text-left hover:border-[#e5b869]"
                        >
                          <BookCoverImage
                            src={record.coverUrl}
                            title={record.title}
                            fallbackLabel={record.language}
                            className="h-20 w-14"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-[#faf4ea]">{record.title}</div>
                            <div className="truncate text-[11px] text-[#cbb69d]">{record.author}</div>
                            <div className="mt-2 font-mono text-[10px] tabular-nums text-[#e5b869]">
                              Resume p.{page + 1}{tp ? ` / ${tp.toLocaleString()}` : ''}
                            </div>
                          </div>
                        </button>
                      ))}
                      {progress.bookmarks.map((id) => {
                        const b = getOfflineBookById(id);
                        return (
                          <button
                            key={`off-${b.id}`}
                            type="button"
                            onClick={() => openOfflineBook(b)}
                            className="flex cursor-pointer gap-3 rounded-xl border border-[#d6b98b]/25 bg-[#241d17] p-3 text-left hover:border-[#e5b869]"
                          >
                            <div
                              className="flex h-20 w-14 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white"
                              style={{ backgroundColor: b.accent }}
                            >
                              {b.shelf}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-bold text-[#faf4ea]">{b.title}</div>
                              <div className="truncate text-[11px] text-[#cbb69d]">{b.author}</div>
                              <div className="mt-2 font-mono text-[10px] tabular-nums text-[#e5b869]">
                                Offline · p.{(progress.lastRead[b.id] ?? 0) + 1}/{b.pages}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : tab === 'offline' ? (
                <>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6b98b]">
                    <span className="font-mono tabular-nums">
                      Showing {offlineData.items.length} of {offlineData.totalMatches.toLocaleString()} books ·{' '}
                      {selectedCategory}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#c4b197]">
                      10–14 readable chapters per book · Instant offline access
                    </span>
                  </div>

                  {offlineData.items.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[#bfa88f]">
                      No offline books matched &ldquo;{submittedQuery}&rdquo;. Try clearing the search or picking a category above.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {offlineData.items.map((book) => (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => openOfflineBook(book)}
                            className="group flex cursor-pointer gap-3 rounded-xl border border-[#d6b98b]/20 bg-[#241d17] p-3 text-left hover:border-[#e5b869]/70 hover:bg-[#2f251d]"
                          >
                            <div
                              className="flex h-20 w-12 shrink-0 flex-col items-center justify-between rounded-md p-1.5 text-[9px] font-bold text-white shadow"
                              style={{ backgroundColor: book.accent }}
                            >
                              <span className="font-mono opacity-85">{book.shelf}</span>
                              <span className="font-mono tabular-nums opacity-75">#{book.id}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-xs font-bold text-[#faf4ea] group-hover:text-[#fde68a]">
                                {book.title}
                              </div>
                              <div className="truncate text-[11px] text-[#cbb69d]">{book.author}</div>
                              <div className="mt-1 line-clamp-2 text-[10px] leading-snug text-[#a5917a]">
                                {book.synopsis}
                              </div>
                              <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] tabular-nums text-[#d6b98b]/85">
                                <span>{book.category}</span>
                                <span>{book.pages}p</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={offlinePage <= 1}
                          onClick={() => {
                            const next = Math.max(1, offlinePage - 1);
                            setOfflinePage(next);
                            setOfflineJump(String(next));
                          }}
                          className="cursor-pointer rounded-lg border border-[#e5b869]/50 bg-[#33271d] px-3.5 py-1.5 text-xs font-bold text-[#fde68a] disabled:opacity-40"
                        >
                          Prev Shelf Page
                        </button>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const n = Number(offlineJump);
                            if (Number.isFinite(n)) {
                              const clamped = Math.max(1, Math.min(offlineData.totalPages, Math.floor(n)));
                              setOfflinePage(clamped);
                              setOfflineJump(String(clamped));
                            }
                          }}
                          className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-[#d6b98b]"
                        >
                          <input
                            type="number"
                            min={1}
                            max={offlineData.totalPages}
                            value={offlineJump}
                            onChange={(e) => setOfflineJump(e.target.value)}
                            className="w-16 rounded border border-[#d6b98b]/40 bg-[#14100d] px-1.5 py-1 text-center text-xs text-[#faf4ea]"
                            aria-label="Go to offline shelf page"
                          />
                          <span>/ {offlineData.totalPages.toLocaleString()}</span>
                          <button
                            type="submit"
                            className="cursor-pointer rounded border border-[#e5b869]/40 bg-[#33271d] px-2 py-1 text-[10px] font-bold text-[#fde68a]"
                          >
                            Go
                          </button>
                        </form>
                        <button
                          type="button"
                          disabled={offlinePage >= offlineData.totalPages}
                          onClick={() => {
                            const next = Math.min(offlineData.totalPages, offlinePage + 1);
                            setOfflinePage(next);
                            setOfflineJump(String(next));
                          }}
                          className="cursor-pointer rounded-lg border border-[#e5b869]/50 bg-[#33271d] px-3.5 py-1.5 text-xs font-bold text-[#fde68a] disabled:opacity-40"
                        >
                          Next Shelf Page
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : tab === 'my_books' ? (
                <div className="space-y-4">
                  {writingOpen && (
                    <form
                      onSubmit={handleSaveNewBook}
                      className="space-y-3 rounded-xl border border-emerald-500/40 bg-[#241d17] p-4"
                    >
                      <div className="text-sm font-bold text-emerald-300">Write a New Book (Saved Permanently)</div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          required
                          value={newTitle}
                          onChange={(e) => setNewTitle(e.target.value)}
                          placeholder="Book Title"
                          className="rounded-lg border border-[#d6b98b]/30 bg-[#14100d] px-3 py-2 text-xs text-white focus:outline-none"
                        />
                        <input
                          value={newAuthor}
                          onChange={(e) => setNewAuthor(e.target.value)}
                          placeholder="Author Name"
                          className="rounded-lg border border-[#d6b98b]/30 bg-[#14100d] px-3 py-2 text-xs text-white focus:outline-none"
                        />
                        <input
                          value={newCat}
                          onChange={(e) => setNewCat(e.target.value)}
                          placeholder="Genre / Topic"
                          className="rounded-lg border border-[#d6b98b]/30 bg-[#14100d] px-3 py-2 text-xs text-white focus:outline-none"
                        />
                      </div>
                      <textarea
                        required
                        rows={7}
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        placeholder="Write your book content here... Use --- on its own line to split into multiple pages."
                        className="w-full rounded-lg border border-[#d6b98b]/30 bg-[#14100d] px-3 py-2 text-xs text-white focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                        >
                          Publish to Library
                        </button>
                        <button
                          type="button"
                          onClick={() => setWritingOpen(false)}
                          className="cursor-pointer rounded-lg border border-white/20 px-3 py-2 text-xs text-slate-200"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                  {customBooks.length === 0 ? (
                    <div className="py-12 text-center text-sm text-[#bfa88f]">
                      No custom books yet. Click <strong>+ Write New Book</strong> above to author your own book and save it to your library!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {customBooks.map((cb) => (
                        <div
                          key={cb.id}
                          className="flex flex-col justify-between rounded-xl border border-emerald-500/30 bg-[#241d17] p-3.5"
                        >
                          <div>
                            <div className="text-sm font-bold text-[#fde68a]">{cb.title}</div>
                            <div className="text-[11px] text-[#d6cab9]">by {cb.author} · {cb.category}</div>
                            <div className="mt-1.5 line-clamp-2 text-[11px] text-[#a5917a]">
                              {cb.pages[0]}
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveCustomBook(cb);
                                setPageIdx(0);
                                setJumpInput('1');
                              }}
                              className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500"
                            >
                              Read / Edit ({cb.pages.length}p)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomBook(cb.id)}
                              className="cursor-pointer rounded-lg bg-red-900/60 px-2.5 py-1 text-[10px] font-bold text-red-200 hover:bg-red-800"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {searchError && (
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#b45309]/50 bg-[#451a03]/60 px-3 py-2 text-xs text-[#fde68a]">
                      <span>{searchError}</span>
                      <button
                        type="button"
                        onClick={() => void fetchGlobalCatalog(tab, submittedQuery, searchPage)}
                        className="cursor-pointer rounded bg-[#d97706] px-2.5 py-1 text-[10px] font-bold text-[#14100d]"
                      >
                        Retry
                      </button>
                    </div>
                  )}
                  {searching ? (
                    <div className="py-16 text-center text-sm text-[#e5b869]">
                      Loading real full-text books from worldwide libraries...
                    </div>
                  ) : globalResults.length === 0 ? (
                    <div className="py-16 text-center text-sm text-[#bfa88f]">
                      <p>No matches found for this query. Try another title or tap a quick topic above.</p>
                      <div className="mt-4 flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setQuery('');
                            setSubmittedQuery('');
                            setSearchPage(1);
                            void fetchGlobalCatalog(tab, '', 1);
                          }}
                          className="cursor-pointer rounded-lg bg-[#d97706] px-4 py-1.5 text-xs font-bold text-[#14100d]"
                        >
                          Show Popular Classics
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('offline')}
                          className="cursor-pointer rounded-lg border border-[#e5b869]/50 bg-[#33271d] px-4 py-1.5 text-xs font-bold text-[#fde68a]"
                        >
                          Browse 1.01L+ Offline Shelf
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {globalResults.map((rec) => {
                          const badge = SOURCE_BADGE[rec.source];
                          return (
                            <button
                              key={rec.uid}
                              type="button"
                              disabled={!rec.hasFullText}
                              onClick={() => rec.hasFullText && openGlobalBook(rec)}
                              className={`group flex gap-3 rounded-xl border border-[#d6b98b]/20 bg-[#241d17] p-3 text-left ${
                                rec.hasFullText
                                  ? 'cursor-pointer hover:border-[#e5b869]/80 hover:bg-[#2f251d]'
                                  : 'cursor-not-allowed opacity-60'
                              }`}
                            >
                              <BookCoverImage
                                src={rec.coverUrl}
                                title={rec.title}
                                fallbackLabel={rec.language}
                                className="h-24 w-16"
                              />
                              <div className="flex min-w-0 flex-1 flex-col justify-between">
                                <div>
                                  <div className="line-clamp-2 text-xs font-bold leading-snug text-[#faf4ea] group-hover:text-[#fde68a]">
                                    {rec.title}
                                  </div>
                                  <div className="mt-0.5 truncate text-[11px] text-[#cbb69d]">{rec.author}</div>
                                  <div className="mt-1.5 flex flex-wrap gap-1">
                                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${badge.color}`}>
                                      {rec.hasFullText ? badge.label : 'Catalog Only'}
                                    </span>
                                    <span className="rounded bg-[#3a2f25] px-1.5 py-0.5 font-mono text-[9px] text-[#d6cab9]">
                                      {rec.language}
                                    </span>
                                  </div>
                                </div>
                                <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] tabular-nums text-[#d6b98b]/85">
                                  <span>{rec.year ?? 'Classic'}</span>
                                  <span>{rec.hasFullText ? 'Read Full Book →' : 'No Public Text'}</span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-5 flex items-center justify-center gap-3">
                        <button
                          type="button"
                          disabled={searchPage <= 1}
                          onClick={() => setSearchPage((p) => Math.max(1, p - 1))}
                          className="cursor-pointer rounded-lg border border-[#e5b869]/50 bg-[#33271d] px-4 py-1.5 text-xs font-bold text-[#fde68a] disabled:opacity-40"
                        >
                          Previous Page
                        </button>
                        <span className="font-mono text-xs tabular-nums text-[#d6b98b]">
                          Results Page {searchPage}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSearchPage((p) => p + 1)}
                          className="cursor-pointer rounded-lg border border-[#e5b869]/50 bg-[#33271d] px-4 py-1.5 text-xs font-bold text-[#fde68a]"
                        >
                          Next Page
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
