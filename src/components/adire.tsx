import { useId } from "react";
import type { Category } from "@/data/categories";
import { adireCloth } from "@/lib/adire";

type Props = { seed: string; category: Category; className?: string; cell?: number };

/** A swatch of generated adire cloth. Decorative, so hidden from assistive tech. */
export function Adire({ seed, category, className, cell: fixedCell }: Props) {
  const id = useId();
  const cloth = adireCloth(seed, category);
  const cell = fixedCell ?? cloth.cell;

  return (
    <svg aria-hidden className={className} width="100%" height="100%">
      <defs>
        <pattern
          id={id}
          width="200"
          height="200"
          patternUnits="userSpaceOnUse"
          patternTransform={`scale(${cell / 100})`}
        >
          <rect width="200" height="200" fill={cloth.dye} />
          <path d="M0 0h200M0 100h200M0 0v200M100 0v200" stroke="#9babf2" strokeWidth="2.5" />
          <g
            fill="none"
            stroke="#e6ebff"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={cloth.main} />
            <path d={cloth.main} transform="translate(100 100)" />
            <g opacity=".72">
              <path d={cloth.filler} transform="translate(100 0)" />
              <path d={cloth.filler} transform="translate(0 100)" />
            </g>
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
