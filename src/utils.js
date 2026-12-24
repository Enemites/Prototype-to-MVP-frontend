export function createPageUrl(pageName) {
  const routes = {
    Home: '/',
    Arena: '/realms',
    Profile: '/profile',
    Leaderboard: '/leaderboard',
    Calibration: '/calibration'
  };
  return routes[pageName] || '/';
}
