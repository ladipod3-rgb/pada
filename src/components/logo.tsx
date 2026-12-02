import { site } from "@/lib/site";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 40" aria-hidden className="h-8 w-auto">
        <path d="M8 0h16l8 8v28a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4V8Z" fill="var(--color-found)" />
        <circle cx="16" cy="9" r="3.6" fill="var(--color-adire-900)" />
        <path
          d="M10 30c9 1 13-3 12-10m-4 2.4 4-3.8 3 4.6"
          fill="none"
          stroke="var(--color-adire-900)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="display text-2xl">{site.name}</span>
    </span>
  );
}
