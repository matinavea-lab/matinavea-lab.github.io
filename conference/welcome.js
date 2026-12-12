// Bienvenida de Conference: aparece la primera vez que alguien abre la app (la lista o el link de un evento).
// Elige idioma, explica la app y muestra cómo instalarla en el teléfono.
(() => {
  const KEY = 'conf-welcome';
  let seen = false; try { seen = !!localStorage.getItem(KEY); } catch (e) {}
  const lang = () => { try { return localStorage.getItem('conf-lang') || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en'); } catch (e) { return 'es'; } };
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(navigator.userAgent);
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const T = {
    es: {
      hi: 'Bienvenido a Conference',
      lead: 'Los congresos a los que puedes ir, con todo su programa en el teléfono.',
      what: 'Qué encuentras',
      items: ['Todas las charlas, pósters y sesiones, con buscador por tema, autor o sala.', 'Tu agenda con ★, avisos antes de cada charla y notas para tus apuntes.', 'Qué está pasando ahora en cada sala y cómo llegar a pie por el campus.', 'Funciona sin señal una vez abierta.'],
      inst: 'Instálala en tu teléfono',
      instWhy: 'Así se abre como una app y te llegan los avisos.',
      ios: ['Toca <b>Compartir</b> (el cuadrado con flecha hacia arriba, abajo en Safari).', 'Elige <b>Agregar a inicio</b>.', 'Abre Conference desde ese ícono.'],
      android: ['Toca el menú <b>⋮</b> de Chrome, arriba a la derecha.', 'Elige <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>.', 'Abre Conference desde ese ícono.'],
      other: ['Abre este link en tu teléfono.', 'En iPhone: Compartir → Agregar a inicio. En Android: menú ⋮ → Instalar app.'],
      go: 'Empezar', note: 'No es una app oficial de ningún congreso. Los cambios de sala u horario se consultan con la organización de cada evento.',
    },
    en: {
      hi: 'Welcome to Conference',
      lead: 'The conferences you can attend, with their full program on your phone.',
      what: 'What you will find',
      items: ['Every talk, poster and session, searchable by topic, author or room.', 'Your agenda with ★, reminders before each talk and notes.', 'What is happening now in each room and walking directions across campus.', 'Works offline once opened.'],
      inst: 'Install it on your phone',
      instWhy: 'It then opens like an app and you get reminders.',
      ios: ['Tap <b>Share</b> (the square with an up arrow, at the bottom of Safari).', 'Choose <b>Add to Home Screen</b>.', 'Open Conference from that icon.'],
      android: ['Tap the Chrome menu <b>⋮</b> at the top right.', 'Choose <b>Install app</b> or <b>Add to Home screen</b>.', 'Open Conference from that icon.'],
      other: ['Open this link on your phone.', 'iPhone: Share → Add to Home Screen. Android: menu ⋮ → Install app.'],
      go: 'Get started', note: 'Not an official app of any conference. For room or time changes, check with each event’s organizers.',
    },
  };
  const CSS = `
#welcome { border: 0; padding: 0; background: transparent; width: 100%; max-width: min(460px, calc(100vw - 24px)); color: #fff; }
#welcome::backdrop { background: rgba(10,12,25,.7); }
.wc { background: #2D3250; border: 1px solid #454A70; border-radius: 20px; padding: 20px 20px 18px; max-height: 88vh; overflow-y: auto; font-family: 'Raleway', -apple-system, system-ui, sans-serif; font-variant-numeric: lining-nums; }
.wc-lang { display: flex; gap: 6px; justify-content: flex-end; }
.wc-lang button { border: 1px solid #454A70; background: none; color: #fff; border-radius: 999px; padding: 6px 14px; font: inherit; font-size: 14px; }
.wc-lang button.on { border-color: #F9B17A; color: #F9B17A; font-weight: 600; }
.wc h2 { font-size: 24px; font-weight: 700; margin: 10px 0 4px; line-height: 1.2; }
.wc p { margin: 0; color: #AEB3DA; font-size: 15px; line-height: 1.45; }
.wc h3 { font-size: 13.5px; font-weight: 600; color: #F9B17A; margin: 18px 0 6px; }
.wc ul, .wc ol { margin: 0; padding-left: 20px; }
.wc li { font-size: 15px; line-height: 1.45; margin: 4px 0; }
.wc li b { color: #F9B17A; }
.wc .why { font-size: 13.5px; margin-bottom: 6px; }
.wc .small { font-size: 12.5px; margin-top: 16px; }
.wc-go { display: block; width: 100%; margin-top: 18px; border: 0; border-radius: 999px; padding: 13px 16px; font: inherit; font-weight: 700; font-size: 16px; background: #F9B17A; color: #2D3250; }`;
  function open() {
    const l = lang(), t = T[l];
    if (!document.getElementById('wc-css')) { const s = document.createElement('style'); s.id = 'wc-css'; s.textContent = CSS; document.head.appendChild(s); }
    let d = document.getElementById('welcome');
    if (!d) { d = document.createElement('dialog'); d.id = 'welcome'; document.body.appendChild(d); }
    const steps = isIOS ? t.ios : isAndroid ? t.android : t.other;
    d.innerHTML = `<div class="wc">
      <div class="wc-lang"><button data-l="es" class="${l === 'es' ? 'on' : ''}">Español</button><button data-l="en" class="${l === 'en' ? 'on' : ''}">English</button></div>
      <h2>${t.hi}</h2><p>${t.lead}</p>
      <h3>${t.what}</h3><ul>${t.items.map((i) => `<li>${i}</li>`).join('')}</ul>
      ${standalone() ? '' : `<h3>${t.inst}</h3><p class="why">${t.instWhy}</p><ol>${steps.map((i) => `<li>${i}</li>`).join('')}</ol>`}
      <p class="small">${t.note}</p>
      <button class="wc-go" type="button">${t.go}</button></div>`;
    d.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { const was = lang(); try { localStorage.setItem('conf-lang', b.dataset.l); } catch (e) {} if (was !== b.dataset.l) { try { sessionStorage.setItem('conf-wc-open', '1'); } catch (e) {} location.reload(); } }));
    d.querySelector('.wc-go').onclick = () => { let page = 'es'; try { page = localStorage.getItem('conf-lang') || 'es'; localStorage.setItem(KEY, '1'); localStorage.setItem('conf-lang', l); } catch (e) {} if (page !== l) { location.reload(); return; } d.close(); window.dispatchEvent(new Event('welcome-closed')); };
    d.oncancel = (e) => e.preventDefault();
    if (!d.open) d.showModal();
  }
  window.ConfWelcome = { open, pending: () => !seen };
  let reopen = false; try { reopen = !!sessionStorage.getItem('conf-wc-open'); sessionStorage.removeItem('conf-wc-open'); } catch (e) {}
  if (!seen || reopen) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open); else open(); }
})();
