/* 2편 파일에서 말하는 줄을 모두 뽑는다.  CS_LIB=<acorn 이 든 node_modules> node two_lines.js 게임폴더   → [[파일, 줄, 말하는 이, 말], …]. 그 자리에서 만드는 말은 앞에 ` 를 붙여 소스 그대로
   ['L', '…'] 꼴, { who: 'L', s: '…' } 꼴, 그리고 L_('…') G_('…') M_('…') 꼴 */
const fs = require('fs'), path = require('path'), acorn = require(path.join(process.env.CS_LIB || '/tmp/acorn/node_modules', 'acorn')), dir = process.argv[2], KO = /[가-힣]/, out = [];
const F = /SECOND_ONLY = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')), list = (F ? F[1].match(/[\w-]+(?=\.js|')/g) : []).filter((v, i, a) => v !== 'js' && a.indexOf(v) === i && fs.existsSync(path.join(dir, v + '.js')));
for (const f of list) {
  const src = fs.readFileSync(path.join(dir, f + '.js'), 'utf8'), ast = acorn.parse(src, { ecmaVersion: 2023, locations: true });
  const strs = n => !n ? [] : n.type === 'Literal' ? typeof n.value === 'string' ? [n.value] : [] : n.type === 'ConditionalExpression' ? [...strs(n.consequent), ...strs(n.alternate)] : n.type === 'TemplateLiteral' ? ['`' + src.slice(n.start + 1, n.end - 1)] : ['BinaryExpression', 'LogicalExpression', 'MemberExpression', 'Identifier', 'CallExpression'].includes(n.type) ? ['`' + src.slice(n.start, n.end)] : [];
  const put = (n, who, v) => { for (const s of strs(v)) if (KO.test(s) || s[0] === '`') out.push([f, n.loc.start.line, who, s]); };
  (function walk(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ArrayExpression' && n.elements.length >= 2 && n.elements[0]?.type === 'Literal' && /^[A-Z]$/.test(n.elements[0].value)) put(n, n.elements[0].value, n.elements[1]);
    if (n.type === 'ObjectExpression') { const g = k => n.properties.find(p => p.key && (p.key.name === k || p.key.value === k))?.value, a = g('who'), b = g('s'); if (a && b && a.type === 'Literal') put(n, a.value, b); }
    if (n.type === 'CallExpression' && /^[A-Z]_$/.test(n.callee.name || '')) put(n, n.callee.name[0], n.arguments[0]);
    for (const k in n) { const v = n[k]; if (k === 'loc') continue; if (Array.isArray(v)) v.forEach(x => x && typeof x.type === 'string' && walk(x)); else if (v && typeof v.type === 'string') walk(v); }
  })(ast);
}
console.log(JSON.stringify(out));
