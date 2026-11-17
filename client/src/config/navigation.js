export const NAV = {
  admin: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard', group: 'Overview' },
    { to: '/admin/map', label: 'Map Tracker', icon: 'map', group: 'Overview' },
    { to: '/admin/needs', label: 'Needs List', icon: 'clipboard', group: 'Relief operations' },
    { to: '/admin/offers', label: 'Recent Offer', icon: 'gift', group: 'Relief operations' },
    { to: '/admin/money', label: 'Money Donation', icon: 'banknote', group: 'Relief operations' },
    { to: '/admin/coordination', label: 'Coordination', icon: 'swap', group: 'Relief operations' },
    { to: '/admin/announcements', label: 'Announcement', icon: 'megaphone', group: 'Relief operations' },
    { to: '/admin/users', label: 'Users', icon: 'users', group: 'Administration' },
    { to: '/admin/messages', label: 'Messages', icon: 'messages', group: 'Administration' },
  ],
  volunteer: [
    { to: '/volunteer/home', label: 'Home', icon: 'home' },
    { to: '/volunteer/activities', label: 'My Activities', icon: 'calendarCheck' },
    { to: '/volunteer/offer-items', label: 'Offer Items', icon: 'package' },
  ],
  community: [
    { to: '/community/home', label: 'Home', icon: 'home' },
    { to: '/community/report-need', label: 'Report a Need', icon: 'clipboard' },
    { to: '/community/my-reports', label: 'My Reports', icon: 'fileChart' },
    { to: '/community/offer-goods', label: 'Offer Goods', icon: 'package' },
    { to: '/community/programs', label: 'Programs', icon: 'calendar' },
  ],
}