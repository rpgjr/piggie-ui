export const ROUTES = {
  home: '/',
  personal: '/personal',
  shared: '/shared',
  archived: '/archived',
  login: '/login',
  changePassword: '/change-password',
  adminUsers: '/admin/users',
  tracker: (id: number | string) => `/trackers/${id}`,
  trackerPattern: '/trackers/:id',
  trackerSettings: (id: number | string) => `/trackers/${id}/settings`,
  trackerSettingsPattern: '/trackers/:id/settings',
}
