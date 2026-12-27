/* App Adega · v1.0 · aplicativo de uma página, sem dependências externas.
   Fala direto com o Supabase (Auth, REST, RPC e Storage). */
(function () {
'use strict';

var VERSION = '1.14.1';
var FOTO_DIAS = 7;   // validade do link de cada foto; o mesmo link entre aberturas deixa o navegador reaproveitar a imagem
var CFG = window.APP_CONFIG || {};
var YEAR = new Date().getFullYear();
var STYLE_ORDER = ['tinto', 'branco', 'rosé', 'espumante', 'doce/fortificado'];
var STYLE_NAME = { 'tinto': 'Tintos', 'branco': 'Brancos', 'rosé': 'Rosés', 'espumante': 'Espumantes', 'doce/fortificado': 'Doces e fortificados' };
var STYLE_ONE = { 'tinto': 'Tinto', 'branco': 'Branco', 'rosé': 'Rosé', 'espumante': 'Espumante', 'doce/fortificado': 'Doce ou fortificado' };
var STYLE_COLOR = { 'tinto': '#9B2E45', 'branco': '#C5B062', 'rosé': '#C97B8B', 'espumante': '#CBB774', 'doce/fortificado': '#C68F39' };
var PAPEL_NOME = { admin: 'Administrador', dono: 'Dono', familia: 'Família', operador: 'Operador', consulta: 'Consulta' };
var NOTA_IMPORT = 'Importado da planilha AppSheet';
var NOTA_LEGADO = 'Consumo registrado na planilha antiga (sem data)';

/* ------------------------------------------------------------------ utilitários */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function norm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function normQ(s) { return norm(s).replace(/[-–—]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function nfmt(n) { return Number(n).toLocaleString('pt-BR'); }
function plural(n, a, b) { return nfmt(n) + ' ' + (n === 1 ? a : b); }
function cmp(a, b) { return String(a).localeCompare(String(b), 'pt', { sensitivity: 'base' }); }
function pad(n) { return String(n); }
function todayISO() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function dt(s) { return new Date(s); }
function fmtDate(s) { return dt(s).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, ''); }
function fmtTime(s) { return dt(s).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
function dayLabel(s) {
  var d = dt(s), t = new Date(); var a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(t.getFullYear(), t.getMonth(), t.getDate());
  var diff = Math.round((b - a) / 86400000);
  if (diff === 0) return 'Hoje'; if (diff === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: d.getFullYear() === t.getFullYear() ? undefined : 'numeric' });
}
function money(v, m) { if (v == null || v === '') return ''; return (m === 'BRL' ? 'R$ ' : 'US$ ') + Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); }
function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return undefined; } }
function strip(html) { return html.replace(/>\s*\n\s*</g, '><').trim(); }

