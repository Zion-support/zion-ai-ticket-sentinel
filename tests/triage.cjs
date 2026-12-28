// Run from the repository root with node tests/triage.cjs.
const { test } = require("node:test");
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const expected = {
  en: ['Ask the team lead to review', 'Time remaining', 'Due now', 'Target exceeded by', 'Escalate for immediate review', 'Assign an owner and track the deadline'],
  pt: ['Peça uma revisão à liderança da equipe', 'Tempo restante', 'O prazo vence agora', 'Prazo excedido em', 'Solicite avaliação imediata', 'Defina um responsável e acompanhe o prazo'],
  es: ['Pide una revisión al responsable del equipo', 'Tiempo restante', 'El plazo vence ahora', 'Plazo superado en', 'Solicita una revisión inmediata', 'Asigna un responsable y controla el plazo'],
  fr: ['Demandez une vérification au responsable de l’équipe', 'Temps restant', 'Échéance atteinte', 'Dépassement de', 'Demandez un examen immédiat', 'Désignez un responsable et suivez l’échéance'],
  de: ['Teamleitung um Prüfung bitten', 'Verbleibende Zeit', 'Frist jetzt erreicht', 'Frist überschritten um', 'Sofortige Prüfung veranlassen', 'Verantwortung zuweisen und Frist überwachen'],
};
const scopeContracts={
  "en": {
    "note": "The selected impact and workaround are fictional defaults, not verified facts. If a ticket’s scope or workaround is unknown, confirm them with the support owner before using a recommendation. With a fictional confirmed 0-minute response target, 0 elapsed means due now and 1 elapsed means exceeded by 1 minute, even for one person with a workaround. Zero is not a placeholder for an unknown contractual target. A review suggestion does not itself classify a breach or authorize dispatch.",
    "label": "Review the fictional unconfirmed-scope example",
    "href": "https://ziontechgroup.com/ticket-triage-ai/#triage-example",
    "lang": "en"
  },
  "pt": {
    "note": "O impacto e a alternativa selecionados são valores fictícios iniciais, não fatos verificados. Se o escopo ou a alternativa forem desconhecidos, confirme-os com o responsável de suporte antes de usar uma recomendação. Com prazo fictício confirmado de 0 minutos para resposta, 0 decorridos significa vencimento agora e 1 decorrido significa prazo excedido em 1 minuto, mesmo para uma pessoa com alternativa. Zero não substitui um prazo contratual desconhecido. A sugestão de avaliação não comprova violação nem autoriza despacho.",
    "label": "Consulte o exemplo fictício de escopo não confirmado",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-pt-br.html#triage-example",
    "lang": "pt-BR"
  },
  "es": {
    "note": "El impacto y la solución temporal seleccionados son valores ficticios iniciales, no hechos verificados. Si se desconoce el alcance o la solución temporal, confírmelos con el responsable de soporte antes de utilizar una recomendación. Con un plazo de respuesta ficticio confirmado de 0 minutos, 0 transcurridos significa vencimiento ahora y 1 transcurrido significa plazo superado en 1 minuto, incluso para una persona con solución temporal. Cero no sustituye un plazo contractual desconocido. La sugerencia de revisión no demuestra incumplimiento ni autoriza el envío de técnicos.",
    "label": "Consulte el ejemplo ficticio de alcance no confirmado",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-es.html#triage-example",
    "lang": "es"
  },
  "fr": {
    "note": "L’impact et la solution de contournement sélectionnés sont des valeurs fictives initiales, pas des faits vérifiés. Si le périmètre ou la solution de contournement sont inconnus, confirmez-les avec le responsable du support avant d’utiliser une recommandation. Avec un délai de réponse fictif confirmé de 0 minute, 0 minute écoulée signifie échéance atteinte et 1 minute écoulée signifie un dépassement de 1 minute, même pour une personne disposant d’une solution de contournement. Zéro ne représente pas un délai contractuel inconnu. La suggestion d’examen ne prouve pas un manquement et n’autorise pas une intervention.",
    "label": "Consultez l’exemple fictif de périmètre non confirmé",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-fr.html#triage-example",
    "lang": "fr"
  },
  "de": {
    "note": "Die ausgewählten Auswirkungen und die Zwischenlösung sind fiktive Standardwerte, keine geprüften Tatsachen. Sind Umfang oder Zwischenlösung unbekannt, bestätigen Sie diese mit der Supportkoordination vor Nutzung einer Empfehlung. Bei einer fiktiv bestätigten Antwortfrist von 0 Minuten bedeutet 0 verstrichene Minuten, dass die Frist jetzt erreicht ist, und 1 verstrichene Minute eine Überschreitung um 1 Minute, auch bei einer Person mit Zwischenlösung. Null ist kein Platzhalter für eine unbekannte vertragliche Frist. Der Prüfvorschlag belegt keine Vertragsverletzung und erteilt keine Einsatzfreigabe.",
    "label": "Das fiktive Beispiel zum unbestätigten Ticketumfang ansehen",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-de.html#triage-example",
    "lang": "de"
  }
};
function scopeContract(page,v) {
 const link='<a id="scope-evidence-link" href="'+v.href+'" lang="'+v.lang+'" hreflang="'+v.lang+'">'+v.label+'</a>';
 assert.ok(page.includes('<p id="triage-assumptions">'+v.note+'</p>'));
 assert.ok(page.includes(link));assert.equal((page.match(/(?:^|\s)id="scope-evidence-link"/g)||[]).length,1);
 for(const name of ['impact','workaround','target'])assert.ok(page.includes('name="'+name+'" aria-describedby="triage-assumptions"'));
 assert.equal((page.match(/<a /g)||[]).length,22);
 assert.equal(new URL(v.href).search,'');
 assert.ok(readFileSync('README.md','utf8').includes(v.href));
}
for (const [lang, [review, left, due, over, urgent, assign]] of Object.entries(expected)) {
  const html = readFileSync((lang === 'en' ? '' : lang + '/') + 'index.html', 'utf8');
  const textContent = html.match(/id="words">([^<]+)<\/script>/)[1];
  const listeners = {}, output = [], values = {};
  const form = {elements: {namedItem: name => values[name]}, reportValidity: () => true,
    addEventListener: (k, cb) => { listeners[k] = cb; }};
  const result = {append: node => output.push(node), replaceChildren: () => { output.length = 0; }, focus() {}};
  const document = {documentElement:{lang}, querySelector: q => q === 'form' ? form : result,
    getElementById: () => ({textContent}), createElement: () => ({append(...nodes){ this.nodes = nodes; }})};
  vm.runInNewContext(readFileSync('tool.js','utf8'), {document, location:{search:''}, URLSearchParams});
  for (const [impact, blocked, elapsed, action, clock, target=30] of [
    [1, 1, 25, review, left + ' · 5 min'], [2, 1, 25, urgent, left + ' · 5 min'],
    [0, 0, 25, assign, left + ' · 5 min'], [0, 0, 30, urgent, due], [1, 0, 34, urgent, over + ' · 4 min'],
    [0, 0, 0, urgent, due, 0], [0, 0, 1, urgent, over + ' · 1 min', 0], [0, 0, 0, assign, left + ' · 1 min', 1]
  ]) {
    values.impact = {selectedIndex:impact, selectedOptions:[{textContent:'group'}]};
    values.workaround = {selectedIndex:blocked, selectedOptions:[{textContent:'no'}]};
    values.target = {valueAsNumber:target};
    values.elapsed = {valueAsNumber:elapsed};
    listeners.submit({preventDefault(){}});
    assert.equal(output[0].nodes[0].textContent, action);
    assert.equal(output[0].nodes[1].textContent.split('\n')[0], clock);
    assert.ok(output[1].nodes[1].textContent.length > 80);
    listeners.input();
    assert.equal(output.length, 0);
  }
  console.log(lang, '8 cases passed');
}

for (const path of ['', 'pt/', 'es/', 'fr/', 'de/']) {
  test('Direct links to companion support tools ' + (path || 'en'), () => {
    const page = readFileSync(path + 'index.html', 'utf8');
    const v=scopeContracts[path.replace('/','')||'en'];
    scopeContract(page,v);
    assert.throws(()=>scopeContract(page.replace(v.href,'https://ziontechgroup.com/ticket-triage-ai/'),v));
    assert.throws(()=>scopeContract(page.replace('id="scope-evidence-link"','data-id="scope-evidence-link"'),v));
    assert.throws(()=>scopeContract(page.replace(v.note,'Use zero for unknown target.'),v));
    for (const app of ['synthetic-data-lab', 'ai-compliance-auditor', 'agent-sla-monitor', 'incident-comms-writer']) {
      assert.ok(page.includes('href="https://ziontechgroup.com/' + app + '/' + path + '"'));
    }
  });
}
