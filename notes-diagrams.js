/* Standard flowcharts are already rendered offline by the Python builder.
   Load the full Mermaid library only for other diagram types. */
(async function () {
  const pending = [...document.querySelectorAll('.notes-mermaid-pending')];
  if (!pending.length) return;
  let mermaid;
  try {
    const library = await import('https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs');
    mermaid = library.default;
    mermaid.initialize({startOnLoad:false, securityLevel:'strict', theme:'neutral', flowchart:{htmlLabels:false}});
  } catch (error) {
    pending.forEach(view => {view.textContent='Diagram renderer unavailable offline. Expand View diagram source below.';});
    return;
  }
  for (const [index, view] of pending.entries()) {
    const source = view.closest('figure').querySelector('code').textContent;
    try {
      await mermaid.parse(source);
      const {svg} = await mermaid.render(`study-diagram-${index}`, source);
      view.innerHTML = svg;
      view.classList.remove('notes-mermaid-pending');
    } catch (error) {
      view.textContent='This diagram could not be rendered. Expand View diagram source to review its syntax.';
    }
  }
})();
