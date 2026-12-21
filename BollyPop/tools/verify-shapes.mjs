import { relative, resolve } from 'node:path';
import ts from 'typescript';

const names = ['Tile', 'Cell', 'Mode', 'Level', 'State', 'GameEvent'];
const canonicalPath = resolve('core/src/types.ts');
const config = resolve('tsconfig.base.json');

function visit(node, inspect) {
  inspect(node);
  ts.forEachChild(node, child => visit(child, inspect));
}

function location(node) {
  const source = node.getSourceFile();
  const { line } = source.getLineAndCharacterOfPosition(node.getStart());
  return `${relative(process.cwd(), source.fileName)}:${line + 1}`;
}

function checkDiagnostics(diagnostics) {
  if (diagnostics.length === 0) return;
  throw new Error(ts.formatDiagnostics(diagnostics, {
    getCanonicalFileName: path => path,
    getCurrentDirectory: process.cwd,
    getNewLine: () => '\n',
  }).trimEnd());
}

function checkDeclarations(program) {
  const declarations = new Map(names.map(name => [name, []]));
  for (const path of program.getRootFileNames()) {
    visit(program.getSourceFile(path), node => {
      if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) ||
          ts.isClassDeclaration(node) || ts.isEnumDeclaration(node)) {
        declarations.get(node.name?.text)?.push(node);
      }
    });
  }
  const errors = [];
  for (const [name, found] of declarations) {
    if (found.length !== 1 || found[0].getSourceFile().fileName !== canonicalPath) {
      errors.push(`${name}: expected one declaration in core/src/types.ts, found ${found.map(location).join(', ') || 'none'}`);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`PASS canonical declarations across core, app and cloud: ${names.join(', ')}`);
  return declarations.get('GameEvent')[0];
}

function eventKinds(checker, declaration) {
  const event = checker.getTypeAtLocation(declaration);
  const type = event.getProperty('type');
  const tags = type && checker.getTypeOfSymbolAtLocation(type, declaration);
  if (!event.isUnion() || !tags?.isUnion() || !tags.types.every(value => value.isStringLiteral())) {
    throw new Error('GameEvent needs a union of literal type fields');
  }
  return new Set(tags.types.map(value => value.value));
}

function guideSites(enginePath) {
  const program = ts.createProgram([enginePath], { module: ts.ModuleKind.NodeNext, strict: true });
  const checker = program.getTypeChecker();
  const engine = program.getSourceFile(enginePath);
  if (!engine) throw new Error(`Cannot read guide engine at ${enginePath}`);
  const guideTypes = resolve(enginePath, '../types.ts');
  const sites = new Map();
  visit(engine, node => {
    if (!ts.isObjectLiteralExpression(node)) return;
    const alias = checker.getContextualType(node)?.aliasSymbol;
    if (alias?.name !== 'GameEvent' || !alias.declarations?.some(d => d.getSourceFile().fileName === guideTypes)) return;
    const field = node.properties.find(prop => ts.isPropertyAssignment(prop) &&
      (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) && prop.name.text === 'type');
    if (!field || !ts.isStringLiteralLike(field.initializer)) {
      throw new Error(`Expected a literal GameEvent type at ${location(node)}`);
    }
    sites.set(field.initializer.text, location(node));
  });
  return sites;
}

function main() {
  const [guideEngine, ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error('Usage: node tools/verify-shapes.mjs [path-to-recovered-guide-engine.ts]');
  const settings = ts.getParsedCommandLineOfConfigFile(config, {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic: diagnostic => checkDiagnostics([diagnostic]),
  });
  checkDiagnostics(settings.errors);
  const program = ts.createProgram(settings.fileNames, settings.options);
  const checker = program.getTypeChecker();
  const declaration = checkDeclarations(program);
  checkDiagnostics(ts.getPreEmitDiagnostics(program));
  console.log('PASS configured compiler check with zero diagnostics');
  if (!guideEngine) return;

  const declared = eventKinds(checker, declaration);
  const emitted = guideSites(resolve(guideEngine));
  for (const [kind, site] of emitted) console.log(`${kind}: ${site}`);
  const missing = [...declared].filter(kind => !emitted.has(kind)).sort();
  const unexpected = [...emitted.keys()].filter(kind => !declared.has(kind)).sort();
  if (missing.length || unexpected.length) {
    throw new Error(`Missing guide emission sites: ${missing.join(', ') || 'none'}\nUnexpected guide emission sites: ${unexpected.join(', ') || 'none'}`);
  }
  console.log(`PASS recovered guide emission sites match all ${declared.size} declared GameEvent kinds`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
