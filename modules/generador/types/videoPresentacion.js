import { supabase } from '../../../js/supabaseClient.js';
import { saveCitation } from '../../../js/citations.js';

export function initVideoPresentacion(container) {
  if (!container) return;

  container.innerHTML = `
    <p class="welcome-text ai-declaration-warning">
      <b>Importante:</b> Las referencias de tipo <em>Video</em> y <em>Presentación</em> que genera esta aplicación están destinadas a colocarse como nota o fuente al pie del video o presentación correspondiente. <b>No constituyen referencias bibliográficas</b> para incluir en el apartado de <em>Referencias</em> de un documento académico.
    </p>
    <form id="videoPresentationForm" class="form" novalidate>
      <fieldset>
        <legend>Información del video o presentación</legend>

        <div class="form-row">
          <label for="videoPresentationAiGenerated">¿El video o presentación fue elaborado con ayuda de IAGen? <span class="required">*</span></label>
          <select id="videoPresentationAiGenerated" name="aiGenerated" required>
            <option value="">-- Selecciona una opción --</option>
            <option value="si">Sí</option>
            <option value="no">No</option>
          </select>
        </div>

        <div id="videoPresentationAiDetails" style="display:none;">
          <div class="form-row">
            <label for="videoPresentationAiModelSelect">Herramienta de IA <span class="required">*</span></label>
            <div class="input-group">
              <select id="videoPresentationAiModelSelect" name="aiModelSelect">
                <option value="">-- Selecciona un modelo --</option>
                <option value="otro">Otro modelo</option>
              </select>
            </div>
          </div>

          <div class="form-row" id="videoPresentationCustomModelRow" style="display:none;">
            <label for="videoPresentationCustomModelName">Nombre de la herramienta <span class="required">*</span></label>
            <input type="text" id="videoPresentationCustomModelName" name="customModelName" placeholder="Escribe el nombre del modelo" disabled>
          </div>

          <div class="form-row">
            <label for="videoPresentationAiOrganization">Desarrollador / organización responsable <span class="required">*</span></label>
            <input type="text" id="videoPresentationAiOrganization" name="aiOrganization" placeholder="Ej. OpenAI">
          </div>
        </div>

        <div class="form-row">
          <label for="videoPresentationType">Tipo <span class="required">*</span></label>
          <select id="videoPresentationType" name="videoPresentationType" required>
            <option value="video">Video</option>
            <option value="presentacion">Presentación</option>
          </select>
        </div>

        <div class="form-row">
          <label for="videoPresentationNumber">Número de video o presentación <span class="required">*</span></label>
          <input type="text" id="videoPresentationNumber" name="videoPresentationNumber" required placeholder="Ej. 1">
        </div>

        <div class="form-row">
          <label for="videoPresentationTitle">Título del video o presentación <span class="required">*</span></label>
          <input type="text" id="videoPresentationTitle" name="videoPresentationTitle" required placeholder="Escribe el título">
        </div>
      </fieldset>

      <div id="videoPresentationFormError" class="form-error" aria-live="polite" style="color:var(--error);margin-bottom:1rem;"></div>
      <div class="form-actions">
        <button type="submit" class="btn-primary">Generar referencia</button>
      </div>
    </form>
  `;

  const form = container.querySelector('#videoPresentationForm');
  const formError = container.querySelector('#videoPresentationFormError');
  const aiGeneratedSelect = container.querySelector('#videoPresentationAiGenerated');
  const aiDetails = container.querySelector('#videoPresentationAiDetails');
  const modelSelect = container.querySelector('#videoPresentationAiModelSelect');
  const customModelRow = container.querySelector('#videoPresentationCustomModelRow');
  const customModelName = container.querySelector('#videoPresentationCustomModelName');
  const organizationInput = container.querySelector('#videoPresentationAiOrganization');
  const referenceEl = document.getElementById('reference');
  const models = new Map();
  let modelsLoaded = false;

  function showError(message) {
    if (formError) formError.textContent = message;
  }

  async function loadModels() {
    if (modelsLoaded) return;
    modelsLoaded = true;

    try {
      const { data, error } = await supabase
        .from('models')
        .select('id, name, organization_responsible')
        .order('name');

      if (error) {
        console.error('Error cargando modelos de IA:', error);
        showError('No se pudo cargar el listado de modelos. Puedes seleccionar “Otro modelo” y escribir los datos manualmente.');
        return;
      }

      data.forEach((model) => {
        models.set(model.id, model);
        const option = document.createElement('option');
        option.value = model.id;
        option.textContent = model.name;
        modelSelect.insertBefore(option, modelSelect.querySelector('option[value="otro"]'));
      });
    } catch (error) {
      console.error('Excepción al cargar modelos de IA:', error);
      showError('No se pudo cargar el listado de modelos. Puedes seleccionar “Otro modelo” y escribir los datos manualmente.');
    }
  }

  aiGeneratedSelect.addEventListener('change', () => {
    const usesAI = aiGeneratedSelect.value === 'si';
    aiDetails.style.display = usesAI ? '' : 'none';
    modelSelect.required = usesAI;
    organizationInput.required = usesAI;

    if (usesAI) {
      loadModels();
    } else {
      modelSelect.value = '';
      customModelRow.style.display = 'none';
      customModelName.value = '';
      customModelName.disabled = true;
      customModelName.required = false;
      organizationInput.value = '';
    }

    showError('');
  });

  modelSelect.addEventListener('change', () => {
    const selectedModel = models.get(modelSelect.value);
    const isCustom = modelSelect.value === 'otro';

    customModelRow.style.display = isCustom ? '' : 'none';
    customModelName.disabled = !isCustom;
    customModelName.required = isCustom;
    if (!isCustom) customModelName.value = '';
    organizationInput.value = selectedModel?.organization_responsible || '';
    showError('');
  });

  form.addEventListener('input', () => showError(''));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError('');

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    const type = String(formData.get('videoPresentationType')).trim();
    const number = String(formData.get('videoPresentationNumber')).trim();
    const title = String(formData.get('videoPresentationTitle')).trim();
    const usesAI = formData.get('aiGenerated') === 'si';
    const organization = usesAI ? String(formData.get('aiOrganization')).trim() : '';
    const selectedModelId = modelSelect.value;
    const modelName = !usesAI ? '' : selectedModelId === 'otro'
      ? String(formData.get('customModelName')).trim()
      : (models.get(selectedModelId)?.name || '');

    if (usesAI && (!modelName || !organization)) {
      showError('Indica la herramienta de IA y su desarrollador u organización responsable.');
      return;
    }

    const typeLabel = type === 'presentacion' ? 'Presentación' : 'Video';
    const generatedLabel = type === 'presentacion' ? 'Presentación generada' : 'Video generado';
    const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[character]));
    const citation = usesAI
      ? `${typeLabel} ${escapeHtml(number)}. ${escapeHtml(title)}. ${generatedLabel} por ${escapeHtml(modelName)} desarrollado por ${escapeHtml(organization)}.`
      : `${typeLabel} ${escapeHtml(number)}. ${escapeHtml(title)}.`;

    if (referenceEl) {
      referenceEl.innerHTML = citation;
      referenceEl.focus();
    }

    const selectedModel = usesAI ? models.get(selectedModelId) : null;
    try {
      const { error } = await saveCitation({
        source_type: 'video_presentation',
        model_id: selectedModel?.id || null,
        model_name_custom: selectedModel ? null : modelName,
        organization_custom: organization,
        citation_text: citation,
        consulta_fecha: new Date().toISOString().split('T')[0],
        metadata: {
          titulo: title,
          numero: number,
          organization
        },
        generative_ai: usesAI
      });

      if (error) {
        console.error('Error guardando referencia de video o presentación:', error);
        showError(`La referencia se generó, pero no se pudo guardar en el historial: ${error.message}`);
      }
    } catch (error) {
      console.error('Excepción al guardar referencia de video o presentación:', error);
      const message = error instanceof Error ? error.message : String(error);
      showError(`La referencia se generó, pero no se pudo guardar en el historial: ${message}`);
    }
  });
}
