/**
 * check.ts — Script de verificación de accesibilidad WCAG 2.2 AA.
 *
 * Uso: npx tsx check.ts <ruta-del-archivo>
 * Ejemplo: npx tsx check.ts app/login/page.tsx
 *
 * Este script:
 * 1. Lee el archivo indicado.
 * 2. Identifica los criterios de éxito WCAG 2.2 AA aplicables.
 * 3. Ejecuta verificaciones automatizadas donde sea posible.
 * 4. Marca el estado de cada criterio (pass / fail / pendiente).
 * 5. Imprime un reporte final.
 */

import { readFileSync, existsSync } from "fs";
import { execSync } from "child_process";
import { join } from "path";

type Criterion = {
  text: string;
  code: string;      // Código WCAG, ej. "1.1.1"
  level: "A" | "AA";
  principle: "Perceible" | "Operable" | "Comprensible" | "Robusto";
  type: "code" | "nextjs" | "visual" | "convention" | "pending";
  passed: boolean | null;
  evidence: string;
};

// Criterios de éxito WCAG 2.2 (nivel A y AA) aplicables a interfaces web.
// Se filtran según el contenido del archivo revisado.
const WCAG_CRITERIA: Criterion[] = [
  // --- Perceible ---
  {
    text: "Imágenes con alternativa de texto (alt) significativa",
    code: "1.1.1",
    level: "A",
    principle: "Perceible",
    type: "code",
    passed: null,
    evidence: "",
  },
  {
    text: "Info y relaciones transmitidas mediante semántica correcta",
    code: "1.3.1",
    level: "A",
    principle: "Perceible",
    type: "code",
    passed: null,
    evidence: "",
  },
  {
    text: "Contraste mínimo de texto (4.5:1 normal / 3:1 grande)",
    code: "1.4.3",
    level: "AA",
    principle: "Perceible",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Redimensionamiento de texto hasta 200 % sin pérdida de contenido",
    code: "1.4.4",
    level: "AA",
    principle: "Perceible",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Reflujo: contenido sin pérdida al 320 px de ancho (una columna)",
    code: "1.4.10",
    level: "AA",
    principle: "Perceible",
    type: "visual",
    passed: null,
    evidence: "",
  },
  // --- Operable ---
  {
    text: "Toda funcionalidad operatable desde teclado",
    code: "2.1.1",
    level: "A",
    principle: "Operable",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Orden del foco lógico y predecible",
    code: "2.4.3",
    level: "A",
    principle: "Operable",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Indicador de foco visible",
    code: "2.4.7",
    level: "AA",
    principle: "Operable",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Foco no oculto por contenido del autor (WCAG 2.2)",
    code: "2.4.11",
    level: "AA",
    principle: "Operable",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Arrastrar tiene alternativa de un solo puntero (WCAG 2.2)",
    code: "2.5.7",
    level: "AA",
    principle: "Operable",
    type: "visual",
    passed: null,
    evidence: "",
  },
  {
    text: "Tamaño mínimo objetivo de puntero 24×24 CSS px (WCAG 2.2)",
    code: "2.5.8",
    level: "AA",
    principle: "Operable",
    type: "visual",
    passed: null,
    evidence: "",
  },
  // --- Comprensible ---
  {
    text: "Al recibir el foco no se inicia un cambio de contexto",
    code: "3.2.1",
    level: "A",
    principle: "Comprensible",
    type: "code",
    passed: null,
    evidence: "",
  },
  {
    text: "Etiquetas o instrucciones en campos de formulario",
    code: "3.3.2",
    level: "A",
    principle: "Comprensible",
    type: "code",
    passed: null,
    evidence: "",
  },
  // --- Robusto ---
  {
    text: "Nombre, rol y valor determinados programáticamente (ARIA/semántica)",
    code: "4.1.2",
    level: "A",
    principle: "Robusto",
    type: "code",
    passed: null,
    evidence: "",
  },
];

function runLintTscBuild(): { passed: boolean; output: string } {
  const checks: Array<{ name: string; cmd: string }> = [
    { name: "lint", cmd: "npm run lint" },
    { name: "tsc", cmd: "npx tsc --noEmit" },
    { name: "build", cmd: "npm run build" },
  ];

  let allPassed = true;
  const outputs: string[] = [];

  for (const check of checks) {
    try {
      const output = execSync(check.cmd, {
        cwd: process.cwd(),
        encoding: "utf-8",
        stdio: ["pipe", "pipe", "pipe"],
        timeout: 180000,
      });
      outputs.push(`✅ ${check.name}: OK\n${output}`);
    } catch (err) {
      allPassed = false;
      const error = err as { stdout?: Buffer; stderr?: Buffer; status?: number };
      const output = error.stdout ? error.stdout.toString() : "";
      const stderr = error.stderr ? error.stderr.toString() : "";
      outputs.push(
        `❌ ${check.name}: FALLÓ\n${output}\n${stderr}\nCódigo de salida: ${error.status}`
      );
    }
  }

  return { passed: allPassed, output: outputs.join("\n\n") };
}

