/**
 * ================================================================================
 * DUPLEXITY - TEST SUITE
 * 
 * Tento soubor obsahuje testovací funkce pro ověření správnosti implementace.
 * Spusťte funkci 'runAllTests()' v editoru skriptů.
 * ================================================================================
 */

function runAllTests() {
  Logger.log('🚀 SPUŠTĚNÍ TESTŮ DUPLEXITY');
  Logger.log('========================================');
  
  var results = {
    passed: 0,
    failed: 0,
    errors: []
  };
  
  try {
    testNormalization(results);
    testAlgorithms(results);
    testComparisons(results);
    testMainFunction(results);
  } catch (e) {
    Logger.log('⛔ KRITICKÁ CHYBA PŘI TESTOVÁNÍ: ' + e.toString());
    results.errors.push('Critical: ' + e.toString());
  }
  
  Logger.log('========================================');
  Logger.log('VÝSLEDKY TESTŮ:');
  Logger.log('✅ ÚSPĚŠNÉ: ' + results.passed);
  Logger.log('❌ NEÚSPĚŠNÉ: ' + results.failed);
  
  if (results.failed > 0) {
    Logger.log('----------------------------------------');
    Logger.log('CHYBY:');
    results.errors.forEach(function(err) {
      Logger.log('• ' + err);
    });
  }
  
  return results.failed === 0;
}

function assert(condition, message, results) {
  if (condition) {
    results.passed++;
    // Logger.log('✅ ' + message);
  } else {
    results.failed++;
    results.errors.push(message);
    Logger.log('❌ FAIL: ' + message);
  }
}

function testNormalization(results) {
  Logger.log('Testování normalizace...');
  
  // IČO
  assert(normalizeIco('12345678') === '12345678', 'IČO základní', results);
  assert(normalizeIco('123') === '00000123', 'IČO doplnění nul', results);
  assert(normalizeIco('IČO: 12 34 56 78') === '12345678', 'IČO s textem a mezerami', results);
  
  // URL
  assert(normalizeUrl('https://www.example.com') === 'example.com', 'URL basic', results);
  assert(normalizeUrl('example.cz/page?q=1') === 'example.cz', 'URL path/query', results);
  
  // Phone
  assert(normalizePhone('+420 123 456 789') === '123456789', 'Phone CZ prefix', results);
  assert(normalizePhone('00421 900 111 222') === '900111222', 'Phone SK prefix', results);
  
  // Company
  assert(normalizeCompanyName('Firma s.r.o.') === 'firma', 'Company legal form', results);
  assert(normalizeCompanyName('Škoda Auto') === 'skoda auto', 'Company diacritics', results);
  assert(normalizeCompanyName('CamelCase') === 'camel case', 'Company CamelCase', results);
  assert(normalizeCompanyName('Firma-Test_1') === 'firma test 1', 'Company separators', results);
}

function testAlgorithms(results) {
  Logger.log('Testování algoritmů...');
  
  // Levenshtein
  var levScore = levenshteinSimilarity('kitten', 'sitting');
  assert(levScore > 0.5 && levScore < 1.0, 'Levenshtein kitten/sitting', results);
  assert(levenshteinSimilarity('test', 'test') === 1, 'Levenshtein exact', results);
  
  // Jaro-Winkler
  assert(jaroWinklerSimilarity('Martha', 'Marhta') > 0.9, 'JaroWinkler transposition', results);
  
  // Token Set
  assert(tokenSetRatio('A B C', 'C A B') === 1, 'TokenSet reorder', results);
}

function testComparisons(results) {
  Logger.log('Testování porovnávání...');
  
  // Company compare
  var comp1 = compareCompanyNames('Shoptet s.r.o.', 'Shoptet', 0.8);
  assert(comp1.match === true, 'Company Shoptet match', results);
  assert(comp1.score > 0.9, 'Company Shoptet score', results);
  
  var comp2 = compareCompanyNames('Microsoft', 'Google', 0.5);
  assert(comp2.match === false, 'Company mismatch', results);
  
  // ICO compare
  var ico1 = compareIco('12345678', '12345678');
  assert(ico1.match === true, 'ICO match', results);
  
  // URL compare
  var url1 = compareUrl('https://shoptet.cz', 'shoptet.cz');
  assert(url1.match === true, 'URL match', results);
}

function testMainFunction(results) {
  Logger.log('Testování hlavní funkce duplexity()...');
  
  // Mock data - simulace Range.getValues() nebo přímého vstupu
  var source = [['Shoptet s.r.o.'], ['Neznámá'], ['12345678']];
  var target = [['Shoptet'], ['Jiná firma'], ['12345678']];
  
  try {
    // 1. Test company matching
    var resCompany = duplexity(source, target, 'company', 5);
    
    assert(resCompany.length === 3, 'Duplexity output length', results);
    assert(resCompany[0][0] === 'Shoptet', 'Duplexity row 1 match', results);
    assert(resCompany[0][1] === 'Přesná shoda', 'Duplexity row 1 text', results);
    assert(resCompany[1][0] === '(nenalezeno)', 'Duplexity row 2 no match', results);
    
    // 2. Test ICO matching
    var resIco = duplexity([['12345678'], ['87654321']], target, 'ico', 10);
    assert(resIco[0][0] ? resIco[0][0].toString() === '12345678' : false, 'Duplexity ICO match', results);
    
    // 3. Test trimming space in type
    var resTrim = duplexity(['A'], ['A'], ' company ', 5);
    assert(resTrim[0][0] === 'A', 'Duplexity type trim', results);
    
    // 4. Test error handling
    try {
      duplexity(['A'], ['B'], 'invalid_type', 5);
      assert(false, 'Should throw error for invalid type', results);
    } catch(e) {
      assert(e.toString().indexOf('Neplatný typ dat') !== -1, 'Error message correct', results);
    }
    
    // 5. Test Multi-column Input (Edge case)
    // Ověříme, že funkce nespadne, když dostane více sloupců (měla by je zploštit)
    var multiColSource = [['A', 'B'], ['C', 'D']]; // 2x2
    var multiColTarget = [['A'], ['B']];
    var resMulti = duplexity(multiColSource, multiColTarget, 'company', 5);
    // flattened source = [A, B, C, D] -> 4 results
    assert(resMulti.length === 4, 'Multi-column flatten length', results);
    assert(resMulti[0][1] === 'Přesná shoda', 'Multi-column match found', results);

    // 6. Test Empty/Null Inputs
    var resEmpty = duplexity([['']], [['Target']], 'company', 5);
    assert(resEmpty[0][0] === '' && resEmpty[0][1] === '', 'Empty input handling', results);
    
    // 7. Test Special Chars
    var resSpecial = duplexity([['#NAME?']], [['Target']], 'company', 5);
    // This looks like valid input but specific string
    assert(resSpecial.length === 1, 'Special char input handled', results);

  } catch (e) {
    assert(false, 'Duplexity runtime error: ' + e.message, results);
  }
}
