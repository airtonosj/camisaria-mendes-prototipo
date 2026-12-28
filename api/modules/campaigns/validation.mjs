import { ApiError } from "../../http/response.mjs";

export function normalizeCampaignCode(value) {
  const code = String(value ?? "").trim().toUpperCase();
  // Códigos antigos continuam válidos. Os novos também podem ser palavras
  // simples, sem espaços, acentos ou pontuação que complique URLs e buscas.
  if (!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(code) || code.length > 40) {
    throw new ApiError(422, "INVALID_CAMPAIGN_CODE", "Use até 40 letras ou números; hífens são permitidos entre partes.");
  }
  return code;
}

export { suggestedCampaignCode } from '../../../shared/domain.mjs';

export function parseDeadline(value) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new ApiError(422, "VALIDATION_ERROR", "Informe um prazo válido para a campanha.");
  return parsed;
}
