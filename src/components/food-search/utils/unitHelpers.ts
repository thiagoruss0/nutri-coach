import { Food } from '@/hooks/useFoods';

/**
 * Detecta se serving_description indica unidade contável
 */
export const hasNaturalUnit = (food: Food): boolean => {
  const desc = food.serving_description?.toLowerCase() || '';
  return desc.includes('unidade') || 
         desc.includes('fatia') || 
         desc.includes('colher') || 
         desc.includes('xícara') ||
         desc.includes('copo') ||
         desc.includes('clara') ||
         desc.includes('gema') ||
         desc.includes('scoop') ||
         desc.includes('sachê') ||
         desc.includes('porção');
};

/**
 * Extrai a unidade do serving_description (plural)
 */
export const getUnitLabel = (food: Food): string => {
  const desc = food.serving_description?.toLowerCase() || '';
  if (desc.includes('unidade')) return 'unidade(s)';
  if (desc.includes('fatia')) return 'fatia(s)';
  if (desc.includes('colher')) return 'colher(es)';
  if (desc.includes('xícara')) return 'xícara(s)';
  if (desc.includes('copo')) return 'copo(s)';
  if (desc.includes('clara')) return 'clara(s)';
  if (desc.includes('gema')) return 'gema(s)';
  if (desc.includes('scoop')) return 'scoop(s)';
  if (desc.includes('sachê')) return 'sachê(s)';
  if (desc.includes('porção')) return 'porção(ões)';
  return 'porção(ões)';
};

/**
 * Extrai o label singular para exibição
 */
export const getUnitLabelSingular = (food: Food): string => {
  const desc = food.serving_description?.toLowerCase() || '';
  if (desc.includes('unidade')) return 'unidade';
  if (desc.includes('fatia')) return 'fatia';
  if (desc.includes('colher')) return 'colher';
  if (desc.includes('xícara')) return 'xícara';
  if (desc.includes('copo')) return 'copo';
  if (desc.includes('clara')) return 'clara';
  if (desc.includes('gema')) return 'gema';
  if (desc.includes('scoop')) return 'scoop';
  if (desc.includes('sachê')) return 'sachê';
  if (desc.includes('porção')) return 'porção';
  return 'porção';
};
