// A pair of buttons that switches a chart between two sets of numbers.
// Each row holds both: data-a and data-b are "left%,width%,label,colour" and, if there is one, the position of the marker.
for (const chart of document.querySelectorAll('[data-toggle]')) {
  const buttons = chart.querySelectorAll('.toggle button');
  const show = (key) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.value === key)));
    chart.querySelectorAll('[data-a]').forEach((row) => {
      const [left, width, label, colour, mark] = row.dataset[key].split(',');
      const bar = row.querySelector('i');
      bar.style.left = left + '%';
      bar.style.width = width + '%';
      bar.className = colour;
      row.querySelector('b').textContent = label;
      if (mark) row.querySelector('em').style.left = mark + '%';
    });
    chart.querySelectorAll('[data-only]').forEach((note) => { note.hidden = note.dataset.only !== key; });
  };
  buttons.forEach((b) => { b.onclick = () => show(b.value); });
}
