/**
 * The teacher dashboard (GET /teacher), served by the gateway itself so a
 * teacher needs only a browser. It shows what the class API already returns
 * — aliases chosen by parents and a few counts — and nothing else: no names,
 * no answers, no audio, no rankings. The class id and teacher token are kept
 * in the teacher's own browser (localStorage) and sent as a bearer token.
 *
 * Self-contained: no external scripts, fonts or images. The CSP sent with it
 * allows only same-origin requests.
 */

export const TEACHER_PAGE_CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

export const TEACHER_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>LEON · Class</title>
<style>
:root { --ink:#1F2A56; --soft:#56608A; --line:#D7E3F0; --sun:#FFC94D; --meadow:#2E8B57; --paper:#FFFDF7; }
* { box-sizing: border-box; }
body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", Arial, sans-serif; color:var(--ink); background:#EEF6FF; }
main { max-width: 960px; margin: 0 auto; padding: 24px 16px 48px; }
h1 { font-size: 28px; margin: 0 0 4px; }
h2 { font-size: 18px; margin: 24px 0 8px; }
p, li { line-height: 1.5; }
.card { background: var(--paper); border-radius: 16px; padding: 16px; box-shadow: 0 6px 16px rgba(31,42,86,.1); margin-top: 16px; }
label { display:block; font-weight:600; margin: 8px 0 4px; }
input, select { font: inherit; padding: 10px 12px; border: 2px solid var(--line); border-radius: 10px; width: 100%; max-width: 420px; }
button { font: inherit; font-weight: 600; min-height: 44px; padding: 8px 16px; border-radius: 12px; border: 0; background: var(--ink); color: #fff; cursor: pointer; margin: 8px 8px 0 0; }
button.quiet { background: #E3EAF4; color: var(--ink); }
button.danger { background: #FCE7E7; color: #8A1C1C; min-height: 36px; padding: 4px 10px; }
button:focus-visible, input:focus-visible, select:focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; }
table { width:100%; border-collapse: collapse; margin-top: 8px; }
th, td { text-align:left; padding: 10px 8px; border-bottom: 1px solid var(--line); }
th { font-size: 14px; color: var(--soft); }
.code { font-size: 32px; letter-spacing: 6px; font-weight: 700; }
.muted { color: var(--soft); font-size: 14px; }
.stats { display:flex; gap: 16px; flex-wrap: wrap; }
.stat { background:#fff; border-radius: 12px; padding: 12px 16px; min-width: 140px; }
.stat b { display:block; font-size: 24px; }
.hidden { display:none; }
[role=alert] { color:#8A1C1C; font-weight:600; }
@media print {
  body { background:#fff; }
  .noprint, button { display:none !important; }
  .card { box-shadow:none; padding: 0; }
}
</style>
</head>
<body>
<main>
  <h1 id="t-title">My LEON class</h1>
  <p class="muted" id="t-intro">Families join with your class code. Each family chooses a nickname and shares only a few counts. LEON never shows names, answers, recordings or rankings.</p>
  <div class="noprint">
    <label for="lang" id="t-lang">Language</label>
    <select id="lang"><option value="en">English</option><option value="fr">Français</option><option value="es">Español</option><option value="pt">Português</option></select>
  </div>

  <section class="card noprint" id="setup">
    <h2 id="t-open">Open my class</h2>
    <label for="cid" id="t-cid">Class id</label><input id="cid" autocomplete="off">
    <label for="tok" id="t-tok">Teacher key</label><input id="tok" type="password" autocomplete="off">
    <div><button id="open" type="button">Open</button><button id="create" class="quiet" type="button">Create a new class</button></div>
    <p class="muted" id="t-keep">Keep the teacher key private: anyone with it can see this class.</p>
    <p role="alert" id="err"></p>
  </section>

  <section class="card hidden" id="created">
    <h2 id="t-created">Your new class</h2>
    <p id="t-give">Give this code to families (Parent space → School):</p>
    <p class="code" id="newcode"></p>
    <p class="muted"><span id="t-save">Save these to open the class again:</span><br><span id="t-cid2">Class id</span>: <code id="newid"></code><br><span id="t-tok2">Teacher key</span>: <code id="newtok"></code></p>
  </section>

  <section class="card hidden" id="view" aria-live="polite">
    <h2><span id="t-class">Class</span> <span id="code"></span></h2>
    <p class="muted" id="when"></p>
    <div class="stats" id="stats"></div>
    <table>
      <caption class="muted" id="t-cap" style="text-align:left">Children who joined, by nickname</caption>
      <thead><tr><th scope="col" id="h-alias">Nickname</th><th scope="col" id="h-lang">Language</th><th scope="col" id="h-focus">Working on</th><th scope="col" id="h-lessons">Lessons</th><th scope="col" id="h-mastered">Skills mastered</th><th scope="col" id="h-shared">Last shared</th><th scope="col" class="noprint"><span class="hidden">-</span></th></tr></thead>
      <tbody id="rows"></tbody>
    </table>
    <p class="muted" id="t-note">Counts come from each child's device, shared with the parent's consent. They are not a test score: use them to plan small-group practice and to talk with families.</p>
    <div class="noprint"><button id="refresh" type="button">Refresh</button><button id="print" class="quiet" type="button">Print / save as PDF</button><button id="forget" class="quiet" type="button">Forget this class on this computer</button></div>
  </section>
  <section class="card hidden noprint" id="assign">
    <h2 id="a-title">Suggest to the class</h2>
    <p class="muted" id="a-intro">Pick LEON books or skills. Families see them in the app as “From your class”. Only catalogue items: no messages, no deadlines, no marks.</p>
    <label for="a-locale" id="a-langL">Language of the books</label>
    <select id="a-locale"><option value="fr-FR">Français</option><option value="en-US">English</option><option value="es-ES">Español</option><option value="pt-BR">Português</option></select>
    <label for="a-kind" id="a-kindL">Type</label>
    <select id="a-kind"><option value="book" id="a-book">Books</option><option value="skill" id="a-skill">Skills (lessons)</option></select>
    <label for="a-level" id="a-levelL">Reading level (phonics unit) up to</label>
    <input id="a-level" type="number" min="0" max="80" value="10">
    <ul id="a-list" style="max-height:260px;overflow:auto;padding-left:18px"></ul>
    <h2 id="a-current">Suggested now</h2>
    <ul id="a-chosen"></ul>
  </section>
</main>
<script>
(function () {
  var T = {
    en: { title:'My LEON class', intro:'Families join with your class code. Each family chooses a nickname and shares only a few counts. LEON never shows names, answers, recordings or rankings.', lang:'Language', open:'Open my class', cid:'Class id', tok:'Teacher key', openB:'Open', create:'Create a new class', keep:'Keep the teacher key private: anyone with it can see this class.', created:'Your new class', give:'Give this code to families (Parent space → School):', save:'Save these to open the class again:', cls:'Class', cap:'Children who joined, by nickname', alias:'Nickname', language:'Language', focus:'Working on', lessons:'Lessons', mastered:'Skills mastered', shared:'Last shared', note:"Counts come from each child's device, shared with the parent's consent. They are not a test score: use them to plan small-group practice and to talk with families.", refresh:'Refresh', print:'Print / save as PDF', forget:'Forget this class on this computer', reading:'Reading', math:'Numbers', never:'not yet', remove:'Remove', confirm:'Remove this child from the class? Their counts will be deleted.', children:'children joined', avgL:'lessons on average', avgM:'skills mastered on average', sharing:'are sharing', report:'Report printed', bad:'That class id and key do not match.', fail:'The LEON server did not answer. Try again.', empty:'No family has joined yet.' },
    fr: { title:'Ma classe LEON', intro:'Les familles rejoignent la classe avec votre code. Chaque famille choisit un surnom et ne partage que quelques chiffres. LEON ne montre jamais de noms, de réponses, d’enregistrements ni de classement.', lang:'Langue', open:'Ouvrir ma classe', cid:'Identifiant de classe', tok:'Clé enseignant', openB:'Ouvrir', create:'Créer une nouvelle classe', keep:'Gardez la clé enseignant pour vous : elle donne accès à la classe.', created:'Votre nouvelle classe', give:'Donnez ce code aux familles (Espace parent → École) :', save:'Notez ceci pour rouvrir la classe :', cls:'Classe', cap:'Enfants inscrits, par surnom', alias:'Surnom', language:'Langue', focus:'Travaille', lessons:'Leçons', mastered:'Compétences acquises', shared:'Dernier partage', note:'Les chiffres viennent de l’appareil de chaque enfant, partagés avec l’accord des parents. Ce n’est pas une note : servez-vous-en pour organiser de petits groupes et échanger avec les familles.', refresh:'Actualiser', print:'Imprimer / PDF', forget:'Oublier cette classe sur cet ordinateur', reading:'Lecture', math:'Nombres', never:'pas encore', remove:'Retirer', confirm:'Retirer cet enfant de la classe ? Ses chiffres seront supprimés.', children:'enfants inscrits', avgL:'leçons en moyenne', avgM:'compétences acquises en moyenne', sharing:'partagent', report:'Rapport imprimé le', bad:'Cet identifiant et cette clé ne correspondent pas.', fail:'Le serveur LEON n’a pas répondu. Réessayez.', empty:'Aucune famille n’a encore rejoint la classe.' },
    es: { title:'Mi clase LEON', intro:'Las familias se unen con el código de la clase. Cada familia elige un apodo y comparte solo unos pocos números. LEON nunca muestra nombres, respuestas, grabaciones ni clasificaciones.', lang:'Idioma', open:'Abrir mi clase', cid:'Id de la clase', tok:'Clave docente', openB:'Abrir', create:'Crear una clase nueva', keep:'Guarde la clave docente: quien la tenga puede ver la clase.', created:'Su nueva clase', give:'Dé este código a las familias (Espacio de padres → Escuela):', save:'Guarde esto para volver a abrir la clase:', cls:'Clase', cap:'Niños inscritos, por apodo', alias:'Apodo', language:'Idioma', focus:'Trabaja en', lessons:'Lecciones', mastered:'Habilidades dominadas', shared:'Último envío', note:'Los números vienen del dispositivo de cada niño, compartidos con el consentimiento de los padres. No son una nota: úselos para organizar grupos pequeños y hablar con las familias.', refresh:'Actualizar', print:'Imprimir / PDF', forget:'Olvidar esta clase en este ordenador', reading:'Lectura', math:'Números', never:'todavía no', remove:'Quitar', confirm:'¿Quitar a este niño de la clase? Sus números se borrarán.', children:'niños inscritos', avgL:'lecciones de media', avgM:'habilidades dominadas de media', sharing:'comparten', report:'Informe impreso el', bad:'El id y la clave no coinciden.', fail:'El servidor LEON no respondió. Inténtelo de nuevo.', empty:'Todavía no se ha unido ninguna familia.' },
    pt: { title:'Minha turma LEON', intro:'As famílias entram com o código da turma. Cada família escolhe um apelido e compartilha só alguns números. O LEON nunca mostra nomes, respostas, gravações nem classificações.', lang:'Idioma', open:'Abrir minha turma', cid:'Id da turma', tok:'Chave do professor', openB:'Abrir', create:'Criar uma turma nova', keep:'Guarde a chave do professor: quem a tiver pode ver a turma.', created:'Sua nova turma', give:'Dê este código às famílias (Espaço dos pais → Escola):', save:'Guarde isto para abrir a turma de novo:', cls:'Turma', cap:'Crianças inscritas, por apelido', alias:'Apelido', language:'Idioma', focus:'Trabalhando', lessons:'Lições', mastered:'Habilidades dominadas', shared:'Último envio', note:'Os números vêm do aparelho de cada criança, compartilhados com o consentimento dos pais. Não são nota: use-os para planejar pequenos grupos e conversar com as famílias.', refresh:'Atualizar', print:'Imprimir / PDF', forget:'Esquecer esta turma neste computador', reading:'Leitura', math:'Números', never:'ainda não', remove:'Remover', confirm:'Remover esta criança da turma? Os números dela serão apagados.', children:'crianças inscritas', avgL:'lições em média', avgM:'habilidades dominadas em média', sharing:'compartilham', report:'Relatório impresso em', bad:'O id e a chave não correspondem.', fail:'O servidor LEON não respondeu. Tente de novo.', empty:'Nenhuma família entrou ainda.' }
  };
  var $ = function (id) { return document.getElementById(id); };
  var L = localStorage.getItem('leon.teacher.lang') || ((navigator.language || 'en').slice(0, 2));
  if (!T[L]) L = 'en';
  var t = function (k) { return T[L][k]; };
  var LANGS = { 'en-US':'English', 'fr-FR':'Français', 'es-ES':'Español', 'pt-BR':'Português' };
  var last = null;
  function text(id, k) { var e = $(id); if (e) e.textContent = t(k); }
  function paint() {
    document.documentElement.lang = L; $('lang').value = L;
    text('t-title','title'); text('t-intro','intro'); text('t-lang','lang'); text('t-open','open'); text('t-cid','cid'); text('t-tok','tok'); text('open','openB'); text('create','create'); text('t-keep','keep'); text('t-created','created'); text('t-give','give'); text('t-save','save'); text('t-cid2','cid'); text('t-tok2','tok'); text('t-class','cls'); text('t-cap','cap'); text('h-alias','alias'); text('h-lang','language'); text('h-focus','focus'); text('h-lessons','lessons'); text('h-mastered','mastered'); text('h-shared','shared'); text('t-note','note'); text('refresh','refresh'); text('print','print'); text('forget','forget');
    document.title = 'LEON · ' + t('cls');
    if (last) render(last);
  }
  function cell(tr, v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); return td; }
  function day(iso) { return iso ? new Date(iso).toLocaleDateString(L) : t('never'); }
  function render(v) {
    last = v;
    $('view').classList.remove('hidden');
    $('code').textContent = v.classCode;
    $('when').textContent = t('report') + ' ' + new Date().toLocaleString(L);
    var rows = $('rows'); rows.textContent = '';
    var ms = v.members.slice().sort(function (a, b) { return a.alias.localeCompare(b.alias, L); });
    if (!ms.length) { var tr0 = document.createElement('tr'); var td0 = cell(tr0, t('empty')); td0.colSpan = 7; rows.appendChild(tr0); }
    ms.forEach(function (m) {
      var s = m.summary, tr = document.createElement('tr');
      var th = document.createElement('th'); th.scope = 'row'; th.textContent = m.alias; tr.appendChild(th);
      cell(tr, s ? LANGS[s.language] || s.language : '—');
      cell(tr, s ? t(s.focus === 'math' ? 'math' : 'reading') : '—');
      cell(tr, s ? String(s.lessons) : '—');
      cell(tr, s ? String(s.mastered) : '—');
      cell(tr, day(m.sharedAt));
      var td = cell(tr, ''); td.className = 'noprint';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'danger'; b.textContent = t('remove'); b.setAttribute('aria-label', t('remove') + ' ' + m.alias);
      b.onclick = function () { if (confirm(t('confirm'))) call('DELETE', '/v1/school/class/' + encodeURIComponent(cfg().id) + '/member/' + encodeURIComponent(m.memberId)).then(load); };
      td.appendChild(b);
      rows.appendChild(tr);
    });
    var shared = ms.filter(function (m) { return m.summary; });
    var avg = function (k) { return shared.length ? Math.round(shared.reduce(function (a, m) { return a + m.summary[k]; }, 0) / shared.length) : 0; };
    var st = $('stats'); st.textContent = '';
    [[ms.length, t('children')], [shared.length + ' / ' + ms.length, t('sharing')], [avg('lessons'), t('avgL')], [avg('mastered'), t('avgM')]].forEach(function (p) {
      var d = document.createElement('div'); d.className = 'stat'; var b = document.createElement('b'); b.textContent = String(p[0]); d.appendChild(b); d.appendChild(document.createTextNode(p[1])); st.appendChild(d);
    });
  }
  function cfg() { return { id: localStorage.getItem('leon.teacher.id') || '', tok: localStorage.getItem('leon.teacher.tok') || '' }; }
  function call(method, path) {
    return fetch(path, { method: method, headers: { authorization: 'Bearer ' + cfg().tok } });
  }
  function load() {
    $('err').textContent = '';
    var c = cfg(); if (!c.id || !c.tok) return;
    call('GET', '/v1/school/class/' + encodeURIComponent(c.id)).then(function (r) {
      if (r.status === 403) { $('err').textContent = t('bad'); return; }
      if (!r.ok) { $('err').textContent = t('fail'); return; }
      return r.json().then(render);
    }).catch(function () { $('err').textContent = t('fail'); });
  }
  $('lang').onchange = function () { L = $('lang').value; localStorage.setItem('leon.teacher.lang', L); paint(); };
  $('open').onclick = function () { localStorage.setItem('leon.teacher.id', $('cid').value.trim()); localStorage.setItem('leon.teacher.tok', $('tok').value.trim()); load(); };
  $('create').onclick = function () {
    fetch('/v1/school/class', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (c) {
      localStorage.setItem('leon.teacher.id', c.classId); localStorage.setItem('leon.teacher.tok', c.teacherToken);
      $('created').classList.remove('hidden'); $('newcode').textContent = c.classCode; $('newid').textContent = c.classId; $('newtok').textContent = c.teacherToken;
      $('cid').value = c.classId; load();
    }).catch(function () { $('err').textContent = t('fail'); });
  };
  $('refresh').onclick = load;
  $('print').onclick = function () { window.print(); };
  $('forget').onclick = function () { localStorage.removeItem('leon.teacher.id'); localStorage.removeItem('leon.teacher.tok'); last = null; $('view').classList.add('hidden'); $('created').classList.add('hidden'); $('cid').value = ''; $('tok').value = ''; };

  // ── Suggestions (D-070) ──
  var A = {
    en: { title:'Suggest to the class', intro:'Pick LEON books or skills. Families see them in the app as “From your class”. Only catalogue items: no messages, no deadlines, no marks.', langL:'Language of the books', kindL:'Type', book:'Books', skill:'Skills (lessons)', levelL:'Level up to', current:'Suggested now', add:'Suggest', rm:'Remove', none:'Nothing suggested yet.', lvl:'level', full:'At most 12 suggestions.' },
    fr: { title:'Proposer à la classe', intro:'Choisissez des livres ou des compétences LEON. Les familles les voient dans l’app sous « De la part de ta classe ». Uniquement le catalogue : ni message, ni échéance, ni note.', langL:'Langue des livres', kindL:'Type', book:'Livres', skill:'Compétences (leçons)', levelL:'Niveau jusqu’à', current:'Proposé en ce moment', add:'Proposer', rm:'Retirer', none:'Rien de proposé pour l’instant.', lvl:'niveau', full:'12 propositions au plus.' },
    es: { title:'Proponer a la clase', intro:'Elija libros o habilidades de LEON. Las familias los ven en la app como «De tu clase». Solo el catálogo: sin mensajes, plazos ni notas.', langL:'Idioma de los libros', kindL:'Tipo', book:'Libros', skill:'Habilidades (lecciones)', levelL:'Nivel hasta', current:'Propuesto ahora', add:'Proponer', rm:'Quitar', none:'Nada propuesto todavía.', lvl:'nivel', full:'12 propuestas como máximo.' },
    pt: { title:'Sugerir à turma', intro:'Escolha livros ou habilidades do LEON. As famílias os veem no app como “Da sua turma”. Só o catálogo: sem mensagens, prazos ou notas.', langL:'Idioma dos livros', kindL:'Tipo', book:'Livros', skill:'Habilidades (lições)', levelL:'Nível até', current:'Sugerido agora', add:'Sugerir', rm:'Tirar', none:'Nada sugerido ainda.', lvl:'nível', full:'No máximo 12 sugestões.' }
  };
  var a = function (k) { return (A[L] || A.en)[k]; };
  var catalogue = {}, chosen = [];
  function paintA() {
    ['title','intro','langL','kindL','book','skill','levelL','current'].forEach(function (k) { var e = $('a-' + k); if (e) e.textContent = a(k); });
  }
  function titleOf(x) {
    var list = catalogue[x.locale] || [];
    for (var i = 0; i < list.length; i++) if (list[i].kind === x.kind && list[i].ref === x.ref) return list[i].title;
    return x.ref;
  }
  function save() {
    return fetch('/v1/school/class/' + encodeURIComponent(cfg().id) + '/assignments', { method: 'PUT', headers: { authorization: 'Bearer ' + cfg().tok, 'content-type': 'application/json' }, body: JSON.stringify({ assignments: chosen.map(function (x) { return { kind: x.kind, ref: x.ref, locale: x.locale }; }) }) })
      .then(function (r) { if (!r.ok) $('err').textContent = t('fail'); });
  }
  function drawChosen() {
    var ul = $('a-chosen'); ul.textContent = '';
    if (!chosen.length) { var li0 = document.createElement('li'); li0.className = 'muted'; li0.textContent = a('none'); ul.appendChild(li0); }
    chosen.forEach(function (x, i) {
      var li = document.createElement('li'); li.textContent = titleOf(x) + ' ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'danger'; b.textContent = a('rm');
      b.onclick = function () { chosen.splice(i, 1); save().then(drawChosen); };
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function drawList() {
    var loc = $('a-locale').value, kind = $('a-kind').value, max = Number($('a-level').value) || 0;
    var ul = $('a-list'); ul.textContent = '';
    (catalogue[loc] || []).filter(function (e) { return e.kind === kind && e.level <= max; }).slice(0, 200).forEach(function (e) {
      var li = document.createElement('li'); li.textContent = e.title + ' · ' + a('lvl') + ' ' + e.level + ' ';
      var b = document.createElement('button'); b.type = 'button'; b.className = 'quiet'; b.textContent = a('add');
      b.onclick = function () {
        if (chosen.length >= 12) { $('err').textContent = a('full'); return; }
        if (chosen.some(function (x) { return x.kind === e.kind && x.ref === e.ref; })) return;
        chosen.push({ kind: e.kind, ref: e.ref, locale: loc }); save().then(drawChosen);
      };
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function loadCatalogue() {
    var loc = $('a-locale').value;
    if (catalogue[loc]) { drawList(); return; }
    fetch('/v1/school/catalogue/' + loc).then(function (r) { return r.json(); }).then(function (b) { catalogue[loc] = b.entries || []; drawList(); drawChosen(); });
  }
  $('a-locale').onchange = loadCatalogue; $('a-kind').onchange = drawList; $('a-level').oninput = drawList;
  var baseRender = render;
  render = function (v) {
    baseRender(v);
    $('assign').classList.remove('hidden'); paintA();
    chosen = (v.assignments || []).slice();
    chosen.forEach(function (x) { if (!catalogue[x.locale]) fetch('/v1/school/catalogue/' + x.locale).then(function (r) { return r.json(); }).then(function (b) { catalogue[x.locale] = b.entries || []; drawChosen(); }); });
    loadCatalogue(); drawChosen();
  };
  $('cid').value = cfg().id;
  paint(); load();
})();
</script>
</body>
</html>
`;
