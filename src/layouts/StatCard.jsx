// Warna kartu dipilih lewat prop `color` (c1..c4), sama seperti sebelumnya.
const TONES = {
  c1: {
    icon: "bg-brand-50 text-brand-500",
    badge: "bg-brand-50 text-brand-600",
  },
  c2: {
    icon: "bg-success-50 text-success-600",
    badge: "bg-success-50 text-success-700",
  },
  c3: {
    icon: "bg-warning-50 text-warning-600",
    badge: "bg-warning-50 text-warning-700",
  },
  c4: {
    icon: "bg-error-50 text-error-600",
    badge: "bg-error-50 text-error-700",
  },
  c5: {
    icon: "bg-lime-50 text-lime-600",
    badge: "bg-lime-50 text-lime-700",
  },
};

function StatCard({
  title,
  percentage,
  value,
  loading,
  color,
  icon,
  hideValue = false,
  coloredBackground = false,
}) {
  const tone = TONES[color] ?? TONES.c1;
  const cardBackground =
    color === "c4"
      ? "bg-error-600"
      : color === "c2"
        ? "bg-success-600"
        : "bg-brand-600";
  const iconTone = coloredBackground ? "bg-white/20 text-white" : tone.icon;
  const badgeTone = coloredBackground ? "bg-white/20 text-white" : tone.badge;

  return (
    <article
      className={`relative min-w-0 rounded-2xl border p-2.5 shadow-theme-xs ${coloredBackground ? `${cardBackground} border-transparent` : "border-gray-200 bg-white"} ${hideValue ? "min-h-[142px]" : ""}`}
    >
      <span
        className={`flex size-10 items-center justify-center rounded-xl ${iconTone}`}
      >
        <i className={`fa-solid fa-${icon} text-lg`} aria-hidden="true" />
      </span>

      <p
        className={`mt-3 text-sm ${coloredBackground ? "text-white/90" : "text-gray-500"}`}
      >
        {title}
      </p>

      <div
        className={`mt-1 flex flex-wrap items-end gap-x-2 gap-y-1 ${hideValue ? "justify-start" : "justify-between"}`}
      >
        {!hideValue && (
          <p className="text-2xl font-semibold tabular-nums text-gray-800">
            {loading ? "..." : value}
          </p>
        )}
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${badgeTone} ${hideValue ? "absolute bottom-4 right-4" : ""}`}
        >
          {loading ? "..." : `${percentage}%`}
        </span>
      </div>
    </article>
  );
}

export default StatCard;
