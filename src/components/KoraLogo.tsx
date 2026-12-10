export function KoraLogo({ size = 32 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center rounded-xl bg-[#09090b] dark:bg-[#cfff04] text-[#cfff04] dark:text-[#09090b] shrink-0 select-none"
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 4.5V19.5"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M17.5 5L8.5 12L18 19.5"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18.5" cy="5.5" r="2" fill="currentColor" />
      </svg>
    </div>
  )
}
