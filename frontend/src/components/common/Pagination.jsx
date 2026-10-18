import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.pages <= 1) return null;
  const { page, pages } = meta;

  const pages_arr = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) {
    pages_arr.push(i);
  }

  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronLeft size={16} />
      </button>

      {pages_arr[0] > 1 && <>
        <button onClick={() => onPageChange(1)} className="w-8 h-8 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">1</button>
        {pages_arr[0] > 2 && <span className="px-1 text-gray-400">…</span>}
      </>}

      {pages_arr.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
            p === page ? "bg-primary-600 text-white" : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {p}
        </button>
      ))}

      {pages_arr[pages_arr.length - 1] < pages && <>
        {pages_arr[pages_arr.length - 1] < pages - 1 && <span className="px-1 text-gray-400">…</span>}
        <button onClick={() => onPageChange(pages)} className="w-8 h-8 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100">{pages}</button>
      </>}

      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pages}
        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
