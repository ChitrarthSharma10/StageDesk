import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

  {
    path: 'dashboard',
    title: 'Dashboard · StageDesk',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'directory',
    title: 'Venues & Speakers · StageDesk',
    loadComponent: () =>
      import('./features/directory/directory.component').then((m) => m.DirectoryComponent),
  },

  /* Venues */
  {
    path: 'venues',
    title: 'Venues · StageDesk',
    loadComponent: () =>
      import('./features/venues/venue-list.component').then((m) => m.VenueListComponent),
  },
  {
    path: 'venues/new',
    title: 'Add Venue · StageDesk',
    loadComponent: () =>
      import('./features/venues/venue-form.component').then((m) => m.VenueFormComponent),
  },
  {
    path: 'venues/:id/edit',
    title: 'Edit Venue · StageDesk',
    loadComponent: () =>
      import('./features/venues/venue-form.component').then((m) => m.VenueFormComponent),
  },
  {
    path: 'venues/:id',
    title: 'Venue Details · StageDesk',
    loadComponent: () =>
      import('./features/venues/venue-detail.component').then((m) => m.VenueDetailComponent),
  },

  /* Speakers */
  {
    path: 'speakers',
    title: 'Speakers · StageDesk',
    loadComponent: () =>
      import('./features/speakers/speaker-list.component').then((m) => m.SpeakerListComponent),
  },
  {
    path: 'speakers/new',
    title: 'Add Speaker · StageDesk',
    loadComponent: () =>
      import('./features/speakers/speaker-form.component').then((m) => m.SpeakerFormComponent),
  },
  {
    path: 'speakers/:id/edit',
    title: 'Edit Speaker · StageDesk',
    loadComponent: () =>
      import('./features/speakers/speaker-form.component').then((m) => m.SpeakerFormComponent),
  },
  {
    path: 'speakers/:id',
    title: 'Speaker Details · StageDesk',
    loadComponent: () =>
      import('./features/speakers/speaker-detail.component').then((m) => m.SpeakerDetailComponent),
  },

  /* Events */
  {
    path: 'events',
    title: 'Events · StageDesk',
    loadComponent: () =>
      import('./features/events/event-list.component').then((m) => m.EventListComponent),
  },
  {
    path: 'events/new',
    title: 'Create Event · StageDesk',
    loadComponent: () =>
      import('./features/events/event-form.component').then((m) => m.EventFormComponent),
  },
  {
    path: 'events/:id/edit',
    title: 'Edit Event · StageDesk',
    loadComponent: () =>
      import('./features/events/event-form.component').then((m) => m.EventFormComponent),
  },
  {
    path: 'events/:id',
    title: 'Event Details · StageDesk',
    loadComponent: () =>
      import('./features/events/event-detail.component').then((m) => m.EventDetailComponent),
  },

  /* Sessions & Timetable */
  {
    path: 'sessions',
    title: 'Sessions · StageDesk',
    loadComponent: () =>
      import('./features/sessions/session-list.component').then((m) => m.SessionListComponent),
  },
  {
    path: 'sessions/timetable',
    title: 'Timetable · StageDesk',
    loadComponent: () =>
      import('./features/sessions/session-timetable.component').then(
        (m) => m.SessionTimetableComponent,
      ),
  },
  {
    path: 'sessions/new',
    title: 'Schedule Session · StageDesk',
    loadComponent: () =>
      import('./features/sessions/session-form.component').then((m) => m.SessionFormComponent),
  },
  {
    path: 'sessions/:id/edit',
    title: 'Edit Session · StageDesk',
    loadComponent: () =>
      import('./features/sessions/session-form.component').then((m) => m.SessionFormComponent),
  },
  {
    path: 'timetable',
    title: 'Timetable · StageDesk',
    loadComponent: () =>
      import('./features/sessions/session-timetable.component').then(
        (m) => m.SessionTimetableComponent,
      ),
  },

  /* Registrations */
  {
    path: 'registrations',
    title: 'Registrations · StageDesk',
    loadComponent: () =>
      import('./features/registrations/registration-list.component').then(
        (m) => m.RegistrationListComponent,
      ),
  },
  {
    path: 'registrations/new',
    title: 'Register Attendee · StageDesk',
    loadComponent: () =>
      import('./features/registrations/registration-form.component').then(
        (m) => m.RegistrationFormComponent,
      ),
  },
  {
    path: 'registrations/:id/edit',
    title: 'Edit Registration · StageDesk',
    loadComponent: () =>
      import('./features/registrations/registration-form.component').then(
        (m) => m.RegistrationFormComponent,
      ),
  },

  { path: '**', redirectTo: 'dashboard' },
];
