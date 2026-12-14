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
const words = JSON.parse(document.getElementById('words').textContent);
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
  const level = left <= 0 || (site && blocked) ? 13 : site || blocked || field('impact').selectedIndex === 1 ? 14 : 15;
  const clock = left === 0 ? words[11] : (left > 0 ? words[10] : words[12]) + ' · ' + minutes.format(Math.abs(left)) + ' min';
  show(words[level], clock + '\n' + words[1] + ' · ' + selected('impact') + '\n' + words[5] + ' ' + selected('workaround'));
  show(words[17], words[16]);
  result.focus();
});
