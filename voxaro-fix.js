/* Chatfield: Scroll-Fix (Lenis) + rote "1" am Chat-Button */
(function () {
  var BADGE_AKTIV = false; // rote "1" am Chat-Button: später auf true stellen

  function seen() { try { return sessionStorage.getItem('vxBadgeSeen') === '1'; } catch (e) { return false; } }
  function markSeen() { try { sessionStorage.setItem('vxBadgeSeen', '1'); } catch (e) {} }

  function init() {
    var host = document.getElementById('voxaro-chat-widget');
    if (!host || !host.shadowRoot) return false;

    // 1) Lenis soll das Mausrad im Chatfenster nicht abfangen
    host.setAttribute('data-lenis-prevent', '');

    // 2) Rote "1" am Chat-Button, bis der Chat einmal geöffnet wurde
    var sr = host.shadowRoot;
    var fab = sr.getElementById('vxFab');
    if (!BADGE_AKTIV || !fab || seen()) return true;

    var st = document.createElement('style');
    st.textContent =
      '.vx-badge{position:absolute;top:-2px;right:-2px;min-width:20px;height:20px;padding:0 5px;' +
      'border-radius:10px;background:#ef4444;color:#fff;font:700 11px/16px system-ui,sans-serif;' +
      'text-align:center;border:2px solid #0b0f1a;box-sizing:border-box;pointer-events:none;' +
      'animation:vxPop .3s ease-out}' +
      '@keyframes vxPop{from{transform:scale(0)}to{transform:scale(1)}}' +
      '@media (prefers-reduced-motion:reduce){.vx-badge{animation:none}}';
    sr.appendChild(st);

    var badge = document.createElement('span');
    badge.className = 'vx-badge';
    badge.textContent = '1';
    badge.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (!seen()) fab.appendChild(badge); }, 2000);

    fab.addEventListener('click', function () { markSeen(); badge.remove(); });
    return true;
  }

  if (!init()) {
    new MutationObserver(function (m, o) { if (init()) o.disconnect(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
})();
