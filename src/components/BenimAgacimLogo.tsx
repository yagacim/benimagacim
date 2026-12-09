import type { SVGProps } from 'react';

/**
 * BenimAğacım Brand Mark:
 * Ultra-clean minimalist evergreen silhouette with a golden hanging keepsake ornament
 * nestled at its heart + a subtle North Star — capturing the exact spirit of decorating
 * and leaving wishes on a shared holiday tree.
 */
export function BenimAgacimMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      {/* Subtle 4-point North Star */}
      <path
        d="M16 2.8L16.85 5.35L19.4 6.2L16.85 7.05L16 9.6L15.15 7.05L12.6 6.2L15.15 5.35L16 2.8Z"
        fill="#EFC975"
      />
      {/* Crisp minimalist geometric evergreen outline */}
      <path
        d="M16 10.4L8.6 24.2H23.4L16 10.4Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle interior hanging thread + keepsake bauble ornament at the heart of the tree */}
      <path
        d="M16 13.8V16.8"
        stroke="#EFC975"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <circle cx="16" cy="19.3" r="2.35" fill="#EFC975" />
      <circle cx="15.2" cy="18.6" r="0.65" fill="#FFF8E6" fillOpacity="0.9" />
      {/* Minimalist trunk */}
      <path d="M16 24.4V28.2" stroke="#EFC975" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

interface BenimAgacimLogoProps {
  compact?: boolean;
  darkText?: boolean;
}

export function BenimAgacimLogo({ compact = false, darkText = false }: BenimAgacimLogoProps) {
  return (
    <span className="inline-flex items-center gap-1.5 sm:gap-2">
      <BenimAgacimMark
        className={`h-[22px] w-[22px] shrink-0 sm:h-7 sm:w-7 ${
          darkText ? 'text-[#183d2c]' : 'text-[#faf4e8]'
        }`}
      />
      {!compact && (
        <span className="font-sans inline-flex items-baseline text-[13.5px] leading-none tracking-[-0.025em] sm:text-[16px]">
          <span className={darkText ? 'font-medium text-[#2b211a]' : 'font-medium text-[#faf4e8]'}>
            Benim
          </span>
          <span className={darkText ? 'font-bold text-[#183d2c]' : 'font-bold text-[#efc975]'}>
            Ağacım
          </span>
        </span>
      )}
    </span>
  );
}
