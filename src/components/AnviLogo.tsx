export function AnviLogo({
  size = 40,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full shadow-[0_4px_14px_rgba(126,19,29,0.28)] ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="block h-full w-full"
      >
        <circle cx="50" cy="50" r="49" fill="#A61C28" />
        <circle cx="50" cy="50" r="43.5" stroke="#FBF7F1" strokeWidth="1.2" strokeOpacity="0.65" />
        <text
          x="50"
          y="56"
          textAnchor="middle"
          fill="#FBF7F1"
          style={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: '27px',
            fontWeight: 600,
            letterSpacing: '0.1em',
          }}
        >
          ANVI
        </text>
      </svg>
    </span>
  );
}

export function RotatingSealBadge({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative flex h-28 w-28 items-center justify-center rounded-full bg-[#FBF7F1]/92 shadow-[0_14px_34px_rgba(43,20,23,0.16)] backdrop-blur-md sm:h-32 sm:w-32 ${className}`}
      aria-label="ANVI Clothing — Pan India Delivery · Shop Online"
    >
      <svg
        viewBox="0 0 140 140"
        className="anvi-spin-slow absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <path
            id="anviSealRingPath"
            d="M 70, 70 m -52, 0 a 52,52 0 1,1 104,0 a 52,52 0 1,1 -104,0"
          />
        </defs>
        <text
          fill="#7E131D"
          fontSize="10.2"
          fontWeight="600"
          letterSpacing="2.4"
          style={{ fontFamily: '"Manrope", sans-serif' }}
        >
          <textPath href="#anviSealRingPath" startOffset="0%">
            KURTIS &amp; SETS · PAN INDIA · SHOP ONLINE ·
          </textPath>
        </text>
      </svg>
      <AnviLogo size={54} />
    </div>
  );
}
