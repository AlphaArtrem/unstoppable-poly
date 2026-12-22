// The USP mark: a rising price line passing through a broken wall.
// Same geometry as brand/mark.svg; keep the two in sync (tests/brand.test.ts checks the paths).
export const MARK_PATHS = {
  wall: "M30 9v15M30 47v8",
  line: "M10 46l10-10 7 6 24-24",
  arrow: "M41 17h11v11",
} as const;

export function BrandMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="#0B0E11" />
      <rect x="1.5" y="1.5" width="61" height="61" rx="13.5" fill="none" stroke="#2A323B" strokeWidth="3" />
      <path d={MARK_PATHS.wall} stroke="#FF8F73" strokeWidth="5" strokeLinecap="round" />
      <g stroke="#4FD1A5" strokeLinecap="round" strokeLinejoin="round" fill="none" strokeWidth="6">
        <path d={MARK_PATHS.line} />
        <path d={MARK_PATHS.arrow} />
      </g>
    </svg>
  );
}
