export function UnknownPattern({ id }: { id: string }) {
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
      <rect width="4" height="4" fill="#F2F4F7" />
      <line x1="0" y1="0" x2="0" y2="4" stroke="#98A2B3" strokeWidth="1" />
    </pattern>
  );
}

export function HatchSwatch({ id }: { id: string }) {
  return (
    <svg className="hatch-swatch" width="8" height="8" aria-hidden="true">
      <defs>
        <UnknownPattern id={id} />
      </defs>
      <rect width="8" height="8" fill={`url(#${id})`} />
    </svg>
  );
}

export function HatchFill({ id, grow }: { id: string; grow: number }) {
  return (
    <span className="won-seg unknown" style={{ flexGrow: grow }}>
      <svg className="won-hatch" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <UnknownPattern id={id} />
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </span>
  );
}
