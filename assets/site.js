// Row arrows: shown only when a row has more cards than fit.
document.querySelectorAll(".row").forEach((row) => {
  const track = row.querySelector(".track");
  const arrows = row.querySelector(".arrows");
  const [back, forward] = arrows.querySelectorAll("button");
  const update = () => {
    arrows.hidden = track.scrollWidth <= track.clientWidth + 1;
    back.disabled = track.scrollLeft <= 1;
    forward.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
  };
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  arrows.addEventListener("click", (e) => {
    const dir = Number(e.target.dataset.dir);
    if (dir) track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: smooth ? "smooth" : "auto" });
  });
  track.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(track);
  update();
});

// Search on the Browse page. Accents are ignored, so "ragnarok" finds "RAGNARÖK".
const search = document.getElementById("search");
if (search) {
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const filter = () => {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    let total = 0;
    document.querySelectorAll(".group").forEach((group) => {
      const category = group.querySelector("h2").textContent;
      let shown = 0;
      group.querySelectorAll(".card").forEach((card) => {
        const text = plain(card.querySelector(".card-title").textContent + " " + category);
        card.hidden = !words.every((w) => text.includes(w));
        if (!card.hidden) shown++;
      });
      group.hidden = shown === 0;
      total += shown;
    });
    document.getElementById("no-results").hidden = total > 0;
  };
  search.addEventListener("input", filter);
  filter();
}