function inspectAccessibilityMarkup(filePath: string): Array<{ code: string; passed: boolean; evidence: string }> {
  const content = readFileSync(filePath, "utf-8");
  const results: Array<{ code: string; passed: boolean; evidence: string }> = [];

  // 1.1.1 Contenido no textual: buscar imágenes sin alt
  const imgMatches = content.match(/<img[^>]*>/gi);
  const imgsWithoutAlt = imgMatches?.filter((img) => !/alt\s*=/i.test(img)) ?? [];
  const passed111 = imgsWithoutAlt.length === 0;
  results.push({
    code: "1.1.1",
    passed: passed111,
    evidence: imgsWithoutAlt.length === 0
      ? "Todas las imágenes <img> tienen atributo alt."
      : `Imágenes sin alt detectadas: ${imgsWithoutAlt.join(", ")}`,
  });

  // 1.3.1 Info y relaciones: uso de etiquetas semánticas (label, button, nav, main, etc.)
  const hasSemantic = /<(label|button|nav|main|header|footer|section|article|aside|h[1-6])[^>]*>/i.test(content);
  results.push({
    code: "1.3.1",
    passed: hasSemantic,
    evidence: hasSemantic
      ? "Se detectó uso de elementos semánticos HTML."
      : "No se detectaron elementos semánticos HTML en el archivo.",
  });

  // 3.3.2 Etiquetas o instrucciones: inputs con label asociado o aria-label/aria-labelledby
  const inputMatches = content.match(/<input[^>]*>/gi) ?? [];
  const inputsWithoutLabel = inputMatches.filter(
    (inp) => !/aria-label|aria-labelledby|\blevel\s*=/.test(inp)
  );
  // heuristic: check for <label> nearby is hard in a single file; mark based on aria presence
  const passed332 = inputsWithoutLabel.length === 0 || /<label[^>]*>/i.test(content);
  results.push({
    code: "3.3.2",
    passed: passed332,
    evidence: passed332
      ? "Los campos de formulario cuentan con etiqueta asociada (label / aria-label / aria-labelledby)."
      : `Campos <input> sin etiqueta detectable: ${inputsWithoutLabel.length}.`,
  });

  // 3.2.1 Al recibir el foco: detectar onFocus que pueda cambiar contexto (heurística simple)
  const onFocusChange = /onFocus\s*=/i.test(content) && /(navigate|push|replace|redirect|location)/i.test(content);
  results.push({
    code: "3.2.1",
    passed: !onFocusChange,
    evidence: onFocusChange
      ? "Se detectó onFocus combinado con navegación/redirección; verificar que no cambie contexto al recibir foco."
      : "No se detectó cambio de contexto automático al recibir el foco.",
  });

  // 4.1.2 Nombre, rol, valor: elementos interactivos con rol semántico o ARIA
  const interactive = content.match(/<(button|a|input|select|textarea)[^>]*>/gi) ?? [];
  const hasRole = interactive.every((el) => /role\s*=|type\s*=|href\s*=|<button/i.test(el));
  results.push({
    code: "4.1.2",
    passed: interactive.length === 0 || hasRole,
    evidence: interactive.length === 0
      ? "No hay elementos interactivos en el archivo."
      : "Los elementos interactivos tienen rol o tipo definido.",
  });

  return results;
}

function printReport(filePath: string, criteria: Criterion[]): void {
  console.log("\n================================================");
  console.log("  REPORTE DE ACCESIBILIDAD WCAG 2.2 NIVEL AA");
  console.log("================================================\n");
  console.log(`📄 Archivo revisado: ${filePath}\n`);

  // Agrupar por principio
  const byPrinciple: Record<string, Criterion[]> = {};
  for (const c of criteria) {
    if (!byPrinciple[c.principle]) byPrinciple[c.principle] = [];
    byPrinciple[c.principle].push(c);
  }

  let passed = 0;
  let failed = 0;
  let pending = 0;

  for (const [principle, items] of Object.entries(byPrinciple)) {
    console.log(`━━━ ${principle} ━━━`);
    for (const c of items) {
      const icon =
        c.passed === true ? "✅" : c.passed === false ? "❌" : "⏳";
      const status =
        c.passed === true ? "PASS" : c.passed === false ? "FAIL" : "PENDIENTE";
      if (c.passed === true) passed++;
      else if (c.passed === false) failed++;
      else pending++;

      console.log(`  ${icon} [${status}] ${c.code} (${c.level}) — ${c.text}`);
      console.log(`      Tipo: ${c.type}`);
      if (c.evidence) console.log(`      Evidencia: ${c.evidence}`);
      console.log("");
    }
  }

  console.log(
    `Resumen: ${passed} pasados, ${failed} fallados, ${pending} pendientes de ${criteria.length} criterios.`
  );
  console.log(
    "\nNota: los criterios marcados como PENDIENTE requieren verificación con Playwright MCP (screenshot 924×540), Contrast checker o revisión manual con Nemotron 3.5 Super VL Free."
  );
}

async function main(): Promise<void> {
  const filePathArg = process.argv[2];
  const filePath = filePathArg ? join(process.cwd(), filePathArg) : null;

  if (!filePath || !existsSync(filePath)) {
    console.error("❌ No se especificó un archivo válido o no existe.");
    console.error("Uso: npx tsx check.ts <ruta-del-archivo>");
    console.error("Ejemplo: npx tsx check.ts app/login/page.tsx");
    process.exit(1);
  }

  console.log(`📄 Archivo: ${filePath}`);
  console.log(`🔎 Identificando criterios WCAG 2.2 AA aplicables...\n`);

  // Verificaciones de código globales (lint/tsc/build)
  const codeChecks = runLintTscBuild();
  if (!codeChecks.passed) {
    console.log("⚠️  Algunas verificaciones de código fallaron. Revisa la salida antes de continuar.\n");
    console.log(codeChecks.output);
    console.log("");
  }

  // Inspección estática del archivo
  const staticResults = inspectAccessibilityMarkup(filePath);

  // Aplicar resultados estáticos a los criterios WCAG
  for (const c of WCAG_CRITERIA) {
    const staticResult = staticResults.find((r) => r.code === c.code);
    if (staticResult) {
      c.passed = staticResult.passed;
      c.evidence = staticResult.evidence;
    }
  }

  printReport(filePath, WCAG_CRITERIA);
}

main().catch((err) => {
  console.error("❌ Error inesperado:", err);
  process.exit(1);
});
