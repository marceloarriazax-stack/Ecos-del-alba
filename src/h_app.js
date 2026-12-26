// ================= app instalable (solo en la versión publicada en internet) =================
let installEvt = null, APP_OK = false;
const isApp = () => { try { return matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
function updInstallBtn() { const b = $('tInstall'); if (b) b.classList.toggle('hidden', !installEvt || isApp()); if (menuOpen && mTab === 'ajustes') renderMenu(); }
function doInstall() {
  if (!installEvt) { toast('En Chrome toca el menú de tres puntos y elige Instalar app o Agregar a la pantalla principal'); return; }
  const ev = installEvt; installEvt = null; ev.prompt(); ev.userChoice.then(r => { if (r && r.outcome !== 'accepted') installEvt = ev; }).catch(() => { }).finally(updInstallBtn);
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; updInstallBtn(); });
addEventListener('appinstalled', () => { installEvt = null; updInstallBtn(); toast('Ecos del Alba quedó instalado. Ábrelo desde su ícono en tu pantalla de inicio', 'evo'); });
(function () {
  try {
    const h = location.hostname, okHost = location.protocol === 'https:' || h === 'localhost' || h === '127.0.0.1';
    if (!('serviceWorker' in navigator) || !okHost || /claude|anthropic/.test(h)) return;
    APP_OK = true;
    const reg = () => navigator.serviceWorker.register('sw.js').catch(() => { });
    if (document.readyState === 'complete') reg(); else addEventListener('load', reg);
  } catch (e) { }
})();
