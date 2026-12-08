export const ROUTES = {
  home: '/',
  login: '/login',
  changePassword: '/change-password',
  adminUsers: '/admin/users',
  tracker: (id: number | string) => `/trackers/${id}`,
  trackerPattern: '/trackers/:id',
}
