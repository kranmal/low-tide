// Only in the Android app: keeps the game clear of the status bar, camera and gesture line.
window.fitEdges = () => { const [t, b] = Phone.insets().split(','), s = document.documentElement.style; s.setProperty('--it', t + 'px'); s.setProperty('--ib', b + 'px'); };
fitEdges();
