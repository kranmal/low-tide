// Only in the iPhone app: the same Phone the Android app offers. SAVE is filled in each time this file is read, so a reload gets the latest save.
{
let kept = SAVE; const tell = (name, body) => webkit.messageHandlers[name].postMessage(body);
window.Phone = { load: () => kept, save: json => { kept = json; tell('save', json); }, buzz: pattern => tell('buzz', pattern), dialog() {} };
const s = document.documentElement.style; s.setProperty('--it', 'env(safe-area-inset-top)'); s.setProperty('--ib', 'env(safe-area-inset-bottom)');
// Larger text is followed as far as one screen has room for.
s.webkitTextSizeAdjust = TEXT + '%';
// The silent switch is respected, and music from another app keeps playing.
if (navigator.audioSession) navigator.audioSession.type = 'ambient';
}
