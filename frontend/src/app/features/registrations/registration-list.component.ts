import { seatStatus } from '../../core/utils/seat-status';
import { SeatMeterComponent } from '../../shared/components/seat-meter.component';
import { Component, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  EventResponse,
  ParsedApiError,
  REGISTRATION_STATUSES,
  RegistrationRequest,
  RegistrationResponse,
  RegistrationStatus,
} from '../../core/models/api.models';
import { EventService } from '../../core/services/event.service';
import { HapticService } from '../../core/services/haptic.service';
import { RegistrationService } from '../../core/services/registration.service';
import { ToastService } from '../../core/services/toast.service';
import {
  applyServerFieldErrors,
  focusFirstInvalidControl,
  parseApiError,
} from '../../core/utils/api-error.util';
import { attendeeFilename } from '../../core/utils/attendee-list';
import { downloadRegistrationsCsv } from '../../core/utils/csv-export.util';
import {
  formatDisplayDate,
  toNullableString,
  todayLocalIsoDate,
} from '../../core/utils/date-time.util';
import {
  getControlErrorMessage,
  nonBlankValidator,
  optionalPhoneValidator,
  positiveIntegerValidator,
} from '../../core/utils/validators.util';
import { ApiErrorBannerComponent } from '../../shared/components/api-error-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import {
  FilterBarComponent,
  FilterChipOption,
} from '../../shared/components/filter-bar.component';
import { FormFieldComponent } from '../../shared/components/form-field.component';
import { SkeletonLoaderComponent } from '../../shared/components/skeleton-loader.component';
import { SlideOverDrawerComponent } from '../../shared/components/slide-over-drawer.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-registration-list',
  standalone: true,
  imports: [
    SeatMeterComponent,
    RouterLink,
    ReactiveFormsModule,
    FilterBarComponent,
    SlideOverDrawerComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    DataTableComponent,
    FormFieldComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ApiErrorBannerComponent,
  ],
  template: `
    <section class="sd-container sd-page">
      <div class="sd-page-header">
        <div>
          <div class="sd-eyebrow mb-2">Attendees</div>
          <h1 class="sd-page-title">Registrations</h1>
          <p class="sd-page-subtitle">
            Track live attendee signups, enforce event seat limits, cancel or reactivate seats, and export filtered rosters to CSV or PDF.
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <button
            type="button"
            class="sd-btn sd-btn-secondary"
            [disabled]="registrations().length === 0"
            (click)="exportCsv()"
          >
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">download</span>
            <span>Export CSV ({{ registrations().length }})</span>
          </button>
          <button
            type="button"
            class="sd-btn sd-btn-secondary"
            [disabled]="!!pdfDisabledReason()"
            [title]="pdfDisabledReason() || 'Download the filtered attendee list'"
            [attr.aria-busy]="pdfLoading()"
            (click)="exportPdf()"
          >
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">picture_as_pdf</span>
            <span>{{ pdfLoading() ? 'Preparing PDF…' : 'Download PDF' }}</span>
          </button>
          <a routerLink="/registrations/new" class="sd-btn sd-btn-secondary">Full Form</a>
          <button type="button" class="sd-btn sd-btn-primary" (click)="openQuickRegister()">
            <span class="material-symbols-outlined sd-icon-sm" aria-hidden="true">person_add</span>
            <span>Register Attendee</span>
          </button>
        </div>
      </div>

      <app-filter-bar
        [searchValue]="search()"
        searchPlaceholder="Search attendee name, email, or event…"
        [chips]="statusChips"
        [activeChip]="statusFilter()"
        (searchChange)="onSearch($event)"
        (chipChange)="onStatusChange($event)"
      >
        <select
          class="sd-select sd-select-inline"
          aria-label="Filter registrations by event"
          [value]="selectedEventId() ?? ''"
          (change)="onEventFilterChange($event)"
        >
          <option value="" [selected]="selectedEventId() === null">All Events</option>
          @for (ev of events(); track ev.eventId) {
            <option [value]="ev.eventId" [selected]="selectedEventId() === ev.eventId">
              {{ ev.eventName }} ({{ ev.registeredCount }}/{{ ev.eventCapacity }})
            </option>
          }
        </select>
      </app-filter-bar>

      <!-- Selected Event Live Capacity Strip -->
      @if (selectedEvent(); as ev) {
        <div class="sd-stone p-3 px-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex flex-wrap align-items-center gap-3">
            <app-status-badge [status]="ev.eventStatus" />
            <div>
              <a [routerLink]="['/events', ev.eventId]" class="fw-semibold text-decoration-none">
                {{ ev.eventName }}
              </a>
              <span class="small sd-muted ms-2 tabular-nums">
                {{ ev.registeredCount }} / {{ ev.eventCapacity }} active seats ·
                <strong>{{ ev.availableSeats }}</strong> remaining
              </span>
            </div>
          </div>
          <div style="width: 180px;">
            <app-seat-meter [event]="ev" />
          </div>
        </div>
      }

      <app-api-error-banner [error]="error()" (dismiss)="error.set(null)" />

      @if (loading()) {
        <app-skeleton-loader variant="table" [count]="6" />
      } @else if (registrations().length === 0) {
        <app-empty-state
          icon="how_to_reg"
          [title]="hasFilters() ? 'No matching registrations' : 'No registrations yet'"
          [description]="
            hasFilters()
              ? 'No attendee records match your active search, event, or status filters.'
              : 'Register an attendee for any PUBLISHED event to populate this roster.'
          "
          [ctaLabel]="hasFilters() ? 'Clear Filters' : 'Register Attendee'"
          [ctaIcon]="hasFilters() ? 'restart_alt' : 'person_add'"
          (ctaClick)="hasFilters() ? resetFilters() : openQuickRegister()"
        />
      } @else {
        <app-data-table caption="Filtered Attendee Roster" [count]="registrations().length">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Attendee</th>
                <th>Event</th>
                <th>Phone</th>
                <th>Date</th>
                <th>Status</th>
                <th>Session Selection</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (r of registrations(); track r.registrationId) {
                <tr>
                  <td>
                    <button
                      type="button"
                      class="sd-link-btn fw-semibold"
                      (click)="inspectRegistration(r)"
                    >
                      {{ r.attendeeName }}
                    </button>
                    <div class="small sd-muted">{{ r.attendeeEmail }}</div>
                  </td>
                  <td>
                    <a [routerLink]="['/events', r.eventId]" class="fw-medium text-decoration-none">
                      {{ r.eventName }}
                    </a>
                  </td>
                  <td class="small sd-muted tabular-nums">{{ r.phone || '—' }}</td>
                  <td class="tabular-nums text-nowrap">{{ formatDisplayDate(r.registrationDate) }}</td>
                  <td><app-status-badge [status]="r.registrationStatus" /></td>
                  <td class="small sd-muted" style="max-width: 220px;">
                    {{ r.sessionSelection || '—' }}
                  </td>
                  <td class="text-end text-nowrap">
                    <div class="d-inline-flex gap-1">
                      <button
                        type="button"
                        class="sd-btn sd-btn-ghost sd-btn-xs"
                        (click)="inspectRegistration(r)"
                      >
                        View
                      </button>
                      <a
                        [routerLink]="['/registrations', r.registrationId, 'edit']"
                        class="sd-btn sd-btn-secondary sd-btn-xs"
                      >
                        Edit
                      </a>
                      @if (r.registrationStatus === 'REGISTERED') {
                        <button
                          type="button"
                          class="sd-btn sd-btn-ghost sd-btn-xs"
                          (click)="requestCancel(r)"
                        >
                          Cancel
                        </button>
                      } @else {
                        <button
                          type="button"
                          class="sd-btn sd-btn-ghost sd-btn-xs"
                          (click)="requestReactivate(r)"
                        >
                          Reactivate
                        </button>
                      }
                      <button
                        type="button"
                        class="sd-btn sd-btn-danger-outline sd-btn-xs"
                        (click)="requestDelete(r)"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </app-data-table>
      }

      <!-- Glassmorphic Registration Detail Drawer -->
      <app-slide-over-drawer
        [open]="inspectedRegistration() !== null"
        eyebrow="Registration Details"
        [title]="inspectedRegistration()?.attendeeName ?? ''"
        (closed)="inspectedRegistration.set(null)"
      >
        @if (inspectedRegistration(); as reg) {
          <div class="d-flex flex-column gap-4">
            <div class="d-flex align-items-center justify-content-between sd-stone-sm p-3">
              <div>
                <div class="sd-eyebrow mb-1">Registration #{{ reg.registrationId }}</div>
                <div class="fw-semibold">{{ reg.attendeeEmail }}</div>
              </div>
              <app-status-badge [status]="reg.registrationStatus" />
            </div>

            <dl class="row g-3 mb-0 small">
              <dt class="col-4 sd-muted">Event</dt>
              <dd class="col-8 mb-0">
                <a [routerLink]="['/events', reg.eventId]" class="fw-semibold text-decoration-none">
                  {{ reg.eventName }}
                </a>
              </dd>

              <dt class="col-4 sd-muted">Registered On</dt>
              <dd class="col-8 mb-0 tabular-nums">{{ formatDisplayDate(reg.registrationDate) }}</dd>

              <dt class="col-4 sd-muted">Phone</dt>
              <dd class="col-8 mb-0 tabular-nums">{{ reg.phone || 'Not provided' }}</dd>

              <dt class="col-4 sd-muted">Session Note</dt>
              <dd class="col-8 mb-0" style="white-space: pre-wrap;">
                {{ reg.sessionSelection || 'None' }}
              </dd>
            </dl>

            <div class="d-flex flex-wrap gap-2 pt-3 border-top">
              <a
                [routerLink]="['/registrations', reg.registrationId, 'edit']"
                class="sd-btn sd-btn-primary flex-grow-1"
              >
                Edit
              </a>
              @if (reg.registrationStatus === 'REGISTERED') {
                <button
                  type="button"
                  class="sd-btn sd-btn-secondary"
                  (click)="requestCancel(reg)"
                >
                  Cancel Seat
                </button>
              } @else {
                <button
                  type="button"
                  class="sd-btn sd-btn-secondary"
                  (click)="requestReactivate(reg)"
                >
                  Reactivate
                </button>
              }
              <button
                type="button"
                class="sd-btn sd-btn-danger-outline"
                (click)="requestDelete(reg)"
              >
                Delete
              </button>
            </div>
          </div>
        }
      </app-slide-over-drawer>

      <!-- Glassmorphic Quick Register Attendee Drawer -->
      <app-slide-over-drawer
        [open]="quickDrawerOpen()"
        eyebrow="New Signup"
        title="Register Attendee"
        maxWidth="520px"
        (closed)="quickDrawerOpen.set(false)"
      >
        <app-api-error-banner [error]="drawerError()" (dismiss)="drawerError.set(null)" />

        <form [formGroup]="quickForm" (ngSubmit)="submitQuickRegister()" novalidate class="d-flex flex-column gap-3">
          <div>
            <label class="sd-form-label" for="qr-event">
              Published Event <span class="sd-form-required">*</span>
            </label>
            <select
              id="qr-event"
              formControlName="eventId"
              class="sd-select"
              [class.sd-select--invalid]="quickFieldError('eventId', 'Event')"
            >
              <option [ngValue]="null">Select a published event…</option>
              @for (ev of publishedEvents(); track ev.eventId) {
                <option [ngValue]="ev.eventId">
                  {{ ev.eventName }} ({{ ev.availableSeats }} of {{ ev.eventCapacity }} seats left){{ seatSuffix(ev) }}
                </option>
              }
            </select>
            @if (quickFieldError('eventId', 'Event'); as msg) {
              <div class="sd-field-error">{{ msg }}</div>
            }
            @if (publishedEvents().length === 0) {
              <div class="sd-field-hint">
                No PUBLISHED events found. Publish an event first to accept registrations.
              </div>
            }
            @if (drawerSelectedEvent(); as ev) {
              <div class="sd-stone-sm p-3 mt-2">
                <div class="d-flex justify-content-between small tabular-nums mb-1">
                  <span class="sd-muted">Remaining Capacity</span>
                  <span class="fw-semibold">
                    {{ ev.availableSeats }} / {{ ev.eventCapacity }} seats open
                  </span>
                </div>
                <app-seat-meter [event]="ev" />
              </div>
            }
          </div>

          <app-form-field
            label="Attendee Name"
            forId="qr-name"
            [required]="true"
            [error]="quickFieldError('attendeeName', 'Attendee name')"
          >
            <input
              id="qr-name"
              type="text"
              formControlName="attendeeName"
              class="sd-input"
              [class.sd-input--invalid]="quickFieldError('attendeeName', 'Attendee name')"
              placeholder="e.g. Ana Roy"
              maxlength="120"
            />
          </app-form-field>

          <app-form-field
            label="Attendee Email"
            forId="qr-email"
            [required]="true"
            [error]="quickFieldError('attendeeEmail', 'Attendee email')"
          >
            <input
              id="qr-email"
              type="email"
              formControlName="attendeeEmail"
              class="sd-input"
              [class.sd-input--invalid]="quickFieldError('attendeeEmail', 'Attendee email')"
              placeholder="ana@example.org"
              maxlength="254"
            />
          </app-form-field>

          <div class="row g-3">
            <div class="col-6">
              <label class="sd-form-label" for="qr-phone">Phone (Optional)</label>
              <input
                id="qr-phone"
                type="tel"
                formControlName="phone"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="quickFieldError('phone', 'Phone')"
                placeholder="+919876543210"
                maxlength="16"
              />
              @if (quickFieldError('phone', 'Phone'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>
            <div class="col-6">
              <label class="sd-form-label" for="qr-date">
                Registration Date <span class="sd-form-required">*</span>
              </label>
              <input
                id="qr-date"
                type="date"
                formControlName="registrationDate"
                class="sd-input tabular-nums"
                [class.sd-input--invalid]="quickFieldError('registrationDate', 'Registration date')"
              />
              @if (quickFieldError('registrationDate', 'Registration date'); as msg) {
                <div class="sd-field-error">{{ msg }}</div>
              }
            </div>
          </div>

          <div>
            <label class="sd-form-label" for="qr-note">Session Selection Note (Optional)</label>
            <input
              id="qr-note"
              type="text"
              formControlName="sessionSelection"
              class="sd-input"
              placeholder="Optional track or session preference"
              maxlength="16383"
            />
          </div>

          <div class="d-flex gap-2 pt-3 border-top mt-2">
            <button
              type="button"
              class="sd-btn sd-btn-secondary flex-grow-1"
              (click)="quickDrawerOpen.set(false)"
            >
              Cancel
            </button>
            <button type="submit" class="sd-btn sd-btn-primary flex-grow-1" [disabled]="quickSaving()">
              @if (quickSaving()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              <span>Register Attendee</span>
            </button>
          </div>
        </form>
      </app-slide-over-drawer>

      <app-confirm-dialog
        [open]="pendingAction() !== null"
        [title]="pendingAction()?.title ?? ''"
        [message]="pendingAction()?.message ?? ''"
        [confirmLabel]="pendingAction()?.confirmLabel ?? 'Confirm'"
        [destructive]="pendingAction()?.destructive ?? true"
        [busy]="mutating()"
        (confirmed)="executePending()"
        (cancelled)="pendingAction.set(null)"
      />
    </section>
  `,
  styles: [
    `
      .sd-select-inline {
        width: auto;
        max-width: 260px;
        padding: 0.4rem 0.75rem;
        font-size: 0.8125rem;
      }

      .sd-link-btn {
        border: none;
        background: transparent;
        padding: 0;
        color: var(--sd-ink);
        text-align: left;
        cursor: pointer;
      }

      .sd-link-btn:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
    `,
  ],
})
export class RegistrationListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly registrationService = inject(RegistrationService);
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);
  private readonly haptic = inject(HapticService);

  readonly loading = signal(true);
  readonly error = signal<ParsedApiError | null>(null);
  readonly registrations = signal<RegistrationResponse[]>([]);
  readonly events = signal<EventResponse[]>([]);

  readonly search = signal('');
  readonly statusFilter = signal<RegistrationStatus | ''>('');
  readonly selectedEventId = signal<number | null>(null);

  readonly quickDrawerOpen = signal(false);
  readonly quickSaving = signal(false);
  readonly drawerError = signal<ParsedApiError | null>(null);
  readonly quickEventIdSig = signal<number | null>(null);
  readonly inspectedRegistration = signal<RegistrationResponse | null>(null);

  readonly mutating = signal(false);
  readonly pendingAction = signal<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive: boolean;
    run: () => void;
  } | null>(null);

  private timer: ReturnType<typeof setTimeout> | null = null;

  readonly statusChips: readonly FilterChipOption[] = [
    { value: '', label: 'All' },
    ...REGISTRATION_STATUSES.map((s) => ({
      value: s,
      label: s.charAt(0) + s.slice(1).toLowerCase(),
    })),
  ];

  readonly formatDisplayDate = formatDisplayDate;

  readonly publishedEvents = computed(() =>
    this.events().filter((e) => e.eventStatus === 'PUBLISHED'),
  );

  readonly selectedEvent = computed(() => {
    const id = this.selectedEventId();
    return this.events().find((e) => e.eventId === id) ?? null;
  });

  readonly pdfLoading = signal(false);
  private readonly loadedSearch = signal('');
  private loadVersion = 0;
  readonly pdfDisabledReason = computed(() => {
    if (this.pdfLoading()) return 'Preparing the attendee list';
    if (this.loading() || this.search().trim() !== this.loadedSearch()) return 'Updating filters';
    if (this.error()) return 'Reload registrations before exporting';
    if (!this.registrations().length) return 'No registrations match these filters';
    if (this.selectedEventId() && !this.selectedEvent()) return 'Event details unavailable';
    return '';
  });

  readonly drawerSelectedEvent = computed(() => {
    const id = this.quickEventIdSig();
    return this.events().find((e) => e.eventId === id) ?? null;
  });

  readonly quickForm = this.fb.group({
    eventId: [null as number | null, [Validators.required, positiveIntegerValidator()]],
    attendeeName: ['', [nonBlankValidator(), Validators.maxLength(120)]],
    attendeeEmail: ['', [nonBlankValidator(), Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.maxLength(16), optionalPhoneValidator()]],
    registrationDate: [todayLocalIsoDate(), [Validators.required]],
    sessionSelection: ['', [Validators.maxLength(16383)]],
  });

  ngOnInit(): void {
    this.quickForm.controls.eventId.valueChanges.subscribe((v) => this.quickEventIdSig.set(v));

    const q = this.route.snapshot.queryParamMap;
    const evId = Number(q.get('eventId'));
    if (Number.isInteger(evId) && evId > 0) {
      this.selectedEventId.set(evId);
    }
    const qStatus = q.get('status')?.toUpperCase() as RegistrationStatus | undefined;
    if (qStatus && REGISTRATION_STATUSES.includes(qStatus)) {
      this.statusFilter.set(qStatus);
    }
    this.search.set(q.get('search') ?? '');

    this.loadAll();
  }

  loadAll(): void {
    const version = ++this.loadVersion;
    const search = this.search().trim();
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      events: this.eventService.getAll().pipe(catchError(() => of([]))),
      registrations: this.registrationService.getAll({
        eventId: this.selectedEventId(),
        status: this.statusFilter(),
        search,
      }),
    }).subscribe({
      next: ({ events, registrations }) => {
        if (version !== this.loadVersion) return;
        this.loadedSearch.set(search);
        this.events.set(events);
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: (err) => {
        if (version !== this.loadVersion) return;
        this.error.set(parseApiError(err, 'Failed to load registrations.'));
        this.loading.set(false);
      },
    });
  }

  onSearch(val: string): void {
    this.search.set(val);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.syncAndLoad(), 220);
  }

  onStatusChange(val: string): void {
    const typed = (REGISTRATION_STATUSES.includes(val as RegistrationStatus) ? val : '') as
      | RegistrationStatus
      | '';
    this.statusFilter.set(typed);
    this.syncAndLoad();
  }

  onEventFilterChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    const n = Number(val);
    this.selectedEventId.set(val && Number.isInteger(n) && n > 0 ? n : null);
    this.syncAndLoad();
  }

  hasFilters(): boolean {
    return Boolean(this.search().trim() || this.statusFilter() || this.selectedEventId());
  }

  resetFilters(): void {
    this.search.set('');
    this.statusFilter.set('');
    this.selectedEventId.set(null);
    this.syncAndLoad();
  }

  seatSuffix(ev: EventResponse): string {
    const { label } = seatStatus(ev.registeredCount, ev.eventCapacity);
    return label ? ' (' + label + ')' : '';
  }

  async exportPdf(): Promise<void> {
    if (this.pdfDisabledReason()) return;
    this.pdfLoading.set(true);
    // Snapshot the same filtered results as CSV before loading the PDF libraries.
    const rows = this.registrations();
    const event = this.selectedEvent();
    const filename = attendeeFilename(event?.eventCode ?? null, todayLocalIsoDate());
    const meta = {
      eventName: event?.eventName ?? null,
      status: this.statusFilter(),
      search: this.loadedSearch(),
      generatedAt: new Date().toLocaleString('en-GB'),
    };
    try {
      const { buildAttendeePdf } = await import('../../core/utils/attendee-pdf');
      const doc = buildAttendeePdf(rows, meta);
      await doc.save(filename, { returnPromise: true });
      this.toast.success('PDF exported', `${rows.length} attendee records downloaded.`);
    } catch {
      this.toast.error('PDF download failed', 'Please retry the export.');
    } finally {
      this.pdfLoading.set(false);
    }
  }

  exportCsv(): void {
    this.haptic.confirm();
    downloadRegistrationsCsv(this.registrations());
    this.toast.success(
      'CSV exported',
      `${this.registrations().length} filtered registration records downloaded.`,
    );
  }

  inspectRegistration(reg: RegistrationResponse): void {
    this.haptic.impact();
    this.inspectedRegistration.set(reg);
  }

  openQuickRegister(): void {
    this.drawerError.set(null);
    const defaultEvId =
      this.selectedEvent()?.eventStatus === 'PUBLISHED'
        ? this.selectedEventId()
        : (this.publishedEvents()[0]?.eventId ?? null);

    this.quickForm.reset({
      eventId: defaultEvId,
      attendeeName: '',
      attendeeEmail: '',
      phone: '',
      registrationDate: todayLocalIsoDate(),
      sessionSelection: '',
    });
    this.quickDrawerOpen.set(true);
  }

  quickFieldError(name: string, label: string): string | null {
    return getControlErrorMessage(this.quickForm.get(name), label);
  }

  submitQuickRegister(): void {
    this.drawerError.set(null);
    if (this.quickForm.invalid) {
      this.quickForm.markAllAsTouched();
      this.haptic.error();
      focusFirstInvalidControl(this.el.nativeElement);
      return;
    }

    const raw = this.quickForm.getRawValue();
    const payload: RegistrationRequest = {
      eventId: Number(raw.eventId),
      attendeeName: (raw.attendeeName ?? '').trim(),
      attendeeEmail: (raw.attendeeEmail ?? '').trim(),
      phone: toNullableString(raw.phone),
      registrationDate: raw.registrationDate ?? todayLocalIsoDate(),
      registrationStatus: 'REGISTERED',
      sessionSelection: toNullableString(raw.sessionSelection),
    };

    this.quickSaving.set(true);
    this.registrationService.create(payload).subscribe({
      next: (created) => {
        this.quickSaving.set(false);
        this.quickDrawerOpen.set(false);
        this.toast.success(
          'Attendee registered',
          `${created.attendeeName} confirmed for ${created.eventName}.`,
        );
        this.loadAll();
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to register attendee.');
        this.quickSaving.set(false);
        this.drawerError.set(parsed);
        applyServerFieldErrors(this.quickForm, parsed.fieldErrors);
        this.toast.error(parsed.message, parsed.guidance ?? undefined);
      },
    });
  }

  requestCancel(reg: RegistrationResponse): void {
    this.pendingAction.set({
      title: `Cancel registration for ${reg.attendeeName}?`,
      message: `Updates status to CANCELLED for ${reg.eventName} and frees one active seat immediately.`,
      confirmLabel: 'Cancel Registration',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.error.set(null);
        this.registrationService.setStatus(reg, 'CANCELLED').subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            if (this.inspectedRegistration()?.registrationId === reg.registrationId) {
              this.inspectedRegistration.set(null);
            }
            this.toast.success('Registration cancelled', `${reg.attendeeName} cancelled; seat freed.`);
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to cancel registration.'),
        });
      },
    });
  }

  requestReactivate(reg: RegistrationResponse): void {
    this.pendingAction.set({
      title: `Reactivate registration for ${reg.attendeeName}?`,
      message: `Sets status back to REGISTERED for ${reg.eventName}. Requires published event, available seats, and no duplicate active email.`,
      confirmLabel: 'Reactivate',
      destructive: false,
      run: () => {
        this.mutating.set(true);
        this.error.set(null);
        this.registrationService.setStatus(reg, 'REGISTERED').subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            if (this.inspectedRegistration()?.registrationId === reg.registrationId) {
              this.inspectedRegistration.set(null);
            }
            this.toast.success('Registration reactivated', `${reg.attendeeName} is REGISTERED.`);
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to reactivate registration.'),
        });
      },
    });
  }

  requestDelete(reg: RegistrationResponse): void {
    this.pendingAction.set({
      title: `Delete registration for ${reg.attendeeName}?`,
      message:
        'Only CANCELLED registrations can be permanently deleted. Active registrations will return a 409 conflict.',
      confirmLabel: 'Delete Registration',
      destructive: true,
      run: () => {
        this.mutating.set(true);
        this.error.set(null);
        this.registrationService.delete(reg.registrationId).subscribe({
          next: () => {
            this.mutating.set(false);
            this.pendingAction.set(null);
            if (this.inspectedRegistration()?.registrationId === reg.registrationId) {
              this.inspectedRegistration.set(null);
            }
            this.toast.success('Registration deleted');
            this.loadAll();
          },
          error: (err) => this.handleMutationError(err, 'Failed to delete registration.'),
        });
      },
    });
  }

  executePending(): void {
    this.pendingAction()?.run();
  }

  private syncAndLoad(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        eventId: this.selectedEventId() ?? null,
        status: this.statusFilter() || null,
        search: this.search().trim() || null,
      },
      replaceUrl: true,
    });
    this.loadAll();
  }

  private handleMutationError(err: unknown, fallback: string): void {
    const parsed = parseApiError(err, fallback);
    this.mutating.set(false);
    this.pendingAction.set(null);
    this.error.set(parsed);
    this.toast.error(parsed.message, parsed.guidance ?? undefined);
  }
}
