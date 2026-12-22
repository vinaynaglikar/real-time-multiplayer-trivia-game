export default function Loader({ label = "Loading" }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-[var(--text-muted)]">
      <div className="relative w-8 h-8">
        <div className="absolute inset-0 rounded-full border-2 border-[var(--border-strong)]" />
        <div className="absolute inset-0 rounded-full border-2 border-[var(--accent)] border-t-transparent animate-spin" />
      </div>
      <p className="text-sm">{label}</p>
    </div>
  );
}
