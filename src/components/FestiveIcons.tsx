import type { SVGProps } from 'react';

export function IconSpruceTree(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2.5L7.8 9h2.2L6.2 14.5h2.5L5 20h14l-3.7-5.5h2.5L14 9h2.2L12 2.5z" />
      <path d="M12 20v2.5" />
      <path d="M9.5 22.5h5" />
    </svg>
  );
}

export function IconBauble(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="14" r="7.2" />
      <path d="M9.5 6.8h5v-2h-5z" />
      <path d="M12 4.8V2.5" />
      <path d="M5.4 13.5c2.2 1.3 4.4 1.8 6.6 1.8s4.4-.5 6.6-1.8" />
      <circle cx="12" cy="14" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconRibbonGift(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
      <path d="M5 12.5h14v7.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20v-7.5z" />
      <path d="M12 8.5v13" />
      <path d="M12 8.5H8.8a2.3 2.3 0 1 1 0-4.6C11 3.9 12 8.5 12 8.5z" />
      <path d="M12 8.5h3.2a2.3 2.3 0 1 0 0-4.6C13 3.9 12 8.5 12 8.5z" />
    </svg>
  );
}

export function IconWaxEnvelope(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3.5 6.5l8.5 6.3 8.5-6.3" />
      <circle cx="12" cy="13" r="2.2" fill="currentColor" fillOpacity="0.22" />
    </svg>
  );
}

export function IconNorthStar(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 2l2.1 7.9L22 12l-7.9 2.1L12 22l-2.1-7.9L2 12l7.9-2.1L12 2z" />
    </svg>
  );
}

export function IconHollyWreath(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="11.5" r="7.5" strokeDasharray="3 2" />
      <circle cx="12" cy="11.5" r="4.5" />
      <path d="M10 19l2-2 2 2" />
      <path d="M10.5 21.5l1.5-2.5 1.5 2.5" />
    </svg>
  );
}

/** Crisp SVG Turkish Flag (renders cleanly on Windows, macOS, Android & iOS) */
export function FlagTR(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg" {...props}>
      <rect width="24" height="16" rx="2.5" fill="#E30A17" />
      <circle cx="9.6" cy="8" r="4.2" fill="#FFFFFF" />
      <circle cx="10.7" cy="8" r="3.35" fill="#E30A17" />
      <path
        d="M14.7 6.2L15.2 7.6L16.7 7.6L15.5 8.5L15.9 9.9L14.7 9.05L13.5 9.9L13.9 8.5L12.7 7.6L14.2 7.6Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

/** Crisp SVG English (UK) Flag (renders cleanly on Windows, macOS, Android & iOS) */
export function FlagEN(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 16" xmlns="http://www.w3.org/2000/svg" {...props}>
      <clipPath id="uk-clip">
        <rect width="24" height="16" rx="2.5" />
      </clipPath>
      <g clipPath="url(#uk-clip)">
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.6" />
        <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.6" />
        <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.6" />
      </g>
    </svg>
  );
}
