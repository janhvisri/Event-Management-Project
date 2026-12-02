import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  totalItems,
  itemsPerPage,
  onPageChange,
}) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#F0EEF8]">
      <div className="text-xs sm:text-sm text-[#6B6A88]">
        {typeof totalItems === 'number' ? (
          <span>
            Showing{' '}
            <span className="font-semibold text-[#1E1B4B]">
              {totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}
            </span>
            –
            <span className="font-semibold text-[#1E1B4B]">
              {Math.min(currentPage * itemsPerPage, totalItems)}
            </span>{' '}
            of <span className="font-semibold text-[#1E1B4B]">{totalItems}</span>{' '}
            results
          </span>
        ) : (
          <span>
            Page {currentPage} of {totalPages}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="w-8 h-8 rounded-lg border border-[#E5E2F3] bg-white flex items-center justify-center text-[#5B5A7A] hover:bg-[#F5F4FC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.slice(0, 5).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${
              p === currentPage
                ? 'bg-[#5B45F8] text-white shadow-sm'
                : 'border border-[#E5E2F3] bg-white text-[#5B5A7A] hover:bg-[#F5F4FC]'
            }`}
          >
            {p}
          </button>
        ))}

        {totalPages > 5 && (
          <span className="px-1 text-xs text-[#8E8CA8]">...</span>
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="w-8 h-8 rounded-lg border border-[#E5E2F3] bg-white flex items-center justify-center text-[#5B5A7A] hover:bg-[#F5F4FC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
