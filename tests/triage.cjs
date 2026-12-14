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
  for (const [impact, blocked, elapsed, action, clock] of [
    [1, 1, 25, review, left + ' · 5 min'], [2, 1, 25, urgent, left + ' · 5 min'],
    [0, 0, 25, assign, left + ' · 5 min'], [0, 0, 30, urgent, due], [1, 0, 34, urgent, over + ' · 4 min']
  ]) {
    values.impact = {selectedIndex:impact, selectedOptions:[{textContent:'group'}]};
    values.workaround = {selectedIndex:blocked, selectedOptions:[{textContent:'no'}]};
    values.target = {valueAsNumber:30};
    values.elapsed = {valueAsNumber:elapsed};
    listeners.submit({preventDefault(){}});
    assert.equal(output[0].nodes[0].textContent, action);
    assert.equal(output[0].nodes[1].textContent.split('\n')[0], clock);
    assert.ok(output[1].nodes[1].textContent.length > 80);
    listeners.input();
    assert.equal(output.length, 0);
  }
  console.log(lang, '5 cases passed');
}

for (const path of ['', 'pt/', 'es/', 'fr/', 'de/']) {
  test('Direct links to companion support tools ' + (path || 'en'), () => {
    const page = readFileSync(path + 'index.html', 'utf8');
    for (const app of ['synthetic-data-lab', 'ai-compliance-auditor', 'agent-sla-monitor', 'incident-comms-writer']) {
      assert.ok(page.includes('href="https://ziontechgroup.com/' + app + '/' + path + '"'));
    }
  });
}
