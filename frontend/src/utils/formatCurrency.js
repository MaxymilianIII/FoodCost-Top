/**
 * Formatta un numero in formato valuta italiana
 * @param {number} value - Il valore da formattare
 * @returns {string} - Il valore formattato (es: "1.234,56")
 */
export const formatCurrency = (value) => {
  if (value === null || value === undefined || isNaN(value)) {
    return '0,00';
  }
  
  return new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

/**
 * Formatta un numero in formato valuta italiana con simbolo euro
 * @param {number} value - Il valore da formattare
 * @returns {string} - Il valore formattato con € (es: "€1.234,56")
 */
export const formatEuro = (value) => {
  return `€${formatCurrency(value)}`;
};
