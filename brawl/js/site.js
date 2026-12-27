// Only in the website version: online rooms, and keeping a copy so the game opens without internet.
window.BRAWL_SITE = { v: '985e88e4d3', rooms: '/api/room', install: null };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); BRAWL_SITE.install = e; dispatchEvent(new Event('brawl-install')); });
if ('serviceWorker' in navigator) addEventListener('load', () => setTimeout(() => navigator.serviceWorker.register('/brawl/sw.js', { scope: '/brawl/' }).catch(() => {}), 6000));
