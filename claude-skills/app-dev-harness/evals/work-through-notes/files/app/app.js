const VERBS = {
  hablar: { yo: 'hablo', tu: 'hablas', el: 'habla', nosotros: 'hablamos', ellos: 'hablan' },
  comer: { yo: 'como', tu: 'comes', el: 'come', nosotros: 'comemos', ellos: 'comen' },
  vivir: { yo: 'vivo', tu: 'vives', el: 'vive', nosotros: 'vivimos', ellos: 'viven' },
  ir: { yo: 'iro', tu: 'vas', el: 'va', nosotros: 'vamos', ellos: 'van' },
};
const PRONOUNS = ['yo', 'tu', 'el', 'nosotros', 'ellos'];
let score = 0, current;
const $ = (id) => document.getElementById(id);
function pick() {
  const verbs = Object.keys(VERBS);
  current = { verb: verbs[Math.floor(Math.random() * verbs.length)], pronoun: PRONOUNS[Math.floor(Math.random() * PRONOUNS.length)] };
  $('verb').textContent = current.verb; $('pronoun').textContent = current.pronoun; $('answer').value = ''; $('feedback').textContent = '';
}
$('check').addEventListener('click', () => {
  const right = VERBS[current.verb][current.pronoun];
  const ok = $('answer').value.trim().toLowerCase() === right;
  if (ok) score++;
  $('score').textContent = score;
  $('feedback').textContent = ok ? 'Correct' : `It's ${right}`;
});
$('next').addEventListener('touchend', pick);
$('next').addEventListener('click', pick);
pick();
