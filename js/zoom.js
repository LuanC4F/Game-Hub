/**
 * ZoomController — Pinch zoom (mobile) + Ctrl+Scroll (desktop) + manual %
 * Wraps a target element with CSS transform: scale()
 */
const ZoomController = (() => {
    let zoom = 100;
    const MIN = 50, MAX = 300;
    let container = null, target = null, display = null;
    let pinchDist = 0, pinchZoom = 100;

    function init(containerEl, targetEl, displayEl) {
        container = containerEl;
        target = targetEl;
        display = displayEl;
        zoom = 100;
        apply();
        bindDesktop();
        bindMobile();
    }

    function set(level) {
        zoom = Math.max(MIN, Math.min(MAX, Math.round(level)));
        apply();
    }

    function apply() {
        if (!target) return;
        target.style.transform = `scale(${zoom / 100})`;
        target.style.transformOrigin = 'top center';
        if (display) display.value = zoom;
    }

    function bindDesktop() {
        if (!container) return;
        container.addEventListener('wheel', (e) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            set(zoom + (e.deltaY > 0 ? -10 : 10));
        }, { passive: false });
    }

    function bindMobile() {
        if (!container) return;
        container.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                e.preventDefault();
                pinchDist = dist(e.touches);
                pinchZoom = zoom;
            }
        }, { passive: false });
        container.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2) {
                e.preventDefault();
                set(pinchZoom * (dist(e.touches) / pinchDist));
            }
        }, { passive: false });
    }

    function dist(t) {
        const dx = t[0].clientX - t[1].clientX;
        const dy = t[0].clientY - t[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    function reset() { set(100); }
    function destroy() { if (target) target.style.transform = ''; zoom = 100; }
    function get() { return zoom; }

    return { init, set, get, reset, destroy };
})();
