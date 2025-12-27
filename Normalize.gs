/**
 * ================================================================================
 * DUPLEXITY - Normalization Functions
 * Data normalization for different data types
 * ================================================================================
 */

/**
 * Odstraní diakritiku z textu pomocí Unicode NFD normalizace
 * 
 * @param {string} str Vstupní řetězec
 * @return {string} Řetězec bez diakritiky
 */
function removeDiacritics(str) {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Normalizuje IČO na 8 číslic s vedoucími nulami
 * 
 * @param {string|number} ico Vstupní IČO
 * @return {string} Normalizované IČO (8 číslic)
 */
function normalizeIco(ico) {
  if (!ico) return '';
  
  // Odstranit všechny nečíselné znaky
  var digits = ico.toString().replace(/\D/g, '');
  
  // Doplnit nulami zleva na 8 číslic
  return digits.padStart(8, '0');
}

/**
 * Normalizuje URL na základní doménu
 * 
 * @param {string} url Vstupní URL
 * @return {string} Normalizovaná doména
 */
function normalizeUrl(url) {
  if (!url) return '';
  
  var normalized = url.toString().trim().toLowerCase();
  
  // Odstranit protokol (http://, https://, ftp://, atd.)
  normalized = normalized.replace(/^[a-z]+:\/\//, '');
  
  // Odstranit www.
  normalized = normalized.replace(/^www\./, '');
  
  // Získat pouze doménu (před prvním /)
  normalized = normalized.split('/')[0];
  
  // Odstranit port
  normalized = normalized.replace(/:\d+$/, '');
  
  // Odstranit query string a hash
  normalized = normalized.replace(/[?#].*$/, '');
  
  return normalized;
}

/**
 * Normalizuje telefonní číslo - odstraní formátování a mezinárodní prefix
 * 
 * @param {string|number} phone Vstupní telefonní číslo
 * @return {string} Normalizované telefonní číslo
 */
function normalizePhone(phone) {
  if (!phone) return '';
  
  // Odstranit všechny nečíselné znaky
  var normalized = phone.toString().replace(/\D/g, '');
  
  // Odstranit CZ prefix
  if (normalized.indexOf('00420') === 0) {
    normalized = normalized.slice(5);
  } else if (normalized.indexOf('420') === 0) {
    normalized = normalized.slice(3);
  }
  // Odstranit SK prefix
  else if (normalized.indexOf('00421') === 0) {
    normalized = normalized.slice(5);
  } else if (normalized.indexOf('421') === 0) {
    normalized = normalized.slice(3);
  }
  
  return normalized;
}

/**
 * Normalizuje název firmy pro fuzzy porovnání
 * Provádí 8 kroků normalizace
 * 
 * @param {string} name Název firmy
 * @return {string} Normalizovaný název
 */
function normalizeCompanyName(name) {
  if (!name || !name.toString().trim()) return '';
  
  var normalized = name.toString().trim();
  
  // Krok 1: CamelCase split
  // Vložit mezeru před velká písmena po malých: "TaylorWessing" → "Taylor Wessing"
  normalized = normalized.replace(/([a-z])([A-Z])/g, '$1 $2');
  // Vložit mezeru mezi písmena a čísla: "ABC123" → "ABC 123"
  normalized = normalized.replace(/([a-zA-Z])(\d)/g, '$1 $2');
  normalized = normalized.replace(/(\d)([a-zA-Z])/g, '$1 $2');
  
  // Krok 2: Lowercase
  normalized = normalized.toLowerCase();
  
  // Krok 3: Odstranění diakritiky
  normalized = removeDiacritics(normalized);
  
  // Krok 4: Nahrazení separátorů mezerou
  normalized = normalized.replace(/[_\-.,;:|/\\]+/g, ' ');
  
  // Krok 5: Odstranění speciálních znaků (ponechat písmena, čísla, mezery)
  normalized = normalized.replace(/[^\w\s]/g, ' ');
  
  // Krok 6: Sjednocení mezer
  normalized = normalized.replace(/\s+/g, ' ').trim();
  
  // Krok 7: Odstranění právních forem
  // Poznámka: Tečky byly v kroku 4 nahrazeny mezerami, takže 's.r.o.' je nyní 's r o'
  // Proto v regexu používáme \s* místo \.? pro volitelné mezery
  var legalForms = /\b(s\s*r\s*o|sro|spol\s*s\s*r\s*o|a\s*s|as|v\s*o\s*s|vos|k\s*s|ks|o\s*p\s*s|ops|z\s*s|zs|s\s*p|sp|spol|spolecnost|gmbh|ag|kg|ohg|gbr|ug|e\s*v|ev|ltd|limited|llc|llp|inc|incorporated|corp|corporation|plc|sp\s*z\s*o\s*o|spzoo|s\s*a|sa|se|nv|bv|aps|ab|oy|oyj)\b/gi;
  normalized = normalized.replace(legalForms, ' ').replace(/\s+/g, ' ').trim();
  
  // Krok 8: Odstranění regionálních suffixů
  var regional = /\b(cee|cz|sk|eu|de|at|pl|hu|ro|bg|czech|czechia|slovakia|europe|european|central europe|eastern europe|east|west|north|south)\b/gi;
  normalized = normalized.replace(regional, ' ').replace(/\s+/g, ' ').trim();
  
  return normalized;
}
