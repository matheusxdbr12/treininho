import { RESTRICTION_LABELS } from '../data/foods-taco';
import type { GeneratedPlan } from '../domain/types';

/**
 * Gerador OOXML (.xlsx) 100% nativo e zero-dependências.
 * Produz arquivo ZIP padrão (STORE) com planilhas XML válidas, estilos de cabeçalho,
 * larguras de coluna e fórmulas nativas (=SUM) compatíveis com Excel, LibreOffice e Google Sheets.
 */

type CellValue = string | number | { formula: string; cached?: number };

interface SheetRow {
  cells: CellValue[];
  style?: 'normal' | 'header' | 'section' | 'total';
}

interface SheetDef {
  name: string;
  colWidths: number[];
  rows: SheetRow[];
}

function xmlEscape(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function colLetter(index0: number): string {
  let n = index0 + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function styleIdFor(style?: SheetRow['style']): number {
  if (style === 'header') return 1;
  if (style === 'section') return 2;
  if (style === 'total') return 3;
  return 0;
}

function buildWorksheetXml(sheet: SheetDef): string {
  const colsXml = sheet.colWidths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join('');

  const rowsXml = sheet.rows
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const sId = styleIdFor(row.style);
      const cellsXml = row.cells
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}" s="${sId}"><v>${val}</v></c>`;
          }
          if (typeof val === 'object' && val !== null && 'formula' in val) {
            const vTag = typeof val.cached === 'number' ? `<v>${val.cached}</v>` : '';
            return `<c r="${ref}" s="${sId}"><f>${xmlEscape(val.formula)}</f>${vTag}</c>`;
          }
          return `<c r="${ref}" s="${sId}" t="inlineStr"><is><t>${xmlEscape(String(val))}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowsXml}</sheetData>` +
    `</worksheet>`
  );
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF065F46"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD1FAE5"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0"/>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0"/>
  </cellXfs>
