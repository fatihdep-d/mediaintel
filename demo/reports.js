import { zipSync, strToU8 } from "fflate";
const xml = (s) =>
  String(s ?? "")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function excel(sheets) {
  const docs =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const types = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const rels = (body) =>
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${body}</Relationships>`;
  const files = {};
  const add = (path, text) =>
    (files[path] = strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + text,
    ));
  const each = (fn) => sheets.map(([name], i) => fn(i + 1, xml(name))).join("");
  add(
    "[Content_Types].xml",
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/>${each((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="${types}worksheet+xml"/>`)}</Types>`,
  );
  add(
    "_rels/.rels",
    rels(
      `<Relationship Id="rId1" Type="${docs}/officeDocument" Target="xl/workbook.xml"/>`,
    ),
  );
  add(
    "xl/workbook.xml",
    `<workbook xmlns="${main}" xmlns:r="${docs}"><sheets>${each((i, name) => `<sheet name="${name}" sheetId="${i}" r:id="rId${i}"/>`)}</sheets></workbook>`,
  );
  add(
    "xl/_rels/workbook.xml.rels",
    rels(
      each(
        (i) =>
          `<Relationship Id="rId${i}" Type="${docs}/worksheet" Target="worksheets/sheet${i}.xml"/>`,
      ),
    ),
  );
  // Text is always inline, including headlines beginning with a formula character.
  sheets.forEach(([name, headers, rows], i) => {
    const data = [headers, ...rows]
      .map(
        (row, r) =>
          `<row r="${r + 1}">${row.map((v) => (typeof v === "number" ? `<c t="n"><v>${v}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`)).join("")}</row>`,
      )
      .join("");
    add(
      `xl/worksheets/sheet${i + 1}.xml`,
      `<worksheet xmlns="${main}"><cols><col min="1" max="1" width="${name === "Artikel" ? 80 : 36}" customWidth="1"/><col min="2" max="${headers.length}" width="25" customWidth="1"/></cols><sheetData>${data}</sheetData><autoFilter ref="A1:${String.fromCharCode(64 + headers.length)}${rows.length + 1}"/></worksheet>`,
    );
  });
  return zipSync(files);
}
const script = (src) =>
  new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = src;
    tag.onload = resolve;
    tag.onerror = reject;
    document.head.append(tag);
  });
let pdf;
export async function download(sheets, type, days) {
  const filename = "MediaIntelektual-" + days + "hari." + type;
  if (type === "xlsx") {
    const a = document.createElement("a");
    a.download = filename;
    a.href = URL.createObjectURL(
      new Blob([excel(sheets)], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return;
  }
  pdf ??= script("/assets/pdfmake.min.js")
    .then(() => script("/assets/vfs_fonts.js"))
    .catch((e) => {
      pdf = null;
      throw e;
    });
  await pdf;
  const navy = "#10294e";
  const content = [
    { text: "MediaIntelektual", bold: true, fontSize: 20, color: navy },
    {
      text: "Laporan redaksi · " + days + " hari terakhir · WITA",
      fontSize: 11,
    },
  ];
  for (const [name, headers, rows] of sheets) {
    content.push(
      {
        text: name,
        bold: true,
        fontSize: 13,
        margin: [0, 14, 0, 6],
        color: navy,
      },
      {
        layout: "lightHorizontalLines",
        table: {
          headerRows: 1,
          widths: headers.map((_, i) => (i ? "auto" : "*")),
          body: [
            headers.map((text) => ({
              text,
              color: "#ffffff",
              fillColor: navy,
              bold: true,
            })),
            ...rows.map((row) => row.map((v) => String(v ?? ""))),
          ],
        },
      },
    );
  }
  await new Promise((resolve) =>
    window.pdfMake
      .createPdf({
        content,
        defaultStyle: { fontSize: 9 },
        footer: (n) => ({
          text: "MediaIntelektual    /    " + n,
          alignment: "right",
          margin: [0, 0, 40, 0],
        }),
      })
      .download(filename, resolve),
  );
}
