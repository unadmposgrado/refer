import { initIA } from './types/ia.js';
import { initAIDeclaration } from './types/iaDeclaration.js';
import { initLibro } from './types/libro.js';
import { initArticulo } from './types/articulo.js';
import { initWeb } from './types/web.js';
import { initTablaFigura } from './types/tablaFigura.js';
import { initVideoPresentacion } from './types/videoPresentacion.js';

const container = document.getElementById('generatorContainer');
const selector = document.getElementById('sourceTypeSelect');
const formTemplate = container ? container.innerHTML : '';
const copyBtn = document.getElementById('copyBtn');
const reference = document.getElementById('reference');

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.setAttribute('readonly', '');
  textArea.style.position = 'fixed';
  textArea.style.opacity = '0';
  document.body.appendChild(textArea);
  textArea.select();

  try {
    if (!document.execCommand('copy')) {
      throw new Error('El navegador no permitió copiar al portapapeles.');
    }
  } finally {
    textArea.remove();
  }
}

if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const text = reference?.textContent.trim();
    if (!text) return;

    try {
      await copyText(text);
      copyBtn.textContent = 'Copiado ✓';
    } catch (error) {
      console.error('No se pudo copiar', error);
      copyBtn.textContent = 'Error al copiar';
    }

    setTimeout(() => {
      copyBtn.textContent = copyBtn.dataset.copyLabel || 'Copiar referencia';
    }, 2000);
  });
}

function loadType(type) {
  if (!container) return;
  container.innerHTML = '';
  const resultTitle = document.getElementById('result-title');
  const isAIDeclaration = type === 'ai-declaration';

  if (copyBtn) {
    copyBtn.textContent = isAIDeclaration ? 'Copiar ejemplo' : 'Copiar referencia';
    copyBtn.dataset.copyLabel = copyBtn.textContent;
  }
  if (resultTitle) resultTitle.textContent = isAIDeclaration
    ? 'Ejemplo de declaratoria de uso de IAGen'
    : 'Referencia generada';
  if (reference) {
    reference.textContent = isAIDeclaration
      ? 'Aquí se mostrará el ejemplo de declaratoria de uso de IAGen.'
      : 'Aquí se mostrará la referencia en formato APA.';
    reference.style.whiteSpace = isAIDeclaration ? 'pre-wrap' : '';
  }

  switch(type) {
    case 'book':
      initLibro(container);
      break;
    case 'article':
      initArticulo(container);
      break;
    case 'web':
      initWeb(container);
      break;
    case 'table-figure':
      initTablaFigura(container);
      break;
    case 'video-presentation':
      initVideoPresentacion(container);
      break;
    case 'ai-declaration':
      initAIDeclaration(container);
      break;
    case 'ia':
    default:
      container.innerHTML = formTemplate;
      initIA(container);
  }
}

// inicial
loadType(selector?.value || 'book');

// cambio dinámico
if (selector) {
  selector.addEventListener('change', (e) => {
    loadType(e.target.value);
  });
}
