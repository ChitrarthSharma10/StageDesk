import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { HapticService } from '../../core/services/haptic.service';

interface NavItem {
  label: string;
  path: string;
  matchPrefixes: string[];
  icon: string;
}

@Component({
  selector: 'app-top-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header
      class="sd-topnav"
      [class.sd-topnav--scrolled]="scrolled()"
      role="banner"
    >
      <div class="sd-container sd-topnav__inner">
        <a
          routerLink="/dashboard"
          class="sd-brand"
          (click)="onNavClick()"
          aria-label="StageDesk Home"
        >
          <span class="sd-brand__mark" aria-hidden="true">SD</span>
          <span class="sd-brand__name">StageDesk</span>
        </a>

        <nav class="sd-topnav__links d-none d-md-flex" aria-label="Primary navigation">
          @for (item of navItems; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="sd-nav-link--active"
              [class.sd-nav-link--active]="isGroupActive(item)"
              class="sd-nav-link"
              (click)="onNavClick()"
            >
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sd-topnav__actions">
          <a
            routerLink="/events/new"
            class="sd-btn sd-btn-primary sd-btn-sm sd-btn-pill d-none d-sm-inline-flex"
            (click)="onNavClick()"
          >
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
            <span>New Event</span>
          </a>

          <button
            type="button"
            class="sd-btn sd-btn-ghost sd-btn-sm d-md-none"
            (click)="toggleMobileMenu()"
            [attr.aria-expanded]="mobileOpen()"
            aria-label="Toggle navigation menu"
          >
            <span class="material-symbols-outlined" aria-hidden="true">
              {{ mobileOpen() ? 'close' : 'menu' }}
            </span>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <div class="sd-mobile-menu d-md-none sd-glass-elevated">
          <div class="sd-container py-3 d-flex flex-column gap-1">
            @for (item of navItems; track item.path) {
              <a
                [routerLink]="item.path"
                class="sd-mobile-link"
                [class.sd-mobile-link--active]="isGroupActive(item)"
                (click)="closeMobileMenu()"
              >
                <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">
                  {{ item.icon }}
                </span>
                <span>{{ item.label }}</span>
              </a>
            }
            <div class="pt-2 mt-2 border-top">
              <a
                routerLink="/events/new"
                class="sd-btn sd-btn-primary w-100"
                (click)="closeMobileMenu()"
              >
                <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">add</span>
                <span>Create Event</span>
              </a>
            </div>
          </div>
        </div>
      }
    </header>
  `,
  styles: [
    `
      .sd-topnav {
        position: sticky;
        top: 0;
        z-index: 1020;
        height: var(--sd-nav-height);
        background: rgba(255, 255, 255, 0.72);
        backdrop-filter: blur(20px) saturate(180%);
        -webkit-backdrop-filter: blur(20px) saturate(180%);
        border-bottom: 1px solid rgba(228, 228, 231, 0.55);
        transition:
          height 220ms var(--sd-ease),
          background-color 220ms var(--sd-ease),
          border-color 220ms var(--sd-ease),
          box-shadow 220ms var(--sd-ease);
      }

      .sd-topnav--scrolled {
        height: var(--sd-nav-height-scrolled);
        background: var(--sd-glass-bg-scrolled);
        backdrop-filter: blur(26px) saturate(200%);
        -webkit-backdrop-filter: blur(26px) saturate(200%);
        border-bottom-color: rgba(228, 228, 231, 0.95);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 8px 30px rgba(24, 24, 27, 0.045);
      }

      .sd-topnav__inner {
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5rem;
      }

      .sd-brand {
        display: inline-flex;
        align-items: center;
        gap: 0.65rem;
        text-decoration: none;
        color: var(--sd-ink);
      }

      .sd-brand__mark {
        width: 30px;
        height: 30px;
        border-radius: 9px;
        background: var(--sd-brand-gradient);
        box-shadow: 0 4px 12px rgba(15, 95, 122, 0.35);
        color: #ffffff;
        font-family: var(--sd-font-display);
        font-weight: 700;
        font-size: 0.78rem;
        letter-spacing: -0.04em;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .sd-brand__name {
        font-family: var(--sd-font-display);
        font-weight: 700;
        font-size: 1.05rem;
        letter-spacing: -0.03em;
      }

      .sd-topnav__links {
        display: flex;
        align-items: center;
        gap: 0.25rem;
      }

      .sd-nav-link {
        position: relative;
        padding: 0.42rem 0.78rem;
        border-radius: 9999px;
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--sd-ink-muted);
        text-decoration: none;
        transition:
          color 160ms var(--sd-ease),
          background-color 160ms var(--sd-ease);
      }

      .sd-nav-link:hover {
        color: var(--sd-ink);
        background: rgba(244, 244, 245, 0.85);
      }

      .sd-nav-link--active {
        color: var(--sd-brand-deep);
        background: var(--sd-brand-soft-2);
        font-weight: 600;
      }

      .sd-topnav__actions {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .sd-mobile-menu {
        position: absolute;
        left: 0;
        right: 0;
        top: 100%;
        border-left: none;
        border-right: none;
        border-top: none;
      }

      .sd-mobile-link {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.65rem 0.75rem;
        border-radius: 10px;
        text-decoration: none;
        color: var(--sd-ink-secondary);
        font-weight: 500;
      }

      .sd-mobile-link--active {
        color: var(--sd-brand-deep);
        background: var(--sd-brand-soft-2);
        color: var(--sd-ink);
        font-weight: 600;
      }
    `,
  ],
})
export class TopNavComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly haptic = inject(HapticService);

  readonly scrolled = signal(false);
  readonly mobileOpen = signal(false);

  readonly navItems: readonly NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', matchPrefixes: ['/dashboard'], icon: 'space_dashboard' },
    { label: 'Events', path: '/events', matchPrefixes: ['/events'], icon: 'event' },
    {
      label: 'Venues & Speakers',
      path: '/directory',
      matchPrefixes: ['/directory', '/venues', '/speakers'],
      icon: 'apartment',
    },
    {
      label: 'Timetable',
      path: '/sessions/timetable',
      matchPrefixes: ['/sessions', '/timetable'],
      icon: 'calendar_view_day',
    },
    {
      label: 'Registrations',
      path: '/registrations',
      matchPrefixes: ['/registrations'],
      icon: 'how_to_reg',
    },
  ];

  private rafId: number | null = null;
  private readonly onScroll = (): void => {
    if (this.rafId !== null) {
      return;
    }
    this.rafId = window.requestAnimationFrame(() => {
      this.scrolled.set(window.scrollY > 12);
      this.rafId = null;
    });
  };

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      this.scrolled.set(window.scrollY > 12);
      window.addEventListener('scroll', this.onScroll, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.onScroll);
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
      }
    }
  }

  isGroupActive(item: NavItem): boolean {
    const current = this.router.url.split('?')[0];
    return item.matchPrefixes.some((prefix) => current === prefix || current.startsWith(`${prefix}/`));
  }

  onNavClick(): void {
    this.haptic.tick();
    this.mobileOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.haptic.impact();
    this.mobileOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.haptic.tick();
    this.mobileOpen.set(false);
  }
}
