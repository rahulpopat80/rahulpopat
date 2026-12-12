import { useState } from 'react';
import type { ProjectItem } from '../content/portfolioData';

interface ProjectArtworkProps {
  project: ProjectItem;
  className?: string;
}

export function ProjectArtwork({ project, className = '' }: ProjectArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (project.visualScheme === 'photo' && project.imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#141416] ${className}`}>
        <img
          src={project.imageUrl}
          alt={project.imageAlt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover grayscale contrast-[1.05] transition-[filter] duration-500 group-hover:grayscale-0"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-[#141416] p-6 ${className}`}
      role="img"
      aria-label={project.imageAlt}
    >
      {project.visualScheme === 'ledger-schematic' && (
        <svg viewBox="0 0 400 260" className="h-full w-full max-w-[360px]" fill="none">
          <rect x="18" y="18" width="364" height="224" rx="4" fill="#0B0B0C" stroke="#27272A" strokeWidth="1.2" />
          <line x1="18" y1="54" x2="382" y2="54" stroke="#27272A" strokeWidth="1" />
          <text x="34" y="40" fill="#E4E4E7" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            BRANCH MIS · RECONCILIATION
          </text>
          {[0, 1, 2, 3].map((row) => {
            const y = 84 + row * 34;
            return (
              <g key={row}>
                <line x1="34" y1={y + 12} x2="366" y2={y + 12} stroke="#1F1F23" strokeWidth="1" />
                <rect x="34" y={y - 6} width={76 + (row % 2) * 28} height="7" rx="1.5" fill="#A1A1AA" />
                <rect x="200" y={y - 6} width="52" height="7" rx="1.5" fill="#52525B" />
                <rect
                  x="296"
                  y={y - 6}
                  width="66"
                  height="7"
                  rx="1.5"
                  fill={row === 3 ? '#FFFFFF' : '#71717A'}
                />
              </g>
            );
          })}
          <text x="34" y="226" fill="#71717A" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            EXCEL · PIVOT &amp; VARIANCE CHECK
          </text>
        </svg>
      )}

      {project.visualScheme === 'deposit-ladder' && (
        <svg viewBox="0 0 400 260" className="h-full w-full max-w-[360px]" fill="none">
          <rect x="18" y="18" width="364" height="224" rx="4" fill="#0B0B0C" stroke="#27272A" strokeWidth="1.2" />
          <text x="34" y="44" fill="#E4E4E7" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            DEPOSIT MATURITY LADDER
          </text>
          <line x1="34" y1="202" x2="366" y2="202" stroke="#3F3F46" strokeWidth="1" />
          {[
            { x: 56, h: 48, label: '1Y', fill: '#3F3F46' },
            { x: 118, h: 68, label: '2Y', fill: '#52525B' },
            { x: 180, h: 90, label: '3Y', fill: '#71717A' },
            { x: 242, h: 112, label: '4Y', fill: '#A1A1AA' },
            { x: 304, h: 132, label: '5Y', fill: '#FFFFFF' },
          ].map((bar) => (
            <g key={bar.label}>
              <rect x={bar.x} y={202 - bar.h} width="38" height={bar.h} rx="2" fill={bar.fill} />
              <text
                x={bar.x + 19}
                y="222"
                textAnchor="middle"
                fill="#A1A1AA"
                fontSize="9.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {bar.label}
              </text>
            </g>
          ))}
        </svg>
      )}

      {project.visualScheme === 'photo' && imgFailed && (
        <div className="text-center p-4">
          <p className="font-mono text-xs text-[#71717A]">{project.number}</p>
          <p className="mt-1 text-base font-medium text-white">{project.title}</p>
        </div>
      )}
    </div>
  );
}
