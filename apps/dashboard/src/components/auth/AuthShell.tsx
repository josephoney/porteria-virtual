import type { ReactNode } from 'react';
import { RiBuilding2Line, RiShieldCheckLine, RiSmartphoneLine, RiTimeLine } from '@remixicon/react';

import { CONFIG } from '../../config';

const FEATURES = [
  {
    icon: RiShieldCheckLine,
    title: 'Accesos verificados',
    description: 'QR, documento y validación en portería.',
  },
  {
    icon: RiTimeLine,
    title: 'Bitácora en tiempo real',
    description: 'Cada ingreso y salida queda registrado.',
  },
  {
    icon: RiBuilding2Line,
    title: 'Multi-condominio',
    description: 'Una plataforma para toda la operación.',
  },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell grid min-h-svh lg:grid-cols-[55fr_45fr]">
      <h1 className="sr-only">Zima Seguridad</h1>

      <section className="auth-hero relative hidden overflow-hidden lg:flex lg:flex-col">
        <div className="auth-hero-bg absolute inset-0" aria-hidden="true" />
        <div className="auth-hero-overlay absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 flex h-full flex-col items-start justify-between p-12 text-white xl:p-16">
          <img src="/brand/logo-zima-w.svg" alt="Zima Seguridad" className="h-16 w-auto" />

          <div className="max-w-md space-y-6">
            <p className="text-[11px] font-medium tracking-[0.28em] text-white/50 uppercase">
              Portería virtual
            </p>
            <h2 className="font-heading text-4xl leading-[1.08] font-semibold tracking-tight xl:text-5xl">
              Control de accesos simple, seguro y en tiempo real.
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-white/65">
              Residentes, visitantes, guardias y administración en una sola plataforma.
            </p>

            <ul className="space-y-4 pt-4">
              {FEATURES.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white/75">
                    <Icon className="size-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-white/90">{title}</span>
                    <span className="block text-xs text-white/45">{description}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] text-white/30">
            © {new Date().getFullYear()} Zima Seguridad Ltda.
          </p>
        </div>
      </section>

      <section className="auth-panel flex min-h-svh flex-col">
        <div className="auth-mobile-hero relative flex h-48 items-end overflow-hidden p-6 lg:hidden">
          <div className="auth-hero-bg absolute inset-0" aria-hidden="true" />
          <div className="auth-mobile-overlay absolute inset-0" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-2 text-white">
            <img src="/brand/logo-zima-w.svg" alt="Zima Seguridad" className="h-11 w-auto" />
            <p className="text-xs text-white/60">Portería virtual y control de accesos</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center p-6 md:p-10">
          <div className="w-full max-w-[420px]">
            {children}

            {/* El residente no usa el dashboard: la PWA vive en su propio
                subdominio y esta es la única puerta hacia ella desde aquí. */}
            {CONFIG.RESIDENT_APP_URL && (
              <a
                href={CONFIG.RESIDENT_APP_URL}
                className="mt-6 flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-muted/50"
              >
                <RiSmartphoneLine className="size-5 shrink-0" aria-hidden="true" />
                <span>
                  ¿Eres residente?{' '}
                  <span className="font-medium text-foreground">Abre la app en tu teléfono</span>
                </span>
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
