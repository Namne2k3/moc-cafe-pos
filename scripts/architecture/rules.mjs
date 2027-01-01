import { posix as path } from 'node:path';
import ts from 'typescript';

const api = 'apps/api/src/';
const web = 'apps/web/src/';
const shared = 'packages/shared/src/';
const sql =
  /^\s*(?:select\s+\S|with\s+\w+\s+as\s*\(|insert\s+into\b|update\s+[\w."]+\s+set\b|delete\s+from\b|create\s+table\b)/i;

function targetFor(source, specifier) {
  if (specifier.startsWith('.')) return path.join(path.dirname(source), specifier);
  if (specifier.startsWith('@/')) return path.join(web, specifier.slice(2));
  if (specifier.startsWith('#shared/')) return path.join(shared, specifier.slice(8));
  return specifier;
}

function typeOnly(node) {
  const clause = ts.isImportDeclaration(node) ? node.importClause : node;
  if (clause?.isTypeOnly) return true;
  const names = ts.isExportDeclaration(node) ? node.exportClause : clause?.namedBindings;
  return !clause?.name && names?.elements?.length && names.elements.every((item) => item.isTypeOnly);
}

function checkBoundary(file, target, report) {
  if (file.startsWith(shared)) {
    if (!target.startsWith(shared) && target !== 'zod')
      report('Shared chỉ phụ thuộc mã dùng chung và Zod');
  }
  if (file.startsWith(api)) {
    if (target.startsWith(web)) report('API không phụ thuộc ứng dụng web');
    if (
      file.endsWith('.controller.ts') &&
      (target === 'pg' ||
        target.includes('.repository') ||
        target.startsWith(api + 'database/') ||
        target.startsWith(api + 'infrastructure/'))
    )
      report('Controller phải đi qua service');
    if (
      file.startsWith(api + 'modules/') &&
      /\.(service|repository)\.ts$/.test(file) &&
      (['express', 'pg', '@nestjs/platform-express'].includes(target) || target.includes('.controller'))
    )
      report('Tầng nghiệp vụ và repository không phụ thuộc HTTP hoặc driver trực tiếp');
    if (
      file.endsWith('.repository.ts') &&
      target.startsWith(api + 'modules/') &&
      target.includes('.service')
    )
      report('Repository không gọi ngược service nghiệp vụ');
  }
  if (file.startsWith(web)) {
    if (target.startsWith(api)) report('Web chỉ dùng hợp đồng trong shared để kết nối API');
    if (
      file.startsWith(web + 'shared/') &&
      (target.startsWith(web + 'app/') || target.startsWith(web + 'features/'))
    )
      report('Web shared không phụ thuộc app hoặc feature');
    if (file.startsWith(web + 'features/')) {
      if (target.startsWith(web + 'app/')) report('Feature không phụ thuộc app');
      if (
        target.startsWith(web + 'features/') &&
        target.includes('/pages/') &&
        file.split('/')[4] !== target.split('/')[4]
      )
        report('Chỉ router và cùng feature được nhập page');
    }
    if (
      file.startsWith(web + 'features/') &&
      !file.includes('/api/') &&
      ['http', 'query', 'mutation'].some((name) => target === web + 'shared/api/' + name)
    )
      report('Khai báo truy vấn và thao tác ghi trong api của feature');
    if (file.endsWith('.tsx') && target === web + 'shared/hooks/useApi')
      report('Đưa truy vấn dữ liệu vào hook của feature');
  }
}

function inspect(file, source, report, dependency) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const business = file.startsWith(api) && !file.startsWith(api + 'database/');
  const controller = file.endsWith('.controller.ts');
  let hasService = false;

  function visit(node) {
    const fail = (reason) =>
      report(file, tree.getLineAndCharacterOfPosition(node.getStart()).line + 1, reason);
    const declaration = ts.isImportDeclaration(node) || ts.isExportDeclaration(node);
    const call = ts.isCallExpression(node);
    const lazy = call && node.expression.kind === ts.SyntaxKind.ImportKeyword;
    const requireCall = call && ts.isIdentifier(node.expression) && node.expression.text === 'require';
    const specifier = declaration
      ? node.moduleSpecifier
      : lazy || requireCall
        ? node.arguments[0]
        : null;
    if (specifier && ts.isStringLiteralLike(specifier)) {
      const target = targetFor(file, specifier.text);
      checkBoundary(file, target, (reason) => fail(reason + ' (' + specifier.text + ')'));
      if (!(declaration && typeOnly(node))) {
        if (controller && target.startsWith(path.dirname(file) + '/') && target.endsWith('.service'))
          hasService = true;
        if (!lazy) dependency(target);
      }
    }
    if (business && !file.endsWith('.repository.ts')) {
      const literal = ts.isStringLiteralLike(node)
        ? node.text
        : ts.isTemplateExpression(node)
          ? node.head.text
          : '';
      if (sql.test(literal)) fail('SQL nghiệp vụ phải nằm trong *.repository.ts');
    }
    if (
      file.startsWith(web) &&
      call &&
      !file.includes('/api/') &&
      /^(?:window\.|globalThis\.)?(?:fetch|api|post)$/.test(node.expression.getText(tree))
    )
      fail('Đưa HTTP vào API của feature');
    if (
      file.startsWith(web) &&
      file.endsWith('.tsx') &&
      call &&
      node.expression.getText(tree) === 'useApi'
    )
      fail('Đưa truy vấn dữ liệu vào hook của feature');
    ts.forEachChild(node, visit);
  }
  visit(tree);
  if (controller && !hasService) report(file, 1, 'Controller cần service cùng nghiệp vụ');
}

function checkCycles(graph, report) {
  const visited = new Set();
  const stack = [];
  function walk(file) {
    if (visited.has(file)) return;
    const index = stack.indexOf(file);
    if (index >= 0) {
      report(file, 1, 'Vòng phụ thuộc khi chạy ' + [...stack.slice(index), file].join(' → '));
      return;
    }
    stack.push(file);
    for (const dependency of graph.get(file)) walk(dependency);
    stack.pop();
    visited.add(file);
  }
  for (const file of graph.keys()) walk(file);
}

export function checkArchitecture(sources) {
  const errors = [];
  const graph = new Map();
  const report = (file, line, reason) => errors.push(file + ':' + line + ' ' + reason);
  const modules = new Set();
  for (const [file, source] of sources) {
    if (file.endsWith('.spec.ts')) continue;
    if (file.startsWith(api + 'modules/')) modules.add(file.split('/')[4]);
    const edges = new Set();
    graph.set(file, edges);
    inspect(file, source, report, (target) => {
      const dependency = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
        .map((suffix) => target + suffix)
        .find((name) => sources.has(name) && !name.endsWith('.spec.ts'));
      if (dependency) edges.add(dependency);
    });
  }
  for (const name of modules) {
    const file = api + 'modules/' + name + '/' + name + '.module.ts';
    if (!sources.has(file)) report(file, 1, 'Thiếu module NestJS cho nghiệp vụ');
  }
  checkCycles(graph, report);
  return errors;
}
