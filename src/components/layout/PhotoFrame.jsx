import { useState } from "react";
import { badgeGray } from "../ui/styles";
import ZoomableImage from "../ui/ZoomableImage";

function PhotoFrame({
  title,
  name,
  date,
  url,
  approved = false,
  canApprove = false,
  onApprove,
  onDecline,
  canDelete = false,
  onDelete,
}) {
  const hasUrl = typeof url === "string" && url.trim() !== "";
  const [failedUrl, setFailedUrl] = useState(null);
  const failed = failedUrl === url;

  return (
    <div className="relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-4 py-3 text-center">
        <h3 className="text-base font-semibold text-gray-800">{title}</h3>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-sm text-gray-500">
          {name && <span className={badgeGray}>{name}</span>}
          <span>{date}</span>
        </div>
      </div>

      <div className="relative flex h-56 items-center justify-center bg-gray-50">
        {hasUrl && !failed ? (
          <ZoomableImage
            src={url}
            title={title}
            caption={[name, date].filter(Boolean).join(" · ")}
            onError={() => setFailedUrl(url)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 text-gray-400">
            <i className="fa-regular fa-image text-4xl" aria-hidden="true" />
            <span className="text-sm">
              {hasUrl ? "Foto tidak tersedia" : "Foto belum tersedia"}
            </span>
          </div>
        )}

        {approved && canApprove && (
          <div className="absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/20 bg-gray-900/85 p-2 shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={onDecline}
              title="Decline foto perbaikan"
              aria-label="Decline foto perbaikan"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onApprove}
              title="Approve foto perbaikan"
              aria-label="Approve foto perbaikan"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-300 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
            >
              <i className="fa-solid fa-check" aria-hidden="true" />
            </button>
          </div>
        )}
        {hasUrl && canDelete && !approved && (
          <button
            type="button"
            onClick={onDelete}
            title={`Hapus ${title}`}
            aria-label={`Hapus ${title}`}
            className="absolute bottom-3 right-3 z-10 inline-flex items-center justify-center rounded-xl bg-red-600/95 p-3 text-white shadow-lg transition hover:bg-red-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
          >
            <i className="fa-solid fa-trash" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

export default PhotoFrame;
