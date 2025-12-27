/**
 * ================================================================================
 * DUPLEXITY - Comparison Functions
 * Type-specific comparison logic
 * ================================================================================
 */

/**
 * Dispatcher funkce - vybere správnou porovnávací funkci podle typu dat
 * 
 * @param {string} source Zdrojová hodnota
 * @param {string} target Cílová hodnota
 * @param {string} type Typ dat
 * @param {number} threshold Práh podobnosti
 * @return {Object} Výsledek porovnání {match, score, text}
 */
function compareValues(source, target, type, threshold) {
  switch (type) {
    case 'ico':
      return compareIco(source, target);
    case 'url':
      return compareUrl(source, target);
    case 'phone':
      return comparePhone(source, target);
    case 'company':
    default:
      return compareCompanyNames(source, target, threshold);
  }
}

/**
 * Porovná dvě IČO
 * Binární porovnání - buď 100% nebo 0%
 * 
 * @param {string} ico1 První IČO
 * @param {string} ico2 Druhé IČO
 * @return {Object} Výsledek {match, score, text}
 */
function compareIco(ico1, ico2) {
  var norm1 = normalizeIco(ico1);
  var norm2 = normalizeIco(ico2);
  
  // Validace délky
  if (norm1.length !== 8 || norm2.length !== 8) {
    return { match: false, score: 0, text: '' };
  }
  
  // Validace neplatného IČO
  if (norm1 === '00000000' || norm2 === '00000000') {
    return { match: false, score: 0, text: '' };
  }
  
  // Porovnání
  if (norm1 === norm2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  return { match: false, score: 0, text: '' };
}

/**
 * Porovná dvě URL (domény)
 * Binární porovnání - buď 100% nebo 0%
 * 
 * @param {string} url1 První URL
 * @param {string} url2 Druhá URL
 * @return {Object} Výsledek {match, score, text}
 */
function compareUrl(url1, url2) {
  var domain1 = normalizeUrl(url1);
  var domain2 = normalizeUrl(url2);
  
  if (!domain1 || !domain2) {
    return { match: false, score: 0, text: '' };
  }
  
  if (domain1 === domain2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  return { match: false, score: 0, text: '' };
}

/**
 * Porovná dvě telefonní čísla
 * Binární porovnání včetně částečné shody (containment)
 * 
 * @param {string} phone1 První telefon
 * @param {string} phone2 Druhý telefon
 * @return {Object} Výsledek {match, score, text}
 */
function comparePhone(phone1, phone2) {
  var norm1 = normalizePhone(phone1);
  var norm2 = normalizePhone(phone2);
  
  // Validace minimální délky
  if (norm1.length < 6 || norm2.length < 6) {
    return { match: false, score: 0, text: '' };
  }
  
  // Přesná shoda
  if (norm1 === norm2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  // Částečná shoda - jedno číslo obsahuje druhé
  if (norm1.indexOf(norm2) !== -1 || norm2.indexOf(norm1) !== -1) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  return { match: false, score: 0, text: '' };
}

/**
 * Porovná dva názvy firem pomocí kombinace fuzzy algoritmů
 * 
 * @param {string} name1 První název
 * @param {string} name2 Druhý název
 * @param {number} threshold Práh podobnosti
 * @return {Object} Výsledek {match, score, text}
 */
function compareCompanyNames(name1, name2, threshold) {
  var norm1 = normalizeCompanyName(name1);
  var norm2 = normalizeCompanyName(name2);
  
  if (!norm1 || !norm2) {
    return { match: false, score: 0, text: '' };
  }
  
  // Exact match po normalizaci
  if (norm1 === norm2) {
    return { match: true, score: 1.0, text: 'Přesná shoda' };
  }
  
  // Výpočet všech skóre
  var scores = {
    tokenSet: tokenSetRatio(norm1, norm2),
    partial: partialRatio(norm1, norm2),
    levenshtein: levenshteinSimilarity(norm1, norm2),
    jaroWinkler: jaroWinklerSimilarity(norm1, norm2),
    ngram: ngramSimilarity(norm1, norm2, 3)
  };
  
  // Váhy algoritmů
  var weights = {
    tokenSet: 0.30,
    partial: 0.25,
    levenshtein: 0.20,
    jaroWinkler: 0.15,
    ngram: 0.10
  };
  
  // Vážený průměr
  var weightedScore = 0;
  for (var method in weights) {
    if (weights.hasOwnProperty(method)) {
      weightedScore += scores[method] * weights[method];
    }
  }
  
  // Maximum ze všech
  var maxScore = Math.max(
    scores.tokenSet,
    scores.partial,
    scores.levenshtein,
    scores.jaroWinkler,
    scores.ngram
  );
  
  // Finální skóre: 40% vážený + 60% max
  var finalScore = (weightedScore * 0.4) + (maxScore * 0.6);
  
  // Speciální boost pravidla
  finalScore = applySpecialBoosts(name1, name2, finalScore);
  
  // Rozhodnutí
  if (finalScore >= threshold) {
    var percent = Math.round(finalScore * 100);
    var text = percent >= 98 ? 'Přesná shoda' : 'Podobnost ' + percent + '%';
    return { match: true, score: finalScore, text: text };
  }
  
  return { match: false, score: finalScore, text: '' };
}

/**
 * Aplikuje speciální boost pravidla pro zvýšení skóre
 * 
 * @param {string} original1 Původní název 1
 * @param {string} original2 Původní název 2
 * @param {number} baseScore Základní skóre
 * @return {number} Upravené skóre
 */
function applySpecialBoosts(original1, original2, baseScore) {
  var boosted = baseScore;
  
  // 1. Pouze rozdíl v mezerách/separátorech
  var noSpace1 = (original1 || '').replace(/[\s_\-.]+/g, '').toLowerCase();
  var noSpace2 = (original2 || '').replace(/[\s_\-.]+/g, '').toLowerCase();
  if (noSpace1 === noSpace2) {
    boosted = Math.max(boosted, 0.92);
  }
  
  // 2. Pouze rozdíl v diakritice
  var noDia1 = removeDiacritics((original1 || '').toLowerCase());
  var noDia2 = removeDiacritics((original2 || '').toLowerCase());
  if (noDia1 === noDia2) {
    boosted = Math.max(boosted, 0.95);
  }
  
  // 3. Pouze rozdíl v country suffixu
  var countryPattern = /\b(cz|sk|czech|slovak|cesk[aáý]|slovensk[aáý]|pl|de|eu)\b/gi;
  var noCountry1 = (original1 || '').toLowerCase().replace(countryPattern, '').replace(/\s+/g, ' ').trim();
  var noCountry2 = (original2 || '').toLowerCase().replace(countryPattern, '').replace(/\s+/g, ' ').trim();
  if (noCountry1 && noCountry2 && noCountry1 === noCountry2) {
    boosted = Math.max(boosted, 0.88);
  }
  
  // 4. CamelCase vs mezery
  var camel1 = (original1 || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();
  var camel2 = (original2 || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();
  if (removeDiacritics(camel1) === removeDiacritics(camel2)) {
    boosted = Math.max(boosted, 0.90);
  }
  
  // 5. 1-2 překlepy (Levenshtein ≤ 2)
  var quick1 = removeDiacritics((original1 || '').toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim());
  var quick2 = removeDiacritics((original2 || '').toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim());
  if (quick1.length > 3 && quick2.length > 3) {
    var levDist = levenshteinDistance(quick1, quick2);
    if (levDist <= 2) {
      var ratio = Math.min(quick1.length, quick2.length) / Math.max(quick1.length, quick2.length);
      boosted = Math.max(boosted, Math.max(0.82, 0.92 * ratio));
    }
  }
  
  // 6. Pouze rozdíl v právní formě
  var legalPattern = /\b(s\.?r\.?o\.?|sro|a\.?s\.?|as|gmbh|ltd\.?|llc|inc\.?)\b/gi;
  var noLegal1 = removeDiacritics((original1 || '').toLowerCase().replace(legalPattern, '').replace(/\s+/g, ' ').trim());
  var noLegal2 = removeDiacritics((original2 || '').toLowerCase().replace(legalPattern, '').replace(/\s+/g, ' ').trim());
  if (noLegal1 && noLegal2 && noLegal1 === noLegal2) {
    boosted = Math.max(boosted, 0.92);
  }
  
  return Math.min(1.0, boosted);
}
