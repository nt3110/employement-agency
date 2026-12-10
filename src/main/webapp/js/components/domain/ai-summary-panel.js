import { $, $$, esc } from '../../core/dom.js';
import { t, errorText } from '../../core/i18n.js';
import { ai } from '../../services/index.js';
import { btn, link, empty, modal, skeleton } from '../ui/index.js';
export async function aiSummaryDialog(
  pageContext,
  { form, formModel, consented, refreshPreview },
) {
  const dialog = modal(t('cv.aiSummarySuggestions'), skeleton());
  const host = $('.dialog-content', dialog);
  if (!consented) {
    host.innerHTML = empty(
      t('component.aiSummaryPanel.aiConsentRequired'),
      t('component.aiSummaryPanel.enableAiConsentInMyProfile'),
      link(t('nav.profile'), 'candidate/profile.html'),
    );
    return;
  }
  try {
    const { suggestions, used, limit } = await ai.suggestSummary({
      ...formModel(),
      lang: pageContext.lang,
    });
    if (!dialog.isConnected) return;
    const model = formModel();
    host.innerHTML = `<div class="stack">
      <div class="ai-meta"><span class="chip tone">${esc(t('ui.targetRole'))}: ${esc(model.title ?? '—')}</span>${used != null ? `<span class="small-text muted mono">${esc(t('ui.used'))} ${used}/${limit ?? 10}</span>` : ''}</div>
      <p class="muted">
      ${t('component.aiSummaryPanel.threeLocalDemoSuggestionsEditTheTextTo')}</p>
      ${suggestions.map((suggestion, i) => `<div class="card stack-sm suggestion"><strong class="small-text">${esc(t('ui.keyHighlights'))} ${i + 1}</strong><p>${esc(suggestion)}</p><div>${btn(t('component.aiSummaryPanel.useSuggestion'), 'secondary', 'data-suggestion="' + i + '"')}</div></div>`).join('')}</div>`;
    $$('[data-suggestion]', dialog).forEach(
      (actionButton) =>
        (actionButton.onclick = () => {
          form.elements.summary.value =
            suggestions[Number(actionButton.dataset.suggestion)];
          refreshPreview();
          dialog.close();
          form.elements.summary.focus();
        }),
    );
  } catch (error) {
    host.innerHTML = empty(
      t('component.aiSummaryPanel.couldNotGenerateSuggestions'),
      errorText(error),
    );
  }
}