</styleSheet>`;

// CRC-32 IEEE 802.3 para cabeçalhos ZIP
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipStore(entries: Array<{ name: string; content: string }>): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = encoder.encode(entry.content);
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression: STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    centralParts.push(centralHeader);

    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLength = offset + centralSize + eocd.length;
  const result = new Uint8Array(totalLength);
  let cursor = 0;
  for (const p of [...localParts, ...centralParts, eocd]) {
    result.set(p, cursor);
    cursor += p.length;
  }
  return result;
}

export function buildTreininhoWorkbookBytes(plan: GeneratedPlan): Uint8Array {
  const { profile, physiology, tafAssessment, workout, nutrition } = plan;

  const restrictionsText =
    nutrition.activeRestrictions.length > 0
      ? nutrition.activeRestrictions.map((r) => RESTRICTION_LABELS[r].label).join(', ')
      : 'Nenhuma restrição declarada';

  // Aba 1: Resumo & Metas
  const resumoRows: SheetRow[] = [
    { style: 'header', cells: ['Indicador', 'Valor', 'Observação'] },
    { cells: ['Atleta / Operador', profile.name, `Gerado em ${plan.generatedAtIso.slice(0, 10)}`] },
    { cells: ['Modo do Plano', profile.mode === 'taf' ? `Concurso TAF (${tafAssessment?.exam.shortName})` : `Saúde (${profile.healthGoal})`, workout.splitName] },
    { cells: ['Altura / Peso / Idade', `${profile.heightCm} cm · ${profile.weightKg} kg · ${profile.age} anos`, `IMC: ${physiology.bmi} (${physiology.bmiCategory})`] },
    { cells: ['TMB (Mifflin-St Jeor)', physiology.bmrKcal, 'kcal/dia em repouso'] },
    { cells: ['GET (Gasto Estimado)', physiology.tdeeKcal, `${profile.daysPerWeek}x/semana · ${profile.sessionMinutes} min/sessão`] },
    { cells: ['Meta Calórica Diária', physiology.targetKcal, physiology.safetyFloorApplied ? 'Piso calórico de segurança aplicado' : `Ajuste: ${physiology.calorieDeltaKcal} kcal/dia`] },
    { cells: ['Macros Alvo (P / C / G)', `${physiology.macros.proteinG}g / ${physiology.macros.carbsG}g / ${physiology.macros.fatG}g`, `${physiology.macros.proteinPct}% / ${physiology.macros.carbsPct}% / ${physiology.macros.fatPct}%`] },
    { cells: ['Hidratação Sugerida', `${physiology.hydrationLiters} L/dia`, nutrition.hydrationNote] },
    { cells: ['FC Máxima (Tanaka)', physiology.maxHrBpm, `Z2 Aeróbica: ${physiology.hrZones[1].minBpm}–${physiology.hrZones[1].maxBpm} bpm`] },
    { cells: ['Restrições Alimentares', restrictionsText, 'Filtragem determinística zero-alérgeno'] },
    { style: 'section', cells: ['Aviso Legal (CREF / CRN)', 'Ferramenta educacional e informativa.', 'Não substitui Médico, Prof. de Ed. Física ou Nutricionista.'] },
  ];

  // Aba 2: Treino Semanal
  const treinoRows: SheetRow[] = [
    { style: 'header', cells: ['Dia', 'Sessão', 'Cód.', 'Exercício', 'Séries', 'Reps / Tempo', 'Descanso', 'Cadência', 'RPE', 'Dica Técnica', 'Substituto Rápido', 'Feito?'] },
  ];
  for (const day of workout.days) {
    for (const ex of day.exercises) {
      treinoRows.push({
        cells: [
          `${day.dayLabel} (${day.weekday.slice(0, 3)})`,
          day.title,
          ex.code,
          ex.name,
          ex.sets,
          ex.reps,
          ex.rest,
          ex.tempo,
          ex.rpe,
          ex.cue,
          ex.substitute,
          '[ ]',
        ],
      });
    }
  }

  // Aba 3: Sugestão Alimentar (com fórmulas SUM nativas + fibras!)
  const nutRows: SheetRow[] = [
    { style: 'header', cells: ['Refeição', 'Horário', 'Alimento', 'Porção (g)', 'Medida Caseira', 'Kcal', 'Prot (g)', 'Carb (g)', 'Gord (g)', 'Fibras (g)', 'Opções de Troca Seguras'] },
  ];
  for (const meal of nutrition.meals) {
    for (const item of meal.items) {
      const alts = item.alternatives.map((a) => `${a.name} (${a.grams}g)`).join(' | ');
      nutRows.push({
        cells: [
          meal.title,
          meal.suggestedTime,
          item.name,
          item.grams,
          item.measureHint,
          item.kcal,
          item.proteinG,
          item.carbsG,
          item.fatG,
          item.fiberG,
          alts || '—',
        ],
      });
    }
  }
  const lastFoodRow = nutRows.length;
  nutRows.push({
    style: 'total',
    cells: [
      'TOTAL DIÁRIO',
      '—',
      `${nutrition.meals.length} refeições`,
      '',
      'Soma automática',
      { formula: `SUM(F2:F${lastFoodRow})`, cached: nutrition.actualKcal },
      { formula: `SUM(G2:G${lastFoodRow})`, cached: nutrition.actualProteinG },
      { formula: `SUM(H2:H${lastFoodRow})`, cached: nutrition.actualCarbsG },
      { formula: `SUM(I2:I${lastFoodRow})`, cached: nutrition.actualFatG },
      { formula: `SUM(J2:J${lastFoodRow})`, cached: nutrition.actualFiberG },
      `Meta: ${nutrition.targetKcal} kcal · Fibras: ${nutrition.fiberTargetG}g`,
    ],
  });

  // Aba 4: Semáforo TAF & Lista de Compras Semanal
  const extraRows: SheetRow[] = [
    { style: 'header', cells: ['Seção', 'Item / Prova', 'Atual / Qtd Semanal', 'Meta Mínima', 'Meta Segura', 'Status / Categoria', 'Orientação'] },
  ];
  if (tafAssessment) {
    extraRows.push({
      style: 'section',
      cells: ['TAF', tafAssessment.exam.fullName, `${tafAssessment.weeksUntilExam} semanas`, `${tafAssessment.overallReadinessPct}% pronto`, '', tafAssessment.overallStatus.toUpperCase(), tafAssessment.exam.referenceNote],
    });
    for (const item of tafAssessment.items) {
      extraRows.push({
        cells: [
          'Semáforo TAF',
          item.label,
          item.current === null ? 'Não informado' : `${item.current} ${item.unit}`,
          `${item.minimumTarget} ${item.unit}`,
          `${item.safeTarget} ${item.unit}`,
          item.status.toUpperCase(),
          item.gapLabel,
        ],
      });
    }
  }
  extraRows.push({ style: 'section', cells: ['COMPRAS', 'Lista Semanal Consolidada (7 dias)', '', '', '', '', 'Filtrada pelas restrições ativas'] });
  for (const shop of nutrition.shoppingList) {
    extraRows.push({
      cells: ['Mercado (7d)', shop.name, shop.displayQty, '', '', shop.category, '[ ] Comprado'],
    });
  }

  const sheets: SheetDef[] = [
    { name: 'Resumo e Metas', colWidths: [26, 30, 52], rows: resumoRows },
    { name: 'Treino Semanal', colWidths: [16, 28, 7, 36, 9, 22, 12, 13, 14, 42, 34, 9], rows: treinoRows },
    { name: 'Sugestao Alimentar', colWidths: [18, 10, 32, 11, 22, 9, 9, 9, 9, 10, 48], rows: nutRows },
    { name: 'TAF e Compras', colWidths: [14, 34, 20, 16, 16, 16, 48], rows: extraRows },
  ];

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    sheets
      .map(
        (_, i) =>
          `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      )
      .join('') +
    `</Types>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>` +
    sheets.map((s, i) => `<sheet name="${xmlEscape(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
    `</sheets></workbook>`;

  const wbRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    sheets
      .map(
        (_, i) =>
          `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
      )
      .join('') +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const entries: Array<{ name: string; content: string }> = [
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: wbRelsXml },
    { name: 'xl/styles.xml', content: STYLES_XML },
    ...sheets.map((s, i) => ({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      content: buildWorksheetXml(s),
    })),
  ];

  return buildZipStore(entries);
}
