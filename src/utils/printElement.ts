/**
 * Prints one element (a bill, slip or report page) on its own, instead of the whole app screen.
 *
 * The element is copied into a hidden iframe together with the app's stylesheets, a matching
 * @page size is set (A5 / A4 / 80mm thermal roll), and only that iframe is printed.
 */

export type PrintPaper = 'A5' | 'A4' | 'A4-landscape' | '80mm';

interface PrintOptions {
  paper: PrintPaper;
  /** Used as the document title (becomes the default file name in "Save as PDF"). */
  title?: string;
}

const PX_TO_MM = 25.4 / 96;

const pageCss = (paper: PrintPaper, contentHeightPx: number) => {
  switch (paper) {
    case 'A4':
      return '@page { size: A4 portrait; margin: 10mm; }';
    case 'A4-landscape':
      return '@page { size: A4 landscape; margin: 10mm; }';
    case '80mm': {
      // Thermal rolls have no fixed height: size the page to the slip so it prints on one "page".
      const heightMm = Math.ceil(contentHeightPx * PX_TO_MM) + 10;
      return `@page { size: 80mm ${Math.max(heightMm, 60)}mm; margin: 3mm; }`;
    }
    case 'A5':
    default:
      return '@page { size: A5 portrait; margin: 8mm; }';
  }
};

export const printElement = (element: HTMLElement | null, { paper, title }: PrintOptions) => {
  if (!element) {
    window.print();
    return;
  }

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    window.print();
    return;
  }

  // Bring over the app's CSS (Tailwind, fonts, Tamil font classes).
  const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
    .map(node => node.outerHTML)
    .join('\n');

  const width = paper === '80mm' ? '74mm' : 'auto';
  doc.open();
  doc.write(`<!doctype html>
<html lang="${document.documentElement.lang || 'en'}">
<head>
<meta charset="utf-8" />
<title>${(title || document.title).replace(/</g, '')}</title>
<base href="${document.baseURI}" />
${styles}
<style>
  ${pageCss(paper, element.offsetHeight)}
  html, body { background: #fff !important; margin: 0; padding: 0; color: #000; }
  body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #print-root { width: ${width}; margin: 0 auto; }
  /* Screen-only framing (shadows, zoom/rotate, card padding) must not reach paper */
  #print-root > * { box-shadow: none !important; transform: none !important; margin: 0 auto !important; max-width: 100% !important; min-height: 0 !important; border-radius: 0 !important; }
  #print-root .no-print { display: none !important; }
  /* Scroll boxes would cut rows off on paper: let everything flow onto the page(s) */
  #print-root, #print-root * { overflow: visible !important; max-height: none !important; }
  #print-root tr { break-inside: avoid; }
</style>
</head>
<body><div id="print-root">${element.outerHTML}</div></body>
</html>`);
  doc.close();

  let printed = false;
  const cleanup = () => setTimeout(() => iframe.remove(), 500);
  const doPrint = () => {
    if (printed) return;
    printed = true;
    win.focus();
    win.print();
    cleanup();
  };

  // Wait for stylesheets and web fonts (Tamil) so the bill doesn't print in fallback fonts.
  const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];
  const linkLoads = links.map(
    l => new Promise<void>(resolve => {
      if (l.sheet) return resolve();
      l.addEventListener('load', () => resolve(), { once: true });
      l.addEventListener('error', () => resolve(), { once: true });
    })
  );
  Promise.all(linkLoads)
    .then(() => (doc.fonts ? doc.fonts.ready : undefined))
    .then(() => setTimeout(doPrint, 50));
  // Safety net if a stylesheet never reports back.
  setTimeout(doPrint, 2500);
};
