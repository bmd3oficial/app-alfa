import { readdir, readFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import * as ts from 'typescript'

interface Violation {
  file: string
  line: number
  column: number
  importPath: string
  kind: 'import' | 'export' | 'dynamic-import' | 'require'
}

const SRC_DIR = join(process.cwd(), 'src')
const TARGET_LAYER_SEGMENTS = ['/application/', '/domain/']
const FORBIDDEN_SEGMENT_PATTERN = /(^|\/)(infra|infrastructure)(\/|$)/
const SOURCE_FILE_EXTENSIONS = new Set(['.ts', '.tsx'])

async function collectTypescriptFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = join(dir, entry.name)

      if (entry.isDirectory()) {
        return collectTypescriptFiles(fullPath)
      }

      const fileExt = extname(fullPath)
      if (SOURCE_FILE_EXTENSIONS.has(fileExt) && !fullPath.endsWith('.d.ts')) {
        return [fullPath]
      }

      return []
    })
  )

  return files.flat()
}

function isTargetLayerFile(filePath: string): boolean {
  const normalizedPath = filePath.replaceAll('\\', '/')
  return TARGET_LAYER_SEGMENTS.some((segment) => normalizedPath.includes(segment))
}

function getLineNumber(content: string, index: number): number {
  return content.slice(0, index).split('\n').length
}

async function findViolations(files: string[]): Promise<Violation[]> {
  const violations: Violation[] = []

  for (const filePath of files) {
    if (!isTargetLayerFile(filePath)) {
      continue
    }

    const content = await readFile(filePath, 'utf-8')
    const sourceFile = ts.createSourceFile(filePath, content, ts.ScriptTarget.Latest, true)

    const addViolation = (node: ts.Node, importPath: string, kind: Violation['kind']) => {
      const { line, character } = sourceFile.getLineAndCharacterOfPosition(
        node.getStart(sourceFile)
      )

      violations.push({
        file: relative(process.cwd(), filePath),
        line: line + 1,
        column: character + 1,
        importPath,
        kind,
      })
    }

    const visit = (node: ts.Node) => {
      if (ts.isImportDeclaration(node)) {
        const spec = node.moduleSpecifier
        if (ts.isStringLiteralLike(spec) && FORBIDDEN_SEGMENT_PATTERN.test(spec.text)) {
          addViolation(node, spec.text, 'import')
        }
      }

      if (ts.isExportDeclaration(node)) {
        const spec = node.moduleSpecifier
        if (spec && ts.isStringLiteralLike(spec) && FORBIDDEN_SEGMENT_PATTERN.test(spec.text)) {
          addViolation(node, spec.text, 'export')
        }
      }

      if (ts.isCallExpression(node)) {
        // dynamic import('...') - Bun supports ESM so this can appear.
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          const arg = node.arguments[0]
          if (arg && ts.isStringLiteralLike(arg) && FORBIDDEN_SEGMENT_PATTERN.test(arg.text)) {
            addViolation(node, arg.text, 'dynamic-import')
          }
        }

        // require('...') - avoid infra import from domain/application in legacy code paths.
        if (ts.isIdentifier(node.expression) && node.expression.text === 'require') {
          const arg = node.arguments[0]
          if (arg && ts.isStringLiteralLike(arg) && FORBIDDEN_SEGMENT_PATTERN.test(arg.text)) {
            addViolation(node, arg.text, 'require')
          }
        }
      }

      ts.forEachChild(node, visit)
    }

    visit(sourceFile)
  }

  return violations
}

async function main(): Promise<void> {
  const files = await collectTypescriptFiles(SRC_DIR)
  const violations = await findViolations(files)

  if (violations.length === 0) {
    console.log('Architecture boundary check passed: no application/domain -> infra imports found.')
    return
  }

  console.error('Architecture boundary check failed:')
  for (const violation of violations) {
    console.error(
      `- ${violation.file}:${violation.line}:${violation.column} ${violation.kind} "${violation.importPath}"`
    )
  }

  process.exit(1)
}

await main()
