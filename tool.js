'use strict';
const language = new URLSearchParams(location.search).get('lang');
if (['pt', 'es', 'fr', 'de'].includes(language) && document.documentElement.lang === 'en') {
  location.replace('./' + language + '/');
}
const form = document.querySelector('form');
const result = document.querySelector('.result');
const field = name => form.elements.namedItem(name);
const number = name => field(name).valueAsNumber;
const selected = name => field(name).selectedOptions[0].textContent;
const minutes = new Intl.NumberFormat(document.documentElement.lang);
const labels = JSON.parse(document.getElementById('words').textContent);
const [remaining, due, exceeded, immediate, review, assign, note, example] = labels.slice(11);
function show(title, detail) {
  const box = document.createElement('section');
  const heading = document.createElement('h3');
  const body = document.createElement('p');
  heading.textContent = title;
  body.textContent = detail;
  box.append(heading, body);
  result.append(box);
}
form.addEventListener('input', () => result.replaceChildren());
form.addEventListener('submit', event => {
  event.preventDefault();
  result.replaceChildren();
  if (!form.reportValidity()) return;
  const left = number('target') - number('elapsed');
  const site = field('impact').selectedIndex === 2;
  const blocked = field('workaround').selectedIndex === 1;
  const needsReview = site || blocked || field('impact').selectedIndex === 1;
  const level = left <= 0 || (site && blocked) ? immediate : (needsReview ? review : assign);
  const clock = left === 0 ? due : (left > 0 ? remaining : exceeded) + ' · ' + minutes.format(Math.abs(left)) + ' min';
  show(level, clock + '\n' + labels[1] + ' · ' + selected('impact') + '\n' + labels[5] + ' ' + selected('workaround'));
  show(example, note);
  result.focus();
});
