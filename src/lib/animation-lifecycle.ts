export function watchMediaQuery(query: MediaQueryList, onChange: () => void) {
  if (typeof query.addEventListener === "function") {
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }
  query.addListener(onChange);
  return () => query.removeListener(onChange);
}

export function watchViewport(element: Element, onChange: (visible: boolean) => void) {
  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }

  let frame = 0;
  let lastVisible: boolean | undefined;
  function measure() {
    frame = 0;
    const { top, bottom, left, right } = element.getBoundingClientRect();
    const visible = bottom > 0 && top < window.innerHeight && right > 0 && left < window.innerWidth;
    if (visible !== lastVisible) onChange(visible);
    lastVisible = visible;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(measure);
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  schedule();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}