function svg(d, extra) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>'; }
var I = {
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  chev: svg('<path d="M9 6l6 6-6 6"/>'),
  clock: svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'),
  home: svg('<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4.500v-6h-5v6H5a1 1 0 0 1-1-1z"/>'),
  glass: svg('<path d="M7.5 3h9l-.7 6a3.8 3.8 0 0 1-7.6 0z"/><path d="M12 13v7M8.5 21h7"/>'),
  bar: svg('<path d="M6 4h12l-1.6 15.2a1 1 0 0 1-1 .8H8.6a1 1 0 0 1-1-.8z"/><path d="M6.7 10h10.6"/>'),
  chart: svg('<path d="M5 20V10M10 20V4M15 20v-7M20 20v-4"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  img: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>'),
  eye: svg('<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeoff: svg('<path d="M3 3l18 18M10.6 6.1A10.6 10.6 0 0 1 12 6c6.5 0 10 6 10 6a17.4 17.4 0 0 1-3.2 3.9M6.3 7.3C3.7 9 2 12 2 12s3.5 6 10 6c1.6 0 3-.4 4.2-.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  out: svg('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>'),
  key: svg('<circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l2.5 2.5"/>'),
  refresh: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6"/>'),
  move: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  edit: svg('<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/>'),
  wifi: svg('<path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.6a10 10 0 0 1 4.3-2.4M15.4 10.4A10 10 0 0 1 19 12.6M2 9a14 14 0 0 1 3.3-2.3M12 20h.01"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  ext: svg('<path d="M9 6h9v9M18 6L7 17"/>'),
  undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
  rail: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>'),
  consumed: svg('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>'),
  hist: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>'),
  news: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
  spark: svg('<path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z"/>'),
  table: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 10v10"/>'),
  inbox: svg('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>'),
  trash: svg('<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M3 12h2.5M18.5 12H21M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 1.8-2.5 2-2.5 3.5M12 17h.01"/>')
};

/* ------------------------------------------------------------------ API (Supabase) */
function ApiError(kind, message, status, code) { this.kind = kind; this.message = message; this.status = status; this.code = code; }
ApiError.prototype = Object.create(Error.prototype);

var MSG = {
  rede: 'Sem conexão. Confira a internet e tente de novo.',
  credenciais: 'E-mail ou senha incorretos.',
  limite: 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.',
  senha_fraca: 'A senha precisa ter pelo menos 8 caracteres.',
  sessao: 'Sua sessão terminou. Entre de novo.',
  permissao: 'Seu acesso não permite essa ação.',
  garrafa_indisponivel: 'Essa garrafa já saiu do estoque. A lista foi atualizada.',
  garrafa_inexistente: 'Essa garrafa não foi encontrada. A lista foi atualizada.',
  nao_pode_desfazer: 'Não dá mais para desfazer: essa garrafa já teve outro registro depois.',
  nicho_invalido: 'Número de nicho inválido.',
  mesmo_local: 'A garrafa já está nesse lugar.',
  destino_obrigatorio: 'Escolha para onde a garrafa vai.',
  quantidade_invalida: 'Quantidade inválida.',
  nome_obrigatorio: 'Informe o nome.',
  sem_permissao: 'Seu acesso não permite editar este item.',
  produto_inexistente: 'Este item não foi encontrado.',
  campo_nao_permitido: 'Campo não permitido.',
  desfazer_entrada_tarde: 'Não dá mais para desfazer por aqui. Peça a quem administra a adega para excluir.',
  desfazer_entrada_mudou: 'Não dá mais para desfazer: esse rótulo já teve outro registro depois.',
  motivo_obrigatorio: 'Escreva o motivo da exclusão (até 280 letras).',
  restaurar_nicho_ocupado: 'Não dá para restaurar agora: o nicho onde a garrafa estava já recebeu outra. Mova a outra garrafa e tente de novo.',
  nicho_ocupado: 'Não dá para desfazer: o nicho já recebeu outra garrafa. A garrafa continua como consumida.',
  sugestao_invalida: 'Escreva a sugestão (de 3 a 2.000 letras).',
  sugestao_limite: 'Muitas sugestões seguidas. Tente de novo mais tarde.',
  sugestao_inexistente: 'Essa sugestão não existe mais. Atualize os dados.',
  sugestao_ja_revisada: 'Essa sugestão já foi revisada. Atualize os dados.',
  pontuacao_invalida: 'Pontuação no formato "96 RP", separadas por ponto e vírgula.',
  noticia_invalida: 'Informe título, fonte e um link que comece com http.',
  noticia_inexistente: 'Essa notícia não existe mais. Atualize os dados.',
  leitura_invalida: 'Não consegui usar essa foto para ler o rótulo.',
  leitura_ocupada: 'O leitor de rótulos está ocupado. Preencha à mão ou tente de novo em instantes.',
  leitura_falhou: 'Não consegui ler o rótulo agora. Preencha à mão.',
  leitura_sem_chave: 'O leitor de rótulos ainda não está configurado.',
  leitura_limite: 'O limite diário de uso da IA foi atingido. Preencha à mão; amanhã volta a funcionar.',
  sugestoes_invalidas: 'Arquivo inválido. Use o arquivo de sugestões (.json).',
  same_password: 'A nova senha precisa ser diferente da atual.',
  reauthentication_needed: 'Por segurança, saia e entre de novo antes de trocar a senha.',
  email_not_confirmed: 'Este e-mail ainda não foi confirmado. Fale com quem administra a sua adega.'
};

var API = (function () {
  var KEY = 'adega.sessao';
  var sess = store(KEY) || null;
  var refreshing = null;
  var onExpired = null;
  var authGen = 0;
  function persist(s) { sess = s; store(KEY, s || null); }
  function base() { return String(CFG.supabaseUrl || '').replace(/\/+$/, ''); }
  function toError(status, body) {
    var code = body && (body.error_code || (typeof body.code === 'string' ? body.code : null) || body.error || body.code);
    var msg = body && (body.message || body.msg || body.error_description || '');
    var known = msg && MSG[String(msg).trim()];
    if (known) return new ApiError(String(msg).trim(), known, status, code);
    if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) return new ApiError('credenciais', MSG.credenciais, status, code);
    if (code && MSG[code] && /^(same_password|reauthentication_needed|email_not_confirmed)$/.test(code)) return new ApiError(code, MSG[code], status, code);
    if (status === 429 || code === 'over_request_rate_limit') return new ApiError('limite', MSG.limite, status, code);
    if (code === 'weak_password' || status === 422) return new ApiError('senha_fraca', MSG.senha_fraca, status, code);
    if (status === 401 || code === 'PGRST301' || code === 'PGRST303' || code === 'bad_jwt') return new ApiError('sessao', MSG.sessao, status, code);
    if (status === 403 || code === '42501' || /row-level security/i.test(msg)) return new ApiError('permissao', MSG.permissao, status, code);
    return new ApiError('erro', 'Algo deu errado (' + (code || status) + '). Tente de novo.', status, code);
  }
  function raw(path, opts) {
    return fetch(base() + path, opts).then(function (res) {
      return res.text().then(function (txt) {
        var body = null;
        if (txt) { try { body = JSON.parse(txt); } catch (e) { body = { message: txt }; } }
        if (!res.ok) throw toError(res.status, body);
        return body;
      });
    }, function () { throw new ApiError('rede', MSG.rede, 0); });
  }
  function hdr(extra, auth) {
    var h = { apikey: CFG.supabaseKey };
    if (auth !== false && sess) h.Authorization = 'Bearer ' + sess.access_token;
    for (var k in extra) h[k] = extra[k];
    return h;
  }
  function normSession(b) {
    return { access_token: b.access_token, refresh_token: b.refresh_token, user: b.user,
             expires_at: b.expires_at || Math.floor(Date.now() / 1000) + (b.expires_in || 3600) };
  }
  function refresh() {
    if (!sess) return Promise.reject(new ApiError('sessao', MSG.sessao, 401));
    if (!refreshing) {
      var gen = authGen;
      refreshing = raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: hdr({ 'Content-Type': 'application/json' }, false), body: JSON.stringify({ refresh_token: sess.refresh_token }) })
        .then(function (b) {
          if (gen !== authGen) throw new ApiError('sessao', MSG.sessao, 401);
          persist(normSession(b)); return sess;
        })
        .catch(function (e) {
          if (gen !== authGen) throw new ApiError('sessao', MSG.sessao, 401);
          // só a recusa do token encerra a sessão; servidor instável (429, 5xx) mantém a pessoa dentro, com a cópia guardada
          if (e.status === 400 || e.status === 401 || e.status === 403) { persist(null); if (onExpired) onExpired(); throw new ApiError('sessao', MSG.sessao, 401); }
          throw e;
        })
        .finally(function () { if (gen === authGen) refreshing = null; });
    }
    return refreshing;
  }
  function authed(path, opts, retried) {
    opts = opts || {};
    if (!sess) return Promise.reject(new ApiError('sessao', MSG.sessao, 401));
    var pre = (sess.expires_at - Date.now() / 1000 < 90) ? refresh() : Promise.resolve();
    return pre.then(function () {
      var o = { method: opts.method || 'GET', headers: hdr(opts.headers || {}), body: opts.body };
      return raw(path, o).catch(function (e) {
        if (e.kind === 'sessao' && !retried) return refresh().then(function () { return authed(path, opts, true); });
        throw e;
      });
    });
  }
  return {
    session: function () { return sess; },
    authGen: function () { return authGen; },
    onExpired: function (fn) { onExpired = fn; },
    signIn: function (email, password) {
      authGen++; refreshing = null;
      return raw('/auth/v1/token?grant_type=password', { method: 'POST', headers: hdr({ 'Content-Type': 'application/json' }, false), body: JSON.stringify({ email: email, password: password }) })
        .then(function (b) { persist(normSession(b)); return sess; });
    },
    signOut: function () {
      authGen++; refreshing = null;
      var s = sess; persist(null);
      if (!s) return Promise.resolve();
      return fetch(base() + '/auth/v1/logout', { method: 'POST', headers: { apikey: CFG.supabaseKey, Authorization: 'Bearer ' + s.access_token } }).catch(function () {});
    },
    updatePassword: function (pw) { return authed('/auth/v1/user', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) }); },
    select: function (table, query) { return authed('/rest/v1/' + table + '?' + query); },
    selectAll: function (table, query) {
      var out = [], page = 1000;
      function step(off) {
        return authed('/rest/v1/' + table + '?' + query + '&limit=' + page + '&offset=' + off).then(function (rows) {
          out = out.concat(rows || []);
          return (rows && rows.length === page) ? step(off + page) : out;
        });
      }
      return step(0);
    },
    fn: function (name, body) { return authed('/functions/v1/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); },
    rpc: function (fn, args) { return authed('/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) }); },
    upload: function (path, blob) { return authed('/storage/v1/object/fotos/' + path, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg', 'x-upsert': 'false', 'cache-control': '31536000' }, body: blob }); },
    sign: function (paths) {
      if (!paths.length) return Promise.resolve([]);
      return authed('/storage/v1/object/sign/fotos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: FOTO_DIAS * 86400, paths: paths }) });
    },
    signedUrl: function (rel) { return /^https?:/.test(rel) ? rel : base() + '/storage/v1' + rel; }
  };
})();

/* ------------------------------------------------------------------ estado */
var PREF_KEY = 'adega.pref';
var PREF = store(PREF_KEY) || {};
function savePref() { store(PREF_KEY, PREF); }
function isRail() { return PREF.rail !== false; }

var S = {
  phase: 'boot', me: null, adegas: [], adegaId: null,
  route: { name: 'home' }, navDepth: 0, scroll: {},
  ui: { ver: PREF.ver || 'pais', barVer: PREF.barVer || 'cat', verPais: PREF.verPais === 'regiao' ? 'regiao' : 'tipo', chips: {}, q: '', loginErr: null, loginBusy: false, showPw: false,
        offline: !navigator.onLine, syncedAt: null, syncing: false, bootErr: null, loadingAdega: false, adegaOpen: false },
  modal: null, busy: null, ficha: {}
};
var D = { produtos: new Map(), garrafas: new Map(), locais: new Map(), movs: [], alts: [], nomes: new Map(), membros: [], fotos: {}, noticias: [], cons: [], sugs: [], ia: [] };
var X = { byP: new Map(), adega: [], bar: [] };

function adegaAtual() { for (var i = 0; i < S.adegas.length; i++) if (S.adegas[i].id === S.adegaId) return S.adegas[i]; return null; }
function papel() { if (S.me && S.me.is_admin) return 'admin'; var a = adegaAtual(); return a ? a.papel : null; }
function canWrite() { return ['admin', 'dono', 'familia', 'operador'].indexOf(papel()) >= 0; }
function canManage() { return ['admin', 'dono'].indexOf(papel()) >= 0; }
function escala() { var a = adegaAtual(); return (a && a.escala && a.escala.length) ? a.escala : ['A+', 'A', 'B+', 'B', 'C']; }
function meuNome() {
  var m = D.membros.filter(function (x) { return S.me && x.user_id === S.me.id; })[0];
  return (m && m.nome_exibicao) || (S.me && S.me.nome) || '';
}

/* ------------------------------------------------------------------ derivados */
function derive() {
  var byP = new Map();
  D.garrafas.forEach(function (g) {
    if (g.status !== 'em_estoque') return;
    var a = byP.get(g.produto_id); if (!a) { a = []; byP.set(g.produto_id, a); } a.push(g);
  });
  var ad = [], br = [];
  D.produtos.forEach(function (p) { if (!byP.has(p.id)) return; (p.secao === 'bar' ? br : ad).push(p.id); });
  X = { byP: byP, adega: ad, bar: br };
}
function stock(id) { return X.byP.get(id) || []; }
function hayOf(id) {
  if (!X.hay) X.hay = new Map();
  var h = X.hay.get(id);
  if (h == null) { var p = prod(id); h = ' ' + normT([p.nome, p.produtor, p.regiao, p.pais].join(' | ')) + ' '; X.hay.set(id, h); }
  return h;
}
// compara por palavras inteiras, sem acento nem pontuação: "Saint-Julien" acha "Saint Julien"; "Port" não acha "Portugal"
function normT(s) { return norm(s).replace(/[^a-z0-9]+/g, ' ').trim(); }
function parseTermos(s) { return String(s || '').split(/[,;\n]/).map(function (t) { return t.trim(); }).filter(Boolean); }
function ligacao(termos) {
  var best = null, all = X.adega.concat(X.bar);
  (termos || []).forEach(function (t) {
    var nt = normT(t); if (!nt) return;
    var ids = all.filter(function (id) { return hayOf(id).indexOf(' ' + nt + ' ') >= 0; });
    if (!ids.length) return;
    var n = countB(ids);
    if (!best || n > best.n) best = { termo: t, ids: ids, n: n };
  });
  return best;
}
function ordenaNoticias(arr) {
  return arr.slice().sort(function (a, b) { return String(b.publicada_em || '').localeCompare(String(a.publicada_em || '')) || String(b.criado_em || '').localeCompare(String(a.criado_em || '')); });
}
function noticiasDaAdega() {
  if (X.nd) return X.nd;
  var out = [];
  D.noticias.forEach(function (n) {
    if (n.status !== 'publicada') return;
    var l = ligacao(n.termos);
    if (l || !(n.termos && n.termos.length)) out.push({ n: n, l: l });
  });
  X.nd = out;
  return out;
}
function urlOk(u) { return /^https?:\/\//i.test(String(u || '').trim()); }
function fmtDia(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); if (!m) return '';
  var o = { day: 'numeric', month: 'short' }; if (+m[1] !== new Date().getFullYear()) o.year = 'numeric';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('pt-BR', o).replace(/\./g, '');
}
function countB(ids) { var n = 0; for (var i = 0; i < ids.length; i++) n += stock(ids[i]).length; return n; }
function prod(id) { return D.produtos.get(id); }
function locOf(g) { return g && g.local_id ? D.locais.get(g.local_id) : null; }
function isNicho(L) { return !!L && L.tipo === 'nicho' && /^[0-9]+$/.test(L.nome); }
function nichoNum(L) { return parseInt(L.nome, 10); }
function locName(L) { return !L ? 'Sem local' : (isNicho(L) ? 'Nicho ' + pad(nichoNum(L)) : L.nome); }
function slotName(g) { return locName(locOf(g)); }
function deLoc(L) { return !L ? 'sem local' : (isNicho(L) ? 'do nicho ' + pad(nichoNum(L)) : 'de ' + L.nome); }
function paraLoc(L) { return !L ? 'sem local' : (isNicho(L) ? 'para o nicho ' + pad(nichoNum(L)) : 'para ' + L.nome); }
function locIdsLabel(ids) { return locLabel(ids.map(function (id) { return { local_id: id }; }), true); }
function safra(p) { return p.safra ? String(p.safra) : (p.sem_safra ? 'NV' : ''); }
function janela(p) {
  if (p.secao === 'bar' || p.tipo !== 'vinho') return { k: 'na', t: '' };
  var ji = p.janela_inicio, jf = p.janela_fim;
  // t: texto curto (busca, painel); f: linha da ficha, só informativa
  if (!ji && !jf) return { k: 'sem', t: 'Sem janela informada', f: 'Sem janela informada' };
  if (ji && YEAR < ji) return { k: 'guardar', t: 'Guardar até ' + ji, f: 'Janela de consumo a partir de ' + ji };
  if (jf && YEAR > jf) return { k: 'passou', t: 'Passou da janela (' + jf + ')', f: 'Janela de consumo indicada até ' + jf };
  if (jf && YEAR === jf) return { k: 'ultimo', t: 'Último ano da janela', f: 'Dentro da janela de consumo até ' + jf + ', último ano' };
  return { k: 'ponto', t: jf ? 'No ponto · até ' + jf : 'No ponto', f: jf ? 'Dentro da janela de consumo até ' + jf : 'Dentro da janela de consumo' };
}
function paraAbrir(p) { var k = janela(p).k; return k === 'passou' || k === 'ultimo'; }
function locLabel(gs, full) {
  var nums = [], areas = [], none = 0;
  gs.forEach(function (g) { var L = locOf(g); if (!L) { none++; return; } if (isNicho(L)) nums.push(nichoNum(L)); else if (areas.indexOf(L.nome) < 0) areas.push(L.nome); });
  nums.sort(function (a, b) { return a - b; });
  var parts = [], i = 0;
  while (i < nums.length) { var a = nums[i], b = a; while (i + 1 < nums.length && (nums[i + 1] === b + 1 || nums[i + 1] === b)) { i++; b = nums[i]; } parts.push(a === b ? pad(a) : pad(a) + '–' + pad(b)); i++; }
  var out = [];
  if (parts.length) out.push((full ? (nums.length > 1 ? 'nichos ' : 'nicho ') : '') + parts.join(', '));
  if (areas.length) out.push(areas.join(' · '));
  if (none) out.push('sem local');
  return out.join(' · ');
}
function locGroups(gs) {
  var m = new Map();
  gs.forEach(function (g) { var k = g.local_id || 'none'; if (!m.has(k)) m.set(k, []); m.get(k).push(g); });
  var arr = []; m.forEach(function (v, k) { arr.push({ key: k, L: k === 'none' ? null : D.locais.get(k), gs: v }); });
  arr.sort(function (a, b) {
    var an = isNicho(a.L), bn = isNicho(b.L);
    if (an && bn) return nichoNum(a.L) - nichoNum(b.L);
    if (an !== bn) return an ? -1 : 1;
    if (!a.L) return 1; if (!b.L) return -1;
    return cmp(a.L.nome, b.L.nome);
  });
  return arr;
}
function metaLine(p, ctx, noSafra) {
  var a = [];
  if (!noSafra && safra(p)) a.push(safra(p));
  if (p.secao === 'bar') { if (p.categoria && ctx !== 'cat') a.push(p.categoria); if (p.pais) a.push(p.pais); }
  else if (ctx === 'regiao') { if (p.produtor) a.push(p.produtor); }
  else if (ctx === 'pais') { if (p.regiao) a.push(p.regiao); else if (p.produtor) a.push(p.produtor); }
  else { if (p.pais) a.push(p.pais); if (p.regiao) a.push(p.regiao); }
  return a.join(' · ');
}
function nomeUsuario(id) { if (!id) return 'Importação'; if (S.me && id === S.me.id) return meuNome() || 'Você'; return D.nomes.get(id) || 'Administração'; }
function bucketNicho(n) { var a = Math.floor(n / 100) * 100; return { key: 'n' + a, label: 'Nichos ' + pad(a || 1) + '–' + pad(a + 99), sort: a }; }

/* região é "Região - Sub-região"; a chave do grupo leva o país junto, porque o nome sozinho pode se repetir */
function regiaoDe(p) { var a = String(p.regiao || '').trim(), i = a.indexOf(' - '); return i < 0 ? { r: a, s: '' } : { r: a.slice(0, i).trim(), s: a.slice(i + 3).trim() }; }
function chaveRegiao(pais, reg) { return (pais || '—') + '|' + (reg || '—'); }
function lerChaveRegiao(k) { var i = k.indexOf('|'); return i < 0 ? { pais: k, r: '—' } : { pais: k.slice(0, i), r: k.slice(i + 1) }; }

/* agrupamentos: lista de grupos com contagem de garrafas */
function groupsFor(mode, ids) {
  var map = new Map();
  function add(key, label, sort, id, n, extra) {
    var g = map.get(key);
    if (!g) { g = { key: key, label: label, sort: sort, ids: [], set: new Set(), n: 0 }; if (extra) for (var k in extra) g[k] = extra[k]; map.set(key, g); }
    if (!g.set.has(id)) { g.set.add(id); g.ids.push(id); }
    g.n += n;
  }
  var esc_ = escala();
  ids.forEach(function (id) {
    var p = prod(id), n = stock(id).length;
    if (mode === 'pais') add(p.pais || '—', p.pais || 'País não informado', p.pais ? 0 : 1, id, n);
    else if (mode === 'regiao') { var g1 = regiaoDe(p); add(chaveRegiao(p.pais, g1.r), g1.r || 'Região não informada', g1.r ? 0 : 1, id, n); }
    else if (mode === 'sub') { var g2 = regiaoDe(p); add(g2.s || '—', g2.s || 'Sem sub-região', g2.s ? 0 : 1, id, n); }
    else if (mode === 'avaliacao') { var r = p.avaliacao || ''; var i = esc_.indexOf(r); add(r || '—', r || 'Sem avaliação', i < 0 ? 99 : i, id, n); }
    else if (mode === 'tipo') { var e = p.estilo || ''; var j = STYLE_ORDER.indexOf(e); add(j < 0 ? '—' : e, j < 0 ? 'Outros' : STYLE_NAME[e], j < 0 ? 99 : j, id, n, { color: STYLE_COLOR[e] }); }
    else if (mode === 'cat') add(p.categoria || '—', p.categoria || 'Sem categoria', p.categoria ? 0 : 1, id, n);
    else if (mode === 'local') {
      stock(id).forEach(function (g) {
        var L = locOf(g);
        if (isNicho(L)) { var b = bucketNicho(nichoNum(L)); add(b.key, b.label, b.sort, id, 1); }
        else if (L) add('a:' + L.id, L.nome, 100000, id, 1);
        else add('none', 'Sem local', 200000, id, 1);
      });
    }
  });
  var arr = []; map.forEach(function (g) { arr.push(g); });
  arr.sort(function (a, b) { return (a.sort - b.sort) || cmp(a.label, b.label); });
  return arr;
}
function idsInGroup(mode, key, pool) {
  if (mode === 'abrir') return pool.filter(function (id) { return paraAbrir(prod(id)); });
  if (mode === 'local') {
    return pool.filter(function (id) {
      return stock(id).some(function (g) {
        var L = locOf(g);
        if (key === 'none') return !L;
        if (key.indexOf('a:') === 0) return L && L.id === key.slice(2);
        return isNicho(L) && bucketNicho(nichoNum(L)).key === key;
      });
    });
  }
  return pool.filter(function (id) {
    var p = prod(id);
    if (mode === 'pais') return (p.pais || '—') === key;
    if (mode === 'regiao') return chaveRegiao(p.pais, regiaoDe(p).r) === key;
    if (mode === 'avaliacao') return (p.avaliacao || '—') === key;
    if (mode === 'tipo') return (STYLE_ORDER.indexOf(p.estilo) < 0 ? '—' : p.estilo) === key;
    if (mode === 'cat') return (p.categoria || '—') === key;
    return false;
  });
}
function groupTitle(mode, key) {
  if (mode === 'abrir') return 'Para abrir logo';
  if (mode === 'pais') return key === '—' ? 'País não informado' : key;
  if (mode === 'regiao') { var kr = lerChaveRegiao(key); return kr.r === '—' ? 'Região não informada' : kr.r; }
  if (mode === 'avaliacao') return key === '—' ? 'Sem avaliação' : key;
  if (mode === 'tipo') return key === '—' ? 'Outros' : STYLE_NAME[key] || key;
  if (mode === 'cat') return key === '—' ? 'Sem categoria' : key;
  if (mode === 'local') { if (key === 'none') return 'Sem local'; if (key.indexOf('a:') === 0) { var L = D.locais.get(key.slice(2)); return L ? L.nome : 'Local'; } var a = parseInt(key.slice(1), 10); return 'Nichos ' + pad(a || 1) + '–' + pad(a + 99); }
  return '';
}
function ordenaGrupo(ids, ord) {
  if (ord !== 'safra' && ord !== 'avaliacao' && ord !== 'qtd') return sortProducts(ids);
  var faixas = ord === 'avaliacao' ? escala() : null;
  var idx = function (p) { var i = faixas.indexOf(p.avaliacao || ''); return i < 0 ? 99 : i; };
  return ids.slice().sort(function (a, b) {
    var pa = prod(a), pb = prod(b);
    if (ord === 'safra') return (pa.safra || 9999) - (pb.safra || 9999) || cmp(pa.nome, pb.nome);
    if (ord === 'avaliacao') return (idx(pa) - idx(pb)) || cmp(pa.nome, pb.nome) || (pa.safra || 0) - (pb.safra || 0);
    return (stock(b).length - stock(a).length) || cmp(pa.nome, pb.nome);
  });
}
function sortProducts(ids) {
  return ids.slice().sort(function (a, b) { var pa = prod(a), pb = prod(b); return cmp(pa.nome, pb.nome) || (pa.safra || 0) - (pb.safra || 0); });
}
function firstNicho(id) { var m = 1e9; stock(id).forEach(function (g) { var L = locOf(g); if (isNicho(L)) m = Math.min(m, nichoNum(L)); }); return m; }
function freeNichos(n) {
  var used = new Set(); D.garrafas.forEach(function (g) { if (g.status === 'em_estoque' && g.local_id) used.add(g.local_id); });
  var arr = []; D.locais.forEach(function (L) { if (isNicho(L) && !used.has(L.id)) arr.push(nichoNum(L)); });
  arr.sort(function (a, b) { return a - b; });
  var out = [], seen = {};
  D.movs.forEach(function (m) {   // do mais recente ao mais antigo
    if (out.length >= 2 || m.tipo !== 'consumo' || !m.de_local_id || seen[m.de_local_id] || m.nota === NOTA_LEGADO) return;
    seen[m.de_local_id] = 1; var L = D.locais.get(m.de_local_id);
    if (L && isNicho(L) && !used.has(L.id)) out.push(nichoNum(L));
  });
  arr.forEach(function (x) { if (out.length < n && out.indexOf(x) < 0) out.push(x); });
  return out;
}
function areas() { var arr = []; D.locais.forEach(function (L) { if (!isNicho(L) && L.pai_id == null && L.nome !== 'Nichos numerados') arr.push(L); }); return arr.sort(function (a, b) { return cmp(a.nome, b.nome); }); }

/* ------------------------------------------------------------------ DOM: aplicar mudanças sem recriar a tela */
function morph(parent, html) {
  var tpl = document.createElement('template');
  tpl.innerHTML = strip(html);
  morphChildren(parent, tpl.content);
}
function keyOf(n) { return n.nodeType === 1 ? n.getAttribute('data-k') : null; }
function sameNode(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
  if (a.nodeType !== 1) return true;
  return a.getAttribute('id') === b.getAttribute('id') && a.getAttribute('data-f') === b.getAttribute('data-f');
}
function morphChildren(from, to) {
  var keyed = new Map();
  for (var c = from.firstChild; c; c = c.nextSibling) { var k = keyOf(c); if (k) keyed.set(k, c); }
  var cur = from.firstChild;
  var kids = Array.prototype.slice.call(to.childNodes);
  for (var i = 0; i < kids.length; i++) {
    var nk = kids[i], match = null, kk = keyOf(nk);
    if (kk) { match = keyed.get(kk) || null; if (match && match.nodeName !== nk.nodeName) match = null; }
    else if (cur && !keyOf(cur) && sameNode(cur, nk)) match = cur;
    if (match) {
      if (match === cur) cur = cur.nextSibling; else from.insertBefore(match, cur);
      if (kk) keyed.delete(kk);
      patch(match, nk);
    } else {
      from.insertBefore(nk, cur);
    }
  }
  while (cur) { var nx = cur.nextSibling; from.removeChild(cur); cur = nx; }
}
function patch(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  var i, at;
  for (i = a.attributes.length - 1; i >= 0; i--) { at = a.attributes[i].name; if (at !== 'data-st' && !b.hasAttribute(at)) a.removeAttribute(at); }   // data-st: estado da célula na edição em massa, que só tbSave muda
  for (i = 0; i < b.attributes.length; i++) { at = b.attributes[i]; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
  if (a.nodeName === 'TEXTAREA' || a.nodeName === 'INPUT') return;
  morphChildren(a, b);
}

/* ------------------------------------------------------------------ tema */
var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
function applyTheme() {
  var t = PREF.theme || 'dark';
  var eff = t === 'system' ? (mq && mq.matches ? 'light' : 'dark') : t;
  document.documentElement.setAttribute('data-theme', eff);
  var m = document.getElementById('meta-theme'); if (m) m.setAttribute('content', eff === 'light' ? '#F3F2EE' : '#11100E');
  var ab = document.getElementById('meta-apple-bar'); if (ab) ab.setAttribute('content', eff === 'light' ? 'default' : 'black-translucent');
}
if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (PREF.theme === 'system') applyTheme(); });

/* ------------------------------------------------------------------ rotas, transições e voltar */
var WIDE = window.matchMedia ? window.matchMedia('(min-width: 960px)') : null;
function isWide() { return !!(WIDE && WIDE.matches); }
if (WIDE && WIDE.addEventListener) WIDE.addEventListener('change', function () { render(); });
var DEPTH = { home: 0, vinhos: 0, bar: 0, painel: 0, grupo: 1, busca: 1, historico: 1, noticias: 1, consumidos: 1, sugestoes: 1, ia: 1, tabela: 1, excluidos: 1, config: 1, sobre: 1, ajuda: 1, vinho: 2 };
function parseHash() {
  var h = location.hash.replace(/^#\/?/, '');
  var parts = h ? h.split('/').map(function (x) { try { return decodeURIComponent(x); } catch (e) { return x; } }) : [];
  switch (parts[0]) {
    case 'vinhos': return { name: 'vinhos' };
    case 'bar': return { name: 'bar' };
    case 'painel': return { name: 'painel' };
    case 'busca': return { name: 'busca' };
    case 'historico': return { name: 'historico' };
    case 'noticias': return { name: 'noticias' };
    case 'consumidos': return { name: 'consumidos' };
    case 'sugestoes': return { name: 'sugestoes' };
    case 'ia': return { name: 'ia' };
    case 'tabela': return { name: 'tabela' };
    case 'excluidos': return { name: 'excluidos' };
    case 'config': return { name: 'config' };
    case 'sobre': return { name: 'sobre' };
    case 'ajuda': return { name: 'ajuda' };
    case 'g': return { name: 'grupo', modo: parts[1] || 'pais', chave: parts.slice(2).join('/'), secao: parts[1] === 'cat' ? 'bar' : null };
    case 'b': return { name: 'grupo', modo: parts[1] || 'cat', chave: parts.slice(2).join('/'), secao: 'bar' };
    case 'v': return { name: 'vinho', id: parts[1] };
    default: return { name: 'home' };
  }
}
function routeKey(r) { return [r.name, r.modo || '', r.chave || '', r.id || '', r.secao || ''].join('|'); }
function hrefGroup(mode, key, secao) { return '#/' + (secao === 'bar' ? 'b' : 'g') + '/' + mode + '/' + encodeURIComponent(key); }
var navIntent = null;
function go(hash, intent) { navIntent = intent || 'fwd'; if (location.hash === hash) { navIntent = null; return; } location.hash = hash; }
function sameHash(h) { return location.hash === h || (h === '#/' && (!location.hash || location.hash === '#')); }
function goTab(hash) {
  if (sameHash(hash)) { if (layer.state === 'open' && !S.modal) renderLayer(); else window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  navIntent = 'tab'; location.replace(hash);
}
function goBack(fallback) { if (S.navDepth > 0) history.back(); else { navIntent = 'up'; location.replace(fallback || '#/'); } }
function transition(dir, fn, flat) {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  if (!document.startViewTransition || reduce || dir === 'none') {
    fn();
    var sc = document.getElementById('screen');
    if (sc && !reduce && dir !== 'none') { sc.classList.remove('enter-r', 'enter-l', 'enter-f'); void sc.offsetWidth; sc.classList.add(dir === 'fwd' ? 'enter-r' : dir === 'back' ? 'enter-l' : 'enter-f'); }
    return;
  }
  root.classList.add('vt-' + dir); if (flat) root.classList.add('vt-flat');
  var done = function () { root.classList.remove('vt-' + dir, 'vt-flat'); };
  var t;
  try { t = document.startViewTransition(fn); } catch (e) { done(); fn(); return; }
  if (t.ready) t.ready.catch(function () {});
  t.finished.then(done, done);
}
function limpaErroJson() {
  if (S.ajuda && S.ajuda.erro) delete S.ajuda;
  if (S.versoes && S.versoes.erro) delete S.versoes;
}
window.addEventListener('hashchange', function () {
  var hadLayer = layer.state !== 'closed';
  S.modal = null;
  var prev = S.route, next = parseHash();
  S.scroll[routeKey(prev)] = document.body.classList.contains('locked') ? scrollLockY : window.scrollY;
  var dir;
  if (navIntent === 'tab') dir = 'fade';
  else if (navIntent === 'fwd') { dir = 'fwd'; S.navDepth++; }
  else if (navIntent === 'up') dir = 'back';
  else { dir = (DEPTH[next.name] || 0) <= (DEPTH[prev.name] || 0) ? 'back' : 'fwd'; if (dir === 'back') S.navDepth = Math.max(0, S.navDepth - 1); else S.navDepth++; }
  navIntent = null;
  if (prev.name !== 'vinho') S.listRoute = prev;
  S.route = next;
  if (next.name === 'ajuda' || next.name === 'sobre') limpaErroJson();
  if (S.phase !== 'app') { if (hadLayer) closeLayerNow(); return render(); }
  if (isWide() && (next.name === 'vinho' || (prev.name === 'vinho' && S.listRoute && routeKey(next) === routeKey(S.listRoute)))) {
    if (hadLayer) closeLayerNow();
    render();
    var dp = document.getElementById('detail'); if (dp) dp.scrollTop = 0;
    if (next.name === 'vinho') loadFicha(next.id); else if (next.name === 'busca') focusSoon('#q');
    return;
  }
  transition(dir, function () {
    if (hadLayer) closeLayerNow();
    render();
    window.scrollTo(0, dir === 'back' ? (S.scroll[routeKey(next)] || 0) : 0);
    if (next.name === 'busca') focusSoon('#q');
  }, hadLayer);
  if (next.name === 'vinho') loadFicha(next.id);
});
var afterPop = null;
window.addEventListener('popstate', function (e) {
  if (afterPop) { var f = afterPop; afterPop = null; f(); return; }
  if (S.modal && !(e.state && e.state.modal)) closeModal(true);
});
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function focusSoon(sel) { setTimeout(function () { var el = document.querySelector(sel); if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } }, 260); }

/* ------------------------------------------------------------------ camadas (folhas e menu) */
var layer = { state: 'closed', type: null, timer: null, lastFocus: null };
var scrollLockY = 0;
function lockScroll() { if (document.body.classList.contains('locked')) return; scrollLockY = window.scrollY; document.body.style.top = (-scrollLockY) + 'px'; document.body.classList.add('locked'); }
function unlockScroll() { if (!document.body.classList.contains('locked')) return; document.body.classList.remove('locked'); document.body.style.top = ''; window.scrollTo(0, scrollLockY); }
function setBgInert(on) {
  var hasInert = 'inert' in HTMLElement.prototype;
  ['side', 'screen', 'detail', 'dock'].forEach(function (id) {
    var el = document.getElementById(id); if (!el) return;
    if (hasInert) { el.inert = !!on; }
    else if (on) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
  });
}
function layerType(m) { return m.kind === 'menu' ? 'drawer' : m.kind === 'foto' ? 'viewer' : 'sheet'; }
function clearToasts() {
  var box = document.getElementById('toasts'); if (!box) return;
  Array.prototype.forEach.call(box.children, function (t) { t.classList.remove('in'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 220); });
}
function openModal(m) {
  var replacing = !!S.modal;
  clearToasts();
  S.modal = m; m.draft = m.draft || {}; m.step = m.step || 'form';
  try { if (replacing) history.replaceState({ modal: 1 }, ''); else history.pushState({ modal: 1 }, ''); } catch (e) {}
  if (!replacing) layer.lastFocus = document.activeElement;
  renderLayer();
}
function revokeModalFoto(m) {
  if (m && m.fotoUrl) { try { URL.revokeObjectURL(m.fotoUrl); } catch (e) {} m.fotoUrl = null; }
}
function closeModal(fromHistory) {
  if (!S.modal) return;
  revokeModalFoto(S.modal);
  S.modal = null;
  if (!fromHistory && history.state && history.state.modal) { try { history.back(); } catch (e) {} }
  setBgInert(false);
  renderLayer();
  var lf = layer.lastFocus; layer.lastFocus = null;
  if (lf && document.contains(lf) && lf.focus) { try { lf.focus({ preventScroll: true }); } catch (e) {} }
}
function renderLayer(opts) {
  var el = document.getElementById('layer'); if (!el) return;
  if (!S.modal) {
    if (layer.state === 'open') {
      layer.state = 'closing';
      var l = el.firstElementChild; if (l) { l.classList.remove('open'); l.classList.add('closing'); }
      clearTimeout(layer.timer);
      layer.timer = setTimeout(closeLayerNow, 300);
    }
    return;
  }
  clearTimeout(layer.timer);
  var t = layerType(S.modal), html = modalHtml(S.modal);
  if (layer.state !== 'open' || layer.type !== t) {
    var swap = layer.state === 'open';
    el.innerHTML = strip(html);
    layer.state = 'open'; layer.type = t;
    lockScroll();
    setBgInert(true);
    var node = el.firstElementChild;
    if (swap) node.classList.add('swap');
    void node.offsetWidth;
    requestAnimationFrame(function () { node.classList.add('open'); node.classList.remove('swap'); });
    var panel = node.querySelector('[data-panel]'); if (panel) { try { panel.focus({ preventScroll: true }); } catch (e) {} }
  } else {
    var sh = opts && opts.step ? el.querySelector('.sheet') : null, h0 = sh ? sh.offsetHeight : 0;
    morph(el, html.replace('class="layer ', 'class="layer open '));
    if (h0) animateStep(el, h0);
  }
}
function animateStep(el, h0) {
  var sh = el.querySelector('.sheet');
  if (!sh || !sh.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var h1 = sh.offsetHeight, ease = 'cubic-bezier(.2,.8,.2,1)';
  if (Math.abs(h1 - h0) > 2) sh.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 280, easing: ease });
  Array.prototype.forEach.call(sh.children, function (c) { if (!c.classList.contains('grab')) c.animate([{ opacity: 0.2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: ease }); });
}
function closeLayerNow() {
  clearTimeout(layer.timer);
  revokeModalFoto(S.modal);
  var el = document.getElementById('layer'); if (el) el.innerHTML = '';
  layer.state = 'closed'; layer.type = null;
  setBgInert(false);
  unlockScroll();
}
/* sai de uma folha ou do menu e só então navega (o voltar do aparelho continua coerente) */
function leaveModal(fn) {
  var popping = !!S.modal && history.state && history.state.modal;
  revokeModalFoto(S.modal);
  S.modal = null;
  var done = function () {
    if (fn) fn();
    setTimeout(function () { if (!S.modal && layer.state === 'open') renderLayer(); }, 700);
  };
  if (!popping) return done();
  afterPop = done;
  try { history.back(); } catch (e) { afterPop = null; return done(); }
  setTimeout(function () { if (afterPop === done) { afterPop = null; done(); } }, 600);
}

/* ------------------------------------------------------------------ avisos rápidos */
function toast(text, opts) {
  opts = opts || {};
  var box = document.getElementById('toasts'); if (!box) return;
  while (box.children.length >= 2) box.removeChild(box.firstChild);
  var el = document.createElement('div');
  el.className = 'toast' + (opts.err ? ' err' : '');
  el.setAttribute('role', opts.err ? 'alert' : 'status');
  el.innerHTML = '<span>' + esc(text) + '</span>' + (opts.action ? '<button type="button">' + esc(opts.action.label) + '</button>' : '');
  box.appendChild(el);
  var gone = false;
  function dismiss() { if (gone) return; gone = true; clearTimeout(t); el.classList.remove('in'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220); }
  if (opts.action) el.querySelector('button').addEventListener('click', function () { dismiss(); opts.action.run(); });
  requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
  var t = setTimeout(dismiss, opts.ms || (opts.action ? 7000 : 3600));
  return dismiss;
}

/* ------------------------------------------------------------------ dados */
var PCOLS = 'id,tipo,secao,categoria,nome,produtor,pais,regiao,estilo,safra,sem_safra,volume_ml,uvas,janela_inicio,janela_fim,avaliacao,pontuacoes,marcador,notas,foto_path';
var GCOLS = 'id,produto_id,local_id,status,observacao,preco_pago,preco_moeda';
var MCOLS = 'id,garrafa_id,tipo,de_local_id,para_local_id,ocorrido_em,criado_em,ocasiao,com_quem,nota,usuario_id';
var ACOLS = 'id,produto_id,campos,antes,depois,usuario_id,criado_em';
var NCOLS = 'id,titulo,resumo,fonte,url,publicada_em,termos,status,criado_em,motivo';
function cacheKey(k) { return 'adega.cache.v1.' + (S.me ? S.me.id : 'x') + '.' + k; }
function applyAdegaData(o) {
  D.produtos = new Map(o.produtos.map(function (p) { return [p.id, p]; }));
  D.garrafas = new Map(o.garrafas.map(function (g) { return [g.id, g]; }));
  D.locais = new Map(o.locais.map(function (l) { return [l.id, l]; }));
  D.movs = o.movs || []; D.alts = o.alts || [];
  D.nomes = new Map((o.nomes || []).map(function (n) { return [n.id, n.nome]; }));
  D.membros = o.membros || [];
  D.noticias = ordenaNoticias(o.noticias || []);
  D.cons = o.cons || []; D.ia = [];
  derive();
}
function snapshot() {
  store(cacheKey(S.adegaId), { at: S.ui.syncedAt, produtos: Array.from(D.produtos.values()), garrafas: Array.from(D.garrafas.values()), locais: Array.from(D.locais.values()),
    movs: D.movs, alts: D.alts, nomes: Array.from(D.nomes, function (e) { return { id: e[0], nome: e[1] }; }), membros: D.membros, noticias: D.noticias, cons: D.cons });
  store(cacheKey('meta'), { me: S.me, adegas: S.adegas, adegaId: S.adegaId, formas: S.formas });
}
function loadFormas(strict) {
  var gen = API.authGen();
  return API.select('adegas', 'select=id,forma_cadastro').then(function (rows) {
    if (API.authGen() !== gen) return;
    if (rows) {
      var prev = JSON.stringify(S.formas || {});
      var next = {}; rows.forEach(function (a) { next[a.id] = a.forma_cadastro; });
      S.formas = next;
      if (S.me && S.adegaId && prev !== JSON.stringify(next)) store(cacheKey('meta'), { me: S.me, adegas: S.adegas, adegaId: S.adegaId, formas: S.formas });
    }
  }).catch(function (e) { if (strict && API.authGen() === gen && (e.kind === 'rede' || e.kind === 'sessao')) throw e; });
}
function loadMe() {
  var s = API.session(), gen = API.authGen();
  return Promise.all([API.select('perfis', 'select=id,nome,is_admin&id=eq.' + s.user.id), API.rpc('resumo_adegas', {}), loadFormas(true)]).then(function (r) {   // sem a 0013, todas ficam no cartão
    if (API.authGen() !== gen) return;
    var p = r[0][0];
    S.me = { id: s.user.id, email: s.user.email, nome: (p && p.nome) || String(s.user.email || '').split('@')[0], is_admin: !!(p && p.is_admin) };
    S.adegas = r[1] || [];
  });
}
function pickAdega() {
  var last = PREF.adega && S.me ? PREF.adega[S.me.id] : null;
  if (last && S.adegas.some(function (a) { return a.id === last; })) return last;
  var withData = S.adegas.filter(function (a) { return a.garrafas > 0; })[0];
  return withData ? withData.id : (S.adegas[0] ? S.adegas[0].id : null);
}
var ICOLS = 'id,produto_id,campo,valor_sugerido,fonte_url,fonte_titulo,motivo,status,criado_em';
function loadAdega(id) {
  var q = 'adega_id=eq.' + id, adm = !!(S.me && S.me.is_admin);
  var gen = API.authGen(), uid = S.me && S.me.id;
  var vazio = function (e) { if (e.kind === 'rede' || e.kind === 'sessao') throw e; return []; };
  return Promise.all([
    API.selectAll('produtos', 'select=' + PCOLS + '&' + q + '&order=id.asc'),
    API.selectAll('garrafas', 'select=' + GCOLS + '&' + q + '&order=id.asc'),
    API.selectAll('locais', 'select=id,pai_id,nome,tipo,ordem&' + q + '&order=id.asc'),
    API.select('movimentos', 'select=' + MCOLS + '&' + q + '&order=criado_em.desc&limit=400'),
    API.select('alteracoes', 'select=' + ACOLS + '&' + q + '&order=criado_em.desc&limit=150'),
    API.rpc('nomes_da_adega', { a: id }),
    API.select('membros', 'select=user_id,papel,nome_exibicao&' + q),
    // enquanto a tabela de notícias não existir no banco, o app segue sem a seção
    API.select('noticias', 'select=' + NCOLS + '&order=publicada_em.desc&limit=200').catch(function (e) { if (e.kind === 'rede' || e.kind === 'sessao') throw e; return []; }),
    API.select('movimentos', 'select=' + MCOLS + '&' + q + '&tipo=eq.consumo&order=criado_em.desc&limit=2000'),
    // só o administrador lê as sugestões dos usuários e as da IA; sem as tabelas (0006 não rodado), segue vazio
    adm ? API.select('sugestoes_app', 'select=id,adega_id,autor,texto,status,nota_interna,criado_em&order=criado_em.desc&limit=300').catch(vazio) : [],
    adm ? API.select('sugestoes_ia', 'select=' + ICOLS + '&' + q + '&status=eq.pendente&order=criado_em.desc&limit=500').catch(vazio) : []
  ]).then(function (r) {
    if (API.authGen() !== gen || !S.me || S.me.id !== uid || id !== S.adegaId) return;
    applyAdegaData({ produtos: r[0], garrafas: r[1], locais: r[2], movs: r[3], alts: r[4], nomes: r[5], membros: r[6], noticias: r[7], cons: r[8] });
    D.sugs = r[9] || []; D.ia = (r[10] || []).filter(function (x) { return D.produtos.has(x.produto_id); });   // sugestão de rótulo excluído não conta
    S.ui.syncedAt = new Date().toISOString(); S.ui.offline = false;
    snapshot();
    signPhotos();
  });
}
function refreshResumo() {
  var gen = API.authGen();
  return Promise.all([API.rpc('resumo_adegas', {}).then(function (r) { if (API.authGen() === gen) S.adegas = r || S.adegas; }).catch(function () {}), loadFormas(false)]);
}
function sync(silent) {
  if (!S.adegaId || S.ui.syncing) return Promise.resolve();
  S.ui.syncing = true; if (!silent) render();
  return Promise.all([loadAdega(S.adegaId), refreshResumo()]).then(function () { S.ui.syncing = false; render(); if (S.route.name === 'vinho') loadFicha(S.route.id); return true; })
    .catch(function (e) { S.ui.syncing = false; if (e.kind === 'rede') S.ui.offline = true; else if (e.kind === 'sessao') { toLogin(MSG.sessao); return false; } else if (!silent) toast(e.message, { err: true }); render(); return false; });
}
function thumbPath(path) { return String(path).replace(/\.jpe?g$/i, '') + '.p.jpg'; }
// Links das fotos guardados no aparelho, por usuário. Saem ao sair da conta. Só links válidos: nem blob, nem foto ausente.
function fotosKey() { return 'adega.fotos.v1.' + S.me.id; }
function guardaFotos() {
  if (!S.me) return;
  var o = {}, now = Date.now();
  for (var k in D.fotos) { var f = D.fotos[k]; if (f.url && !/^blob:/.test(f.url) && f.exp > now + 60000) o[k] = f; }
  store(fotosKey(), o);
}
function leFotos() {
  var o = (S.me && store(fotosKey())) || {}, now = Date.now();
  for (var k in o) if (!D.fotos[k] && o[k] && o[k].exp > now + 60000) D.fotos[k] = o[k];
}
var fotoErro = {}, fotoT = null;
document.addEventListener('error', function (e) {   // link guardado que o servidor não aceita mais: pede outro, uma vez por foto
  var t = e.target; if (!t || t.nodeName !== 'IMG' || !navigator.onLine || S.phase !== 'app') return;
  for (var k in D.fotos) if (D.fotos[k].url === t.src && !/^blob:/.test(t.src) && !fotoErro[k]) { fotoErro[k] = 1; delete D.fotos[k]; guardaFotos(); clearTimeout(fotoT); fotoT = setTimeout(function () { if (S.phase === 'app') signPhotos(); }, 300); return; }
}, true);
function signPhotos() {
  leFotos();
  var paths = []; var now = Date.now();
  D.produtos.forEach(function (p) {
    if (!p.foto_path) return;
    [p.foto_path, thumbPath(p.foto_path)].forEach(function (k) { var f = D.fotos[k]; if (!f || f.exp < now + 60000) paths.push(k); });
  });
  if (!paths.length) return;
  var chunks = []; for (var i = 0; i < paths.length; i += 100) chunks.push(paths.slice(i, i + 100));
  var d = D;   // sair da conta troca D: resposta atrasada não pode cair no perfil de quem entrou depois
  Promise.all(chunks.map(function (c) { return API.sign(c).catch(function () { return []; }); })).then(function (all) {
    if (D !== d) return;
    all.forEach(function (res) { (res || []).forEach(function (r) { D.fotos[r.path] = r.signedURL ? { url: API.signedUrl(r.signedURL), exp: Date.now() + (FOTO_DIAS * 86400 - 3600) * 1000 } : { url: null, exp: Date.now() + 3500000 }; }); });
    guardaFotos();
    render(); if (S.modal) renderLayer();
  });
}
function fotoUrl(p, small) {
  if (!p || !p.foto_path) return null;
  var t = small && D.fotos[thumbPath(p.foto_path)];
  if (t && t.url) return t.url;
  var f = D.fotos[p.foto_path]; return f ? f.url : null;
}
function loadFicha(id) {
  var p = prod(id); if (!p) return;
  var gen = API.authGen(), uid = S.me && S.me.id, adega = S.adegaId;
  var gids = []; D.garrafas.forEach(function (g) { if (g.produto_id === id) gids.push(g.id); });
  var reqs = [API.select('produtos', 'select=id,extra&id=eq.' + id), API.select('alteracoes', 'select=' + ACOLS + '&produto_id=eq.' + id + '&order=criado_em.desc&limit=50')];
  if (gids.length) reqs.push(API.select('movimentos', 'select=' + MCOLS + '&garrafa_id=in.(' + gids.join(',') + ')&order=criado_em.desc&limit=200'));
  Promise.all(reqs).then(function (r) {
    if (API.authGen() !== gen || !S.me || S.me.id !== uid || S.adegaId !== adega) return;
    S.ficha[id] = { extra: (r[0][0] && r[0][0].extra) || {}, alts: r[1] || [], movs: r[2] || [] };
    if (S.route.name === 'vinho' && S.route.id === id) render();
  }).catch(function () {});
}

/* ------------------------------------------------------------------ fluxo de entrada */
function clearUserCaches() {
  try {
    var rm = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && /^adega\.(cache|fotos)\.v1\./.test(k)) rm.push(k);
    }
    rm.forEach(function (k) { localStorage.removeItem(k); });
  } catch (e) {}
  PREF.buscas = []; savePref();
}
function toLogin(msg) {
  API.signOut();
  clearUserCaches();
  S.phase = 'login'; S.me = null; S.adegas = []; S.formas = {}; S.adegaId = null; S.ui.loginErr = msg || null; S.ui.loginBusy = false;
  S.excl = null; S.listRoute = null; S.ui.tb = null; S.ui.qf = null; S.ui.ord = 'padrao'; S.ui.adegaOpen = false; S.ui.semIA = false; S.ui.semLeitor = false;
  fotoErro = {}; clearTimeout(fotoT);
  revokeModalFoto(S.modal);
  S.modal = null; closeLayerNow();
  if (history.state && history.state.modal) { try { history.replaceState(null, ''); } catch (e) {} }
  D = { produtos: new Map(), garrafas: new Map(), locais: new Map(), movs: [], alts: [], nomes: new Map(), membros: [], fotos: {}, noticias: [], cons: [], sugs: [], ia: [] };
  S.ficha = {}; S.ui.chips = {}; S.ui.q = ''; S.navDepth = 0;
  derive();
  transition('fade', render);
}
API.onExpired(function () { if (S.phase === 'app') toLogin(MSG.sessao); });
function enterApp() {
  var gen = API.authGen();
  S.phase = 'loading'; transition('fade', render);
  return loadMe().then(function () {
    if (API.authGen() !== gen) return;
    S.adegaId = pickAdega();
    if (!S.adegaId) { S.phase = 'noadega'; transition('fade', render); return; }
    return loadAdega(S.adegaId).then(function () {
      if (API.authGen() !== gen) return;
      S.phase = 'app'; S.route = parseHash();
      transition('fade', function () { render(); window.scrollTo(0, 0); });
      if (S.route.name === 'vinho') loadFicha(S.route.id);
    });
  }).catch(function (e) {
    if (API.authGen() !== gen) return;
    if (e.kind === 'sessao') return toLogin(MSG.sessao);
    S.phase = 'erro'; S.ui.bootErr = e.message; render();
  });
}
function switchAdega(id) {
  if (id === S.adegaId) { closeModal(); return; }
  leaveModal(function () {
    var gen = API.authGen();
    S.adegaId = id; PREF.adega = PREF.adega || {}; PREF.adega[S.me.id] = id; savePref();
    var snap = store(cacheKey(id));
    S.ui.loadingAdega = !snap; S.ficha = {}; S.ui.chips = {}; S.navDepth = 0;
    applyAdegaData(snap || { produtos: [], garrafas: [], locais: [], movs: [], alts: [], nomes: [], membros: [], noticias: D.noticias });
    if (snap) S.ui.syncedAt = snap.at;
    if (!sameHash('#/')) { navIntent = 'tab'; location.replace('#/'); }
    else transition('fade', function () { closeLayerNow(); render(); window.scrollTo(0, 0); }, true);
    loadAdega(id).then(function () { if (API.authGen() !== gen) return; S.ui.loadingAdega = false; render(); }).catch(function (e) { if (API.authGen() !== gen) return; S.ui.loadingAdega = false; toast(e.message, { err: true }); render(); });
  });
}

/* ------------------------------------------------------------------ peças de interface */
function thumb(p) {
  var u = fotoUrl(p, true);
  if (u) return '<span class="thumb"><img src="' + esc(u) + '" alt="" loading="lazy" decoding="async"></span>';
  var c = STYLE_COLOR[p.estilo] || (p.secao === 'bar' ? '#A97B4F' : '#8C8379');
  if (p.secao === 'bar' && p.tipo !== 'vinho') {
    return '<span class="thumb stamp" aria-hidden="true"><span class="bar" style="background:' + c + '"></span><span class="ic"><svg viewBox="0 0 24 24" style="stroke:' + c + '"><path d="M7 4h10l-1.2 15.2a1 1 0 0 1-1 .8H9.2a1 1 0 0 1-1-.8z"/><path d="M7.5 10h9"/></svg></span></span>';
  }
  var yr = safra(p) || '—';
  return '<span class="thumb stamp" aria-hidden="true"><span class="bar" style="background:' + c + '"></span><span class="yr">' + esc(yr) + '</span></span>';
}
function wineRow(id, ctx) {
  var p = prod(id), gs = stock(id), j = janela(p);
  var dot = (j.k === 'ultimo' || j.k === 'passou') ? '<i class="jdot" aria-hidden="true"></i><span class="sr">, ' + (j.k === 'ultimo' ? 'último ano da janela de consumo' : 'passou da janela de consumo') + '</span>' : '';
  var lab = locLabel(gs, false), noSafra = !fotoUrl(p, true) && !(p.secao === 'bar' && p.tipo !== 'vinho') && !!safra(p);
  var meta = metaLine(p, ctx, noSafra);
  var rtag = (ctx !== 'avaliacao' && (p.avaliacao === 'Ícone' || p.avaliacao === 'A+')) ? '<span class="rtag">' + esc(p.avaliacao) + '</span>' : '';
  var tags = (lab || rtag) ? '<span class="rtags">' + (lab ? '<span class="loc">' + esc(lab) + '</span>' : '') + rtag + '</span>' : '';
  return '<a class="row" data-k="' + id + '" href="#/v/' + id + '">' + thumb(p) +
    '<span class="info"><span class="nm">' + esc(p.nome) + dot + '</span>' + (meta ? '<span class="meta">' + esc(meta) + '</span>' : '') + tags + '</span>' +
    '<span class="qty" aria-label="' + plural(gs.length, 'garrafa', 'garrafas') + '">' + gs.length + '</span></a>';
}
function topBar(left, title, sub, right, serif) {
  return '<header class="top" id="top"><div class="top-in wrap">' + left +
    '<div class="ttl">' + (serif ? '<h1>' + esc(title) + '</h1>' : '<span class="hello">' + esc(title) + '</span>') + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div>' +
    (right || '') + '</div>' + offlineBar() + '</header>';
}
function btnMenu() { return '<button class="ib" type="button" data-a="menu" aria-label="Abrir menu">' + I.menu + '</button>'; }
function btnBack(fb) { return '<button class="ib" type="button" data-a="back" data-x="' + esc(fb || '#/') + '" aria-label="Voltar">' + I.back + '</button>'; }
function btnSearch() { return '<a class="ib" href="#/busca" aria-label="Buscar">' + I.search + '</a>'; }
function offlineBar() {
  if (!S.ui.offline) return '';
  return '<div class="offline" role="status">' + I.wifi + '<span>Sem internet · mostrando os dados ' + (S.ui.syncedAt ? 'de ' + fmtDate(S.ui.syncedAt) + ', ' + fmtTime(S.ui.syncedAt) : 'salvos neste aparelho') + '</span></div>';
}
function seg(name, opts, cur) {
  return '<div class="seg" role="group" aria-label="Ver por">' + opts.map(function (o) { return '<button type="button" data-a="' + name + '" data-x="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
}
function skeletonRows(n) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="sk" style="height:64px;margin-top:var(--space-2)"></div>'; return s; }
function emptyState(title, text, cta) { return '<div class="empty"><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + (cta || '') + '</div>'; }

/* ------------------------------------------------------------------ telas */
function viewLogin() {
  return '<main class="login wrap"><h1>App Adega</h1>' +
    '<p class="lead">Entre com o e-mail e a senha que você recebeu.</p>' +
    '<form id="login-form" novalidate>' +
    '<label class="fld">E-mail<input id="l-email" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required></label>' +
    '<label class="fld">Senha<span class="pw"><input id="l-senha" name="senha" type="' + (S.ui.showPw ? 'text' : 'password') + '" autocomplete="current-password" required>' +
    '<button type="button" data-a="togglepw" aria-label="' + (S.ui.showPw ? 'Esconder senha' : 'Mostrar senha') + '">' + (S.ui.showPw ? I.eyeoff : I.eye) + '</button></span></label>' +
    (S.ui.loginErr ? '<p class="err" role="alert">' + esc(S.ui.loginErr) + '</p>' : '') +
    '<button class="btn primary block" type="submit"' + (S.ui.loginBusy ? ' disabled' : '') + '>' + (S.ui.loginBusy ? '<span class="spin" aria-hidden="true"></span>Entrando…' : 'Entrar') + '</button>' +
    '</form><p class="foot">Problemas para entrar? Fale com quem administra a sua adega.</p></main>';
}
function viewLoading() {
  return '<header class="top"><div class="top-in wrap"><div class="sk" style="width:44px;height:44px;border-radius:22px"></div><div class="ttl"><div class="sk" style="width:60%;height:20px"></div><div class="sk" style="width:80%;height:13px;margin-top:var(--space-2)"></div></div></div></header>' +
    '<main class="wrap content"><div class="sk" style="height:58px;margin-top:var(--space-2)"></div><div class="tiles"><div class="sk" style="height:70px"></div><div class="sk" style="height:70px"></div><div class="sk" style="height:70px"></div></div>' + skeletonRows(6) + '</main>';
}
function viewMessage(title, text, cta) { return '<main class="wrap login">' + emptyState(title, text, cta) + '</main>'; }

function noticeHtml() {
  var best = null, late = 0;
  X.adega.forEach(function (id) { var p = prod(id), k = janela(p).k; if (k === 'ultimo' && (!best || stock(id).length > stock(best).length)) best = id; if (k === 'passou') late += stock(id).length; });
  if (best) { var p = prod(best), n = stock(best).length; return '<a class="notice" href="#/v/' + best + '">' + I.clock + '<span>' + esc(p.nome) + (p.safra ? ' ' + p.safra : '') + ' está no último ano da janela. ' + (n === 1 ? 'Resta 1 garrafa.' : 'Restam ' + n + ' garrafas.') + '</span><b>Ver</b></a>'; }
  if (late) return '<a class="notice" href="' + hrefGroup('abrir', 'todos') + '">' + I.clock + '<span>' + plural(late, 'garrafa passou', 'garrafas passaram') + ' da janela indicada.</span><b>Ver</b></a>';
  return '';
}
function saudacao() { var h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
function viewHome() {
  var total = countB(X.adega) + countB(X.bar);
  var a = adegaAtual();
  var head = '<header class="top htop" id="top"><div class="top-in wrap">' + btnMenu() +
    '<div class="ttl ctr"><span class="sub">' + esc(a ? a.nome : '') + '</span></div><span class="ib-sp" aria-hidden="true"></span></div>' + offlineBar() + '</header>';
  if (S.ui.loadingAdega) return head + '<main class="wrap content">' + skeletonRows(7) + '</main>';
  if (!X.adega.length && !X.bar.length) {
    return head + '<main class="wrap content">' + emptyState('Nenhuma garrafa ainda', 'Esta adega ainda não tem garrafas cadastradas. A importação da planilha está pendente.',
      canWrite() ? '<button class="btn primary" type="button" data-a="entrada">Registrar a primeira entrada</button>' : '') + '</main>';
  }
  var nome = meuNome();
  var recent = (PREF.buscas || []).slice(0, 3);
  var hero = '<section class="hhero"><h1 class="hello">' + saudacao() + (nome ? ', <em>' + esc(nome) + '</em>' : '') + '</h1>' +
    '<a class="hsearch" href="#/busca" data-a="newq">' + I.search + '<span>Vinho, produtor, nicho…</span></a>' +
    (recent.length ? '<div class="hrecent" aria-label="Buscas recentes">' + recent.map(function (q) { return '<a class="hchip" href="#/busca" data-a="tryq" data-x="' + esc(q) + '"><span>' + esc(q) + '</span></a>'; }).join('') + '</div>' : '') + '</section>';
  var paises = groupsFor('pais', X.adega).filter(function (g) { return g.key !== '—'; }).length;
  var stats = '<div class="hstats"><div><b>' + nfmt(total) + '</b><span>' + (total === 1 ? 'garrafa' : 'garrafas') + '</span></div>' +
    '<div><b>' + nfmt(X.adega.length + X.bar.length) + '</b><span>rótulos</span></div>' +
    '<div><b>' + nfmt(paises) + '</b><span>' + (paises === 1 ? 'país' : 'países') + '</span></div></div>';
  var tipos = groupsFor('tipo', X.adega).length, locais = groupsFor('local', X.adega).length, avals = groupsFor('avaliacao', X.adega).filter(function (g) { return g.key !== '—'; }).length;
  var ex = function (modo, t, s) { return '<a class="hx" href="#/vinhos" data-a="vermodo" data-x="' + modo + '"><b>' + t + '</b><span>' + esc(s) + '</span></a>'; };
  var explorar = X.adega.length ? '<section class="hsec"><h2>Explorar a adega</h2><div class="hxs">' +
    ex('pais', 'País', plural(paises, 'país', 'países')) + ex('tipo', 'Tipo', plural(tipos, 'tipo', 'tipos')) +
    ex('avaliacao', 'Avaliação', plural(avals, 'nível', 'níveis')) + ex('local', 'Local', plural(locais, 'local', 'locais')) + '</div></section>' : '';
  var feed = feedItems(D.movs, []).filter(function (it) { return !it.legado; }).slice(0, 3);
  var movs = feed.length ? '<section class="hsec"><h2>Últimos movimentos<a class="link" href="#/historico">Histórico</a></h2><div class="feed">' + feedHtml(feed, true) + '</div></section>' : '';
  var nd = noticiasDaAdega();
  var news = nd.length ? '<section class="hsec hnews"><h2>Do mundo do vinho' + (nd.length > 3 || (S.me && S.me.is_admin) ? '<a class="link" href="#/noticias">Ver todas</a>' : '') + '</h2><p class="nsub">Ligado ao que está ' + (S.me && S.me.is_admin ? 'nesta adega' : 'na sua adega') + '</p><div class="nlist">' + nd.slice(0, 3).map(function (o) { return newsCard(o); }).join('') + '</div></section>' : '';
  return head + '<main class="wrap content home">' + hero + stats + '<div class="hcols">' + explorar + movs + '</div>' + news + '</main>';
}
function viewVinhos() {
  var head = topBar(btnMenu(), 'Vinhos', plural(countB(X.adega), 'garrafa', 'garrafas') + ' · ' + plural(X.adega.length, 'rótulo', 'rótulos'), btnSearch(), true);
  if (S.ui.loadingAdega) return head + '<main class="wrap content">' + skeletonRows(7) + '</main>';
  if (!X.adega.length) {
    return head + '<main class="wrap content">' + emptyState('Nenhum vinho em estoque', 'Esta adega não tem vinhos em estoque agora.',
      canWrite() ? '<button class="btn primary" type="button" data-a="entrada">Registrar uma entrada</button>' : '') + '</main>';
  }
  var ab = X.adega.filter(function (id) { return paraAbrir(prod(id)); });
  var ic = X.adega.filter(function (id) { return prod(id).avaliacao === 'Ícone'; });
  var ap = X.adega.filter(function (id) { return prod(id).avaliacao === 'A+'; });
  var tiles = '<div class="tiles">' +
    '<a class="tile gold" href="' + hrefGroup('abrir', 'todos') + '"><b>' + countB(ab) + '</b><span>Para abrir logo</span></a>' +
    (ic.length ? '<a class="tile" href="' + hrefGroup('avaliacao', 'Ícone') + '"><b>' + countB(ic) + '</b><span>Ícones</span></a>' : '') +
    (ap.length ? '<a class="tile" href="' + hrefGroup('avaliacao', 'A+') + '"><b>' + countB(ap) + '</b><span>A+</span></a>' : '') + '</div>';
  var mode = S.ui.ver;
  var groups = groupsFor(mode, X.adega);
  var list = '<div class="glist">' + groups.map(function (g) {
    return '<a class="grow" data-k="' + esc(mode + ':' + g.key) + '" href="' + hrefGroup(mode, g.key) + '">' + (g.color ? '<span class="dot" style="background:' + g.color + '"></span>' : '') +
      '<span class="gt"><span class="gn">' + esc(g.label) + '</span></span>' +
      '<span class="gc">' + nfmt(g.n) + '<span class="sr"> ' + (g.n === 1 ? 'garrafa' : 'garrafas') + '</span></span><span class="chev">' + I.chev + '</span></a>';
  }).join('') + '</div>';
  return head + '<main class="wrap content">' + (X.adega.length ? tiles : '') +
    '<p class="sect-label">Vinhos · ' + plural(countB(X.adega), 'garrafa', 'garrafas') + '</p>' +
    seg('ver', [['pais', 'País'], ['avaliacao', 'Avaliação'], ['tipo', 'Tipo'], ['local', 'Local']], mode) + (X.adega.length ? list : '<p class="hint" style="padding:var(--space-4) var(--space-1)">Nenhum vinho em estoque.</p>') + '</main>';
}
function viewBar() {
  var a = adegaAtual();
  var head = topBar(btnMenu(), 'Bar e outros', plural(countB(X.bar), 'garrafa', 'garrafas') + ' · ' + plural(X.bar.length, 'item', 'itens'), btnSearch(), true);
  if (!X.bar.length) return head + '<main class="wrap content">' + emptyState('Bar vazio', 'Nenhum destilado ou outro item cadastrado em ' + (a ? a.nome : 'esta adega') + '.', canWrite() ? '<button class="btn primary" type="button" data-a="entrada" data-x="bar">Registrar entrada no bar</button>' : '') + '</main>';
  var mode = S.ui.barVer;
  var groups = groupsFor(mode, X.bar);
  return head + '<main class="wrap content"><p class="sect-label" style="margin-top:var(--space-4)">Ver por</p>' + seg('barver', [['cat', 'Categoria'], ['local', 'Local']], mode) +
    '<div class="glist">' + groups.map(function (g) {
      return '<a class="grow" data-k="' + esc(mode + ':' + g.key) + '" href="' + hrefGroup(mode, g.key, 'bar') + '"><span class="gt"><span class="gn">' + esc(g.label) + '</span></span><span class="gc">' + nfmt(g.n) + '<span class="sr"> ' + (g.n === 1 ? 'garrafa' : 'garrafas') + '</span></span><span class="chev">' + I.chev + '</span></a>';
    }).join('') + '</div></main>';
}
function viewGroup(r) {
  var bar = r.secao === 'bar';
  var pool = bar ? X.bar : X.adega;
  var ids = idsInGroup(r.modo, r.chave, pool);
  var title = groupTitle(r.modo, r.chave);
  var volta = r.modo === 'regiao' ? hrefGroup('pais', lerChaveRegiao(r.chave).pais) : bar ? '#/bar' : '#/vinhos';
  var head = topBar(btnBack(volta), title, plural(ids.length, bar ? 'item' : 'rótulo', bar ? 'itens' : 'rótulos') + ' · ' + plural(countB(ids), 'garrafa', 'garrafas'), btnSearch(), true);
  if (!ids.length) return head + '<main class="wrap content">' + emptyState('Nada por aqui', 'Não há garrafas em estoque neste grupo agora.') + '</main>';
  // dentro de um país com mais de uma região: a mesma lista por tipo, ou as regiões
  var regs = r.modo === 'pais' ? groupsFor('regiao', ids) : [], temRegs = regs.length > 1;
  var verPais = temRegs ? seg('verpais', [['tipo', 'Tipo'], ['regiao', 'Região']], S.ui.verPais) : '';
  if (temRegs && S.ui.verPais === 'regiao') {
    return head + '<main class="wrap content">' + verPais + '<div class="glist">' + regs.map(function (g) {
      var subs = groupsFor('sub', g.ids).filter(function (x) { return x.key !== '—'; }).map(function (x) { return x.label; });
      return '<a class="grow" data-k="' + esc('regiao:' + g.key) + '" href="' + hrefGroup('regiao', g.key) + '"><span class="gt"><span class="gn">' + esc(g.label) + '</span>' +
        (subs.length ? '<span class="gs">' + esc(subs.slice(0, 3).join(', ') + (subs.length > 3 ? ' e mais ' + (subs.length - 3) : '')) + '</span>' : '') + '</span>' +
        '<span class="gc">' + nfmt(g.n) + '<span class="sr"> ' + (g.n === 1 ? 'garrafa' : 'garrafas') + '</span></span><span class="chev">' + I.chev + '</span></a>';
    }).join('') + '</div></main>';
  }
  var ck = routeKey(r), chip = S.ui.chips[ck] || 'todos';
  var chips = [['todos', 'Todos · ' + countB(ids)]];
  if (!bar && r.modo !== 'avaliacao') escala().forEach(function (e) { var f = ids.filter(function (id) { return prod(id).avaliacao === e; }); if (f.length) chips.push(['a:' + e, e + ' · ' + countB(f)]); });
  if (!bar && r.modo !== 'tipo') STYLE_ORDER.forEach(function (e) { var f = ids.filter(function (id) { return prod(id).estilo === e; }); if (f.length) chips.push(['t:' + e, STYLE_NAME[e] + ' · ' + countB(f)]); });
  if (!chips.some(function (c) { return c[0] === chip; })) chip = 'todos';
  var shown = ids.filter(function (id) { var p = prod(id); if (chip === 'todos') return true; if (chip.indexOf('a:') === 0) return p.avaliacao === chip.slice(2); if (chip.indexOf('t:') === 0) return p.estilo === chip.slice(2); return true; });
  var ord = S.ui.ord || 'padrao';
  var podeOrd = shown.length >= 2 && r.modo !== 'abrir' && !(r.modo === 'local' && r.chave.charAt(0) === 'n');
  var ordBar = podeOrd ? '<div class="sortbar" role="group" aria-label="Ordenar lista"><span>Ordenar</span>' +
    [['padrao', 'Padrão'], ['safra', 'Safra'], ['avaliacao', 'Avaliação'], ['qtd', 'Qtd']].filter(function (o) { return !(bar && o[0] === 'avaliacao'); })
      .map(function (o) { return '<button type="button" data-a="ord" data-x="' + o[0] + '" aria-pressed="' + (ord === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' : '';
  var sections = [];
  if (r.modo === 'abrir') {
    var ul = shown.filter(function (id) { return janela(prod(id)).k === 'ultimo'; }), ps = shown.filter(function (id) { return janela(prod(id)).k === 'passou'; });
    ps.sort(function (a, b) { return (prod(a).janela_fim || 0) - (prod(b).janela_fim || 0) || cmp(prod(a).nome, prod(b).nome); });
    if (ul.length) sections.push({ t: 'Último ano da janela', ids: sortProducts(ul), gold: true });
    if (ps.length) sections.push({ t: 'Passaram da janela', ids: ps });
  } else if (r.modo === 'pais') {
    groupsFor('tipo', shown).forEach(function (g) { sections.push({ t: g.label, ids: ordenaGrupo(g.ids, ord) }); });
  } else if (r.modo === 'regiao') {
    var porSub = groupsFor('sub', ids).some(function (g) { return g.key !== '—'; });
    groupsFor(porSub ? 'sub' : 'tipo', shown).forEach(function (g) { sections.push({ t: g.label, ids: ordenaGrupo(g.ids, ord) }); });
  } else if (r.modo === 'local' && r.chave.charAt(0) === 'n') {
    sections.push({ t: null, ids: shown.slice().sort(function (a, b) { return firstNicho(a) - firstNicho(b) || cmp(prod(a).nome, prod(b).nome); }) });
  } else if (bar || r.modo === 'local') {
    sections.push({ t: null, ids: ordenaGrupo(shown, ord) });
  } else {
    groupsFor('pais', shown).forEach(function (g) { sections.push({ t: g.label, ids: ordenaGrupo(g.ids, ord) }); });
  }
  var ctx = r.modo === 'pais' || r.modo === 'regiao' || r.modo === 'avaliacao' ? r.modo : (bar ? 'cat' : '');
  var body = sections.map(function (s) {
    return (s.t ? '<div class="sub-h" data-k="h:' + esc(s.t) + '"><h2 class="' + (s.gold ? 'gold' : '') + '">' + esc(s.t) + '</h2><span>' + plural(countB(s.ids), 'garrafa', 'garrafas') + '</span></div>' : '<div style="height:10px"></div>') +
      '<div class="list" data-k="l:' + esc(s.t || '') + '">' + s.ids.map(function (id) { return wineRow(id, ctx); }).join('') + '</div>';
  }).join('');
  return head + '<main class="wrap content">' + verPais + (chips.length > 2 ? '<div class="chips" role="group" aria-label="Filtros">' + chips.map(function (c) { return '<button class="chip" type="button" data-a="chip" data-x="' + esc(c[0]) + '" data-ck="' + esc(ck) + '" aria-pressed="' + (chip === c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') + '</div>' : '') + ordBar + body + '</main>';
}
function feedIcon(t) {
  if (t === 'consumo') return '<span class="ico c">' + I.glass + '</span>';
  if (t === 'entrada') return '<span class="ico e">' + I.plus + '</span>';
  if (t === 'desfeito') return '<span class="ico">' + I.undo + '</span>';
  if (t === 'mudanca_local') return '<span class="ico mv">' + I.move + '</span>';
  return '<span class="ico">' + I.edit + '</span>';
}
var CAMPO_NOME = { pontuacoes: 'pontuação', nome: 'nome', produtor: 'produtor', pais: 'país', regiao: 'região', estilo: 'tipo', categoria: 'categoria', safra: 'safra', sem_safra: 'safra', volume_ml: 'volume', janela_inicio: 'janela', janela_fim: 'janela', avaliacao: 'avaliação', notas: 'notas', foto_path: 'foto', marcador: 'marcador' };
function feedItems(movs, alts, opts) {
  opts = opts || {};
  var items = [];
  var gp = function (gid) { var g = D.garrafas.get(gid); return g ? g.produto_id : null; };
  var lastKey = null, last = null;
  movs.forEach(function (m) {
    if (m.nota === NOTA_IMPORT && !opts.withImport) return;
    var pid = gp(m.garrafa_id); if (!pid) return;
    var tipo = (m.tipo === 'entrada' && /desfeito/i.test(m.nota || '')) || (m.tipo === 'mudanca_local' && /desfeita/i.test(m.nota || '')) ? 'desfeito' : m.tipo;
    var key = m.nota === NOTA_IMPORT ? 'imp|' + pid : [tipo, pid, m.usuario_id, (m.criado_em || '').slice(0, 16), m.nota || ''].join('|');
    if (tipo === 'entrada' && key === lastKey) { last.n++; if (m.para_local_id) last.paras.push(m.para_local_id); return; }
    last = { kind: 'mov', tipo: tipo, m: m, pid: pid, n: 1, at: m.criado_em, paras: m.para_local_id ? [m.para_local_id] : [], legado: m.nota === NOTA_LEGADO, imp: m.nota === NOTA_IMPORT };
    items.push(last); lastKey = key;
  });
  alts.forEach(function (a) { items.push({ kind: 'alt', a: a, pid: a.produto_id, at: a.criado_em }); });
  items.sort(function (x, y) { if (!!x.legado !== !!y.legado) return x.legado ? 1 : -1; return x.at < y.at ? 1 : x.at > y.at ? -1 : 0; });
  return items;
}
function feedHtml(items, showName) {
  var html = '', curDay = null;
  items.forEach(function (it, idx) {
    var p = prod(it.pid); if (!p) return;
    var dl = it.legado ? 'Planilha antiga, sem data' : dayLabel(it.at);
    if (showName && dl !== curDay) { html += '<div class="day" data-k="d:' + esc(dl) + idx + '">' + esc(dl) + '</div>'; curDay = dl; }
    var nm = showName ? '<b>' + esc(p.nome) + (p.safra ? ' ' + p.safra : '') + '</b> · ' : '';
    var t, meta = [], who, noAuthor = it.legado || it.imp;
    var when = it.legado ? (showName ? '' : 'sem data') : (showName ? fmtTime(it.at) : fmtDate(it.at));
    if (it.kind === 'alt') {
      var cs = []; (it.a.campos || []).forEach(function (c) { var n = CAMPO_NOME[c] || c; if (cs.indexOf(n) < 0) cs.push(n); });
      t = nm + 'Edição: ' + esc(cs.join(', ')); who = it.a.usuario_id;
    } else {
      var m = it.m; who = m.usuario_id;
      var deL = m.de_local_id ? D.locais.get(m.de_local_id) : null, paraL = m.para_local_id ? D.locais.get(m.para_local_id) : null;
      if (it.tipo === 'consumo') {
        t = nm + 'Garrafa aberta';
        if (deL) meta.push('saiu ' + deLoc(deL));
        if (m.ocasiao) meta.push(m.ocasiao);
        if (m.com_quem) meta.push('com ' + m.com_quem);
        if (it.legado) meta.push('registrado na planilha antiga');
        else if (m.nota) meta.push('“' + m.nota + '”');
        if (!it.legado && m.ocorrido_em && m.criado_em && m.ocorrido_em.slice(0, 10) !== m.criado_em.slice(0, 10)) meta.push('aberta em ' + fmtDate(m.ocorrido_em));
      }
      else if (it.tipo === 'desfeito') { t = nm + (m.tipo === 'entrada' ? 'Consumo desfeito' : 'Mudança desfeita'); if (paraL) meta.push('voltou ' + paraLoc(paraL)); }
      else if (it.tipo === 'entrada') {
        t = nm + (it.imp ? 'Importação da planilha' : 'Entrada de ' + plural(it.n, 'garrafa', 'garrafas'));
        if (it.imp) meta.push(plural(it.n, 'garrafa', 'garrafas'));
        if (it.paras.length) meta.push(locIdsLabel(it.paras));
      }
      else if (it.tipo === 'mudanca_local') { t = nm + 'Mudou de lugar'; meta.push((deL ? locName(deL) : 'Sem local') + ' → ' + (paraL ? locName(paraL) : 'sem local')); }
      else t = nm + it.tipo;
    }
    if (!noAuthor) meta.push('por ' + nomeUsuario(who));
    var tag = showName ? 'a' : 'div';
    html += '<' + tag + ' class="fi" data-k="f:' + (it.kind === 'alt' ? it.a.id : it.m.id) + '"' + (showName ? ' href="#/v/' + it.pid + '"' : '') + '>' + feedIcon(it.kind === 'alt' ? 'edit' : it.tipo) + '<span class="t">' + t + '</span><span class="d">' + esc(when) + '</span><span class="m">' + esc(meta.join(' · ')) + '</span></' + tag + '>';
  });
  return html;
}
function winLabel(pos, txt, cls) {
  var tx = pos < 8 ? '0' : pos > 92 ? '-100%' : '-50%';
  return '<span' + (cls ? ' class="' + cls + '"' : '') + ' style="left:' + pos.toFixed(1) + '%;transform:translateX(' + tx + ')">' + esc(txt) + '</span>';
}
function viewFicha(id, inDetail) {
  var p = prod(id);
  var hTag = inDetail ? 'div' : 'header', hId = inDetail ? 'dtop' : 'top';
  var mOpen = inDetail ? '<section aria-label="Ficha" class="wrap content' : '<main class="wrap content';
  var mClose = inDetail ? '</section>' : '</main>';
  if (!p) return '<' + hTag + ' class="top" id="' + hId + '"><div class="top-in wrap">' + (inDetail ? '<button class="ib" type="button" data-a="back" data-x="#/" aria-label="Fechar ficha">' + I.close + '</button>' : btnBack('#/')) + '<div class="ttl"><h1>Não encontrado</h1></div></div>' + offlineBar() + '</' + hTag + '>' + mOpen + '">' + emptyState('Item não encontrado', 'Ele pode ter sido removido ou pertence a outra adega.') + mClose;
  var gs = stock(id), j = janela(p), fx = S.ficha[id];
  var write = canWrite();
  var rating = p.avaliacao ? '<span class="badge ' + (p.avaliacao === 'Ícone' || p.avaliacao === 'A+' ? 'gold' : '') + '">' + esc(p.avaliacao) + '</span>' : '';
  var line2 = [p.produtor, [p.regiao, p.pais].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
  var line3 = [safra(p), p.secao === 'bar' ? p.categoria : STYLE_ONE[p.estilo], p.volume_ml ? (p.volume_ml >= 1000 ? (p.volume_ml / 1000).toLocaleString('pt-BR') + ' L' : p.volume_ml + ' ml') : ''].filter(Boolean).join(' · ');
  var u = fotoUrl(p);
  var photo = u
    ? '<button class="photo" type="button" data-a="foto" data-x="' + id + '" aria-label="Ampliar foto"><img src="' + esc(u) + '" alt="Foto da garrafa"></button>'
    : (write ? '<button class="photo photo-add" type="button" data-a="foto" data-x="' + id + '">' + I.camera + '<span>Adicionar foto do rótulo</span></button>' : '');
  var groups = locGroups(gs);
  var slots = gs.length ? '<div class="slots">' + groups.map(function (g) { var L = g.L; var nm = !L ? 'Sem local' : (isNicho(L) ? pad(nichoNum(L)) : L.nome); return '<span class="slot">' + esc(nm) + (g.gs.length > 1 ? '<small>×' + g.gs.length + '</small>' : '') + '</span>'; }).join('') + '</div>' : '<p>Nenhuma garrafa em estoque.</p>';
  var obs = gs.filter(function (g) { return g.observacao; }).map(function (g) { return slotName(g) + ': ' + g.observacao; });
  var win = '';
  if (j.k !== 'na') {
    var bar = '';
    if (p.janela_inicio && p.janela_fim && p.janela_fim > p.janela_inicio) {
      var lo = Math.min(p.janela_inicio, YEAR) - 1, hi = Math.max(p.janela_fim, YEAR) + 1, span = hi - lo;
      var f0 = (p.janela_inicio - lo) / span * 100, f1 = (p.janela_fim - lo) / span * 100, nw = (YEAR - lo) / span * 100;
      var yStep = span > 20 ? 5 : span > 10 ? 2 : 1, tstep = (yStep / span * 100).toFixed(2) + '%';
      bar = '<div class="win" role="img" aria-label="' + esc('Janela de ' + p.janela_inicio + ' a ' + p.janela_fim + '; hoje é ' + YEAR) + '"><div class="wl">' + winLabel(nw, 'hoje', 'now-l') + '</div>' +
        '<div class="track" style="--tstep:' + tstep + '"><span class="fill" style="left:' + f0.toFixed(1) + '%;width:' + (f1 - f0).toFixed(1) + '%;background:' + (j.k === 'passou' || j.k === 'ultimo' ? 'var(--gold-ui)' : j.k === 'guardar' ? 'var(--blue)' : 'var(--ok)') + '"></span><span class="now" style="left:' + nw.toFixed(1) + '%"></span></div>' +
        '<div class="wl">' + (f1 - f0 < 16 ? winLabel((f0 + f1) / 2, p.janela_inicio + '–' + p.janela_fim) : winLabel(f0, p.janela_inicio) + winLabel(f1, p.janela_fim)) + '</div></div>';
    }
    win = '<section class="sec"><div class="sec-h"><h2>Janela de consumo</h2><span class="jinfo">' + esc(j.f) + '</span></div>' + bar +
      (!p.janela_inicio && !p.janela_fim ? '<p>' + (fx && fx.extra && fx.extra.guarda_original ? 'Na planilha: “' + esc(fx.extra.guarda_original) + '”. ' : '') + 'Sem janela cadastrada.' + (write ? ' Dá para informar em Editar.' : '') + '</p>' : (!p.janela_inicio ? '<p>Início da janela não informado.</p>' : '')) + '</section>';
  }
  var sc = (p.pontuacoes || []).map(function (x) { return esc(x.nota + ' · ' + (x.fonte || x.sigla || '')); }).join('<br>');
  var precos = gs.filter(function (g) { return g.preco_pago != null; }).map(function (g) { return money(g.preco_pago, g.preco_moeda); });
  var kv = '<div class="kv">' +
    '<div><span>Pontuação</span>' + (sc || '<em>não informada</em>') + '</div>' +
    '<div><span>Preço pago</span>' + (precos.length ? esc(precos[0]) + ' por garrafa' : '<em>não informado</em>') + '</div>' +
    (p.uvas && p.uvas.length ? '<div class="full"><span>Uvas</span>' + esc(p.uvas.join(', ')) + '</div>' : '') +
    (p.notas ? '<div class="full"><span>Notas</span><span class="notas-txt">' + esc(p.notas) + '</span></div>' : '') +
    (obs.length ? '<div class="full"><span>Observações</span>' + esc(obs.join(' · ')) + '</div>' : '') +
    (p.marcador ? '<div class="full"><span>Marcador da planilha</span>' + esc(p.marcador) + '</div>' : '') +
    (fx && fx.extra && fx.extra.safra_original ? '<div class="full"><span>Safra na planilha</span>' + esc(fx.extra.safra_original) + '</div>' : '') + '</div>';
  var movs = fx ? fx.movs : D.movs.filter(function (m) { var g = D.garrafas.get(m.garrafa_id); return g && g.produto_id === id; });
  var alts = fx ? fx.alts : D.alts.filter(function (a) { return a.produto_id === id; });
  var items = feedItems(movs, alts, { withImport: true });
  var hist = items.length ? '<div class="feed">' + feedHtml(items, false) + '</div>' : (fx ? '<p>Nenhum registro ainda.</p>' : '<div class="sk" style="height:48px"></div>');
  var right = write ? '<button class="pill" type="button" data-a="editar" data-x="' + id + '">' + I.edit + 'Editar</button>' : '';
  var actions = fichaActions(id);
  var leftBtn = inDetail
    ? '<button class="ib" type="button" data-a="back" data-x="' + (p.secao === 'bar' ? '#/bar' : '#/vinhos') + '" aria-label="Fechar ficha">' + I.close + '</button>'
    : btnBack(p.secao === 'bar' ? '#/bar' : '#/vinhos');
  return '<' + hTag + ' class="top" id="' + hId + '"><div class="top-in wrap">' + leftBtn + '<div class="ttl"><span class="h1" aria-hidden="true">' + esc(p.nome) + (p.safra ? ' ' + p.safra : '') + '</span></div>' + right + '</div>' + offlineBar() + '</' + hTag + '>' +
    mOpen + (actions ? ' has-actions' : '') + '"><section class="hero' + (u ? '' : ' no-photo') + '">' + (u ? photo : '') + '<div class="info">' + rating + '<h1>' + esc(p.nome) + '</h1>' + (line2 ? '<p class="m">' + esc(line2) + '</p>' : '') + '<p>' + esc(line3) + '</p></div>' + (u ? '' : photo) + '</section>' +
    '<section class="sec"><div class="sec-h"><h2>' + plural(gs.length, 'garrafa', 'garrafas') + (gs.length ? ' · ' + esc(locLabel(gs, true)) : '') + '</h2>' + (write ? '<button class="link" type="button" data-a="adicionar" data-x="' + id + '">+ Adicionar</button>' : '') + '</div>' + slots + '</section>' +
    win + '<section class="sec">' + kv + (S.me && S.me.is_admin && p.secao !== 'bar' ? (D.ia.some(function (x) { return x.produto_id === id; })
      ? '<a class="link" href="#/ia" style="align-self:flex-start">' + plural(D.ia.filter(function (x) { return x.produto_id === id; }).length, 'sugestão da IA', 'sugestões da IA') + ' para aprovar</a>'
      : '<button class="link" type="button" data-a="pediria" data-x="' + id + '" style="align-self:flex-start">Pedir sugestões da IA</button>') : '') + '</section>' +
    '<section class="sec"><h2>Histórico</h2>' + hist + '</section>' +
    (canManage() ? '<section class="sec"><button class="link" type="button" data-a="excluir" data-x="' + id + '" style="align-self:flex-start;color:var(--wine-fg)">Excluir garrafa ou rótulo</button></section>' : '') +
    (!canWrite() ? '<p class="hint" style="padding:var(--space-2) 0 var(--space-5)">Seu acesso é somente de consulta.</p>' : '') + mClose;
}
function fichaActions(id) {
  var p = prod(id);
  if (!p || !canWrite() || !stock(id).length) return '';
  return '<div class="actions"><button class="btn primary" type="button" data-a="consumir" data-x="' + id + '">Abrir uma garrafa</button><button class="btn" type="button" data-a="mover" data-x="' + id + '">Mover</button></div>';
}
/* busca: realce do termo, tolerância a erro de digitação e resultados agrupados */
function hl(text, q) {
  text = String(text == null ? '' : text);
  var toks = String(q || '').split(/\s+/).filter(function (t) { return t.length >= 2; });
  if (!toks.length) return esc(text);
  var map = [], n = '';
  for (var i = 0; i < text.length; i++) { var c = norm(text[i]); for (var k = 0; k < c.length; k++) { n += c[k]; map.push(i); } }
  var on = new Array(text.length);
  toks.forEach(function (t) { var at = n.indexOf(t); if (at < 0) return; for (var x = at; x < at + t.length; x++) on[map[x]] = true; });
  var out = '', open = false;
  for (var j = 0; j < text.length; j++) {
    if (on[j] && !open) { out += '<em class="hl">'; open = true; }
    if (!on[j] && open) { out += '</em>'; open = false; }
    out += esc(text[j]);
  }
  return out + (open ? '</em>' : '');
}
function dist1(a, b) {
  var la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  var i = 0, j = 0, e = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
  }
  return e + (la - i) + (lb - j) <= 1;
}
function buscar(q) {
  var res = [], qNorm = normQ(q), qn = qNorm.replace(/^nichos?\s*/, ''), isNum = /^\d{1,4}$/.test(qn);
  var toks = qNorm.split(/\s+/).filter(Boolean);
  var ocas = new Map();
  D.movs.forEach(function (m) { if (m.ocasiao || m.com_quem || (m.nota && m.nota !== NOTA_IMPORT)) { var g = D.garrafas.get(m.garrafa_id); if (g) { var t = normQ([m.ocasiao, m.com_quem, m.nota].join(' ')); ocas.set(g.produto_id, (ocas.get(g.produto_id) || '') + ' ' + t); } } });
  function campos(p) {
    var uvas = Array.isArray(p.uvas) ? p.uvas.join(' ') : (p.uvas || '');
    var pts = (p.pontuacoes || []).map(function (x) { return [x.nota, x.fonte || x.sigla].filter(Boolean).join(' '); }).join(' ');
    return [['nome', p.nome], ['produtor', p.produtor], ['região', p.regiao], ['país', p.pais], ['tipo', STYLE_ONE[p.estilo] || p.categoria], ['categoria', p.categoria], ['uvas', uvas], ['pontuação', pts], ['notas', p.notas]];
  }
  function passo(aprox) {
    D.produtos.forEach(function (p) {
      var gs = stock(p.id), hit = null, f = campos(p), k;
      if (!aprox) {
        if (isNum) {
          var n = parseInt(qn, 10);
          if (gs.some(function (g) { var L = locOf(g); return isNicho(L) && nichoNum(L) === n; })) hit = 'nicho';
          else if (qn.length === 4 && p.safra === n) hit = 'safra';
        }
        if (!hit) for (k = 0; k < f.length; k++) if (f[k][1] && normQ(f[k][1]).indexOf(qNorm) >= 0) { hit = f[k][0]; break; }
        if (!hit && toks.length > 1) {
          var tudo = normQ(f.map(function (x) { return x[1] || ''; }).join(' ') + ' ' + (p.safra || ''));
          if (toks.every(function (t) { return tudo.indexOf(t) >= 0; })) { for (k = 0; k < f.length; k++) if (f[k][1] && normQ(f[k][1]).indexOf(toks[0]) >= 0) { hit = f[k][0]; break; } hit = hit || 'safra'; }
        }
        if (!hit && gs.some(function (g) { var L = locOf(g); return L && !isNicho(L) && normQ(L.nome).indexOf(qNorm) >= 0; })) hit = 'local';
        if (!hit && (ocas.get(p.id) || '').indexOf(qNorm) >= 0) hit = 'histórico';
      } else {
        for (k = 0; k < 4 && !hit; k++) {
          var ws = normQ(f[k][1] || '').split(/[^a-z0-9]+/).filter(Boolean);
          if (toks.every(function (t) { return t.length < 4 ? ws.indexOf(t) >= 0 : ws.some(function (w) { return dist1(t, w) || (t.length >= 5 && dist1(t, w.slice(0, t.length))); }); })) hit = f[k][0];
        }
      }
      if (hit) res.push({ id: p.id, h: hit, n: gs.length });
    });
  }
  passo(false);
  var aprox = false;
  if (!res.length && !isNum && qNorm.length >= 4) { passo(true); aprox = res.length > 0; }
  res.sort(function (a, b) { return ((b.h === 'nome') - (a.h === 'nome')) || cmp(prod(a.id).nome, prod(b.id).nome) || (prod(a.id).safra || 0) - (prod(b.id).safra || 0); });
  var grupos = [];
  if (!isNum && qNorm.length >= 2) {
    var add = function (modo, tipo, pool, secao) {
      groupsFor(modo, pool).forEach(function (g) {
        if (g.key === '—' || g.key === 'none' || (modo === 'local' && g.key.indexOf('a:') !== 0)) return;
        if (normQ(g.label).indexOf(qNorm) >= 0) grupos.push({ label: g.label, tipo: tipo, n: g.n, href: hrefGroup(modo, g.key, secao) });
      });
    };
    add('pais', 'país', X.adega); add('tipo', 'tipo de vinho', X.adega); add('avaliacao', 'avaliação', X.adega); add('local', 'local', X.adega); add('cat', 'categoria do bar', X.bar, 'bar');
  }
  return { estoque: res.filter(function (r) { return r.n > 0; }), fora: res.filter(function (r) { return !r.n; }), grupos: grupos.slice(0, 4), aprox: aprox };
}
function viewBusca() {
  var q = norm(S.ui.q).trim();
  var head = '<header class="top" id="top"><h1 class="sr">Buscar na adega</h1><div class="top-in wrap"><label class="search">' + I.search + '<span class="sr">Buscar na adega</span><input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Vinho, produtor, nicho, nota…" value="' + esc(S.ui.q) + '"></label><button class="pill" type="button" style="border:0;background:none;padding:0 var(--space-1)" data-a="back" data-x="#/">Cancelar</button></div>' + offlineBar() + '</header>';
  var body;
  if (!q) {
    var all = X.adega.concat(X.bar), nsl = 0, ret = null, nret = 0;
    D.locais.forEach(function (L) { if (/^retirada/i.test(L.nome)) ret = L; });
    D.garrafas.forEach(function (g) { if (g.status !== 'em_estoque') return; if (!g.local_id) nsl++; if (ret && g.local_id === ret.id) nret++; });
    var recent = (PREF.buscas || []).slice(0, 5);
    body = '<p class="hint" style="margin:var(--space-1) 0 var(--space-4)">Busca em tudo: nome, produtor, região, país, tipo, safra, nicho, local, notas e ocasiões de consumo.</p>' +
      '<p class="sect-label" style="margin-top:0">Atalhos</p><div class="tiles" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      '<a class="tile gold" href="' + hrefGroup('abrir', 'todos') + '"><b>' + countB(X.adega.filter(function (id) { return paraAbrir(prod(id)); })) + '</b><span>Para abrir logo</span></a>' +
      (ret ? '<a class="tile" href="' + hrefGroup('local', 'a:' + ret.id) + '"><b>' + nret + '</b><span>' + esc(ret.nome) + '</span></a>' : '') +
      '<a class="tile" href="' + hrefGroup('local', 'none') + '"><b>' + nsl + '</b><span>Sem local</span></a>' +
      '<a class="tile" href="#/historico"><b>' + I.clock + '</b><span>Histórico</span></a></div>' +
      (recent.length ? '<p class="sect-label">Buscas recentes</p>' + recent.map(function (s) { return '<button class="res" type="button" data-a="try" data-x="' + esc(s) + '" style="grid-template-columns:1fr"><span class="meta" style="font-size:15px;color:var(--fg)">' + esc(s) + '</span></button>'; }).join('') : '');
  } else {
    var R = buscar(q);
    var filtro = (S.ui.qf === 'fora' || !R.estoque.length) && R.fora.length ? 'fora' : 'estoque';
    var lista = filtro === 'fora' ? R.fora : R.estoque;
    var tot = R.estoque.reduce(function (s, r) { return s + r.n; }, 0);
    var chips = R.fora.length ? '<div class="qf" role="group" aria-label="Filtrar resultados">' +
      '<button class="chip" type="button" data-a="qf" data-x="estoque" aria-pressed="' + (filtro === 'estoque') + '">Em estoque · ' + R.estoque.length + '</button>' +
      '<button class="chip" type="button" data-a="qf" data-x="fora" aria-pressed="' + (filtro === 'fora') + '">Já consumidos · ' + R.fora.length + '</button></div>' : '';
    var atalhos = R.grupos.length ? '<p class="sect-label">Atalhos</p><div class="scs">' + R.grupos.map(function (g) {
      return '<a class="sc" data-k="g:' + esc(g.href) + '" href="' + g.href + '" data-a="savequery"><span class="sct"><span class="scn">' + hl(g.label, q) + '</span><span class="sck">' + esc(g.tipo) + '</span></span><span class="gc">' + nfmt(g.n) + '</span><span class="chev">' + I.chev + '</span></a>';
    }).join('') + '</div>' : '';
    var rows = lista.slice(0, 80).map(function (r) {
      var p = prod(r.id), gs = stock(r.id), j = janela(p);
      var flag = !gs.length ? '' : j.k === 'ultimo' ? ' · <span class="flag">último ano</span>' : j.k === 'passou' ? ' · <span class="flag late">passou da janela</span>' : j.k === 'ponto' ? ' · <span class="flag ok">no ponto</span>' : '';
      var onde = r.h === 'nome' ? '' : ' · <mark>' + esc(r.h) + '</mark>';
      var extra = r.h === 'produtor' && p.produtor ? hl(p.produtor, q) : r.h === 'região' && p.regiao ? hl(p.regiao, q) : '';
      return '<a class="res w" data-k="r:' + r.id + '" href="#/v/' + r.id + '" data-a="savequery">' + thumb(p) +
        '<span class="info"><span class="nm">' + hl(p.nome, q) + (safra(p) ? ' <span>' + esc(safra(p)) + '</span>' : '') + '</span>' +
        (extra ? '<span class="ex">' + extra + '</span>' : '') +
        '<span class="meta">' + esc([p.avaliacao, gs.length ? locLabel(gs, true) : 'sem estoque'].filter(Boolean).join(' · ')) + flag + onde + '</span></span>' +
        '<span class="q">' + (r.n || '') + '</span></a>';
    }).join('');
    var titulo = filtro === 'fora' ? plural(R.fora.length, 'rótulo já consumido', 'rótulos já consumidos') : plural(R.estoque.length, 'resultado', 'resultados') + ' · ' + plural(tot, 'garrafa', 'garrafas');
    if (!R.estoque.length && !R.fora.length && !R.grupos.length) body = emptyState('Nada encontrado', 'Nada para “' + S.ui.q + '”. Tente o produtor, a região ou o número do nicho.');
    else body = chips + atalhos +
      (lista.length ? '<p class="sect-label"' + (atalhos || chips ? '' : ' style="margin-top:var(--space-1)"') + '>' + titulo + (R.aprox ? ' · grafia parecida' : '') + '</p>' + rows +
        (lista.length > 80 ? '<p class="hint">Mostrando 80 de ' + lista.length + '. Refine a busca.</p>' : '')
        : '<p class="hint" style="padding:var(--space-4) 0">Nenhum item em estoque para “' + esc(S.ui.q) + '”.' + (R.fora.length ? ' Veja em “Já consumidos”.' : '') + '</p>');
  }
  return head + '<main class="wrap content">' + body + '</main>';
}
function viewPainel() {
  var A = X.adega, B = X.bar, nA = countB(A), nB = countB(B);
  var ic = A.filter(function (id) { return prod(id).avaliacao === 'Ícone'; }), ap = A.filter(function (id) { return prod(id).avaliacao === 'A+'; });
  var head = topBar(btnMenu(), 'Painel', (adegaAtual() || {}).nome, '', true);
  var w = { ponto: 0, ultimo: 0, passou: 0, guardar: 0, sem: 0 };
  A.forEach(function (id) { var k = janela(prod(id)).k; if (w[k] != null) w[k] += stock(id).length; });
  var segs = [['ponto', 'var(--ok)', 'no ponto'], ['ultimo', 'var(--gold-ui)', 'último ano'], ['passou', 'var(--wine)', 'passaram'], ['guardar', 'var(--blue)', 'a guardar'], ['sem', 'var(--faint)', 'sem janela']];
  var ringsH = segs.map(function (s) {
    var v = w[s[0]]; if (!v) return '';
    var pct = Math.round(100 * v / (nA || 1)), c = 100.53, d = (c * v / (nA || 1)).toFixed(1);
    return '<div class="ring-it"><svg class="ring-svg" viewBox="0 0 40 40" aria-hidden="true"><circle class="rk" cx="20" cy="20" r="16"/><circle class="rv" cx="20" cy="20" r="16" style="stroke:' + s[1] + '" stroke-dasharray="' + d + ' ' + c + '"/></svg><div class="ring-meta"><b>' + nfmt(v) + '<small>' + pct + '%</small></b><span>' + s[2] + '</span></div></div>';
  }).join('');
  var gp = groupsFor('pais', A).sort(function (a, b) { return b.n - a.n; }).slice(0, 8), mx = gp.length ? gp[0].n : 1;
  var bars = gp.map(function (g) { return '<a class="brow" href="' + hrefGroup('pais', g.key) + '"><span>' + esc(g.label) + '</span><span class="t"><i style="width:' + (100 * g.n / mx).toFixed(1) + '%"></i></span><span class="n"><b>' + g.n + '</b> · ' + Math.round(100 * g.n / (nA || 1)) + '%</span></a>'; }).join('');
  var cons = feedItems(D.movs.filter(function (m) { return m.tipo === 'consumo'; }), []).slice(0, 5);
  return head + '<main class="wrap content pgrid"><div class="cards">' +
    '<div class="card"><span class="k">Total</span><span class="v">' + nfmt(nA + nB) + '</span><span class="s">garrafas em estoque</span></div>' +
    '<a class="card" href="#/vinhos" data-a="tab" data-x="#/vinhos"><span class="k" style="color:var(--wine-fg)">Vinhos</span><span class="v">' + nfmt(nA) + '</span><span class="s">' + plural(A.length, 'rótulo', 'rótulos') + '</span></a>' +
    '<a class="card" href="#/bar" data-a="tab" data-x="#/bar"><span class="k">Bar e outros</span><span class="v">' + nfmt(nB) + '</span><span class="s">' + plural(B.length, 'item', 'itens') + '</span></a>' +
    '<a class="card gold" href="' + hrefGroup('avaliacao', 'Ícone') + '"><span class="k">Ícone e A+</span><span class="v">' + nfmt(countB(ic) + countB(ap)) + '</span><span class="s">' + ic.length + ' Ícones · ' + ap.length + ' A+</span></a></div>' +
    (nA ? '<section class="panel"><h2>Janela de consumo em ' + YEAR + '<small>garrafas de vinho</small></h2><div class="rings" role="group" aria-label="Garrafas por situação da janela de consumo">' + ringsH + '</div></section>' +
    '<section class="panel"><h2>Vinhos por país<small>garrafas</small></h2><div class="bars">' + bars + '</div></section>' : '') +
    '<section class="panel"><h2>Últimos consumos<a class="link" href="#/historico">Ver histórico</a></h2>' + (cons.length ? '<div class="feed">' + feedHtml(cons, true) + '</div>' : '<p class="hint">Nenhum consumo registrado ainda. Na ficha de um vinho, toque em “Abrir uma garrafa”.</p>') + '</section>' +
    '<p class="hint" style="padding:var(--space-4) 2px 0">Dados de ' + (S.ui.syncedAt ? fmtDate(S.ui.syncedAt) + ', ' + fmtTime(S.ui.syncedAt) : '—') + '.</p></main>';
}
function newsCard(o, adm) {
  var n = o.n, l = o.l, onde = S.me && S.me.is_admin ? 'Nesta adega' : 'Na sua adega', liga = '';
  if (l) {
    var one = l.ids.length === 1 ? prod(l.ids[0]) : null;
    liga = one
      ? '<a class="nliga" href="#/v/' + one.id + '">' + I.glass + '<span>' + onde + ': <b>' + esc(one.nome) + (safra(one) ? ' ' + esc(safra(one)) : '') + '</b> · ' + plural(l.n, 'garrafa', 'garrafas') + '</span></a>'
      : '<a class="nliga" href="#/busca" data-a="tryq" data-x="' + esc(l.termo) + '">' + I.glass + '<span>' + onde + ': <b>' + esc(l.termo) + '</b> · ' + plural(l.ids.length, 'rótulo', 'rótulos') + ', ' + plural(l.n, 'garrafa', 'garrafas') + '</span></a>';
  } else if (adm && n.termos && n.termos.length) liga = '<span class="nliga off">Sem rótulo ligado nesta adega</span>';
  var dia = fmtDia(n.publicada_em);
  return '<article class="news" data-k="n:' + esc(n.id) + '"><span class="src">' + esc(n.fonte) + (dia ? ' · ' + esc(dia) : '') + '</span>' +
    '<h3>' + (urlOk(n.url) ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener noreferrer">' + esc(n.titulo) + I.ext + '</a>' : esc(n.titulo)) + '</h3>' +
    (n.resumo ? '<p>' + esc(n.resumo) + '</p>' : '') + liga +
    (adm && n.status !== 'publicada' && n.motivo ? '<p class="nmot"><b>Por que sugeri:</b> ' + esc(n.motivo) + '</p>' : '') +
    (adm ? '<div class="nadm"><span class="ntag' + (n.status === 'publicada' ? ' on' : '') + '">' + (n.status === 'publicada' ? 'Publicada' : 'Sugestão') + '</span><span class="hint">' + esc(n.termos && n.termos.length ? n.termos.join(', ') : 'todas as adegas') + '</span>' + (n.status === 'publicada' ? '<button class="link" type="button" data-a="noticia" data-x="' + esc(n.id) + '">Editar</button>' : '') + '</div>' : '') +
    (adm && n.status !== 'publicada' ? '<div class="nact"><button class="btn small primary" type="button" data-a="pubnoticia" data-x="' + esc(n.id) + '"' + (S.busy ? ' disabled' : '') + '>' + (S.busy === 'pub:' + n.id ? '<span class="spin" aria-hidden="true"></span>' : I.check) + 'Publicar</button><button class="btn small" type="button" data-a="noticia" data-x="' + esc(n.id) + '">Editar</button><button class="btn small danger" type="button" data-a="delnoticia" data-x="' + esc(n.id) + '">Descartar</button></div>' : '') +
    '</article>';
}
function viewNoticias() {
  var adm = !!(S.me && S.me.is_admin);
  var head = topBar(btnBack('#/'), 'Do mundo do vinho', (adegaAtual() || {}).nome, '', true);
  if (!adm) {
    var vis = noticiasDaAdega();
    return head + '<main class="wrap content">' + (vis.length ? '<div class="nlist" style="margin-top:var(--space-4)">' + vis.map(function (o) { return newsCard(o); }).join('') + '</div><p class="hint" style="padding:var(--space-4) 2px 0">Notícias escolhidas pela administração, ligadas aos rótulos desta adega. O título abre a matéria na fonte.</p>'
      : emptyState('Nenhuma notícia por enquanto', 'Quando sair algo sobre os vinhos desta adega, aparece aqui.')) + '</main>';
  }
  var card = function (n) { return newsCard({ n: n, l: ligacao(n.termos) }, true); };
  var ras = D.noticias.filter(function (n) { return n.status !== 'publicada'; }), pub = D.noticias.filter(function (n) { return n.status === 'publicada'; });
  var imp = S.busy === 'sugestoes';
  var novo = '<div class="nbtns"><label class="btn small' + (imp ? '' : ' primary') + '" for="f-sug"' + (imp ? ' style="opacity:.6;pointer-events:none"' : '') + '>' + (imp ? '<span class="spin" aria-hidden="true"></span>Importando…' : 'Importar sugestões') + '</label><input id="f-sug" class="sr" type="file" accept=".json,application/json">' +
    '<button class="btn small" type="button" data-a="noticia" data-x="">' + I.plus + 'Nova notícia</button></div>';
  if (!D.noticias.length) return head + '<main class="wrap content">' + emptyState('Nenhuma notícia ainda', 'Importe o arquivo de sugestões: cada uma chega pronta, com fonte, link e a relação com a adega. Você confere e publica as que fizerem sentido.', novo) + '</main>';
  return head + '<main class="wrap content"><div class="nbar">' + novo + '<p class="note">Só você vê as sugestões. Cada notícia publicada aparece nas adegas que têm rótulo ligado a ela.</p></div>' +
    (ras.length ? '<p class="sect-label">Para aprovar · ' + ras.length + '</p><div class="nlist">' + ras.map(card).join('') + '</div>' : '') +
    (pub.length ? '<p class="sect-label">Publicadas · ' + pub.length + '</p><div class="nlist">' + pub.map(card).join('') + '</div>' : '') + '</main>';
}
function ligaTxt(s) {
  var ts = parseTermos(s);
  if (!ts.length) return 'Sem termos, a notícia aparece em todas as adegas.';
  return 'Nesta adega: ' + ts.map(function (t) { var l = ligacao([t]); return t + ' — ' + (l ? plural(l.ids.length, 'rótulo', 'rótulos') : 'nenhum rótulo'); }).join(' · ');
}
function consumidos() {
  if (X.cons) return X.cons;
  var seen = {}, out = [];
  D.cons.slice().sort(function (a, b) { return a.criado_em < b.criado_em ? 1 : -1; }).forEach(function (m) {
    var g = D.garrafas.get(m.garrafa_id); if (!g || g.status !== 'consumida' || seen[g.id] || !prod(g.produto_id)) return;
    seen[g.id] = 1; out.push({ m: m, pid: g.produto_id, legado: m.nota === NOTA_LEGADO, at: m.ocorrido_em || m.criado_em });
  });
  out.sort(function (x, y) { if (x.legado !== y.legado) return x.legado ? 1 : -1; return x.at < y.at ? 1 : x.at > y.at ? -1 : 0; });
  X.cons = out;
  return out;
}
function viewConsumidos() {
  var items = consumidos();
  var head = topBar(btnBack('#/'), 'Consumidos', plural(items.length, 'garrafa', 'garrafas') + ' · ' + ((adegaAtual() || {}).nome || ''), '', true);
  if (!items.length) return head + '<main class="wrap content">' + emptyState('Nenhuma garrafa consumida ainda', 'Quando uma garrafa for aberta, ela aparece aqui com a data, quem registrou e o nicho de onde saiu.') + '</main>';
  var html = '', cur = null;
  items.forEach(function (it) {
    var p = prod(it.pid), m = it.m, deL = m.de_local_id ? D.locais.get(m.de_local_id) : null;
    var grp = it.legado ? 'Planilha antiga, sem data' : dt(it.at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    if (grp !== cur) { html += '<div class="day" data-k="d:' + esc(grp) + '">' + esc(grp) + '</div>'; cur = grp; }
    var meta = [];
    if (deL) meta.push('saiu ' + deLoc(deL));
    if (!it.legado) meta.push('por ' + nomeUsuario(m.usuario_id));
    if (m.ocasiao) meta.push(m.ocasiao);
    if (m.com_quem) meta.push('com ' + m.com_quem);
    if (m.nota && m.nota !== NOTA_IMPORT && m.nota !== NOTA_LEGADO && !/desfeit/i.test(m.nota)) meta.push(m.nota);
    html += '<a class="fi" data-k="c:' + m.id + '" href="#/v/' + it.pid + '">' + feedIcon('consumo') + '<span class="t"><b>' + esc(p.nome) + '</b>' + (safra(p) ? ' ' + esc(safra(p)) : '') + '</span><span class="d">' + (it.legado ? '' : esc(fmtDate(it.at))) + '</span><span class="m">' + esc(meta.join(' · ') || (it.legado ? 'registrado na planilha antiga' : '')) + '</span></a>';
  });
  return head + '<main class="wrap content"><div class="feed">' + html + '</div></main>';
}
/* ---------- sugestões dos usuários (só o administrador lê) ---------- */
var SG_NOME = { nova: 'Nova', em_analise: 'Em análise', feita: 'Feita', descartada: 'Descartada' };
function viewSugestoes() {
  var head = topBar(btnBack('#/'), 'Sugestões recebidas', 'De todos os usuários do app', '', true);
  if (!(S.me && S.me.is_admin)) return head + '<main class="wrap content">' + emptyState('Área do administrador', 'Para mandar uma sugestão, use o menu › Configurações › Enviar sugestão.') + '</main>';
  var f = S.ui.sgf || 'nova', n = function (k) { return D.sugs.filter(function (x) { return x.status === k; }).length; };
  var chips = [['nova', 'Novas · ' + n('nova')], ['em_analise', 'Em análise · ' + n('em_analise')], ['feita', 'Feitas · ' + n('feita')], ['descartada', 'Descartadas · ' + n('descartada')], ['todas', 'Todas · ' + D.sugs.length]];
  var list = D.sugs.filter(function (x) { return f === 'todas' || x.status === f; });
  var nomeAdega = function (id) { var a = S.adegas.filter(function (x) { return x.id === id; })[0]; return a ? a.nome : ''; };
  return head + '<main class="wrap content"><div class="chips" role="group" aria-label="Situação">' + chips.map(function (c) { return '<button class="chip" type="button" data-a="sgf" data-x="' + c[0] + '" aria-pressed="' + (f === c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') + '</div>' +
    (list.length ? '<div class="nlist">' + list.map(function (x) {
      return '<article class="news" data-k="sg:' + esc(x.id) + '"><span class="src">' + esc([x.autor || 'Sem nome', nomeAdega(x.adega_id), fmtDate(x.criado_em)].filter(Boolean).join(' · ')) + '</span>' +
        '<p class="sgt">' + esc(x.texto) + '</p>' + (x.nota_interna ? '<p class="nmot"><b>Nota interna:</b> ' + esc(x.nota_interna) + '</p>' : '') +
        '<div class="nadm"><span class="ntag' + (x.status === 'nova' ? ' on' : '') + '">' + esc(SG_NOME[x.status] || x.status) + '</span><span class="hint"></span><button class="link" type="button" data-a="sugestao" data-x="' + esc(x.id) + '">Atualizar</button></div></article>';
    }).join('') + '</div>' : emptyState(D.sugs.length ? 'Nada nesta situação' : 'Nenhuma sugestão ainda', 'As mensagens enviadas pelo menu › Configurações › Enviar sugestão chegam aqui.')) + '</main>';
}

/* ---------- sugestões da IA para os cadastros (só o administrador aprova) ---------- */
function iaTexto(x, p) {
  var v = x.valor_sugerido || {};
  if (x.campo === 'pontuacao') return ['Pontuação', esc(v.nota + ' · ' + v.fonte)];
  if (x.campo === 'janela') return ['Janela de consumo', esc((v.inicio || '?') + '–' + (v.fim || '?')) + ' <span class="hint">hoje: ' + (p.janela_inicio || p.janela_fim ? esc((p.janela_inicio || '?') + '–' + (p.janela_fim || '?')) : 'sem janela') + '</span>'];
  if (x.campo === 'nome' || x.campo === 'produtor') return [x.campo === 'nome' ? 'Nome' : 'Produtor', esc(v.texto || '') + ' <span class="hint">hoje: ' + esc(p[x.campo] || 'vazio') + '</span>'];
  return [esc(x.campo), esc(JSON.stringify(v))];
}
function viewIA() {
  var head = topBar(btnBack('#/'), 'Sugestões da IA', (adegaAtual() || {}).nome, '', true);
  if (!(S.me && S.me.is_admin)) return head + '<main class="wrap content">' + emptyState('Área do administrador', 'As sugestões da IA são revisadas pela administração antes de entrar no cadastro.') + '</main>';
  var byP = new Map(); D.ia.forEach(function (x) { if (!prod(x.produto_id)) return; var a = byP.get(x.produto_id); if (!a) { a = []; byP.set(x.produto_id, a); } a.push(x); });
  var cards = ''; byP.forEach(function (arr, pid) {
    var p = prod(pid);
    cards += '<article class="news" data-k="ia:' + pid + '"><span class="src">' + esc([p.produtor, p.regiao, p.pais].filter(Boolean).join(' · ')) + '</span><h3><a href="#/v/' + pid + '">' + esc(p.nome) + (safra(p) ? ' ' + esc(safra(p)) : '') + '</a></h3>' +
      arr.map(function (x) {
        var t = iaTexto(x, p), busy = S.busy === 'ia:' + x.id;
        return '<div class="iarow" data-k="i:' + esc(x.id) + '"><div class="iat"><b>' + t[0] + ':</b> ' + t[1] + '</div>' +
          (x.motivo ? '<p>' + esc(x.motivo) + '</p>' : '') +
          '<p>Fonte: ' + (urlOk(x.fonte_url) ? '<a class="iaf" href="' + esc(x.fonte_url) + '" target="_blank" rel="noopener noreferrer">' + esc(x.fonte_titulo || x.fonte_url) + I.ext + '</a>' : 'sem link') + '</p>' +
          '<div class="nact"><button class="btn small primary" type="button" data-a="iaok" data-x="' + esc(x.id) + '"' + (S.busy ? ' disabled' : '') + '>' + (busy ? '<span class="spin" aria-hidden="true"></span>' : I.check) + 'Aprovar</button><button class="btn small danger" type="button" data-a="iano" data-x="' + esc(x.id) + '"' + (S.busy ? ' disabled' : '') + '>Descartar</button></div></div>';
      }).join('') + '</article>';
  });
  return head + '<main class="wrap content"><p class="note" style="margin-top:var(--space-4)">A cada vinho cadastrado ou editado, a IA procura pontuação, janela de consumo e erros de grafia, sempre com a fonte. Abra a fonte, confira e aprove; nada entra no cadastro sem o seu ok. Depois de aprovada, a janela continua editável na ficha.</p>' +
    (cards ? '<div class="nlist" style="margin-top:var(--space-4)">' + cards + '</div>' : emptyState('Nada para aprovar', 'As sugestões aparecem aqui depois que um vinho é cadastrado ou editado. Na ficha de um vinho também dá para pedir uma busca.')) + '</main>';
}
function pedirIA(pid, manual) {
  if ((S.ui.semIA && !manual) || !navigator.onLine) return;
  if (manual) toast('Pedido enviado à IA. Pode levar meio minuto.');
  API.fn('completar-cadastro', { produto_id: pid, forcar: !!manual }).then(function (r) {
    if (!(S.me && S.me.is_admin)) return;
    if (r && r.criadas) {
      return API.select('sugestoes_ia', 'select=' + ICOLS + '&adega_id=eq.' + S.adegaId + '&status=eq.pendente&order=criado_em.desc&limit=500').then(function (rows) {
        D.ia = rows || []; render(); if (manual) toast(plural(r.criadas, 'sugestão nova', 'sugestões novas') + ' da IA para aprovar.');
      });
    }
    if (manual) toast(r && r.motivo === 'ja_tem' ? 'Este vinho já recebeu sugestões da IA.' : 'A IA não achou nada com fonte verificável.');
  }).catch(function (e) {
    if (e && e.kind === 'sessao') return;
    if (e && e.status === 404 && e.kind !== 'produto_inexistente') S.ui.semIA = true;
    if (manual) toast(e && e.kind === 'leitura_limite' ? MSG.leitura_limite : e && e.status === 404 && e.kind !== 'produto_inexistente' ? 'A função da IA ainda não está instalada no servidor.' : 'A IA não respondeu agora. Tente de novo mais tarde.', { err: true });
  });
}
function iaRevisar(id, aprovar) {
  var p = run('ia:' + id, function () {
    return API.rpc(aprovar ? 'aprovar_sugestao_ia' : 'descartar_sugestao_ia', { p_id: id }).then(function (np) {
      if (aprovar && np && np.id) { var old = prod(np.id) || {}, mg = {}; for (var k in old) mg[k] = old[k]; PCOLS.split(',').forEach(function (c) { if (c in np) mg[c] = np[c]; }); D.produtos.set(np.id, mg); delete S.ficha[np.id]; }
      D.ia = D.ia.filter(function (x) { return x.id !== id; }); derive(); snapshot();
      toast(aprovar ? 'Aprovada e gravada no cadastro.' : 'Sugestão descartada.');
    });
  });
  render(); if (p) p.then(render);
}

/* ---------- edição em massa (administrador, no computador) ---------- */
var TB_FILTROS = [['todos', 'Todos'], ['janela', 'Sem janela'], ['pontuacao', 'Sem pontuação'], ['avaliacao', 'Sem avaliação'], ['produtor', 'Sem produtor'], ['regiao', 'Sem região'], ['pais', 'Sem país']];
function tbFalta(p, f) {
  if (f === 'janela') return !p.janela_inicio && !p.janela_fim;
  if (f === 'pontuacao') return !(p.pontuacoes && p.pontuacoes.length);
  if (f === 'todos') return true;
  return !String(p[f] || '').trim();
}
function tbPont(p) { return (p.pontuacoes || []).map(function (x) { return x.nota + ' ' + (x.fonte || x.sigla || ''); }).join('; '); }
function viewTabela() {
  var head = topBar(btnBack('#/'), 'Edição em massa', (adegaAtual() || {}).nome, '', true);
  if (!(S.me && S.me.is_admin)) return head + '<main class="wrap content">' + emptyState('Área do administrador', 'A edição em massa é feita pela administração.') + '</main>';
  if (!isWide()) return head + '<main class="wrap content">' + emptyState('Abra no computador', 'A edição em massa usa uma tabela larga, com uma linha por vinho. Abra o app numa tela de computador para usar.') + '</main>';
  var tb = S.ui.tb || (S.ui.tb = { f: 'todos', q: '', lim: 150, fora: false });
  var base = []; D.produtos.forEach(function (p) { if (p.secao !== 'bar' && (tb.fora || stock(p.id).length)) base.push(p); });
  var q = normT(tb.q);
  var rows = base.filter(function (p) { return tbFalta(p, tb.f) && (!q || (' ' + normT([p.nome, p.produtor, p.regiao, p.pais, p.safra].join(' '))).indexOf(' ' + q) >= 0); });
  rows.sort(function (a, b) { return cmp(a.nome, b.nome) || (a.safra || 0) - (b.safra || 0); });
  var inp = function (p, c, v, extra) { return '<td class="c-' + c + '"><input data-tb="' + c + '" data-id="' + p.id + '" value="' + esc(v == null ? '' : v) + '" aria-label="' + c + '" autocomplete="off" ' + (extra || '') + '></td>'; };
  var sel = function (p, c, opts, v) { return '<td class="c-' + c + '"><select data-tb="' + c + '" data-id="' + p.id + '" aria-label="' + c + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (v || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></td>'; };
  var tipos = [['', '—']].concat(STYLE_ORDER.map(function (x) { return [x, STYLE_ONE[x]]; })), avs = [['', '—']].concat(escala().map(function (e) { return [e, e]; }));
  var body = rows.slice(0, tb.lim).map(function (p) {
    return '<tr data-k="tb:' + p.id + '">' + inp(p, 'nome', p.nome) + inp(p, 'produtor', p.produtor) + inp(p, 'safra', p.safra, 'inputmode="numeric" maxlength="4" placeholder="NV"') + inp(p, 'pais', p.pais) + inp(p, 'regiao', p.regiao) +
      sel(p, 'estilo', tipos, p.estilo) + sel(p, 'avaliacao', avs, p.avaliacao) + inp(p, 'janela_inicio', p.janela_inicio, 'inputmode="numeric" maxlength="4"') + inp(p, 'janela_fim', p.janela_fim, 'inputmode="numeric" maxlength="4"') +
      inp(p, 'pontuacoes', tbPont(p)) + inp(p, 'notas', p.notas) +
      '<td class="c-n">' + stock(p.id).length + '</td><td class="c-l"><a href="#/v/' + p.id + '" aria-label="Abrir a ficha de ' + esc(p.nome) + '">' + I.chev + '</a></td></tr>';
  }).join('');
  return head + '<main class="wrap content tbl"><div class="tbbar"><label class="search tbq">' + I.search + '<span class="sr">Filtrar a tabela</span><input id="tq" type="search" autocomplete="off" placeholder="Filtrar por nome, produtor, região…" value="' + esc(tb.q) + '"></label>' +
    '<div class="chips" role="group" aria-label="Mostrar">' + TB_FILTROS.map(function (c) { return '<button class="chip" type="button" data-a="tbf" data-x="' + c[0] + '" aria-pressed="' + (tb.f === c[0]) + '">' + esc(c[1]) + ' · ' + base.filter(function (p) { return tbFalta(p, c[0]); }).length + '</button>'; }).join('') +
    '<button class="chip" type="button" data-a="tbfora" aria-pressed="' + !!tb.fora + '">Incluir sem estoque</button></div></div>' +
    '<p class="note">' + plural(rows.length, 'vinho', 'vinhos') + '. Cada campo é gravado ao sair dele (Enter passa para a linha de baixo) e a alteração entra no histórico do vinho. Pontuações no formato “96 RP; 94 WS”.</p>' +
    (rows.length ? '<div class="tbwrap"><table class="tb"><thead><tr><th>Nome</th><th>Produtor</th><th>Safra</th><th>País</th><th>Região</th><th>Tipo</th><th>Aval.</th><th>Beber de</th><th>até</th><th>Pontuações</th><th>Notas</th><th title="Garrafas em estoque">Grf.</th><th><span class="sr">Abrir</span></th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      (rows.length > tb.lim ? '<button class="btn small" type="button" data-a="tbmais" style="margin-top:var(--space-4)">Mostrar mais ' + Math.min(150, rows.length - tb.lim) + '</button>' : '')
      : emptyState('Nada para mostrar', 'Nenhum vinho bate com esse filtro.')) + '</main>';
}
function tbSave(el) {
  var c = el.getAttribute('data-tb'), id = el.getAttribute('data-id'), p = prod(id); if (!p) return;
  var v = String(el.value == null ? '' : el.value).trim(), call, bad = null;
  var cur = c === 'pontuacoes' ? tbPont(p) : (p[c] == null ? '' : String(p[c]));
  if (v === cur) { el.removeAttribute('data-st'); return; }
  if (!guardOnline()) { el.setAttribute('data-st', 'erro'); return; }   // antes de montar a chamada, que já sai na hora
  if (c === 'pontuacoes') {
    var arr = v ? v.split(/[;\n]/).map(function (t) { var m = /^\s*(\d{1,3}(?:[.,]\d)?)\s+(.+?)\s*$/.exec(t); return m ? { nota: parseFloat(m[1].replace(',', '.')), fonte: m[2] } : null; }) : [];
    if (arr.some(function (x) { return !x || x.nota > 100; })) bad = MSG.pontuacao_invalida;
    else call = API.rpc('definir_pontuacoes', { p_produto: id, p_pontuacoes: arr });
  } else {
    if (c === 'nome' && !v) bad = 'O nome não pode ficar vazio.';
    if ((c === 'safra' || c === 'janela_inicio' || c === 'janela_fim') && !yearOk(v)) bad = 'Use o ano com quatro dígitos.';
    var ji = c === 'janela_inicio' ? v : p.janela_inicio, jf = c === 'janela_fim' ? v : p.janela_fim;
    if (!bad && (c === 'janela_inicio' || c === 'janela_fim') && ji && jf && +jf < +ji) bad = 'O fim da janela precisa ser igual ou depois do início.';
    var patch = {}; patch[c] = v; if (c === 'safra') patch.sem_safra = !v;
    if (!bad) call = API.rpc('editar_produto', { p_produto: id, p_campos: patch });
  }
  if (bad) { el.setAttribute('data-st', 'erro'); toast(bad, { err: true }); return; }
  el.setAttribute('data-st', 'salvando');
  call.then(function (np) {
    var mg = {}; for (var k in p) mg[k] = p[k]; PCOLS.split(',').forEach(function (x) { if (x in np) mg[x] = np[x]; });
    D.produtos.set(id, mg); delete S.ficha[id]; X.hay = null; X.nd = null; snapshot();
    el.setAttribute('data-st', 'ok'); setTimeout(function () { if (el.getAttribute('data-st') === 'ok') el.removeAttribute('data-st'); }, 1800);
  }).catch(function (e) {
    if (e && e.kind === 'sessao') { toLogin(MSG.sessao); return; }
    el.setAttribute('data-st', 'erro'); toast((e && e.message) || 'Não foi possível gravar.', { err: true });
  });
}

/* ---------- excluídos (só o administrador restaura) ---------- */
function loadExcluidos() {
  if (S.exclBusy) return; S.exclBusy = true;
  var a = S.adegaId;
  API.rpc('excluidos_da_adega', { p_adega: a }).then(function (rows) { S.excl = { adega: a, rows: rows || [] }; }, function (e) { S.excl = { adega: a, erro: (e && e.message) || 'Tente de novo em instantes.' }; })
    .then(function () { S.exclBusy = false; if (S.route.name === 'excluidos') render(); });
}
function viewExcluidos() {
  var head = topBar(btnBack('#/'), 'Excluídos', (adegaAtual() || {}).nome, '', true);
  if (!(S.me && S.me.is_admin)) return head + '<main class="wrap content">' + emptyState('Área do administrador', 'Para recuperar algo excluído, fale com quem administra o app.') + '</main>';
  var x = S.excl;
  if (!x || x.adega !== S.adegaId) { loadExcluidos(); return head + '<main class="wrap content">' + skeletonRows(3) + '</main>'; }
  if (x.erro) return head + '<main class="wrap content">' + emptyState('Não deu para carregar', x.erro) + '</main>';
  if (!x.rows.length) return head + '<main class="wrap content">' + emptyState('Nada excluído', 'Garrafas e rótulos excluídos nesta adega aparecem aqui, para restaurar.') + '</main>';
  return head + '<main class="wrap content"><div class="nlist">' + x.rows.map(function (r) {
    var busy = S.busy === 'rest:' + r.id;
    return '<article class="news" data-k="ex:' + esc(r.id) + '"><span class="src">' + esc(r.tipo === 'rotulo' ? 'Rótulo inteiro · ' + plural(r.garrafas, 'garrafa', 'garrafas') : 'Uma garrafa' + (r.local ? ' · estava em ' + r.local : ' · sem local')) + '</span>' +
      '<h3>' + esc(r.nome) + (r.safra ? ' ' + esc(r.safra) : '') + '</h3><p>Motivo: ' + esc(r.motivo || '—') + '</p>' +
      '<p class="hint">' + esc('Excluído por ' + (r.quem || 'alguém sem nome') + ' em ' + fmtDate(r.excluido_em)) + '</p>' +
      '<div class="nact"><button class="btn small" type="button" data-a="restaurar" data-x="' + esc(r.tipo + ':' + r.id) + '"' + (S.busy ? ' disabled' : '') + '>' + (busy ? '<span class="spin" aria-hidden="true"></span>' : '') + 'Restaurar</button></div></article>';
  }).join('') + '</div></main>';
}

/* ---------- configurações (aparência, conta, dados e feedback) ---------- */
function viewConfig() {
  var th = PREF.theme || 'dark', pl = papel();
  var head = topBar(btnBack('#/'), 'Configurações', 'Aparência, conta e dados', '', true);
  return head + '<main class="wrap content sobre">' +
    '<section class="panel"><h2>Aparência</h2>' + seg('theme', [['system', 'Sistema'], ['dark', 'Escuro'], ['light', 'Claro']], th) + '</section>' +
    '<section class="panel"><h2>Conta</h2>' +
      '<div class="me" style="padding:var(--space-1) 0 var(--space-2)"><span class="av">' + esc((meuNome() || '?').charAt(0).toUpperCase()) + '</span><span style="min-width:0;display:flex;flex-direction:column;gap:2px"><b style="font-size:14.5px">' + esc(meuNome()) + '</b><span class="hint" style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis">' + esc(S.me ? S.me.email : '') + '</span></span><span class="role" style="margin-left:auto">' + esc(PAPEL_NOME[pl] || '—') + '</span></div>' +
      '<div class="cfglist">' +
        '<button class="dlink" type="button" data-a="senha"><span>Trocar senha</span>' + I.key + '</button>' +
        '<button class="dlink" type="button" data-a="sair"><span style="color:var(--wine-fg)">Sair</span>' + I.out + '</button>' +
      '</div></section>' +
    '<section class="panel"><h2>Adega e dados</h2><div class="cfglist">' +
      (canManage() ? '<button class="dlink" type="button" data-a="pessoas"><span>Pessoas com acesso</span><small>' + plural(D.membros.length, 'pessoa', 'pessoas') + '</small></button>' : '') +
      (S.me && S.me.is_admin ? '<button class="dlink" type="button" data-a="forma"><span>Forma de cadastrar</span><small>' + (formaCadastro() === 'perguntas' ? 'Uma pergunta por vez' : 'Cartão do vinho') + '</small></button>' : '') +
      '<button class="dlink" type="button" data-a="sync"><span>Atualizar dados</span>' + (S.ui.syncing ? '<span class="spin" aria-hidden="true"></span>' : I.refresh) + '</button>' +
      (S.me && S.me.is_admin ? '<button class="dlink" type="button" data-a="fotoslote"><span>Importar fotos do AppSheet</span>' + I.img + '</button>' : '') +
      '<button class="dlink" type="button" data-a="sugerir"><span>Enviar sugestão</span>' + I.edit + '</button>' +
    '</div>' + (S.ui.syncedAt ? '<p class="hint" style="margin:0;font-size:12px">Última sincronização às ' + fmtTime(S.ui.syncedAt) + '</p>' : '') + '</section>' +
  '</main>';
}

/* ---------- ajuda e sobre (FAQ + histórico de versões juntos) ---------- */
function loadJson(key, url) {
  var busyKey = key + 'Busy';
  if ((S[key] && !S[key].erro) || S[busyKey]) return;
  if (S[key] && S[key].erro) return;
  S[busyKey] = true;
  fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
    .then(function (j) { S[key] = j; }, function () { S[key] = { erro: true }; })
    .then(function () { S[busyKey] = false; if (S.route.name === 'ajuda' || S.route.name === 'sobre') render(); });
}
function viewAjuda() {
  var head = topBar(btnBack('#/'), 'Ajuda e sobre', 'App Adega · versão ' + VERSION, '', true);
  var faq = S.ajuda, ver = S.versoes, ab = S.ui.faq || {};
  if (!faq) loadJson('ajuda', './ajuda.json');
  if (!ver) loadJson('versoes', './versoes.json');
  var faqHtml = !faq ? skeletonRows(3)
    : faq.erro ? '<p class="hint" style="padding:var(--space-2) 0">Sem conexão para carregar as dúvidas frequentes agora. <button class="link" type="button" data-a="retryjson" data-x="ajuda" style="padding:0">Tentar de novo</button></p>'
    : (faq.grupos || []).map(function (g, gi) {
      return '<section class="panel"><h2>' + esc(g.titulo) + '</h2><div class="faqs">' + (g.perguntas || []).map(function (q, qi) {
        var k = gi + '-' + qi, on = !!ab[k];
        return '<div class="faq" data-k="fq:' + k + '"><button class="fq" type="button" data-a="faq" data-x="' + k + '" aria-expanded="' + on + '"><span>' + esc(q.p) + '</span>' + I.chev + '</button>' +
          (on ? '<div class="fa">' + (q.r || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' : '') + '</div>';
      }).join('') + '</div></section>';
    }).join('');
  var sobreHtml = '';
  if (!ver) sobreHtml = skeletonRows(2);
  else if (ver.erro) sobreHtml = '<section class="panel"><h2>Sobre o app<small>' + VERSION + '</small></h2><p class="hint">Não deu para carregar o histórico das versões agora. A versão instalada é a ' + VERSION + '. <button class="link" type="button" data-a="retryjson" data-x="versoes" style="padding:0">Tentar de novo</button></p></section>';
  else {
    var li = function (a) { return '<ul class="vlist">' + (a || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'; };
    var vs = ver.versoes || [], atual = vs.filter(function (x) { return x.versao === VERSION; })[0], outras = vs.filter(function (x) { return x !== atual; });
    sobreHtml =
      (atual ? '<section class="panel"><h2>Nesta versão<small>' + esc(atual.versao) + (atual.data ? ' · ' + esc(fmtDia(atual.data)) : '') + '</small></h2>' + (atual.titulo ? '<p class="vt">' + esc(atual.titulo) + '</p>' : '') + li(atual.mudancas) + '</section>' : '') +
      ((ver.proximas || []).length ? '<section class="panel"><h2>Próximas versões</h2>' + li(ver.proximas) + '</section>' : '') +
      (outras.length ? '<section class="panel"><button class="disc vdisc" type="button" data-a="vant" aria-expanded="' + !!S.ui.vant + '"><span>Versões anteriores · ' + outras.length + '</span>' + I.chev + '</button>' + (!S.ui.vant ? '' : outras.map(function (x) { return '<div class="vold"><p class="vt"><b>' + esc(x.versao) + '</b>' + (x.data ? ' · ' + esc(fmtDia(x.data)) : '') + (x.titulo ? ' · ' + esc(x.titulo) : '') + '</p>' + li(x.mudancas) + '</div>'; }).join('')) + '</section>' : '');
  }
  return head + '<main class="wrap content sobre">' +
    '<p class="sect-label">Dúvidas frequentes</p>' + faqHtml +
    '<p class="sect-label">Sobre o app</p>' + sobreHtml +
    '<p class="hint" style="padding:var(--space-4) 2px 0">Não achou a resposta ou tem uma ideia? <button class="link" type="button" data-a="sugerir" style="padding:0">Enviar sugestão</button></p></main>';
}
function viewHistorico() {
  var head = topBar(btnBack('#/painel'), 'Histórico', (adegaAtual() || {}).nome, '', true);
  var items = feedItems(D.movs, D.alts);
  return head + '<main class="wrap content">' + (items.length ? '<div class="feed">' + feedHtml(items, true) + '</div>' : emptyState('Sem registros ainda', 'Consumos, entradas, mudanças de lugar e edições aparecem aqui, com data e autor.')) +
    '<p class="hint" style="padding:var(--space-4) 0 0">A base inicial veio da planilha AppSheet. Cada registro novo mostra data, hora e quem fez.</p></main>';
}

/* ------------------------------------------------------------------ menu e folhas */
function sheetOpen(label) { return '<div class="layer sheet-layer"><div class="scrim" data-a="close"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(label) + '" tabindex="-1" data-panel><span class="grab" aria-hidden="true"></span>'; }
var SHEET_END = '</section></div>';
function selField(label, name, opts, cur) {
  return '<label class="fld">' + esc(label) + '<span class="selw"><select data-f="' + name + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></span></label>';
}
// áreas ordenadas pelas que mais guardam garrafas hoje
function areasPorUso() {
  var n = {}; D.garrafas.forEach(function (g) { if (g.status === 'em_estoque' && g.local_id) n[g.local_id] = (n[g.local_id] || 0) + 1; });
  return areas().sort(function (a, b) { return (n[b.id] || 0) - (n[a.id] || 0) || cmp(a.nome, b.nome); });
}
function maisComum(campo, chave, alvo) {
  var c = {}, best = '';
  D.produtos.forEach(function (p) { var v = p[alvo]; if (!v || normT(p[campo]) !== chave) return; c[v] = (c[v] || 0) + 1; if (!best || c[v] > c[best]) best = v; });
  return best;
}
// sugestões enquanto se digita na nova entrada, só com o que já existe nesta adega
function sugestoes(f, d, bar) {
  var q = normT(d[f]); if (q.length < 2) return [];
  var toks = q.split(' ');
  var hit = function (v) { var h = ' ' + normT(v); return toks.every(function (t) { return h.indexOf(' ' + t) >= 0; }); };
  var out = [];
  if (f === 'nome') {
    var seen = {};
    D.produtos.forEach(function (p) {
      if ((p.secao === 'bar') !== bar || !hit(p.nome + ' ' + (p.produtor || ''))) return;
      var k = normT(p.nome) + '|' + normT(p.produtor); if (seen[k]) return; seen[k] = 1;
      if (normT(p.nome) === q && normT(p.produtor) === normT(d.produtor)) return;
      var fill = { nome: p.nome, produtor: p.produtor || '', pais: p.pais || '', regiao: p.regiao || '' };
      if (bar) fill.categoria = p.categoria || ''; else if (p.estilo && STYLE_ONE[p.estilo]) fill.estilo = p.estilo;
      out.push({ t: p.nome, s: [p.produtor, p.regiao, p.pais].filter(Boolean).join(' · '), fill: fill, n: stock(p.id).length });
    });
    out.sort(function (a, b) { return b.n - a.n || cmp(a.t, b.t); });
  } else {
    var cnt = {}, lab = {};
    D.produtos.forEach(function (p) { var v = p[f]; if (!v || !hit(v)) return; var k = normT(v); cnt[k] = (cnt[k] || 0) + 1; if (!lab[k]) lab[k] = v; });
    Object.keys(cnt).forEach(function (k) {
      if (lab[k] === String(d[f] || '').trim()) return;
      var fill = {}, sub = plural(cnt[k], 'rótulo', 'rótulos'); fill[f] = lab[k];
      if (f === 'produtor') { var mp = maisComum('produtor', k, 'pais'), mr = maisComum('produtor', k, 'regiao'); if (mp && !d.pais) fill.pais = mp; if (mr && !d.regiao) fill.regiao = mr; sub = [mr, mp].filter(Boolean).join(', ') || sub; }
      if (f === 'regiao') { var rp = maisComum('regiao', k, 'pais'); if (rp && !d.pais) fill.pais = rp; sub = rp || sub; }
      out.push({ t: lab[k], s: sub, fill: fill, n: cnt[k] });
    });
    out.sort(function (a, b) { return b.n - a.n || cmp(a.t, b.t); });
  }
  return out.slice(0, 4);
}
function sugBox(m, id, campos) {
  var items = (m.kind === 'entrada' && m.sugF && campos.indexOf(m.sugF) >= 0) ? sugestoes(m.sugF, m.draft, !!m.draft.bar) : [];
  if (items.length) m.sugItems = items;
  return '<div class="sugs" id="' + id + '"' + (items.length ? '' : ' hidden') + '>' + items.map(function (it, i) { return '<button type="button" data-a="sug" data-x="' + i + '"><b>' + esc(it.t) + '</b>' + (it.s ? '<span>' + esc(it.s) + '</span>' : '') + '</button>'; }).join('') + '</div>';
}
function dupProduto(d) {
  var n = normT(d.nome), sf = String(d.safra || '').trim(), r = null; if (!n) return null;
  D.produtos.forEach(function (p) { if (!r && (p.secao === 'bar') === !!d.bar && normT(p.nome) === n && (p.safra ? String(p.safra) : '') === sf && (!String(d.produtor || '').trim() || normT(p.produtor) === normT(d.produtor))) r = p; });
  return r;
}
function disc(m, t) { return '<button class="disc" type="button" data-a="more" aria-expanded="' + !!m.more + '"><span>' + esc(t) + '</span>' + I.chev + '</button>'; }
function resumoMais(d) {
  var v = function (k) { return String(d[k] || '').trim(); }, pr = v('preco');
  return [!d.bar && v('avaliacao') && ('Avaliação ' + v('avaliacao')), pr && ((d.moeda === 'BRL' ? 'R$ ' : 'US$ ') + pr), [v('pt_nota'), v('pt_fonte')].filter(Boolean).join(' '), v('notas')].filter(Boolean).join(' · ');
}
function neMaisBtn(m, d, r) {
  if (m.ed === 'mais') return '';
  if (r) return '<button class="nmais filled" type="button" data-a="ned" data-x="mais"><span class="nmais-txt">' + esc(r) + '</span><span class="nmais-ed">Editar</span></button>';
  return '<button class="nmais" type="button" data-a="ned" data-x="mais"><span class="nmais-txt">+ ' + (d.bar ? 'Preço e observações' : 'Avaliação, preço e observações') + '</span></button>';
}
function sheetHd(t, serif) { return '<div class="hd"><h2' + (serif ? ' class="serif"' : '') + '>' + esc(t) + '</h2><button class="ib ghost" type="button" data-a="close" aria-label="Fechar">' + I.close + '</button></div>'; }
function summary(p, meta) { return '<div class="summary">' + thumb(p) + '<span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:var(--space-1)"><span class="nm">' + esc(p.nome) + '</span><span class="meta">' + esc(meta) + '</span></span></div>'; }
function busyBtn(action, label, busyLabel, cls) { var b = S.busy === action; return '<button class="btn primary block ' + (cls || '') + '" type="button" data-a="' + action + '"' + (b ? ' disabled' : '') + '>' + (b ? '<span class="spin" aria-hidden="true"></span>' + esc(busyLabel) : esc(label)) + '</button>'; }
function field(label, name, val, attrs) { return '<label class="fld">' + esc(label) + '<input data-f="' + name + '" value="' + esc(val == null ? '' : val) + '" ' + (attrs || '') + '></label>'; }
function errLine(m) { return m.err ? '<p class="err" role="alert">' + esc(m.err) + '</p>' : ''; }
function pickRow(action, opts, cur) { return '<div class="pick">' + opts.map(function (o) { return '<button type="button" data-a="' + action + '" data-x="' + esc(o[0]) + '" aria-pressed="' + (cur === o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }

/* ---------- nova entrada: "cartao" (o rótulo vira a ficha) ou "perguntas" (uma por vez); quem escolhe é o administrador, por adega ----------
   m.fase: '' (foto ou nome) → 'ok' (cartão ou perguntas). m.ed: o que está sendo corrigido. m.feito: já gravado. */
var NE_ROT = { nome: 'Nome', produtor: 'Produtor', regiao: 'Região', pais: 'País', safra: 'Safra', estilo: 'Tipo', categoria: 'Categoria', qtd: 'Garrafas', onde: 'Lugar', mais: '', foto: 'Foto' };
var NE_ATTR = { nome: 'maxlength="140" autocapitalize="words"', produtor: 'maxlength="100"', regiao: 'maxlength="80"', pais: 'maxlength="50"', safra: 'inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Ano, ou vazio se não tiver"', categoria: 'maxlength="50" placeholder="Whisky, gin, licor…"' };
var NE_GARRAFA = '<svg viewBox="0 0 270 250" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M104 0h62v28c0 22 24 30 24 58v164H80V86c0-28 24-36 24-58z" fill="var(--surface2)"/><path d="M104 0h20v30c0 24-24 30-24 58v162H80V86c0-28 24-36 24-58z" fill="var(--fg)" opacity=".05"/><rect x="80" y="104" width="110" height="98" fill="var(--fg)" opacity=".12"/><path d="M104 136h62M112 151h46M124 174h22" stroke="var(--faint)" stroke-width="4"/><path d="M44 110V90a10 10 0 0 1 10-10h20M196 80h20a10 10 0 0 1 10 10v20M226 196v20a10 10 0 0 1-10 10h-20M74 226H54a10 10 0 0 1-10-10v-20" stroke="var(--gold-ui)" stroke-width="4"/></svg>';
function formaCadastro() { return (S.formas || {})[S.adegaId] === 'perguntas' ? 'perguntas' : 'cartao'; }
function neTxt(d, k) { return String(d[k] || '').trim(); }
function nePassos(m) { return (m.draft.bar ? ['categoria'] : ['estilo', 'safra']).concat(['qtd', 'onde']); }
function nePasso(m) { return m.volta || nePassos(m).filter(function (k) { return !m.resp[k]; })[0] || 'fim'; }
// sai da foto ou do nome para o resto; o que já se sabe não vira pergunta
function neSegue(m) {
  var d = m.draft; m.fase = 'ok'; m.err = null; m.ed = null; m.sugF = null; m.resp = m.resp || {};
  ['estilo', 'safra', 'categoria'].forEach(function (k) { if (neTxt(d, k)) m.resp[k] = 1; });
  if (d.area) m.resp.onde = 1;
}
function neResponde(m, k) { m.resp[k] = 1; m.volta = null; m.err = null; }
function neDestino(d) {
  var ns = neTxt(d, 'nichos'), arr = ns ? parseNichos(ns) : null;
  return arr && arr.length ? labelNichos(arr) : d.area ? (D.locais.get(d.area) || {}).nome || '' : '';
}
function neChips(acao, opts, cur) { return '<div class="nch">' + opts.map(function (o) { return '<button type="button" data-a="' + acao + '" data-x="' + esc(o[0]) + '" aria-pressed="' + (Array.isArray(cur) ? cur.indexOf(o[0]) >= 0 : cur === o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
function neStepper(d) { return '<div class="stepper"><button type="button" data-a="qty" data-x="-1" aria-label="Menos uma">−</button><b aria-live="polite">' + (d.qtd || 1) + '</b><button type="button" data-a="qty" data-x="1" aria-label="Mais uma">+</button></div>'; }
function neCampo(m, k) {
  var d = m.draft;
  if (k === 'estilo') return neChips('pickstyle', STYLE_ORDER.map(function (s) { return [s, STYLE_ONE[s]]; }), d.estilo);
  if (k === 'qtd') return neStepper(d);
  var inp = '<input data-f="' + k + '" value="' + esc(d[k] || '') + '" aria-label="' + NE_ROT[k] + '" autocomplete="off" ' + (NE_ATTR[k] || '') + '>';
  if (k === 'categoria') {
    var cc = {}; X.bar.forEach(function (id) { var c = prod(id).categoria; if (c) cc[c] = (cc[c] || 0) + 1; });
    var cats = Object.keys(cc).sort(function (a, b) { return cc[b] - cc[a]; }).slice(0, 8);
    return (cats.length ? neChips('pickcat', cats.map(function (c) { return [c, c]; }), d.categoria) : '') + inp;
  }
  return inp + (/^(nome|produtor|pais|regiao)$/.test(k) ? sugBox(m, 'sg-ed', [k]) : '');
}
function nichoOcupado(n) {
  var achou = null;
  D.garrafas.forEach(function (g) {
    if (achou || g.status !== 'em_estoque' || !g.local_id) return;
    var L = D.locais.get(g.local_id);
    if (isNicho(L) && nichoNum(L) === n) achou = prod(g.produto_id) || { nome: 'outro item' };
  });
  return achou;
}
function neOnde(m) {
  var d = m.draft, livres = freeNichos(Math.max(2, Math.min(6, d.qtd || 1))), ar = areasPorUso(), selArr = parseNichos(d.nichos) || [], sel = selArr.map(String);
  if (m.sugNicho && !nichoOcupado(m.sugNicho)) livres = [m.sugNicho].concat(livres.filter(function (n) { return n !== m.sugNicho; }));
  var ocupados = selArr.map(function (n) { var p = nichoOcupado(n); return p ? 'Nicho ' + pad(n) + ' já tem ' + p.nome : null; }).filter(Boolean);
  var arV = m.lugar && !neTxt(d, 'nichos') ? ar : ar.slice(0, 2);   // com o nicho escrito, a lista de áreas se recolhe
  if (d.area && !arV.some(function (L) { return L.id === d.area; })) arV = arV.concat(ar.filter(function (L) { return L.id === d.area; }));
  var campo = m.lugar || !(livres.length || ar.length);
  return '<div class="nonde">' + (campo ? '<label class="nfld">Número do nicho<input data-f="nichos" value="' + esc(d.nichos || '') + '" maxlength="40" autocomplete="off" placeholder="Ex.: 181 ou 432–434"></label>' + (ar.length ? '<span class="nfld">ou uma área</span>' : '') : '') +
    (ocupados.length ? '<p class="note nocup" role="status">' + esc(ocupados[0] + (ocupados.length > 1 ? ' (+' + (ocupados.length - 1) + ')' : '')) + '.</p>' : '') +
    (livres.length ? neChips('nelivre', livres.map(function (n) { return [String(n), 'Nicho ' + pad(n)]; }), sel) : '') +
    '<div class="nch">' + arV.map(function (L) { return '<button type="button" data-a="pickarea" data-x="' + esc(L.id) + '" aria-pressed="' + (d.area === L.id) + '">' + esc(L.nome) + '</button>'; }).join('') +
    (campo ? '' : '<button type="button" class="outro" data-a="nelugar">' + (ar.length > arV.length ? (livres.length ? 'Outro lugar' : 'Nicho ou outro lugar') : 'Digitar o nicho') + '</button>') + '</div></div>';
}
function neMais(m) {
  var d = m.draft;
  return '<div class="ned" data-k="ed-mais">' + (d.bar ? '' : '<div class="nfld"><span>Avaliação</span>' + neChips('pickrate', escala().map(function (e) { return [e, e]; }), d.avaliacao) + '</div>') +
    '<div class="nduo"><label class="nfld">Preço por garrafa<input data-f="preco" value="' + esc(d.preco || '') + '" inputmode="decimal" maxlength="10" autocomplete="off"></label><div class="nfld"><span>Moeda</span>' + neChips('pickmoeda', [['USD', 'US$'], ['BRL', 'R$']], d.moeda || 'USD') + '</div></div>' +
    '<label class="nfld">Observações<textarea data-f="notas" rows="2" maxlength="600" placeholder="Quem deu, ocasião…">' + esc(d.notas || '') + '</textarea></label>' +
    '<div class="nduo"><label class="nfld">Pontuação<input data-f="pt_nota" value="' + esc(d.pt_nota || '') + '" inputmode="decimal" maxlength="5" autocomplete="off" placeholder="Ex.: 96"></label><label class="nfld">De quem<input data-f="pt_fonte" value="' + esc(d.pt_fonte || '') + '" maxlength="30" autocomplete="off" placeholder="Ex.: RP" autocapitalize="characters"></label></div>' +
    '<button class="nlk" type="button" data-a="ned" data-x="mais">Pronto</button></div>';
}
function neEd(m) {
  var k = m.ed; if (!k) return '';
  if (k === 'mais') return neMais(m);
  if (k === 'foto') return '<div class="ned" data-k="ed-foto"><label class="nlk" for="f-egal">Trocar a foto</label><button class="nlk" type="button" data-a="efotodel">Remover a foto</button></div>';
  return '<div class="ned" data-k="ed-' + k + '"><span class="nrot">' + NE_ROT[k] + '</span>' + neCampo(m, k) + '<button class="nlk" type="button" data-a="ned" data-x="' + k + '">Pronto</button></div>';
}
function neLeitura(m) {
  var t = m.leitura === 'lendo' ? '<span class="spin" aria-hidden="true"></span>Lendo o rótulo…' : m.leitura === 'ok' ? I.check + 'Rótulo lido. Confira antes de guardar.' : m.leitura === 'nada' ? 'Não deu para ler o rótulo. Escreva o nome; a foto continua valendo.' : m.leitura === 'erro' ? esc(m.leituraMsg || MSG.leitura_falhou) : '';
  return '<p class="note eleit' + (m.leitura === 'erro' ? ' bad' : '') + '" id="e-leitura"' + (t ? '' : ' hidden') + ' aria-live="polite">' + t + '</p>';
}
function neDup(d) {
  var dup = dupProduto(d);
  return '<div id="sg-dup"' + (dup ? '' : ' hidden') + '>' + (dup ? '<a class="notice" style="margin:0" href="#/v/' + dup.id + '">' + I.glass + '<span>' + esc(dup.nome) + (dup.safra ? ' ' + dup.safra : '') + ' já está cadastrado' + (stock(dup.id).length ? ', com ' + plural(stock(dup.id).length, 'garrafa', 'garrafas') : '') + '. Abra a ficha para adicionar garrafas.</span><b>Abrir</b></a>' : '') + '</div>';
}
function neInicio(m) {
  var d = m.draft, bar = !!d.bar, nome = neTxt(d, 'nome');
  var sub = m.fotoUrl ? 'Toque para refazer a foto' : 'Aponte para o rótulo — a IA preenche os dados';
  return '<div class="nini" data-k="ini">' + (formaCadastro() === 'perguntas' ? '<h2 class="nq">' + (bar ? 'O que você vai guardar?' : 'Qual é o vinho?') + '</h2>' : '') +
    '<div class="ncap"><label class="visor' + (m.leitura === 'lendo' ? ' lendo' : '') + '" for="f-ecam"><span class="vframe">' + (m.fotoUrl ? '<img src="' + esc(m.fotoUrl) + '" alt="Foto escolhida">' : NE_GARRAFA) + '</span><b>' + (m.fotoUrl ? 'Tirar outra foto' : 'Fotografar o rótulo') + '</b><span class="vsub">' + sub + '</span></label>' +
    '<label class="nlk ngal" for="f-egal">Escolher da galeria</label></div>' + neLeitura(m) +
    '<div class="nou" aria-hidden="true"><span>ou</span></div>' +
    '<input class="nnome" data-f="nome" value="' + esc(d.nome || '') + '" ' + NE_ATTR.nome + ' placeholder="' + (bar ? 'Escreva o nome do item' : 'Escreva o nome do vinho') + '" aria-label="' + (bar ? 'Nome do item' : 'Nome do vinho') + '" autocomplete="off">' + sugBox(m, 'sg-nome', ['nome']) +
    '<button class="btn primary block" type="button" data-a="nenome"' + (nome ? '' : ' hidden') + '>Continuar</button></div>' + errLine(m) +
    '<button class="nlk nfim" type="button" data-a="etype" data-x="' + (bar ? '0' : '1') + '">' + (bar ? 'Cadastrar um vinho' : 'Cadastrar item do bar') + '</button>';
}
function neBotao(m) { var o = neDestino(m.draft); return busyBtn('doentrada', o ? 'Guardar · ' + o : 'Guardar sem lugar', 'Guardando…'); }
function neCartao(m) {
  var d = m.draft, pal = function (k, falta) { var v = k === 'qtd' ? plural(d.qtd || 1, 'garrafa', 'garrafas') : k === 'estilo' ? STYLE_ONE[d.estilo] : neTxt(d, k);
    return '<button class="pal' + (v ? '' : ' vz') + '" type="button" data-a="ned" data-x="' + k + '" aria-expanded="' + (m.ed === k) + '">' + esc(v || '+ ' + falta) + '</button>'; };
  var r = resumoMais(d);
  return '<div class="ncart" data-k="cartao">' + (m.fotoUrl ? '<button class="nfoto" type="button" data-a="ned" data-x="foto" aria-label="Trocar ou remover a foto"><img src="' + esc(m.fotoUrl) + '" alt=""></button>' : '<label class="nlk" for="f-egal">+ foto do rótulo</label>') +
    '<h2>' + pal('nome', 'nome') + '</h2><p>' + pal('produtor', 'produtor') + ' · ' + (d.bar ? '' : pal('regiao', 'região') + ', ') + pal('pais', 'país') + '</p><p class="b">' + (d.bar ? pal('categoria', 'categoria') : pal('safra', 'safra') + ' · ' + pal('estilo', 'tipo')) + ' · ' + pal('qtd') + '</p></div>' +
    (m.leitura && m.leitura !== 'ok' ? neLeitura(m) : '<p class="note ntoque">' + (m.leitura === 'ok' ? 'Rótulo lido. ' : '') + 'Toque numa palavra para corrigir.</p>') + neDup(d) +
    (m.ed && m.ed !== 'mais' ? neEd(m) : '<div class="ncen" data-k="onde"><h3 class="nq2">Onde vai ficar?</h3>' + neOnde(m) + '</div>' + (m.ed === 'mais' ? neEd(m) : '')) + errLine(m) +
    '<div class="nfim">' + neMaisBtn(m, d, r) + neBotao(m) + '</div>';
}
function nePerguntas(m) {
  var d = m.draft, ps = nePasso(m), lista = nePassos(m), i = ps === 'fim' ? lista.length : lista.indexOf(ps);
  var val = function (k) { return k === 'qtd' ? String(d.qtd || 1) : k === 'onde' ? neDestino(d) || 'Definir depois' : k === 'estilo' ? STYLE_ONE[d.estilo] || '—' : k === 'safra' ? neTxt(d, k) || 'Sem safra' : neTxt(d, k); };
  var linha = function (k, acao) { var v = val(k); return '<button class="dito" type="button" data-a="' + acao + '" data-x="' + k + '"><span>' + (k === 'nome' ? (d.bar ? 'Item' : 'Vinho') : NE_ROT[k]) + '</span><b' + (v ? '' : ' class="vz"') + '>' + esc(v || 'acrescentar') + '</b></button>' + (acao === 'ned' && m.ed === k ? neEd(m) : ''); };
  var ori = ['produtor', 'regiao', 'pais'], vz = m.verVazios ? [] : ori.filter(function (k) { return !neTxt(d, k); });
  var ditos = '<div class="nditos">' + linha('nome', 'ned') + lista.filter(function (k, j) { return ps === 'fim' || (m.resp[k] && k !== ps && j < i); }).map(function (k) { return linha(k, 'nevolta'); }).join('') +
    (ps === 'fim' ? ori.filter(function (k) { return m.verVazios || neTxt(d, k); }).map(function (k) { return linha(k, 'ned'); }).join('') +
      (vz.length ? '<button class="dito" type="button" data-a="nevazios" data-x="' + vz[0] + '"><span>' + vz.map(function (k, j) { return j ? NE_ROT[k].toLowerCase() : NE_ROT[k]; }).join(', ') + '</span><b class="vz">acrescentar</b></button>' : '') : '') + '</div>';
  var q = { estilo: 'Que tipo de vinho?', categoria: 'O que é?', safra: 'De que safra?', qtd: 'Quantas garrafas?', onde: 'Onde vai ficar?', fim: 'Tudo certo?' }[ps], c = '', seguir = '<button class="btn block" type="button" data-a="neseguir">Continuar</button>';
  if (ps === 'estilo') c = neCampo(m, 'estilo');
  if (ps === 'categoria') c = neCampo(m, 'categoria') + seguir;
  if (ps === 'safra') { var anos = []; for (var a = YEAR; a > YEAR - 11; a--) anos.push(a); c = '<div class="nanos">' + anos.map(function (y) { return '<button type="button" data-a="nesafra" data-x="' + y + '" aria-pressed="' + (neTxt(d, 'safra') === String(y)) + '">' + y + '</button>'; }).join('') + '<button type="button" data-a="nesafra" data-x="">Sem</button></div><label class="nfld">Outro ano<input data-f="safra" value="' + esc(d.safra || '') + '" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>' + (neTxt(d, 'safra') ? seguir : ''); }
  if (ps === 'qtd') c = m.outraQtd ? neStepper(d) + seguir : '<div class="nanos">' + [1, 2, 3, 4, 6, 12].map(function (n) { return '<button type="button" data-a="neqtd" data-x="' + n + '">' + n + '</button>'; }).join('') + '<button type="button" class="larga" data-a="neoutraqtd">Outra</button></div>';
  if (ps === 'onde') c = neOnde(m) + '<button class="' + (neDestino(d) ? 'btn block' : 'nlk') + '" type="button" data-a="neseguir">' + (neDestino(d) ? 'Continuar' : 'Definir depois') + '</button>';
  if (ps === 'fim') c = '<p class="note">Toque numa resposta para mudar.</p>' + (m.ed === 'mais' ? neEd(m) : '');
  var r = resumoMais(d);
  return '<div class="nbarra" data-k="barra" role="progressbar" aria-label="Andamento" aria-valuemin="0" aria-valuemax="' + lista.length + '" aria-valuenow="' + i + '"><i style="width:' + Math.round((i + 1) / (lista.length + 1) * 100) + '%"></i></div>' + ditos + (m.leitura === 'ok' ? '' : neLeitura(m)) + neDup(d) +
    '<div class="nperg" data-k="p-' + ps + '"><h2 class="nq">' + q + '</h2>' + c + '</div>' + errLine(m) +
    (ps === 'fim' ? '<div class="nfim">' + neMaisBtn(m, d, r) + neBotao(m) + '</div>' : '');
}
function neFeito(m) {
  var d = m.draft, f = m.feito, o = neDestino(d);
  return '<div class="nfeito" data-k="feito" role="status"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M20 33l8 8 16-17"/></svg><h2>' + esc(neTxt(d, 'nome') + (neTxt(d, 'safra') ? ' ' + neTxt(d, 'safra') : '')) + '</h2><p>' + plural(d.qtd || 1, 'garrafa guardada', 'garrafas guardadas') + (o ? ' · ' + esc(o) : ', sem lugar definido') + '</p>' +
    (f.fotoOk === false ? '<p class="err">A foto não subiu. Adicione pela ficha.</p>' : '') + (f.recarregou ? '' : '<p class="note">A adega atualiza quando a conexão voltar.</p>') + '</div>' + errLine(m) +
    '<div class="nfim"><button class="btn primary block" type="button" data-a="neoutro">Cadastrar outro</button>' + (prod(f.pid) ? '<a class="btn block" href="#/v/' + f.pid + '">Ver a ficha</a>' : '') +
    '<button class="nlk" type="button" data-a="desfazerentrada"' + (S.busy ? ' disabled' : '') + '>' + (S.busy === 'desfazerentrada' ? 'Desfazendo…' : 'Desfazer') + '</button></div>';
}
function entradaHtml(m) {
  return sheetOpen('Nova entrada').replace('class="sheet"', 'class="sheet ne"') + '<div class="hd"><span class="ntit">' + (m.feito ? 'Guardado' : 'Nova entrada') + '</span><button class="ib ghost" type="button" data-a="close" aria-label="Fechar">' + I.close + '</button></div>' +
    (m.feito ? neFeito(m) : '<input id="f-ecam" class="sr" type="file" accept="image/*" capture="environment" aria-label="Fotografar o rótulo"><input id="f-egal" class="sr" type="file" accept="image/*" aria-label="Escolher foto da galeria">' +
      (m.fase !== 'ok' ? neInicio(m) : formaCadastro() === 'perguntas' ? nePerguntas(m) : neCartao(m))) + SHEET_END;
}
// Sem tela de conferência: o que falta ou está errado abre no lugar certo.
function validaEntrada(m) {
  var d = m.draft, falha = function (msg, ed) { m.err = msg; if (ed === 'onde') { m.lugar = true; m.ed = null; if (m.resp) m.volta = 'onde'; } else m.ed = ed; if (formaCadastro() === 'perguntas' && /^(estilo|safra)$/.test(ed)) { m.volta = ed; m.ed = null; } return false; };
  m.err = null;
  if (m.kind === 'entrada') {
    if (!neTxt(d, 'nome')) return falha('Informe o nome do ' + (d.bar ? 'item' : 'vinho') + '.', 'nome');
    if (!yearOk(d.safra)) return falha('Safra com quatro dígitos, ou em branco se não tiver.', 'safra');
    if (!d.bar && !d.estilo) return falha('Escolha o tipo do vinho.', 'estilo');
  }
  if (d.preco && !/^\d+([.,]\d{1,2})?$/.test(String(d.preco).trim())) return falha('Preço em números, como 350 ou 89,90.', 'mais');
  if (m.kind === 'entrada') {
    var pn = neTxt(d, 'pt_nota'), pf = neTxt(d, 'pt_fonte');
    if (pn && (!/^\d{1,3}([.,]\d)?$/.test(pn) || parseFloat(pn.replace(',', '.')) > 100)) return falha('Pontuação em números, de 0 a 100, como 96 ou 17,5.', 'mais');
    if (pn && !pf) return falha('Informe de quem é a pontuação, como RP ou WS.', 'mais');
    if (pf && !pn) return falha('Informe a pontuação, ou apague o campo "De quem".', 'mais');
  }
  var ns = neTxt(d, 'nichos'), q = d.qtd || 1;
  if (ns) {
    var arr = parseNichos(ns);
    if (!arr || !arr.length) return falha('Nichos no formato 181 ou 432–434.', 'onde');
    m.dest = { nichos: arr }; m.destLabel = labelNichos(arr);
    if (arr.length !== q) {
      if (m.kind === 'entrada') return falha((arr.length === 1 ? 'É 1 nicho' : 'São ' + arr.length + ' nichos') + ' para ' + plural(q, 'garrafa', 'garrafas') + '. Acerte a quantidade ou os nichos.', 'onde');
      if (arr.length > 1) m.destLabel += ' (' + arr.length + ' nichos para ' + plural(q, 'garrafa', 'garrafas') + ')';
    }
  } else if (d.area) { m.dest = { local: d.area }; m.destLabel = (D.locais.get(d.area) || {}).nome; }
  else { m.dest = {}; m.destLabel = 'Sem local (definir depois)'; }
  return true;
}

function modalHtml(m) {
  var p = m.pid ? prod(m.pid) : null, d = m.draft;
  if (m.kind === 'menu') return menuHtml();
  if (m.kind === 'foto') return fotoHtml(m);
  if (m.kind === 'excluir') {
    var egs = stock(m.pid), egr = locGroups(egs), rot = d.alvo === 'rotulo' || !egs.length;
    if (!rot && !d.loc && egr.length === 1) d.loc = egr[0].key;
    var eg = egr.filter(function (g) { return g.key === d.loc; })[0];
    if (m.step === 'conf') {
      return sheetOpen('Confirmar exclusão') + '<h2>' + (rot ? 'Excluir o rótulo inteiro?' : 'Excluir esta garrafa?') + '</h2>' +
        '<p class="lead">' + (rot ? 'O rótulo e as garrafas dele saem das listas e das contagens.' : 'A garrafa sai das listas e das contagens, e o lugar dela fica livre.') + ' O histórico fica guardado, e quem administra o app consegue restaurar.</p>' +
        summary(p, [safra(p), rot ? plural(egs.length, 'garrafa', 'garrafas') : (eg ? 'sai ' + deLoc(eg.L) : '')].filter(Boolean).join(' · ')) +
        '<dl class="conf"><dt>O que sai</dt><dd>' + (rot ? 'Rótulo inteiro, com ' + plural(egs.length, 'garrafa', 'garrafas') : 'Uma garrafa') + '</dd>' +
        '<dt>De onde</dt><dd>' + esc(rot ? (egs.length ? locLabel(egs, true) : '—') : (eg ? locName(eg.L) : '—')) + '</dd>' +
        '<dt>Motivo</dt><dd>' + esc(d.motivo) + '</dd><dt>Registrado por</dt><dd>' + esc(meuNome()) + '</dd></dl>' +
        errLine(m) + '<div class="stack-btn">' + busyBtn('doexcluir', rot ? 'Excluir rótulo' : 'Excluir garrafa', 'Excluindo…', 'danger') + '<button class="btn block" type="button" data-a="step" data-x="form">Voltar e corrigir</button></div>' + SHEET_END;
    }
    return sheetOpen('Excluir') + sheetHd('Excluir') + summary(p, [safra(p), plural(egs.length, 'garrafa', 'garrafas') + ' em estoque'].filter(Boolean).join(' · ')) +
      (egs.length ? '<div class="fld"><span>O que excluir?</span>' + pickRow('pickalvo', [['garrafa', 'Uma garrafa'], ['rotulo', 'O rótulo inteiro']], rot ? 'rotulo' : 'garrafa') + '</div>' : '') +
      (!rot && egr.length > 1 ? '<div class="fld"><span>Qual garrafa?</span>' + pickRow('pickloc', egr.map(function (g) { return [g.key, locName(g.L) + (g.gs.length > 1 ? ' · ' + g.gs.length : '')]; }), d.loc) + '</div>' : '') +
      '<label class="fld">Motivo<textarea data-f="motivo" rows="2" maxlength="280" placeholder="Ex.: lancei uma garrafa a mais">' + esc(d.motivo || '') + '</textarea></label>' +
      '<p class="hint">Use para corrigir lançamento errado. Garrafa que foi aberta se registra em “Abrir uma garrafa”.</p>' +
      errLine(m) + '<button class="btn primary block" type="button" data-a="revisar">Revisar</button>' + SHEET_END;
  }
  if (m.kind === 'consumir') {
    var gs = stock(m.pid), groups = locGroups(gs);
    if (!d.loc && groups.length === 1) d.loc = groups[0].key;
    if (m.step === 'conf') {
      var grp = groups.filter(function (g) { return g.key === d.loc; })[0];
      var rest = gs.length - 1;
      return sheetOpen('Confirmar consumo') + '<h2>Confirmar consumo?</h2><p class="lead">A garrafa sai do estoque e o registro entra no histórico da adega.</p>' +
        summary(p, [safra(p), grp ? 'sai ' + deLoc(grp.L) : '', rest === 0 ? 'última garrafa' : rest === 1 ? 'resta 1' : 'restam ' + rest].filter(Boolean).join(' · ')) +
        '<dl class="conf"><dt>Data</dt><dd>' + esc(fmtDate((d.data || todayISO()) + 'T12:00:00')) + '</dd><dt>Ocasião</dt><dd>' + (esc(d.oc) || '—') + '</dd><dt>Com quem</dt><dd>' + (esc(d.cq) || '—') + '</dd><dt>Como estava</dt><dd>' + (esc(d.nota) || '—') + '</dd><dt>Registrado por</dt><dd>' + esc(meuNome()) + '</dd></dl>' +
        errLine(m) + '<div class="stack-btn">' + busyBtn('doconsumir', 'Confirmar consumo', 'Registrando…') + '<button class="btn block" type="button" data-a="step" data-x="form">Voltar e corrigir</button></div>' + SHEET_END;
    }
    return sheetOpen('Abrir uma garrafa') + sheetHd('Abrir uma garrafa') + summary(p, [safra(p), plural(gs.length, 'garrafa', 'garrafas') + ' em estoque'].filter(Boolean).join(' · ')) +
      '<div class="fld"><span>De onde sai?</span>' + pickRow('pickloc', groups.map(function (g) { return [g.key, locName(g.L) + (g.gs.length > 1 ? ' · ' + g.gs.length : '')]; }), d.loc) + '</div>' +
      '<label class="fld">Data<input type="date" data-f="data" max="' + todayISO() + '" value="' + esc(d.data || todayISO()) + '"></label>' +
      field('Ocasião', 'oc', d.oc, 'maxlength="80" placeholder="Jantar, aniversário, presente…" autocapitalize="sentences"') +
      field('Com quem', 'cq', d.cq, 'maxlength="80" placeholder="Opcional"') +
      '<label class="fld">Como estava<textarea data-f="nota" rows="2" maxlength="280" placeholder="Uma linha basta">' + esc(d.nota || '') + '</textarea></label>' +
      errLine(m) + '<button class="btn primary block" type="button" data-a="revisar">Revisar</button>' + SHEET_END;
  }
  if (m.kind === 'mover') {
    var gs2 = stock(m.pid), g2 = locGroups(gs2);
    if (!d.loc && g2.length === 1) d.loc = g2[0].key;
    if (m.step === 'conf') {
      var from = g2.filter(function (g) { return g.key === d.loc; })[0];
      return sheetOpen('Confirmar mudança') + '<h2>Confirmar mudança?</h2><p class="lead">O novo endereço vale a partir de agora e fica no histórico.</p>' + summary(p, safra(p)) +
        '<dl class="conf"><dt>Sai de</dt><dd>' + esc(from ? locName(from.L) : '—') + '</dd><dt>Vai para</dt><dd><b>' + esc(m.destLabel) + '</b></dd><dt>Registrado por</dt><dd>' + esc(meuNome()) + '</dd></dl>' +
        errLine(m) + '<div class="stack-btn">' + busyBtn('domover', 'Confirmar mudança', 'Salvando…') + '<button class="btn block" type="button" data-a="step" data-x="form">Voltar e corrigir</button></div>' + SHEET_END;
    }
    var ar = areas();
    return sheetOpen('Mover garrafa') + sheetHd('Mover garrafa') + summary(p, safra(p)) +
      '<div class="fld"><span>Qual garrafa?</span>' + pickRow('pickloc', g2.map(function (g) { return [g.key, locName(g.L) + (g.gs.length > 1 ? ' · ' + g.gs.length : '')]; }), d.loc) + '</div>' +
      field('Para o nicho', 'nicho', d.nicho, 'inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Número do nicho"') +
      (ar.length ? '<div class="fld"><span>Ou para uma área</span>' + pickRow('pickarea', ar.map(function (L) { return [L.id, L.nome]; }), d.area) + '</div>' : '') +
      (freeNichos(4).length ? '<p class="note">Nichos livres: ' + freeNichos(4).map(pad).join(', ') + '</p>' : '') +
      errLine(m) + '<button class="btn primary block" type="button" data-a="revisar">Revisar</button>' + SHEET_END;
  }
  if (m.kind === 'editar') {
    if (m.step === 'conf') {
      return sheetOpen('Salvar alterações') + '<h2>Salvar alterações?</h2>' + summary(p, safra(p)) +
        '<dl class="conf">' + m.changes.map(function (c) { return '<dt>' + esc(c[0]) + '</dt><dd>' + esc(c[1] == null || c[1] === '' ? '—' : c[1]) + ' → <b>' + esc(c[2] == null || c[2] === '' ? '—' : c[2]) + '</b></dd>'; }).join('') + '</dl>' +
        errLine(m) + '<div class="stack-btn">' + busyBtn('doeditar', 'Salvar alterações', 'Salvando…') + '<button class="btn block" type="button" data-a="step" data-x="form">Voltar e corrigir</button></div>' + SHEET_END;
    }
    var vinho = p.secao !== 'bar';
    return sheetOpen('Editar') + sheetHd('Editar') + summary(p, safra(p)) +
      (vinho ? '<div class="fld"><span>Avaliação</span>' + pickRow('pickrate', escala().map(function (e) { return [e, e]; }), d.avaliacao) + '</div>' +
        '<div class="grid2">' + field('Beber a partir de', 'janela_inicio', d.janela_inicio, 'inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Ano"') + field('Beber até', 'janela_fim', d.janela_fim, 'inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="Ano"') + '</div>' : '') +
      '<label class="fld">Notas<textarea data-f="notas" rows="3" maxlength="600" placeholder="Observações da adega">' + esc(d.notas || '') + '</textarea></label>' +
      disc(m, 'Nome, produtor, safra e origem') + (m.more ? field('Nome', 'nome', d.nome, 'maxlength="140"') + '<div class="grid-ns">' + field('Produtor', 'produtor', d.produtor, 'maxlength="100"') + field('Safra', 'safra', d.safra, 'inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="NV"') + '</div>' +
        '<div class="grid2">' + field('País', 'pais', d.pais, 'maxlength="50"') + field('Região', 'regiao', d.regiao, 'maxlength="80"') + '</div>' +
        (vinho ? '<div class="fld"><span>Tipo</span>' + pickRow('pickstyle', STYLE_ORDER.map(function (s) { return [s, STYLE_ONE[s]]; }), d.estilo) + '</div>' : field('Categoria', 'categoria', d.categoria, 'maxlength="50"'))
        : '') +
      errLine(m) + '<button class="btn primary block" type="button" data-a="revisar">Revisar</button>' + SHEET_END;
  }
  if (m.kind === 'entrada') return entradaHtml(m);
  if (m.kind === 'adicionar') {
    if (m.step === 'conf') {
      return sheetOpen('Confirmar entrada') + '<h2>Confirmar entrada?</h2>' + summary(p, safra(p)) +
        '<dl class="conf"><dt>Garrafas</dt><dd>' + (d.qtd || 1) + '</dd><dt>Onde</dt><dd><b>' + esc(m.destLabel) + '</b></dd>' + (d.preco ? '<dt>Preço pago</dt><dd>' + esc(money(String(d.preco).trim().replace(',', '.'), d.moeda || 'USD')) + ' por garrafa</dd>' : '') +
        '<dt>Registrado por</dt><dd>' + esc(meuNome()) + '</dd></dl>' +
        errLine(m) + '<div class="stack-btn">' + busyBtn('doentrada', 'Guardar ' + plural(d.qtd || 1, 'garrafa', 'garrafas'), 'Guardando…') + '<button class="btn block" type="button" data-a="step" data-x="form">Voltar e corrigir</button></div>' + SHEET_END;
    }
    var ar2 = areasPorUso(), livres = freeNichos(4);
    var arV = m.maisAreas ? ar2 : ar2.slice(0, 4); if (d.area && !arV.some(function (L) { return L.id === d.area; })) arV = arV.concat(ar2.filter(function (L) { return L.id === d.area; }));
    return sheetOpen('Adicionar garrafas') + sheetHd('Adicionar garrafas') + summary(p, safra(p)) +
      '<div class="grid-ns" style="grid-template-columns:132px minmax(0,1fr)"><div class="fld"><span>Garrafas</span>' + neStepper(d) + '</div>' +
      field('Nichos', 'nichos', d.nichos, 'inputmode="text" maxlength="40" placeholder="Ex.: 181 ou 432–434"') + '</div>' +
      (livres.length ? '<div class="fld"><span>Nichos livres</span>' + pickRow('picklivre', livres.map(function (n) { return [String(n), pad(n)]; }), null) + '</div>' : '') +
      (ar2.length ? '<div class="fld"><span>Ou numa área</span><div class="pick">' + arV.map(function (L) { return '<button type="button" data-a="pickarea" data-x="' + esc(L.id) + '" aria-pressed="' + (d.area === L.id) + '">' + esc(L.nome) + '</button>'; }).join('') +
        (ar2.length > arV.length ? '<button type="button" class="more" data-a="maisareas">Mais ' + (ar2.length - arV.length) + ' locais</button>' : '') + '</div></div>' : '') +
      '<div class="grid2">' + field('Preço pago (por garrafa)', 'preco', d.preco, 'inputmode="decimal" maxlength="10" placeholder="Opcional"') +
      '<div class="fld"><span>Moeda</span>' + pickRow('pickmoeda', [['USD', 'US$'], ['BRL', 'R$']], d.moeda || 'USD') + '</div></div>' +
      errLine(m) + '<button class="btn primary block" type="button" data-a="revisar">Revisar</button>' + SHEET_END;
  }
  if (m.kind === 'forma') {
    var ad = adegaAtual(), at = formaCadastro(), op = function (k, t, x) { return '<button class="nforma" type="button" data-a="doforma" data-x="' + k + '" aria-pressed="' + (at === k) + '"' + (S.busy ? ' disabled' : '') + '><b>' + t + '</b><span>' + x + '</span></button>'; };
    return sheetOpen('Forma de cadastrar') + sheetHd('Forma de cadastrar') + '<p class="lead">' + esc(ad ? ad.nome : '') + '</p>' +
      op('cartao', 'Cartão do vinho', 'A foto ou o nome vira a ficha. Toca-se numa palavra para corrigir.') + op('perguntas', 'Uma pergunta por vez', 'Uma pergunta grande por tela, pulando o que a foto já respondeu.') +
      '<p class="note">Vale para todos que cadastram nesta adega.</p>' + errLine(m) + SHEET_END;
  }
  if (m.kind === 'fotos') {
    var r = m.run;
    var head = sheetOpen('Importar fotos') + sheetHd('Fotos do AppSheet');
    if (!r) return head + '<p class="lead">Escolha a pasta de imagens baixada do Drive. O app liga cada foto ao item certo pelo nome do arquivo na planilha, reduz o tamanho e guarda no Supabase. Itens que já têm foto ficam como estão.</p>' +
      '<label class="btn primary block" for="f-lote">' + I.img + 'Escolher a pasta</label><input id="f-lote" class="sr" type="file" webkitdirectory multiple>' +
      '<label class="btn block" for="f-lote2">Ou selecionar as fotos</label><input id="f-lote2" class="sr" type="file" accept="image/*" multiple>' +
      '<p class="note">Vale para ' + esc((adegaAtual() || {}).nome || 'a adega aberta') + '. Pode repetir com outra pasta, como a dos destilados. Deixe o app aberto até terminar.</p>' + SHEET_END;
    if (r.fase === 'lendo') return head + '<p class="lead">Conferindo ' + plural(r.arquivos, 'arquivo', 'arquivos') + ' com a planilha…</p><div class="sk" style="height:8px"></div>' + SHEET_END;
    if (r.fase === 'enviando') {
      var pct = r.total ? Math.round(100 * (r.feitos + r.erros) / r.total) : 0;
      return head + '<p class="lead">Enviando ' + r.feitos + ' de ' + r.total + ' fotos. Deixe o app aberto.</p>' +
        '<div class="win"><div class="track"><span class="fill" style="left:0;width:' + pct + '%;background:var(--gold-ui)"></span></div></div>' +
        (r.erros ? '<p class="err">' + plural(r.erros, 'falha', 'falhas') + ' até agora. Dá para rodar de novo depois; o que já foi não se repete.</p>' : '') + SHEET_END;
    }
    if (r.fase === 'erro') return head + '<p class="err" role="alert">' + esc(r.msg || 'Não foi possível concluir.') + '</p><p class="note">O que já foi enviado fica salvo. Rode de novo para completar.</p><button class="btn block" type="button" data-a="close">Fechar</button>' + SHEET_END;
    return head + '<h2 class="serif" style="margin:0">' + (r.feitos ? plural(r.feitos, 'foto ligada', 'fotos ligadas') : 'Nenhuma foto nova') + '</h2>' +
      '<dl class="conf"><dt>Já tinham foto</dt><dd>' + r.ja + '</dd><dt>Sem arquivo na pasta</dt><dd>' + r.semFoto + '</dd><dt>Arquivos sem item</dt><dd>' + r.sobra + '</dd>' + (r.erros ? '<dt>Falhas</dt><dd>' + r.erros + '</dd>' : '') + '</dl>' +
      '<p class="note">"Arquivos sem item" são fotos antigas que a planilha não usa mais.</p><button class="btn primary block" type="button" data-a="close">Fechar</button>' + SHEET_END;
  }
  if (m.kind === 'noticia') {
    if (m.step === 'del') {
      return sheetOpen('Excluir notícia') + '<h2>Excluir esta notícia?</h2><p class="lead">Ela some de todas as adegas. Não dá para desfazer.</p>' + errLine(m) +
        '<div class="stack-btn">' + busyBtn('doapagarnoticia', 'Excluir notícia', 'Excluindo…') + '<button class="btn block" type="button" ' + (m.direct ? 'data-a="close"' : 'data-a="step" data-x="form"') + '>Voltar</button></div>' + SHEET_END;
    }
    var pub = d.status === 'publicada';
    return sheetOpen(d.id ? 'Editar notícia' : 'Nova notícia') + sheetHd(d.id ? 'Editar notícia' : 'Nova notícia') +
      '<p class="lead">Sempre com a fonte e o link. O resumo é seu, em poucas linhas.</p>' +
      field('Link da matéria', 'url', d.url, 'type="url" inputmode="url" autocapitalize="off" autocomplete="off" maxlength="500" placeholder="https://…"') +
      field('Título', 'titulo', d.titulo, 'maxlength="160"') +
      '<div class="grid2">' + field('Fonte', 'fonte', d.fonte, 'maxlength="60" placeholder="Ex.: Decanter"') + field('Data da matéria', 'publicada_em', d.publicada_em, 'type="date"') + '</div>' +
      '<label class="fld">Resumo<textarea data-f="resumo" rows="3" maxlength="400" placeholder="O que importa para quem tem esse vinho guardado">' + esc(d.resumo || '') + '</textarea></label>' +
      field('Ligar a (produtor, região ou país)', 'termos', d.termos, 'maxlength="200" autocapitalize="off" placeholder="Separe por vírgula"') +
      '<p class="note" id="n-liga">' + esc(ligaTxt(d.termos)) + '</p>' +
      (d.motivo && !pub ? '<p class="note"><b>Por que sugeri:</b> ' + esc(d.motivo) + ' (só você vê; some ao publicar)</p>' : '') +
      errLine(m) + '<div class="stack-btn">' + busyBtn('donoticia', pub ? 'Salvar' : 'Publicar', 'Salvando…') +
      '<button class="btn block" type="button" data-a="donoticia" data-x="rascunho"' + (S.busy ? ' disabled' : '') + '>' + (pub ? 'Tirar do ar (volta a rascunho)' : 'Salvar como rascunho') + '</button>' +
      (d.id ? '<button class="btn block danger" type="button" data-a="step" data-x="del">Excluir</button>' : '') + '</div>' + SHEET_END;
  }
  if (m.kind === 'sugerir') {
    return sheetOpen('Enviar sugestão') + sheetHd('Enviar sugestão') + '<p class="lead">Conte o que faltou, o que atrapalhou ou o que gostaria de ver no app. A mensagem vai direto para a administração.</p>' +
      '<label class="fld">Sua sugestão<textarea data-f="texto" rows="5" maxlength="2000" placeholder="Escreva aqui">' + esc(d.texto || '') + '</textarea></label>' +
      errLine(m) + busyBtn('dosugerir', 'Enviar', 'Enviando…') + SHEET_END;
  }
  if (m.kind === 'sugestao') {
    return sheetOpen('Atualizar sugestão') + sheetHd('Atualizar sugestão') + '<p class="note sgt">' + esc(d.texto || '') + '</p>' +
      '<div class="fld"><span>Situação</span>' + pickRow('pickstatus', [['nova', 'Nova'], ['em_analise', 'Em análise'], ['feita', 'Feita'], ['descartada', 'Descartada']], d.status) + '</div>' +
      '<label class="fld">Nota interna (só você vê)<textarea data-f="nota" rows="3" maxlength="1000">' + esc(d.nota || '') + '</textarea></label>' +
      errLine(m) + busyBtn('dosugestao', 'Salvar', 'Salvando…') + SHEET_END;
  }
  if (m.kind === 'senha') {
    return sheetOpen('Trocar senha') + sheetHd('Trocar senha') + '<p class="lead">Use pelo menos 8 caracteres. A nova senha vale para todos os aparelhos.</p>' +
      '<label class="fld">Nova senha<input data-f="s1" type="password" autocomplete="new-password" value="' + esc(d.s1 || '') + '"></label>' +
      '<label class="fld">Repita a nova senha<input data-f="s2" type="password" autocomplete="new-password" value="' + esc(d.s2 || '') + '"></label>' +
      errLine(m) + busyBtn('dosenha', 'Salvar nova senha', 'Salvando…') + SHEET_END;
  }
  if (m.kind === 'pessoas') {
    var a = adegaAtual();
    return sheetOpen('Pessoas com acesso') + sheetHd('Pessoas com acesso') + '<p class="lead">' + esc(a ? a.nome : '') + '</p>' +
      '<div class="feed">' + (D.membros.length ? D.membros.map(function (mb) { return '<div class="fi" style="grid-template-columns:40px 1fr auto"><span class="av" style="grid-row:span 1;width:36px;height:36px">' + esc((mb.nome_exibicao || '?').charAt(0).toUpperCase()) + '</span><span class="t" style="align-self:center">' + esc(mb.nome_exibicao || 'Sem nome') + (S.me && mb.user_id === S.me.id ? ' <span class="hint">(você)</span>' : '') + '</span><span class="role" style="align-self:center">' + esc(PAPEL_NOME[mb.papel] || mb.papel) + '</span></div>'; }).join('') : '<p class="hint">Ninguém além do administrador ainda.</p>') + '</div>' +
      '<p class="note">' + (S.me && S.me.is_admin ? 'O administrador vê todas as adegas. Novos acessos são criados no Supabase e ligados por convite de e-mail.' : 'Para dar acesso a mais alguém, fale com o administrador.') + '</p>' + SHEET_END;
  }
  return sheetOpen('') + sheetHd('') + SHEET_END;
}
function navLink(href, icon, label, opts) {
  opts = opts || {};
  var tip = opts.tip || (label + (opts.cnt ? ' · ' + opts.cnt : (opts.sub ? ' · ' + opts.sub : '')));
  return '<a class="dlink' + (opts.cls ? ' ' + opts.cls : '') + '" href="' + href + '"' +
    (opts.tab ? ' data-a="tab" data-x="' + href + '"' : '') +
    ' data-tip="' + esc(tip) + '">' +
    '<span class="di" aria-hidden="true">' + icon + '</span>' +
    '<span class="dt">' + esc(label) + '</span>' +
    (opts.cnt ? '<span class="cnt">' + opts.cnt + '</span>' : (opts.sub ? '<small>' + esc(opts.sub) + '</small>' : '')) +
    '</a>';
}
function navItems() {
  var A = X.adega, B = X.bar, ab = countB(A.filter(function (id) { return paraAbrir(prod(id)); }));
  var rasc = D.noticias.filter(function (n) { return n.status !== 'publicada'; }).length;
  var sgNovas = D.sugs.filter(function (x) { return x.status === 'nova'; }).length;
  var main =
    navLink('#/', I.home, 'Início', { tab: true }) +
    navLink('#/vinhos', I.glass, 'Vinhos', { tab: true, sub: plural(A.length, 'rótulo', 'rótulos') }) +
    navLink('#/bar', I.bar, 'Bar e outros', { tab: true, sub: plural(B.length, 'item', 'itens') }) +
    navLink(hrefGroup('abrir', 'todos'), I.clock, 'Para abrir logo', { cnt: ab || '' }) +
    navLink('#/consumidos', I.consumed, 'Consumidos', { sub: consumidos().length ? plural(consumidos().length, 'garrafa', 'garrafas') : '' }) +
    navLink('#/historico', I.hist, 'Histórico') +
    ((S.me && S.me.is_admin) || noticiasDaAdega().length ? navLink('#/noticias', I.news, 'Do mundo do vinho', { cnt: (S.me && S.me.is_admin && rasc) ? rasc : '' }) : '') +
    navLink('#/painel', I.chart, 'Painel', { tab: true });
  var admin = (S.me && S.me.is_admin) ?
    navLink('#/ia', I.spark, 'Sugestões da IA', { cnt: D.ia.length || '' }) +
    navLink('#/tabela', I.table, 'Edição em massa') +
    navLink('#/sugestoes', I.inbox, 'Sugestões recebidas', { cnt: sgNovas || '' }) +
    navLink('#/excluidos', I.trash, 'Excluídos') : '';
  return { main: main, admin: admin };
}
function adegaOptsHtml(compact) {
  return S.adegas.map(function (x) {
    var cnt = compact ? (x.garrafas ? nfmt(x.garrafas) : 'vazia') : (x.garrafas ? plural(x.garrafas, 'garrafa', 'garrafas') : 'sem dados');
    return '<button class="adega-opt" type="button" data-a="adega" data-x="' + x.id + '" aria-current="' + (x.id === S.adegaId) + '"><i></i><span>' + esc(x.nome) + '</span><small>' + cnt + '</small></button>';
  }).join('');
}
function menuHtml() {
  var a = adegaAtual(), A = X.adega, B = X.bar, pl = papel(), items = navItems();
  var adegasHtml = (S.me && S.me.is_admin && S.adegas.length) ? '<div class="dsec"><span class="lbl">Adegas</span>' + adegaOptsHtml() + '</div>' : '';
  var body =
    '<div class="dsec" style="padding-top:var(--space-5)"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:var(--space-3)"><div style="min-width:0"><div style="font-family:var(--serif);font-size:24px;line-height:1.15">' + esc(a ? a.nome : 'App Adega') + '</div><div class="hint" style="margin-top:2px">' + plural(countB(A) + countB(B), 'garrafa', 'garrafas') + ' · ' + plural(A.length + B.length, 'rótulo', 'rótulos') + '</div></div><button class="ib ghost" type="button" data-a="close" aria-label="Fechar menu" style="margin:calc(var(--space-2) * -1) calc(var(--space-3) * -1) 0 0">' + I.close + '</button></div></div>' +
    adegasHtml +
    '<div class="dsec"><span class="lbl">Adega</span>' + items.main + items.admin + '</div>' +
    '<div class="dsec" style="border-bottom:0;margin-top:auto">' +
      navLink('#/config', I.gear, 'Configurações', { sub: PAPEL_NOME[pl] || 'Aparência e conta' }) +
      navLink('#/ajuda', I.help, 'Ajuda e sobre', { cls: 'sobre', sub: 'versão ' + VERSION }) +
    '</div>';
  var cur = routeHash(S.route.name === 'vinho' && S.listRoute ? S.listRoute : S.route);
  body = body.replace('href="' + cur + '"', 'aria-current="page" href="' + cur + '"');
  return '<div class="layer drawer"><div class="scrim" data-a="close"></div><div class="dpan" role="dialog" aria-modal="true" aria-label="Menu" tabindex="-1" data-panel>' + body + '</div></div>';
}
function sideHtml(lr) {
  var a = adegaAtual(), A = X.adega, B = X.bar, rail = isRail(), items = navItems();
  var multi = !!(S.me && S.me.is_admin && S.adegas.length > 1);
  var sub = plural(countB(A) + countB(B), 'garrafa', 'garrafas') + ' · ' + plural(A.length + B.length, 'rótulo', 'rótulos');
  var ini = (a && a.nome ? a.nome.replace(/^Adega\s+/i, '').trim().charAt(0) : 'A').toUpperCase();
  var headMain = multi
    ? '<details class="adega-sw"' + (S.ui.adegaOpen ? ' open' : '') + '><summary><span class="sttl"><b>' + esc(a ? a.nome : 'App Adega') + '</b><small>' + sub + '</small></span>' + I.chev + '</summary><div class="adega-list">' + adegaOptsHtml(true) + '</div></details>'
    : '<div class="sttl"><b>' + esc(a ? a.nome : 'App Adega') + '</b><small>' + sub + '</small></div>';
  var mono = multi ? '<button class="smono" type="button" data-a="railadega" aria-label="Trocar adega" data-tip="' + esc((a ? a.nome : 'Adega') + ' · Trocar') + '">' + esc(ini) + '</button>' : '';
  var tog = '<button class="sbtn" type="button" data-a="rail" aria-expanded="' + (!rail) + '" aria-label="' + (rail ? 'Expandir menu' : 'Recolher menu') + '" data-tip="' + (rail ? 'Expandir menu' : 'Recolher menu') + '" data-kbd="[">' + I.rail + '</button>';
  return '<div class="shead">' + headMain + tog + mono + '</div>' +
    '<div class="stools">' +
      '<a class="ssearch" href="#/busca" data-a="newq" data-tip="Buscar" data-kbd="/">' + I.search + '<span class="dt">Buscar</span><kbd aria-hidden="true">/</kbd></a>' +
      (canWrite() ? '<button class="btn primary" type="button" data-a="entrada" data-x="' + (lr.name === 'bar' || lr.secao === 'bar' ? 'bar' : '') + '" data-tip="Nova entrada">' + I.plus + '<span class="dt">Nova entrada</span></button>' : '') +
    '</div>' +
    '<nav class="snav" aria-label="Adega">' + items.main +
      (items.admin ? '<div class="ssep" role="separator"></div><span class="slbl">Administração</span>' + items.admin : '') +
    '</nav>' +
    '<div class="sfoot">' +
      navLink('#/config', I.gear, 'Configurações') +
      navLink('#/ajuda', I.help, 'Ajuda e sobre', { cls: 'sobre', sub: 'v' + VERSION }) +
    '</div>';
}
function routeHash(r) {
  if (r.name === 'grupo') return hrefGroup(r.modo, r.chave, r.secao);
  if (r.name === 'vinho') return '#/v/' + r.id;
  if (r.name === 'sobre') return '#/ajuda';
  return r.name === 'home' ? '#/' : '#/' + r.name;
}
function fotoHtml(m) {
  var p = prod(m.pid), u = fotoUrl(p), write = canWrite();
  var busy = S.busy === 'foto';
  return '<div class="layer viewer"><div class="scrim" data-a="close"></div><div class="vin" role="dialog" aria-modal="true" aria-label="Foto da garrafa" tabindex="-1" data-panel>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:var(--space-3)"><span style="font-family:var(--serif);font-size:19px;min-width:0">' + esc(p.nome) + (p.safra ? ' ' + p.safra : '') + '</span><button class="ib" type="button" data-a="close" aria-label="Fechar foto" style="background:#171B1A;border-color:#262C2A;color:#EEEAE2">' + I.close + '</button></div>' +
    '<div class="pic">' + (u ? '<img src="' + esc(u) + '" alt="Foto da garrafa">' : '<div class="ph">' + I.img + '<span>' + (write ? 'Ainda sem foto. Tire uma foto da garrafa ou do rótulo.' : 'Ainda sem foto.') + '</span></div>') + '</div>' +
    (write ? '<label class="btn block" for="f-foto" style="background:#171B1A;border-color:#262C2A;color:#EEEAE2' + (busy ? ';opacity:.6;pointer-events:none' : '') + '">' + (busy ? '<span class="spin" aria-hidden="true"></span>Enviando foto…' : I.camera + (u ? 'Trocar foto' : 'Adicionar foto')) + '</label><input id="f-foto" class="sr" type="file" accept="image/*" data-p="' + p.id + '">' : '') +
    errLine(m) + '</div></div>';
}

/* ------------------------------------------------------------------ render principal */
var shell = null;
var tipTimer = null, tipOpen = false, tipSuppressKey = null;
function tipKey(el) { return el ? (el.getAttribute('href') || el.getAttribute('data-a') || el.getAttribute('data-tip')) : null; }
function hideTip() {
  clearTimeout(tipTimer);
  tipOpen = false;
  var t = document.getElementById('rtip');
  if (!t) return;
  t.classList.remove('open');
  if (typeof t.hidePopover === 'function') { try { if (t.matches(':popover-open')) t.hidePopover(); } catch (e) {} }
}
function showTip(el) {
  if (!el || !document.documentElement.classList.contains('rail')) return;
  if (tipSuppressKey && tipKey(el) === tipSuppressKey) return;
  var txt = el.getAttribute('data-tip');
  if (!txt) return;
  var t = document.getElementById('rtip');
  if (!t) return;
  clearTimeout(tipTimer);
  var kbd = el.getAttribute('data-kbd');
  t.innerHTML = '<span>' + esc(txt) + '</span>' + (kbd ? '<kbd aria-hidden="true">' + esc(kbd) + '</kbd>' : '');
  var r = el.getBoundingClientRect(), sr = document.getElementById('side').getBoundingClientRect();
  var top = Math.max(24, Math.min(window.innerHeight - 24, r.top + r.height / 2));
  t.style.left = Math.round(sr.right + 8) + 'px';
  t.style.top = Math.round(top) + 'px';
  if (typeof t.showPopover === 'function') { try { if (!t.matches(':popover-open')) t.showPopover(); } catch (e) {} }
  t.classList.add('open');
  tipOpen = true;
}
function toggleRail() {
  PREF.rail = !isRail();
  if (PREF.rail) S.ui.adegaOpen = false;
  savePref();
  hideTip();
  render();
}
function ensureShell() {
  var app = document.getElementById('app');
  if (shell && document.getElementById('screen')) return;
  app.innerHTML = '<aside id="side" aria-label="Menu"><div id="side-in"></div><div id="rtip" class="rtip" role="tooltip" popover="manual"></div></aside><div id="screen"></div><div id="detail"></div><div id="dock"></div><div id="layer"></div><div class="toasts" id="toasts" aria-live="polite"></div>';
  shell = true;
  document.getElementById('detail').addEventListener('scroll', onScroll, { passive: true });
  var side = document.getElementById('side'), tip = document.getElementById('rtip');
  side.addEventListener('pointerover', function (ev) {
    var trg = ev.target.closest('[data-tip]');
    if (!trg) return;
    if (tipSuppressKey && tipKey(trg) === tipSuppressKey) return;
    tipSuppressKey = null;
    showTip(trg);
  });
  side.addEventListener('pointerout', function (ev) {
    var from = ev.target.closest('[data-tip]');
    if (!from) return;
    if (ev.relatedTarget && (from.contains(ev.relatedTarget) || (tip && tip.contains(ev.relatedTarget)))) return;
    clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 90);
  });
  document.addEventListener('pointermove', function (ev) {
    if (!tipSuppressKey) return;
    var trg = ev.target && ev.target.closest ? ev.target.closest('[data-tip]') : null;
    if (!trg || tipKey(trg) !== tipSuppressKey) tipSuppressKey = null;
  }, { passive: true });
  side.addEventListener('focusin', function (ev) {
    var trg = ev.target.closest('[data-tip]');
    if (trg && trg.matches(':focus-visible')) showTip(trg);
  });
  side.addEventListener('focusout', function () { hideTip(); });
  side.addEventListener('scroll', hideTip, true);
  side.addEventListener('click', function (ev) { tipSuppressKey = tipKey(ev.target.closest('[data-tip]')); hideTip(); });
  tip.addEventListener('pointerenter', function () { clearTimeout(tipTimer); });
  tip.addEventListener('pointerleave', function () { clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 90); });
}
function render() {
  ensureShell();
  var screen = document.getElementById('screen'), dock = document.getElementById('dock');
  var html, showDock = false, r = S.route;
  var wide = isWide() && S.phase === 'app', det = wide && r.name === 'vinho', lr = r;
  if (det) { lr = S.listRoute || { name: (prod(r.id) && prod(r.id).secao === 'bar') ? 'bar' : 'vinhos' }; S.listRoute = lr; }
  if (S.phase === 'boot') html = '<div class="boot">Carregando…</div>';
  else if (S.phase === 'config') html = viewMessage('Configuração incompleta', 'Falta a chave pública do Supabase no arquivo config.js.');
  else if (S.phase === 'login') html = viewLogin();
  else if (S.phase === 'loading') html = viewLoading();
  else if (S.phase === 'noadega') html = viewMessage('Nenhuma adega ligada', 'Sua conta ainda não está ligada a nenhuma adega. Fale com quem administra o app.', '<button class="btn" type="button" data-a="sair">Sair</button>');
  else if (S.phase === 'erro') html = viewMessage('Não foi possível carregar', S.ui.bootErr || 'Tente de novo em instantes.', '<button class="btn primary" type="button" data-a="retry">Tentar de novo</button>');
  else {
    if (lr.name === 'home') { html = viewHome(); showDock = true; }
    else if (lr.name === 'vinhos') { html = viewVinhos(); showDock = true; }
    else if (lr.name === 'bar') { html = viewBar(); showDock = true; }
    else if (lr.name === 'painel') { html = viewPainel(); showDock = true; }
    else if (lr.name === 'grupo') html = viewGroup(lr);
    else if (lr.name === 'vinho') html = viewFicha(lr.id);
    else if (lr.name === 'busca') html = viewBusca();
    else if (lr.name === 'historico') html = viewHistorico();
    else if (lr.name === 'noticias') html = viewNoticias();
    else if (lr.name === 'consumidos') html = viewConsumidos();
    else if (lr.name === 'sugestoes') html = viewSugestoes();
    else if (lr.name === 'ia') html = viewIA();
    else if (lr.name === 'tabela') html = viewTabela();
    else if (lr.name === 'excluidos') html = viewExcluidos();
    else if (lr.name === 'config') html = viewConfig();
    else if (lr.name === 'sobre' || lr.name === 'ajuda') html = viewAjuda();
    else html = viewHome();
  }
  var screenKey = S.phase + ':' + routeKey(lr);
  if (screen.getAttribute('data-route') !== screenKey) { screen.setAttribute('data-route', screenKey); screen.innerHTML = strip(html); }
  else morph(screen, html);
  var dockHtml = '';
  if (showDock && !wide) {
    var t = r.name, bar = t === 'bar';
    dockHtml = '<div class="dock"><nav aria-label="Seções">' +
      '<a href="#/" data-a="tab" data-x="#/" aria-label="Início"' + (t === 'home' ? ' aria-current="page"' : '') + '>' + I.home + '<span class="lbl">Início</span></a>' +
      '<a href="#/vinhos" data-a="tab" data-x="#/vinhos" aria-label="Vinhos"' + (t === 'vinhos' ? ' aria-current="page"' : '') + '>' + I.glass + '<span class="lbl">Vinhos</span></a>' +
      '<a href="#/bar" data-a="tab" data-x="#/bar" aria-label="Bar"' + (bar ? ' aria-current="page"' : '') + '>' + I.bar + '<span class="lbl">Bar</span></a>' +
      '<a href="#/painel" data-a="tab" data-x="#/painel" aria-label="Painel"' + (t === 'painel' ? ' aria-current="page"' : '') + '>' + I.chart + '<span class="lbl">Painel</span></a></nav>' +
      (canWrite() ? '<button class="fab" type="button" data-a="entrada" data-x="' + (bar ? 'bar' : '') + '" aria-label="' + (bar ? 'Nova entrada no bar' : 'Nova entrada de vinho') + '">' + I.plus + '</button>' : '') + '</div>';
  } else if (S.phase === 'app' && r.name === 'grupo' && !wide && canWrite()) {
    dockHtml = '<div class="dock solo"><button class="fab" type="button" data-a="entrada" data-x="' + (r.secao === 'bar' ? 'bar' : '') + '" aria-label="' + (r.secao === 'bar' ? 'Nova entrada no bar' : 'Nova entrada de vinho') + '">' + I.plus + '</button></div>';
  } else if (S.phase === 'app' && r.name === 'vinho' && !wide) dockHtml = fichaActions(r.id);
  morph(dock, dockHtml);
  var root = document.documentElement, dEl = document.getElementById('detail'), sEl = document.getElementById('side-in');
  var rail = wide && isRail();
  root.classList.toggle('sideon', wide); root.classList.toggle('rail', rail); root.classList.toggle('detailon', det);
  if (!rail) hideTip();
  var dHtml = det ? viewFicha(r.id, true) + fichaActions(r.id) : '';
  var dKey = det ? r.id : '';
  if (dEl.getAttribute('data-id') !== dKey) { dEl.setAttribute('data-id', dKey); dEl.innerHTML = strip(dHtml); } else morph(dEl, dHtml);
  morph(sEl, wide ? sideHtml(lr) : '');
  if (wide) {
    var cur = routeHash(lr), selHash = det ? '#/v/' + r.id : '';
    Array.prototype.forEach.call(sEl.querySelectorAll('a.dlink'), function (a) { if (a.getAttribute('href') === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    Array.prototype.forEach.call(screen.querySelectorAll('a[href^="#/v/"]'), function (a) { a.classList.toggle('sel', a.getAttribute('href') === selHash); });
  }
  if (S.modal) renderLayer();
  onScroll();
}
function onScroll() {
  var t = document.getElementById('top');
  if (t) {
    t.classList.toggle('scrolled', window.scrollY > 4);
    var h = t.querySelector('.h1') && document.querySelector('#screen .hero h1');
    if (h) t.classList.toggle('show-title', h.getBoundingClientRect().bottom < t.getBoundingClientRect().bottom - 4);
  }
  var d = document.getElementById('dtop'), pane = document.getElementById('detail');
  if (d && pane) {
    d.classList.toggle('scrolled', pane.scrollTop > 4);
    var dh = pane.querySelector('.hero h1');
    if (dh) d.classList.toggle('show-title', dh.getBoundingClientRect().bottom < d.getBoundingClientRect().bottom - 4);
  }
}
window.addEventListener('scroll', onScroll, { passive: true });

/* ------------------------------------------------------------------ ações */
function guardOnline() {
  if (!S.ui.offline && navigator.onLine) return true;
  toast('Sem internet. Tente de novo quando a conexão voltar.', { err: true });
  if (navigator.onLine) sync(true);   // o aparelho tem rede e só uma chamada falhou: tenta voltar sozinho
  return false;
}
function fail(e, m) {
  if (e && e.kind === 'sessao') { toLogin(MSG.sessao); return; }
  var msg = (e && e.message) || 'Algo deu errado.';
  if (e && (e.kind === 'garrafa_indisponivel' || e.kind === 'garrafa_inexistente')) { closeModal(); toast(msg, { err: true }); sync(true); return; }
  if (m && S.modal === m) { m.err = msg; S.busy = null; renderLayer(); } else toast(msg, { err: true });
}
function run(name, fn) {
  if (S.busy) return;
  if (!guardOnline()) return;
  S.busy = name; if (S.modal) { S.modal.err = null; renderLayer(); }
  var m = S.modal;
  return Promise.resolve().then(fn).then(function (r) { S.busy = null; return r; }, function (e) { S.busy = null; fail(e, m); });
}
function pickGarrafa(pid, locKey) { var gs = stock(pid).filter(function (g) { return (g.local_id || 'none') === locKey; }); return gs[0] || null; }
function parseNichos(txt) {
  var out = [], seen = {}, bad = false;
  String(txt || '').split(/[,;/]+/).forEach(function (part) {
    var t = part.trim(); if (!t) return;
    var mm = t.match(/^(\d{1,4})\s*(?:[-–a]+\s*(\d{1,4}))?$/);
    if (!mm) { bad = true; return; }
    var a = +mm[1], b = +(mm[2] || mm[1]); if (b < a) { var x = a; a = b; b = x; }
    if (a < 1 || b < 1 || b - a > 119) { bad = true; return; }
    for (var k = a; k <= b; k++) {
      if (seen[k]) { bad = true; return; }
      seen[k] = 1; out.push(k);
    }
  });
  return bad ? null : out;
}
function yearOk(v) { return v === '' || v == null || (/^\d{4}$/.test(String(v)) && +v >= 1800 && +v <= 2200); }
function labelNichos(ns) { if (ns.length === 1) return 'Nicho ' + pad(ns[0]); return 'Nichos ' + ns.map(pad).join(', ').replace(/(\d+), (?:\d+, )*(\d+)$/, function (all, a, b) { return ns.every(function (n, i) { return i === 0 || n === ns[i - 1] + 1; }) ? a + '–' + b : all; }); }

function revisar() {
  var m = S.modal, d = m.draft, p = m.pid ? prod(m.pid) : null;
  m.err = null;
  if (m.kind === 'excluir') {
    if (d.alvo !== 'rotulo' && stock(m.pid).length && !d.loc) { m.err = 'Escolha qual garrafa sai.'; return renderLayer(); }
    if (String(d.motivo || '').trim().length < 3) { m.err = 'Escreva o motivo da exclusão.'; return renderLayer(); }
    m.step = 'conf'; return renderLayer({ step: true });
  }
  if (m.kind === 'consumir') {
    if (!d.loc) { m.err = 'Escolha de onde sai a garrafa.'; return renderLayer(); }
    if (d.data && d.data > todayISO()) { m.err = 'A data não pode ser no futuro.'; return renderLayer(); }
    m.step = 'conf'; return renderLayer({ step: true });
  }
  if (m.kind === 'mover') {
    if (!d.loc) { m.err = 'Escolha qual garrafa vai mudar de lugar.'; return renderLayer(); }
    var n = String(d.nicho || '').trim();
    if (n) {
      if (!/^\d{1,4}$/.test(n) || +n < 1) { m.err = 'Digite só o número do nicho, como 181.'; return renderLayer(); }
      var cur = D.locais.get(d.loc); if (cur && isNicho(cur) && nichoNum(cur) === +n) { m.err = MSG.mesmo_local; return renderLayer(); }
      m.dest = { nicho: +n }; m.destLabel = 'Nicho ' + pad(+n);
    } else if (d.area) {
      if (d.area === d.loc) { m.err = MSG.mesmo_local; return renderLayer(); }
      m.dest = { local: d.area }; m.destLabel = (D.locais.get(d.area) || {}).nome;
    } else { m.err = 'Informe um nicho ou escolha uma área.'; return renderLayer(); }
    m.step = 'conf'; return renderLayer({ step: true });
  }
  if (m.kind === 'editar') {
    if (!yearOk(d.janela_inicio) || !yearOk(d.janela_fim)) { m.err = 'Use anos com quatro dígitos, como 2030.'; return renderLayer(); }
    if (d.janela_inicio && d.janela_fim && +d.janela_fim < +d.janela_inicio) { m.err = 'O fim da janela precisa ser igual ou depois do início.'; return renderLayer(); }
    if (m.moreUsed && !String(d.nome || '').trim()) { m.err = 'O nome não pode ficar vazio.'; return renderLayer(); }
    if (m.moreUsed && !yearOk(d.safra)) { m.err = 'Safra com quatro dígitos, ou em branco para NV.'; return renderLayer(); }
    var ch = [], patchObj = {};
    function cmpf(key, label, val, orig, show) { var a = (val == null ? '' : String(val).trim()), b = (orig == null ? '' : String(orig)); if (a !== b) { ch.push([label, show ? show(b) : b, show ? show(a) : a]); patchObj[key] = a; } }
    if (p.secao !== 'bar') { cmpf('avaliacao', 'Avaliação', d.avaliacao, p.avaliacao); cmpf('janela_inicio', 'Beber a partir de', d.janela_inicio, p.janela_inicio); cmpf('janela_fim', 'Beber até', d.janela_fim, p.janela_fim); }
    cmpf('notas', 'Notas', d.notas, p.notas);
    if (m.moreUsed) {
      cmpf('nome', 'Nome', d.nome, p.nome); cmpf('produtor', 'Produtor', d.produtor, p.produtor);
      var sOrig = p.safra ? String(p.safra) : '';
      if (String(d.safra || '').trim() !== sOrig) { ch.push(['Safra', sOrig || 'NV', String(d.safra || '').trim() || 'NV']); patchObj.safra = String(d.safra || '').trim(); patchObj.sem_safra = !String(d.safra || '').trim(); }
      cmpf('pais', 'País', d.pais, p.pais); cmpf('regiao', 'Região', d.regiao, p.regiao);
      if (p.secao !== 'bar') cmpf('estilo', 'Tipo', d.estilo, p.estilo, function (v) { return STYLE_ONE[v] || v; }); else cmpf('categoria', 'Categoria', d.categoria, p.categoria);
    }
    if (!ch.length) { m.err = 'Nada foi alterado.'; return renderLayer(); }
    m.changes = ch; m.patch = patchObj; m.step = 'conf'; return renderLayer({ step: true });
  }
  if (m.kind === 'adicionar') { if (validaEntrada(m)) m.step = 'conf'; return renderLayer({ step: true }); }
}

function doConsumir() {
  var m = S.modal, d = m.draft, g = pickGarrafa(m.pid, d.loc);
  if (!g) { m.err = MSG.garrafa_indisponivel; return renderLayer(); }
  return run('doconsumir', function () {
    return API.rpc('consumir_garrafa', { p_garrafa: g.id, p_data: d.data || todayISO(), p_ocasiao: d.oc || null, p_com_quem: d.cq || null, p_nota: d.nota || null }).then(function (mov) {
      var prev = g.local_id;
      g.status = 'consumida'; g.local_id = null; D.movs.unshift(mov); D.cons.unshift(mov); derive();
      if (S.ficha[m.pid]) S.ficha[m.pid].movs.unshift(mov);
      closeModal(); render(); snapshot();
      var p = prod(m.pid);
      toast('Consumo registrado: ' + p.nome + '.', { action: { label: 'Desfazer', run: function () { desfazer(mov, g, prev); } } });
      refreshResumo();
    });
  });
}
function desfazer(mov, g, prevLocal) {
  if (!guardOnline()) return;
  API.rpc('desfazer_movimento', { p_mov: mov.id }).then(function (nm) {
    g.status = 'em_estoque'; g.local_id = nm.para_local_id || prevLocal; D.movs.unshift(nm); derive();
    var pid = g.produto_id; if (S.ficha[pid]) S.ficha[pid].movs.unshift(nm);
    render(); snapshot(); toast('Desfeito.'); refreshResumo();
  }).catch(function (e) { fail(e); });
}
// Exclusão (v1.10): nada é apagado; o banco marca e esconde, e o administrador restaura.
function restaurarItem(tipo, id) {
  return API.rpc(tipo === 'rotulo' ? 'restaurar_produto' : 'restaurar_garrafa', tipo === 'rotulo' ? { p_produto: id } : { p_garrafa: id })
    .then(function () { return loadAdega(S.adegaId); }).then(function () { S.excl = null; refreshResumo(); });
}
function doExcluir() {
  var m = S.modal, d = m.draft, p = prod(m.pid), pid = m.pid;
  var rot = d.alvo === 'rotulo' || !stock(pid).length, g = rot ? null : pickGarrafa(pid, d.loc);
  if (!rot && !g) { m.err = MSG.garrafa_indisponivel; return renderLayer(); }
  var nome = p.nome, lista = p.secao === 'bar' ? '#/bar' : '#/vinhos', motivo = String(d.motivo || '').trim();
  return run('doexcluir', function () {
    return (rot ? API.rpc('excluir_produto', { p_produto: pid, p_motivo: motivo }) : API.rpc('excluir_garrafa', { p_garrafa: g.id, p_motivo: motivo }))
      .then(function () { return loadAdega(S.adegaId); }).then(function () {
        S.excl = null; delete S.ficha[pid]; refreshResumo();
        if (rot) leaveModal(function () { go(lista); }); else { closeModal(); render(); loadFicha(pid); }
        toast((rot ? 'Rótulo excluído: ' : 'Garrafa excluída: ') + nome + '.', { action: { label: 'Desfazer', run: function () {
          if (!guardOnline()) return;
          restaurarItem(rot ? 'rotulo' : 'garrafa', rot ? pid : g.id).then(function () { render(); loadFicha(pid); toast('Desfeito.'); }).catch(function (e) { fail(e); });
        } } });
      });
  });
}
function doRestaurar(x) {
  var i = String(x).indexOf(':'), tipo = x.slice(0, i), id = x.slice(i + 1);
  var pr = run('rest:' + id, function () { return restaurarItem(tipo, id).then(function () { toast('Restaurado.'); }); });
  render(); if (pr) pr.then(render);
}
function doMover() {
  var m = S.modal, d = m.draft, g = pickGarrafa(m.pid, d.loc);
  if (!g) { m.err = MSG.garrafa_indisponivel; return renderLayer(); }
  return run('domover', function () {
    return API.rpc('mover_garrafa', { p_garrafa: g.id, p_local: m.dest.local || null, p_nicho: m.dest.nicho || null }).then(function (mov) {
      var prev = g.local_id;
      var known = D.locais.has(mov.para_local_id);
      var after = known ? Promise.resolve() : API.selectAll('locais', 'select=id,pai_id,nome,tipo,ordem&adega_id=eq.' + S.adegaId + '&order=id.asc').then(function (ls) { D.locais = new Map(ls.map(function (l) { return [l.id, l]; })); });
      return after.then(function () {
        g.local_id = mov.para_local_id; D.movs.unshift(mov); derive();
        if (S.ficha[m.pid]) S.ficha[m.pid].movs.unshift(mov);
        closeModal(); render(); snapshot();
        toast('Garrafa movida ' + paraLoc(D.locais.get(mov.para_local_id)) + '.', { action: { label: 'Desfazer', run: function () { desfazerMover(mov, g); } } });
      });
    });
  });
}
function desfazerMover(mov, g) {
  if (!guardOnline()) return;
  API.rpc('desfazer_movimento', { p_mov: mov.id }).then(function (nm) {
    g.local_id = nm.para_local_id; D.movs.unshift(nm); derive();
    if (S.ficha[g.produto_id]) S.ficha[g.produto_id].movs.unshift(nm);
    render(); snapshot(); toast('Desfeito.');
  }).catch(function (e) { fail(e); });
}
function doEditar() {
  var m = S.modal;
  return run('doeditar', function () {
    return API.rpc('editar_produto', { p_produto: m.pid, p_campos: m.patch }).then(function (np) {
      var old = prod(m.pid); var merged = {}; for (var k in old) merged[k] = old[k]; PCOLS.split(',').forEach(function (c) { if (c in np) merged[c] = np[c]; });
      D.produtos.set(m.pid, merged); derive();
      closeModal(); render(); snapshot(); loadFicha(m.pid);
      toast('Alterações salvas.');
      if (merged.secao !== 'bar' && (('nome' in m.patch) || ('produtor' in m.patch) || ('safra' in m.patch))) pedirIA(m.pid);
    });
  });
}
function doEntrada() {
  var m = S.modal, d = m.draft;
  if (S.busy || m.feito) return;
  if (m.kind === 'entrada' && !validaEntrada(m)) return renderLayer({ step: true });
  var preco = d.preco ? parseFloat(String(d.preco).replace(',', '.')) : null;
  return run('doentrada', function () {
    var call;
    if (m.kind === 'adicionar') {
      call = API.rpc('adicionar_garrafas', { p_produto: m.pid, p_qtd: d.qtd || 1, p_locais: m.dest.local ? [m.dest.local] : null, p_preco: preco, p_moeda: d.moeda || 'USD', p_nichos: m.dest.nichos || null }).then(function () { return m.pid; });
    } else {
      var bar = !!d.bar;
      var produto = { nome: String(d.nome).trim(), produtor: d.produtor || '', pais: d.pais || '', regiao: bar ? '' : (d.regiao || ''), safra: bar ? '' : String(d.safra || '').trim(),
        tipo: bar ? 'destilado' : 'vinho', secao: bar ? 'bar' : 'adega', estilo: bar ? '' : (d.estilo || ''), categoria: bar ? (d.categoria || '') : '', avaliacao: bar ? '' : (d.avaliacao || ''), notas: d.notas || '',
        pontuacoes: String(d.pt_nota || '').trim() ? [{ fonte: String(d.pt_fonte).trim(), nota: parseFloat(String(d.pt_nota).trim().replace(',', '.')) }] : [] };
      call = API.rpc('registrar_entrada', { p_adega: S.adegaId, p_produto: produto, p_qtd: d.qtd || 1, p_locais: m.dest.local ? [m.dest.local] : null, p_preco: preco, p_moeda: d.moeda || 'USD', p_nichos: m.dest.nichos || null });
    }
    return call.then(function (pid) {
      var qtd = d.qtd || 1, kind = m.kind;
      var foto = (kind === 'entrada' && m.foto) ? enviarFotoNova(m.foto, pid).then(function () { return true; }, function () { return false; }) : Promise.resolve(null);
      // Daqui em diante já está gravado: falha ao recarregar não pode deixar a folha aberta, senão guardar de novo duplica a entrada.
      var recarrega = function () {
        return loadAdega(S.adegaId).then(function () { return true; }, function (e) {
          if (e && e.kind === 'sessao') throw e;
          if (e && e.kind === 'rede') S.ui.offline = true;
          return false;
        });
      };
      var fotoOk;
      return foto.then(function (r) { fotoOk = r; return recarrega(); }).then(function (recarregou) {
        if (!recarregou) setTimeout(function () { if (S.phase === 'app') sync(true); }, 8000);   // servidor instável não dispara o evento online
        else refreshResumo();
        if (kind === 'entrada' && !d.bar && recarregou) pedirIA(pid);
        if (kind === 'entrada' && S.modal === m) { m.feito = { pid: pid, fotoOk: fotoOk, recarregou: recarregou }; m.ed = null; S.busy = null; render(); renderLayer({ step: true }); return topoFolha(); }
        if (kind === 'adicionar' && S.modal === m) closeModal();
        render(); if (kind === 'adicionar' && recarregou) loadFicha(pid);
        toast(plural(qtd, 'garrafa guardada', 'garrafas guardadas') + (fotoOk === false ? ', mas a foto não subiu. Adicione pela ficha.' : '.') + (recarregou ? '' : ' A adega atualiza quando a conexão voltar.'), { err: fotoOk === false });
      });
    });
  });
}
function topoFolha() { var sh = document.querySelector('.sheet'); if (sh) sh.scrollTop = 0; }
// Cadastro em sequência: folha limpa, só com a seção, a área e a moeda de antes. O nicho não se repete, porque acabou de ser ocupado.
function proximaEntrada(m) {
  var d = m.draft, arr = neTxt(d, 'nichos') ? parseNichos(d.nichos) : null, sug = null;
  if (arr && arr.length) {
    var prox = Math.max.apply(null, arr) + 1;
    if (prox >= 1 && prox <= 9999 && !nichoOcupado(prox)) sug = prox;
  }
  if (m.fotoUrl) URL.revokeObjectURL(m.fotoUrl);
  openModal({ kind: 'entrada', sugNicho: sug, draft: { bar: !!d.bar, qtd: 1, estilo: '', moeda: d.moeda || 'USD', area: neTxt(d, 'nichos') ? null : d.area || null } }); topoFolha();
}
// Volta para o cartão com tudo preenchido, para corrigir e guardar de novo.
function desfazerEntrada() {
  var m = S.modal; if (!m || !m.feito) return;
  return run('desfazerentrada', function () {
    return API.rpc('desfazer_entrada', { p_produto: m.feito.pid }).then(function () {
      if (S.modal === m) m.feito = null;
      return loadAdega(S.adegaId).catch(function (e) { if (e && e.kind === 'sessao') throw e; setTimeout(function () { if (S.phase === 'app') sync(true); }, 8000); });
    }).then(function () { S.busy = null; refreshResumo(); render(); if (S.modal === m) renderLayer({ step: true }); toast('Entrada desfeita. Nada ficou guardado.'); });
  });
}
function doForma(x) {
  if (x === formaCadastro()) return closeModal();
  var id = S.adegaId;
  return run('doforma', function () { return API.rpc('definir_forma_cadastro', { p_adega: id, p_forma: x }).then(function () { S.formas = S.formas || {}; S.formas[id] = x; snapshot(); closeModal(); render(); toast('Forma de cadastrar alterada.'); }); });
}
function guardaNoticia(n) { D.noticias = ordenaNoticias(D.noticias.filter(function (x) { return x.id !== n.id; }).concat([n])); X.nd = null; }
function pubNoticia(id) {
  var n = D.noticias.filter(function (x) { return x.id === id; })[0]; if (!n) return;
  var p = run('pub:' + id, function () {
    return API.rpc('salvar_noticia', { p: { id: n.id, titulo: n.titulo, resumo: n.resumo || '', fonte: n.fonte, url: n.url, publicada_em: n.publicada_em || '', termos: n.termos || [], status: 'publicada' } }).then(function (nn) {
      guardaNoticia(nn); snapshot(); toast('Notícia publicada.');
    });
  });
  render();
  if (p) p.then(render);
}
function urlChave(u) { return String(u || '').trim().toLowerCase().replace(/[#?].*$/, '').replace(/\/+$/, ''); }
function importarSugestoes(file) {
  if (!guardOnline() || S.busy) return;
  var rd = new FileReader();
  rd.onerror = function () { toast(MSG.sugestoes_invalidas, { err: true }); };
  rd.onload = function () {
    var arr = null; try { arr = JSON.parse(rd.result); } catch (e) {}
    if (arr && !Array.isArray(arr)) arr = arr.sugestoes;
    if (!Array.isArray(arr)) { toast(MSG.sugestoes_invalidas, { err: true }); return; }
    var tem = {}, novas = [], ruins = 0;
    D.noticias.forEach(function (n) { tem[urlChave(n.url)] = 1; });
    arr.forEach(function (s) {
      if (!s || !String(s.titulo || '').trim() || !String(s.fonte || '').trim() || !urlOk(s.url)) { ruins++; return; }
      var k = urlChave(s.url); if (tem[k]) return; tem[k] = 1; novas.push(s);
    });
    var ja = arr.length - novas.length - ruins, feitas = 0;
    var fim = function () {
      X.nd = null; snapshot(); render();
      toast(novas.length ? plural(feitas, 'sugestão importada', 'sugestões importadas') + (ja ? ' · ' + ja + ' já estavam na lista' : '') + (ruins ? ' · ' + ruins + ' sem título, fonte ou link' : '') + '.'
        : (ja ? 'Nada novo: as ' + ja + ' sugestões do arquivo já estavam na lista.' : 'O arquivo não tem sugestões válidas.'), { err: !novas.length && !ja });
    };
    var p = run('sugestoes', function () {
      return novas.reduce(function (pr, s) {
        return pr.then(function () {
          return API.rpc('salvar_noticia', { p: { id: '', titulo: s.titulo, resumo: s.resumo || '', fonte: s.fonte, url: String(s.url).trim(), publicada_em: s.publicada_em || '', termos: Array.isArray(s.termos) ? s.termos : parseTermos(s.termos), status: 'rascunho', motivo: s.motivo || '' } })
            .then(function (n) { feitas++; D.noticias = ordenaNoticias(D.noticias.concat([n])); });
        });
      }, Promise.resolve()).then(fim, function (e) { if (feitas) { X.nd = null; snapshot(); } throw e; });
    });
    render();
    if (p) p.then(render);
  };
  rd.readAsText(file);
}
function doNoticia(status) {
  var m = S.modal, d = m.draft, url = String(d.url || '').trim();
  if (!String(d.titulo || '').trim() || !String(d.fonte || '').trim() || !urlOk(url)) { m.err = MSG.noticia_invalida; return renderLayer(); }
  var pr = run('donoticia', function () {
    return API.rpc('salvar_noticia', { p: { id: d.id || '', titulo: d.titulo, resumo: d.resumo || '', fonte: d.fonte, url: url, publicada_em: d.publicada_em || '', termos: parseTermos(d.termos), status: status, motivo: d.motivo || '' } }).then(function (n) {
      guardaNoticia(n);
      closeModal(); render(); snapshot();
      toast(status === 'publicada' ? 'Notícia publicada.' : 'Rascunho salvo.');
    });
  });
  if (pr) pr.then(render);   // o render de dentro ainda vê S.busy e deixaria os outros botões desativados
  return pr;
}
function doApagarNoticia() {
  var m = S.modal, id = m.draft.id;
  var pr = run('doapagarnoticia', function () {
    return API.rpc('apagar_noticia', { p_id: id }).then(function () {
      D.noticias = D.noticias.filter(function (x) { return x.id !== id; }); X.nd = null;
      closeModal(); render(); snapshot();
      toast('Notícia excluída.');
    });
  });
  if (pr) pr.then(render);   // o render de dentro ainda vê S.busy e deixaria os outros botões desativados
  return pr;
}
function doSugerir() {
  var m = S.modal, t = String(m.draft.texto || '').trim();
  if (t.length < 3) { m.err = MSG.sugestao_invalida; return renderLayer(); }
  return run('dosugerir', function () {
    return API.rpc('enviar_sugestao', { p_texto: t, p_adega: S.adegaId }).then(function () {
      closeModal(); toast('Sugestão enviada. Obrigado!');
      if (S.me && S.me.is_admin) sync(true);
    });
  });
}
function doSugestao() {
  var m = S.modal, d = m.draft;
  return run('dosugestao', function () {
    return API.rpc('atualizar_sugestao', { p_id: d.id, p_status: d.status, p_nota: d.nota || '' }).then(function (n) {
      D.sugs = D.sugs.map(function (x) { return x.id === n.id ? { id: n.id, adega_id: n.adega_id, autor: n.autor, texto: n.texto, status: n.status, nota_interna: n.nota_interna, criado_em: n.criado_em } : x; });
      closeModal(); render(); toast('Sugestão atualizada.');
    });
  });
}
function doSenha() {
  var m = S.modal, d = m.draft;
  if (String(d.s1 || '').length < 8) { m.err = MSG.senha_fraca; return renderLayer(); }
  if (d.s1 !== d.s2) { m.err = 'As duas senhas não são iguais.'; return renderLayer(); }
  return run('dosenha', function () { return API.updatePassword(d.s1).then(function () { closeModal(); toast('Senha alterada.'); }); });
}
// Leitor de rótulo: manda a foto reduzida para a função "ler-rotulo" do Supabase (a chave da IA fica lá)
// e preenche só os campos que ainda estão vazios. Se a função não existir, o app segue sem leitor.
function blobBase64(blob) {
  return new Promise(function (resolve, reject) { var rd = new FileReader(); rd.onload = function () { resolve(String(rd.result).replace(/^data:[^,]*,/, '')); }; rd.onerror = reject; rd.readAsDataURL(blob); });
}
function grafiaDaAdega(campo, v) {
  var k = normT(v), achou = ''; if (!k) return v;
  D.produtos.forEach(function (p) { if (!achou && p[campo] && normT(p[campo]) === k) achou = p[campo]; });
  return achou || v;
}
function lerRotulo(file) {
  var m = S.modal;
  if (!m || m.kind !== 'entrada' || S.ui.semLeitor || !navigator.onLine) return;
  m.leitura = 'lendo'; m.leituraMsg = null; renderLayer();
  var meu = function () { return S.modal === m && m.foto === file && !m.feito && !S.busy; };
  resizeImage(file, 1024, 0.8).then(blobBase64).then(function (b64) { return API.fn('ler-rotulo', { imagem: b64, tipo: 'image/jpeg' }); }).then(function (r) {
    if (S.modal !== m || m.foto !== file) return;
    if (!meu()) { m.leitura = null; return; }
    if (!r || !r.ok || !r.dados) { m.leitura = 'nada'; renderLayer(); return; }
    var x = r.dados, d = m.draft, vazio = !String(d.nome || '').trim() && !String(d.produtor || '').trim();
    var tinhaNome = !!neTxt(d, 'nome');
    if (vazio && (x.secao === 'bar') !== !!d.bar) d.bar = x.secao === 'bar';
    var fill = {};
    (d.bar ? ['nome', 'produtor', 'pais'] : ['nome', 'produtor', 'safra', 'pais', 'regiao']).forEach(function (k) { if (x[k] && !String(d[k] || '').trim()) fill[k] = (k === 'nome' || k === 'safra') ? x[k] : grafiaDaAdega(k, x[k]); });
    if (d.bar) { if (x.categoria && !String(d.categoria || '').trim()) fill.categoria = grafiaDaAdega('categoria', x.categoria); }
    else if (x.estilo && STYLE_ONE[x.estilo] && !d.estilo) fill.estilo = x.estilo;
    Object.keys(fill).forEach(function (k) { d[k] = fill[k]; });
    m.leitura = neTxt(d, 'nome') ? 'ok' : 'nada'; m.sugF = null;
    if (m.fase === 'ok') Object.keys(fill).forEach(function (k) { if (/^(estilo|safra|categoria)$/.test(k)) m.resp[k] = 1; });
    else if (m.leitura === 'ok' && fill.nome && !tinhaNome) neSegue(m);
    renderLayer({ step: true });
    Object.keys(fill).forEach(function (k) { var el = document.querySelector('.sheet [data-f="' + k + '"]'); if (el) el.value = fill[k]; });
  }).catch(function (e) {
    if (e && e.kind === 'sessao') { toLogin(MSG.sessao); return; }
    // função ainda não instalada (404) ou sem chave: segue sem leitor nesta sessão; erro de rede é transitório
    if (e && (e.status === 404 || e.kind === 'leitura_sem_chave')) S.ui.semLeitor = true;
    if (!meu()) { m.leitura = null; return; }
    if (S.ui.semLeitor) { m.leitura = null; } else { m.leitura = 'erro'; m.leituraMsg = (e && e.kind && (e.kind === 'rede' || (MSG[e.kind] && /^leitura_/.test(e.kind)))) ? e.message : MSG.leitura_falhou; }
    renderLayer();
  });
}
function enviarFotoNova(file, pid) {
  return resizeImage(file, 1400, 0.84).then(function (blob) {
    var path = S.adegaId + '/' + pid + '/' + Date.now() + '.jpg';
    return API.upload(path, blob).then(function () { return resizeImage(file, 320, 0.8).then(function (tb) { return API.upload(thumbPath(path), tb).catch(function () {}); }); })
      .then(function () { return API.rpc('editar_produto', { p_produto: pid, p_campos: { foto_path: path } }); });
  });
}
function uploadFoto(file, pid) {
  var m = S.modal;
  if (!file || !/^image\//.test(file.type || 'image/')) { if (m) { m.err = 'Escolha uma imagem.'; renderLayer(); } return; }
  run('foto', function () {
    renderLayer();
    return resizeImage(file, 1400, 0.84).then(function (blob) {
      var path = S.adegaId + '/' + pid + '/' + Date.now() + '.jpg';
      return API.upload(path, blob).then(function () { return resizeImage(file, 320, 0.8).then(function (tb) { return API.upload(thumbPath(path), tb).catch(function () {}); }); })
        .then(function () { return API.rpc('editar_produto', { p_produto: pid, p_campos: { foto_path: path } }); }).then(function (np) {
        var p = prod(pid); p.foto_path = np.foto_path;
        var blobUrl = URL.createObjectURL(blob);
        D.fotos[path] = { url: blobUrl, exp: Date.now() + 3500000 };
        S.busy = null;
        snapshot(); render(); if (S.modal) renderLayer(); loadFicha(pid);
        toast('Foto salva.');
        var dd = D;
        API.sign([path]).then(function (res) {
          var r = res && res[0];
          if (D === dd && r && r.signedURL) {
            var signed = API.signedUrl(r.signedURL);
            D.fotos[path] = { url: signed, exp: Date.now() + (FOTO_DIAS * 86400 - 3600) * 1000 };
            guardaFotos();
            Array.prototype.forEach.call(document.querySelectorAll('img'), function (im) { if (im.src === blobUrl) im.src = signed; });
            URL.revokeObjectURL(blobUrl);
          }
        }).catch(function () {});
      });
    });
  });
}
function safeName(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_'); }
function enviarFoto(path, file) {
  var dup = function (e) { if (e && (e.status === 409 || e.code === 'Duplicate' || e.code === '23505')) return; throw e; };
  return Promise.all([resizeImage(file, 1400, 0.84), resizeImage(file, 320, 0.8)]).then(function (b) {
    return API.upload(path, b[0]).catch(dup).then(function () { return API.upload(thumbPath(path), b[1]).catch(dup); });
  });
}
function importarFotos(files) {
  var m = S.modal; if (!m || m.kind !== 'fotos' || m.run) return;
  if (!guardOnline()) return;
  var byName = {};
  Array.prototype.forEach.call(files, function (f) { if (/^image\//.test(f.type || '') || /\.(jpe?g|png|webp)$/i.test(f.name)) byName[f.name] = f; });
  var adega = S.adegaId, r = m.run = { fase: 'lendo', arquivos: Object.keys(byName).length, total: 0, feitos: 0, erros: 0, ja: 0, semFoto: 0, sobra: 0 };
  renderLayer();
  var draw = function () { if (S.modal === m) renderLayer(); };
  API.selectAll('produtos', 'select=id,foto_path,extra&adega_id=eq.' + adega + '&order=id.asc').then(function (rows) {
    var fila = [], usados = {};
    rows.forEach(function (x) {
      var b = String((x.extra && x.extra.imagem_appsheet) || '').split('/').pop().trim();
      if (!b) return;
      if (x.foto_path) { r.ja++; usados[b] = 1; return; }
      if (byName[b]) { fila.push({ id: x.id, file: byName[b], base: b }); usados[b] = 1; } else r.semFoto++;
    });
    r.sobra = Object.keys(byName).filter(function (k) { return !usados[k]; }).length;
    r.total = fila.length; r.fase = 'enviando'; draw();
    var lote = [], i = 0;
    var flush = function () { if (!lote.length) return Promise.resolve(); var x = lote; lote = []; return API.rpc('definir_fotos', { p_fotos: x }); };
    var worker = function () {
      if (i >= fila.length) return Promise.resolve();
      var it = fila[i++];
      var path = adega + '/' + it.id + '/appsheet-' + safeName(it.base.replace(/\.[^.]+$/, '')) + '.jpg';
      return enviarFoto(path, it.file).then(function () { lote.push({ id: it.id, path: path }); r.feitos++; if (lote.length >= 20) return flush(); },
        function (e) { if (e && (e.kind === 'sessao' || e.kind === 'rede')) throw e; r.erros++; })
        .then(function () { draw(); return worker(); });
    };
    return Promise.all([worker(), worker(), worker()]).then(flush);
  }).then(function () {
    r.fase = 'fim'; draw();
    if (S.modal !== m) toast(plural(r.feitos, 'foto ligada', 'fotos ligadas') + ' aos itens.');
    return adega === S.adegaId ? loadAdega(adega).then(render) : null;
  }).catch(function (e) {
    if (e && e.kind === 'sessao') return toLogin(MSG.sessao);
    r.fase = 'erro'; r.msg = e && e.message; draw();
  });
}
// "Continuar" das perguntas: confere só o que está na tela.
function neSeguir(m) {
  var k = nePasso(m), d = m.draft;
  if (k === 'safra' && !yearOk(d.safra)) { m.err = 'Safra com quatro dígitos, ou “Sem” se não tiver.'; return renderLayer(); }
  if (k === 'onde' && neTxt(d, 'nichos')) {
    var arr = parseNichos(d.nichos), q = d.qtd || 1;
    if (!arr || !arr.length) { m.err = 'Nichos no formato 181 ou 432–434.'; return renderLayer(); }
    if (arr.length !== q) { m.err = (arr.length === 1 ? 'É 1 nicho' : 'São ' + arr.length + ' nichos') + ' para ' + plural(q, 'garrafa', 'garrafas') + '. Acerte a quantidade ou os nichos.'; return renderLayer(); }
  }
  if (k !== 'fim') neResponde(m, k);
  renderLayer({ step: true }); topoFolha();
}
function resizeImage(file, max, q) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(function (b) { b ? resolve(b) : reject(new ApiError('erro', 'Não foi possível ler a imagem.')); }, 'image/jpeg', q);
    };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new ApiError('erro', 'Não foi possível ler a imagem.')); };
    img.src = url;
  });
}

/* ------------------------------------------------------------------ eventos */
function saveQuery() { var q = S.ui.q.trim(); if (q) { PREF.buscas = [q].concat((PREF.buscas || []).filter(function (x) { return x !== q; })).slice(0, 6); savePref(); } }
document.addEventListener('click', function (ev) {
  var a = ev.target.closest('a[href^="#/"]');
  var m = S.modal;
  if (a) {
    ev.preventDefault();
    var href = a.getAttribute('href'), aact = a.getAttribute('data-a');
    if (aact === 'savequery') saveQuery();
    if (aact === 'newq') S.ui.q = '';
    if (aact === 'tryq') S.ui.q = a.getAttribute('data-x') || '';
    if (aact === 'vermodo') { S.ui.ver = a.getAttribute('data-x'); PREF.ver = S.ui.ver; savePref(); navIntent = 'tab'; location.replace(href); return; }
    if (aact === 'tab') { if (m) leaveModal(function () { goTab(href); }); else goTab(href); return; }
    if (sameHash(href)) { if (m) closeModal(); else window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (!m && isWide() && S.route.name === 'vinho' && href.indexOf('#/v/') === 0) { navIntent = 'tab'; location.replace(href); return; }
    if (m) leaveModal(function () { go(href); }); else go(href);
    return;
  }
  var el = ev.target.closest('[data-a]');
  if (!el) return;
  var act = el.getAttribute('data-a'), x = el.getAttribute('data-x');
  switch (act) {
    case 'menu': openModal({ kind: 'menu' }); break;
    case 'close': closeModal(); break;
    case 'back': goBack(x); break;
    case 'togglepw': S.ui.showPw = !S.ui.showPw; render(); var pw = document.getElementById('l-senha'); if (pw) pw.focus(); break;
    case 'retry': enterApp(); break;
    case 'retryjson': if (x === 'ajuda' || x === 'versoes') { delete S[x]; loadJson(x, './' + x + '.json'); render(); } break;
    case 'ver': S.ui.ver = x; PREF.ver = x; savePref(); render(); break;
    case 'barver': S.ui.barVer = x; PREF.barVer = x; savePref(); render(); break;
    case 'verpais': S.ui.verPais = x === 'regiao' ? 'regiao' : 'tipo'; PREF.verPais = S.ui.verPais; savePref(); render(); break;
    case 'chip': S.ui.chips[el.getAttribute('data-ck')] = x; render(); break;
    case 'ord': S.ui.ord = x; render(); break;
    case 'qf': S.ui.qf = x; render(); break;
    case 'try': S.ui.q = x; var qi = document.getElementById('q'); if (qi) qi.value = x; render(); break;
    case 'theme': PREF.theme = x; savePref(); applyTheme(); render(); renderLayer(); break;
    case 'sync': sync(false).then(function (ok) { if (S.modal) renderLayer(); if (ok) toast('Dados atualizados.'); else if (S.ui.offline) toast(MSG.rede, { err: true }); }); renderLayer(); break;
    case 'sair': leaveModal(function () { closeLayerNow(); toLogin(null); if (!sameHash('#/')) { navIntent = 'tab'; location.replace('#/'); } }); break;
    case 'adega': S.ui.adegaOpen = false; switchAdega(x); break;
    case 'rail': toggleRail(); break;
    case 'railadega': PREF.rail = false; S.ui.adegaOpen = true; savePref(); hideTip(); render(); break;
    case 'senha': openModal({ kind: 'senha' }); break;
    case 'pessoas': openModal({ kind: 'pessoas' }); break;
    case 'fotoslote': openModal({ kind: 'fotos' }); break;
    case 'foto': openModal({ kind: 'foto', pid: x }); break;
    case 'consumir': if (!guardOnline()) break; openModal({ kind: 'consumir', pid: x, draft: { data: todayISO() } }); break;
    case 'mover': if (!guardOnline()) break; openModal({ kind: 'mover', pid: x }); break;
    case 'editar': if (!guardOnline()) break; var pe = prod(x); openModal({ kind: 'editar', pid: x, draft: { avaliacao: pe.avaliacao || '', janela_inicio: pe.janela_inicio || '', janela_fim: pe.janela_fim || '', notas: pe.notas || '', nome: pe.nome, produtor: pe.produtor || '', safra: pe.safra || '', pais: pe.pais || '', regiao: pe.regiao || '', estilo: pe.estilo || '', categoria: pe.categoria || '' } }); break;
    case 'entrada': if (!canWrite() || !guardOnline()) return;
      var er = (S.route.name === 'vinho' && S.listRoute) ? S.listRoute : S.route;
      var dn = { bar: x === 'bar' || er.name === 'bar' || er.secao === 'bar', qtd: 1, estilo: '', moeda: 'USD' };
      if (er.name === 'grupo' && er.chave && er.chave !== '—') {   // dentro de um grupo, já abre com o que o grupo diz
        if (er.modo === 'pais') dn.pais = er.chave;
        if (er.modo === 'regiao') { var kr = lerChaveRegiao(er.chave); if (kr.pais !== '—') dn.pais = kr.pais; if (kr.r !== '—') dn.regiao = kr.r; }
        if (er.modo === 'tipo' && STYLE_ONE[er.chave]) dn.estilo = er.chave;
        if (er.modo === 'cat') dn.categoria = er.chave;
      }
      openModal({ kind: 'entrada', draft: dn }); break;
    case 'adicionar': if (!guardOnline()) break; openModal({ kind: 'adicionar', pid: x, draft: { qtd: 1, moeda: 'USD' } }); break;
    case 'more': if (m) { m.more = !m.more; if (m.more) m.moreUsed = true; renderLayer({ step: true }); } break;
    case 'step': if (m) { m.step = x; m.err = null; renderLayer({ step: true }); var sh = document.querySelector('.sheet'); if (sh) sh.scrollTop = 0; } break;
    case 'revisar': revisar(); var sh2 = document.querySelector('.sheet'); if (sh2) sh2.scrollTop = 0; break;
    case 'pickloc': if (m) { m.draft.loc = x; m.err = null; renderLayer(); } break;
    case 'pickarea': if (m) { m.draft.area = m.draft.area === x ? null : x; if (m.draft.area) { m.draft.nicho = ''; m.draft.nichos = ''; if (m.resp) neResponde(m, 'onde'); var fi = document.querySelector('[data-f="nicho"],[data-f="nichos"]'); if (fi) fi.value = ''; } m.err = null; renderLayer(); } break;
    case 'picklivre': if (m) { var cur = String(m.draft.nichos || '').trim(); m.draft.nichos = cur ? cur + ', ' + x : x; m.draft.area = null; var fn = document.querySelector('[data-f="nichos"]'); if (fn) fn.value = m.draft.nichos; renderLayer(); } break;
    case 'pickrate': if (m) { m.draft.avaliacao = m.draft.avaliacao === x ? '' : x; renderLayer(); } break;
    case 'pickstyle': if (m) { m.draft.estilo = x; if (m.kind === 'entrada') { m.ed = null; neResponde(m, 'estilo'); } renderLayer({ step: m.kind === 'entrada' }); } break;
    case 'pickcat': if (m) { m.draft.categoria = x; var fc = document.querySelector('[data-f="categoria"]'); if (fc) fc.value = x; if (m.kind === 'entrada') { m.ed = null; neResponde(m, 'categoria'); } renderLayer({ step: m.kind === 'entrada' }); } break;
    case 'pickmoeda': if (m) { m.draft.moeda = x; renderLayer(); } break;
    case 'etype': if (m) { m.draft.bar = x === '1'; m.sugF = null; renderLayer(); } break;
    case 'qty': if (m) { m.draft.qtd = Math.max(1, Math.min(120, (m.draft.qtd || 1) + (+x))); renderLayer(); } break;
    case 'doconsumir': doConsumir(); break;
    case 'excluir': if (!canManage() || !guardOnline()) break; openModal({ kind: 'excluir', pid: x, draft: { alvo: stock(x).length ? 'garrafa' : 'rotulo' } }); break;
    case 'pickalvo': if (m) { m.draft.alvo = x; m.err = null; renderLayer(); } break;
    case 'doexcluir': doExcluir(); break;
    case 'restaurar': doRestaurar(x); break;
    case 'domover': doMover(); break;
    case 'doeditar': doEditar(); break;
    case 'doentrada': doEntrada(); break;
    case 'desfazerentrada': desfazerEntrada(); break;
    case 'neoutro': if (m && m.feito && !S.busy) proximaEntrada(m); break;
    case 'nenome': if (m && neTxt(m.draft, 'nome')) { neSegue(m); renderLayer({ step: true }); topoFolha(); } break;
    case 'ned': if (m) { m.ed = m.ed === x ? null : x; m.sugF = null; m.err = null; renderLayer({ step: true }); var ne = m.ed && m.ed !== 'mais' && document.querySelector('.ned input'); if (ne) { ne.focus(); try { ne.setSelectionRange(ne.value.length, ne.value.length); } catch (e) {} } } break;
    case 'nevazios': if (m) { m.verVazios = true; m.ed = x; renderLayer({ step: true }); focusSoon('.ned input'); } break;
    case 'nelugar': if (m) { m.lugar = true; renderLayer({ step: true }); } break;
    case 'nevolta': if (m) { m.volta = x; m.ed = null; m.err = null; m.outraQtd = false; renderLayer({ step: true }); topoFolha(); } break;
    case 'nesafra': if (m) { m.draft.safra = x; neResponde(m, 'safra'); renderLayer({ step: true }); } break;
    case 'neqtd': if (m) { m.draft.qtd = +x; neResponde(m, 'qtd'); renderLayer({ step: true }); } break;
    case 'neoutraqtd': if (m) { m.outraQtd = true; renderLayer({ step: true }); } break;
    case 'neseguir': if (m) neSeguir(m); break;
    case 'nelivre': if (m) {
      var nl = (parseNichos(m.draft.nichos) || []).map(String), il = nl.indexOf(x);
      if (il >= 0) nl.splice(il, 1); else if (nl.length < (m.draft.qtd || 1)) nl.push(x); else nl = [x];
      m.draft.nichos = nl.join(', '); m.draft.area = null; m.err = null; var fl3 = document.querySelector('[data-f="nichos"]'); if (fl3) fl3.value = m.draft.nichos;
      if (nl.length && nl.length >= (m.draft.qtd || 1)) neResponde(m, 'onde');
      renderLayer({ step: true });
    } break;
    case 'forma': if (S.me && S.me.is_admin && guardOnline()) openModal({ kind: 'forma' }); break;
    case 'doforma': doForma(x); break;
    case 'dosenha': doSenha(); break;
    case 'sugerir': if (!guardOnline()) break; if (m) { leaveModal(function () { openModal({ kind: 'sugerir', draft: {} }); }); } else openModal({ kind: 'sugerir', draft: {} }); break;
    case 'dosugerir': doSugerir(); break;
    case 'sgf': S.ui.sgf = x; render(); break;
    case 'vant': S.ui.vant = !S.ui.vant; render(); break;
    case 'faq': S.ui.faq = S.ui.faq || {}; S.ui.faq[x] = !S.ui.faq[x]; render(); break;
    case 'sugestao': if (!guardOnline()) break; var sg = D.sugs.filter(function (q) { return q.id === x; })[0]; if (sg) openModal({ kind: 'sugestao', draft: { id: sg.id, texto: sg.texto, status: sg.status, nota: sg.nota_interna || '' } }); break;
    case 'pickstatus': if (m) { m.draft.status = x; renderLayer(); } break;
    case 'dosugestao': doSugestao(); break;
    case 'pediria': if (guardOnline()) pedirIA(x, true); break;
    case 'iaok': iaRevisar(x, true); break;
    case 'iano': iaRevisar(x, false); break;
    case 'tbf': S.ui.tb.f = x; S.ui.tb.lim = 150; render(); break;
    case 'tbfora': S.ui.tb.fora = !S.ui.tb.fora; render(); break;
    case 'tbmais': S.ui.tb.lim += 150; render(); break;
    case 'sug': if (m && m.sugItems && m.sugItems[+x]) { var fl = m.sugItems[+x].fill; Object.keys(fl).forEach(function (k) { m.draft[k] = fl[k]; var e2 = document.querySelector('.sheet [data-f="' + k + '"]'); if (e2) e2.value = fl[k]; }); m.sugF = null; m.sugItems = null; if (m.kind === 'entrada') { if (m.fase !== 'ok') neSegue(m); else { m.ed = null; ['estilo', 'categoria'].forEach(function (k) { if (neTxt(m.draft, k)) m.resp[k] = 1; }); } } renderLayer({ step: true }); } break;
    case 'maisareas': if (m) { m.maisAreas = true; renderLayer({ step: true }); } break;
    case 'efotodel': if (m) { if (m.fotoUrl) URL.revokeObjectURL(m.fotoUrl); m.foto = null; m.fotoUrl = null; m.leitura = null; m.ed = null; renderLayer(); } break;
    case 'noticia': if (!(S.me && S.me.is_admin) || !guardOnline()) break; var nn = x ? D.noticias.filter(function (n) { return n.id === x; })[0] : null;
      openModal({ kind: 'noticia', draft: nn ? { id: nn.id, url: nn.url, titulo: nn.titulo, fonte: nn.fonte, publicada_em: nn.publicada_em || '', resumo: nn.resumo || '', termos: (nn.termos || []).join(', '), status: nn.status, motivo: nn.motivo || '' } : { status: 'rascunho' } }); break;
    case 'donoticia': doNoticia(x === 'rascunho' ? 'rascunho' : 'publicada'); break;
    case 'pubnoticia': pubNoticia(x); break;
    case 'delnoticia': if (!guardOnline()) break; openModal({ kind: 'noticia', step: 'del', direct: true, draft: { id: x } }); break;
    case 'doapagarnoticia': doApagarNoticia(); break;
  }
});
document.addEventListener('input', function (ev) {
  var t = ev.target;
  if (t.id === 'q') { S.ui.q = t.value; render(); return; }
  if (t.id === 'tq' && S.ui.tb) { S.ui.tb.q = t.value; S.ui.tb.lim = 150; render(); return; }
  var f = t.getAttribute && t.getAttribute('data-f');
  if (f && S.modal) {
    S.modal.draft[f] = t.value;
    var ehNicho = (f === 'nicho' || f === 'nichos') && !!t.value;
    if (ehNicho) S.modal.draft.area = null;
    if (S.modal.kind === 'entrada' && S.modal.step !== 'conf') { var sf = /^(nome|produtor|pais|regiao)$/.test(f) ? f : null; if (sf || S.modal.sugF || f === 'safra' || f === 'nichos') { S.modal.sugF = sf; renderLayer(); } }
    if (f === 'termos' && S.modal.kind === 'noticia') { var lg = document.getElementById('n-liga'); if (lg) lg.textContent = ligaTxt(t.value); }
    if (ehNicho) { var on = document.querySelector('[data-a="pickarea"][aria-pressed="true"]'); if (on) on.setAttribute('aria-pressed', 'false'); }
  }
});
document.addEventListener('change', function (ev) {
  var t = ev.target;
  if (t.getAttribute && t.getAttribute('data-tb')) { tbSave(t); return; }
  if (t.id === 'f-foto' && t.files && t.files[0]) uploadFoto(t.files[0], t.getAttribute('data-p'));
  if ((t.id === 'f-lote' || t.id === 'f-lote2') && t.files && t.files.length) importarFotos(t.files);
  if ((t.id === 'f-ecam' || t.id === 'f-egal') && t.files && t.files[0] && S.modal && S.modal.kind === 'entrada') {
    var mf = S.modal, fl2 = t.files[0]; t.value = '';
    if (!/^image\//.test(fl2.type || 'image/')) { mf.err = 'Escolha uma imagem.'; renderLayer(); return; }
    if (mf.fotoUrl) URL.revokeObjectURL(mf.fotoUrl);
    mf.foto = fl2; mf.fotoUrl = URL.createObjectURL(fl2); mf.err = null; mf.leitura = null; if (mf.ed === 'foto') mf.ed = null; renderLayer();
    lerRotulo(fl2);
  }
  if (t.id === 'f-sug' && t.files && t.files[0]) { importarSugestoes(t.files[0]); t.value = ''; }
});
document.addEventListener('submit', function (ev) {
  if (ev.target.id !== 'login-form') return;
  ev.preventDefault();
  var email = document.getElementById('l-email').value.trim(), senha = document.getElementById('l-senha').value;
  if (!email || !senha) { S.ui.loginErr = 'Informe o e-mail e a senha.'; render(); return; }
  if (!navigator.onLine) { S.ui.loginErr = MSG.rede; render(); return; }
  S.ui.loginErr = null; S.ui.loginBusy = true; render();
  API.signIn(email, senha).then(function () { S.ui.loginBusy = false; S.navDepth = 0; return enterApp(); })
    .catch(function (e) { S.ui.loginBusy = false; S.ui.loginErr = e.message; render(); var pw = document.getElementById('l-senha'); if (pw) { pw.select && pw.select(); } });
});
document.addEventListener('toggle', function (ev) {
  if (ev.target && ev.target.classList && ev.target.classList.contains('adega-sw')) S.ui.adegaOpen = !!ev.target.open;
}, true);
document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Tab' && S.modal) {
    var panel = document.querySelector('#layer [data-panel]');
    if (panel) {
      var list = Array.prototype.filter.call(
        panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        function (el) {
          if (el.closest('[hidden]')) return false;
          var cs = getComputedStyle(el);
          return cs.display !== 'none' && cs.visibility !== 'hidden';
        }
      );
      if (!list.length) { ev.preventDefault(); panel.focus(); return; }
      var first = list[0], last = list[list.length - 1], act = document.activeElement;
      if (ev.shiftKey) {
        if (act === first || act === panel || !panel.contains(act)) { ev.preventDefault(); last.focus(); }
      } else {
        if (act === last || !panel.contains(act)) { ev.preventDefault(); first.focus(); }
      }
      return;
    }
  }
  if (ev.key === 'Escape' && tipOpen) { hideTip(); return; }
  if (ev.key === 'Escape' && S.modal) { closeModal(); return; }
  if (ev.key === 'Escape' && isWide() && S.phase === 'app' && S.route.name === 'vinho') { goBack(routeHash(S.listRoute || { name: 'vinhos' })); return; }
  var shortcutOk = S.phase === 'app' && !S.modal && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName);
  if (ev.key === '[' && isWide() && shortcutOk) { ev.preventDefault(); toggleRail(); return; }
  if (ev.key === '/' && shortcutOk) {
    ev.preventDefault();
    if (S.route.name === 'busca') focusSoon('#q'); else go('#/busca');
    return;
  }
  if (ev.key === 'Enter' && S.modal && S.modal.kind === 'entrada' && !S.modal.feito && ev.target.tagName === 'INPUT' && ev.target.getAttribute('data-f')) {
    var me = S.modal; ev.preventDefault();
    if (me.fase !== 'ok') { if (neTxt(me.draft, 'nome')) { neSegue(me); renderLayer({ step: true }); } }
    else if (me.ed && me.ed !== 'mais') { me.ed = null; me.sugF = null; me.err = null; renderLayer({ step: true }); }
    else if (formaCadastro() === 'perguntas' && nePasso(me) !== 'fim') neSeguir(me); else ev.target.blur();
    return;
  }
  if (ev.key === 'Enter' && ev.target.id === 'q') ev.target.blur();
  if (ev.key === 'Enter' && ev.target.getAttribute && ev.target.getAttribute('data-tb')) {   // tabela: Enter grava e desce uma linha
    var tr = ev.target.closest('tr'), nx = tr && tr.nextElementSibling, alvo = nx && nx.querySelector('[data-tb="' + ev.target.getAttribute('data-tb') + '"]');
    ev.preventDefault(); if (alvo) { alvo.focus(); if (alvo.select) alvo.select(); } else ev.target.blur();
  }
});
window.addEventListener('online', function () {
  S.ui.offline = false;
  limpaErroJson();
  render();
  if (S.phase === 'app') sync(true);
});
window.addEventListener('offline', function () { S.ui.offline = true; render(); });
if (window.visualViewport) {
  var syncKb = function () {
    var vv = window.visualViewport;
    var kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    document.documentElement.style.setProperty('--kb', (kb > 40 ? kb : 0) + 'px');
  };
  window.visualViewport.addEventListener('resize', syncKb);
  window.visualViewport.addEventListener('scroll', syncKb);
}
var hiddenAt = 0;
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (S.phase === 'app' && Date.now() - hiddenAt > 120000) sync(true);
  if (S.phase === 'app') signPhotos();
});

/* ------------------------------------------------------------------ início */
function fontsReady() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  var all = Promise.all(['400 15px Manrope', '700 15px Manrope', '400 18px Spectral', '500 18px Spectral'].map(function (f) { return document.fonts.load(f).catch(function () {}); }));
  return Promise.race([all, new Promise(function (r) { setTimeout(r, 500); })]);
}
function boot() {
  applyTheme();
  if (history.state && history.state.modal) { try { history.replaceState(null, ''); } catch (e) {} }
  S.route = parseHash();
  fontsReady().then(start);
}
function start() {
  if (!CFG.supabaseUrl || !CFG.supabaseKey || /COLE/.test(CFG.supabaseKey)) { S.phase = 'config'; return render(); }
  if (!API.session()) { S.phase = 'login'; return render(); }
  var meta = (function () { try { var s = API.session(); return JSON.parse(localStorage.getItem('adega.cache.v1.' + s.user.id + '.meta')); } catch (e) { return null; } })();
  if (meta && meta.me) {
    S.me = meta.me; S.adegas = meta.adegas || []; S.formas = meta.formas || {}; S.adegaId = meta.adegaId;
    var snap = S.adegaId ? store(cacheKey(S.adegaId)) : null;
    if (snap) { applyAdegaData(snap); leFotos(); S.ui.syncedAt = snap.at; S.phase = 'app'; render(); if (S.route.name === 'vinho') loadFicha(S.route.id); }
  }
  if (S.phase !== 'app') { S.phase = 'loading'; render(); }
  loadMe().then(function () {
    if (!S.adegaId || !S.adegas.some(function (a) { return a.id === S.adegaId; })) S.adegaId = pickAdega();
    if (!S.adegaId) { S.phase = 'noadega'; return render(); }
    return loadAdega(S.adegaId).then(function () { var was = S.phase; S.phase = 'app'; render(); if (was !== 'app' && S.route.name === 'vinho') loadFicha(S.route.id); });
  }).catch(function (e) {
    if (e.kind === 'sessao') return toLogin(MSG.sessao);
    if (S.phase === 'app') { if (e.kind === 'rede') S.ui.offline = true; else toast(e.message, { err: true }); render(); return; }
    if (e.kind === 'rede') { S.phase = 'erro'; S.ui.bootErr = MSG.rede; return render(); }
    S.phase = 'erro'; S.ui.bootErr = e.message; render();
  });
}

if ('serviceWorker' in navigator && (location.protocol === 'https:' || CFG.forceSW)) {
  navigator.serviceWorker.register('./sw.js').then(function (reg) {
    reg.addEventListener('updatefound', function () {
      var nw = reg.installing; if (!nw) return;
      nw.addEventListener('statechange', function () {
        if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Nova versão do app disponível.', { action: { label: 'Atualizar', run: function () { location.reload(); } }, ms: 15000 });
      });
    });
  }).catch(function () {});
}
window.__adega = { S: S, get D() { return D; }, X: function () { return X; }, API: API };
boot();
})();
