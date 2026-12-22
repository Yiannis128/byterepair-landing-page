const lightbox = document.createElement('div');
lightbox.className = 'lightbox';
lightbox.setAttribute('role', 'dialog');
lightbox.setAttribute('aria-label', 'Enlarged image');
lightbox.innerHTML = '<img alt=""><figcaption></figcaption>';
document.body.append(lightbox);
const lightboxImg = lightbox.querySelector('img');
const lightboxCaption = lightbox.querySelector('figcaption');

let active = null;
let vt = null;

const currentImg = () => active.slides[active.index].querySelector('img');

const runVT = swap => {
    if (document.startViewTransition) return document.startViewTransition(swap);
    swap();
    return null;
};

function syncLightbox() {
    const slide = active.slides[active.index];
    const img = slide.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = slide.querySelector('figcaption')?.textContent ?? '';
}

function openLightbox(api) {
    active = api;
    syncLightbox();
    document.documentElement.style.overflow = 'hidden';
    const img = currentImg();
    img.style.viewTransitionName = 'carousel-lightbox';
    vt = runVT(() => {
        img.style.viewTransitionName = '';
        lightbox.classList.add('open');
    });
    vt?.finished.finally(() => { vt = null; });
}

function closeLightbox() {
    if (!lightbox.classList.contains('open') || vt) return;
    document.documentElement.style.overflow = '';
    vt = runVT(() => {
        lightbox.classList.remove('open');
        currentImg().style.viewTransitionName = 'carousel-lightbox';
    });
    vt?.finished.finally(() => {
        currentImg().style.viewTransitionName = '';
        vt = null;
    });
}

function stepLightbox(dir) {
    if (dir < 0 ? active.index === 0 : active.index === active.slides.length - 1) return;
    runVT(() => {
        active.setIndex(active.index + dir);
        syncLightbox();
    });
}

document.querySelectorAll('.carousel').forEach(carousel => {
    const viewport = carousel.querySelector('.carousel-viewport');
    const track = carousel.querySelector('.carousel-track');
    const slides = track.children;
    const count = slides.length;
    if (count === 0) return;
    const counter = carousel.querySelector('[data-carousel-counter]');
    const prevBtn = carousel.querySelector('[data-carousel-prev]');
    const nextBtn = carousel.querySelector('[data-carousel-next]');
    let index = 0;

    const setIndex = i => {
        index = Math.max(0, Math.min(i, count - 1));
        track.style.transform = `translateX(-${index * 100}%)`;
        counter.textContent = `${index + 1} / ${count}`;
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === count - 1;
    };

    prevBtn.addEventListener('click', () => setIndex(index - 1));
    nextBtn.addEventListener('click', () => setIndex(index + 1));
    setIndex(0);

    const api = { slides, setIndex, get index() { return index; } };

    let pointer = null;

    viewport.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        pointer = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, target: e.target, moved: false };
        viewport.setPointerCapture(e.pointerId);
        track.style.transition = 'none';
        viewport.classList.add('dragging');
    });

    viewport.addEventListener('pointermove', e => {
        if (!pointer || e.pointerId !== pointer.id) return;
        const dx = e.clientX - pointer.startX;
        if (!pointer.moved && Math.abs(dx) < 8) return;
        pointer.moved = true;
        let offset = dx;
        if ((index === 0 && dx > 0) || (index === count - 1 && dx < 0)) offset = dx / 3;
        track.style.transform = `translateX(calc(-${index * 100}% + ${offset}px))`;
        pointer.lastX = e.clientX;
    });

    const endDrag = e => {
        if (!pointer || e.pointerId !== pointer.id) return;
        track.style.transition = '';
        viewport.classList.remove('dragging');
        const dx = pointer.lastX - pointer.startX;
        if (pointer.moved && Math.abs(dx) > viewport.clientWidth * 0.15) setIndex(index + (dx < 0 ? 1 : -1));
        else setIndex(index);
        if (e.type === 'pointerup' && !pointer.moved && pointer.target?.closest('img')) openLightbox(api);
        pointer = null;
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('dragstart', e => e.preventDefault());
});

lightbox.addEventListener('click', closeLightbox);
document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
});

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (href === '#' || href.length < 2) return;
        const target = document.querySelector(href);
        if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth' });
        }
    });
});