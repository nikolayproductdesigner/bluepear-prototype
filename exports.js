'use strict';

const complaintExport = (() => {
 const title = 'Trademark Infringement';
 const columnWidths = [174, 118, 90, 103, 144, 87];
 const encoder = new TextEncoder();

 function csv(columns, records) {
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  const content = [columns, ...records].map(row => row.map(quote).join(',')).join('\r\n');
  return new Blob([content], {type: 'text/csv;charset=utf-8'});
 }

 function pdf(columns, records) {
  const pageWidth = 792;
  const pageHeight = 612;
  const margin = 38;
  const rowHeight = 21;
  const rowsPerPage = 22;
  const tableWidth = pageWidth - 2 * margin;
  const pageCount = Math.max(1, Math.ceil(records.length / rowsPerPage));
  const measure = document.createElement('canvas').getContext('2d');
  const objects = [
   '<< /Type /Catalog /Pages 2 0 R >>',
   '',
   '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
   '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  ];
  const pages = [];

  function cellText(value, x, y, {bold = false, size = 10, width = tableWidth} = {}) {
   const label = String(value);
   measure.font = `${bold ? 'bold ' : ''}${size}px Helvetica`;
   const scale = Math.min(100, width / measure.measureText(label).width * 100).toFixed(2);
   // Keep strings and the cross-reference offsets ASCII even when values contain accents.
   const literal = label.replace(/[^ -~]|[\\()]/g, character => {
    const code = character.charCodeAt(0);
    return code <= 255 ? '\\' + code.toString(8).padStart(3, '0') : '?';
   });
   return `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${scale} Tz ${x} ${y} Td (${literal}) Tj ET\n`;
  }

  for (let page = 0; page < pageCount; page++) {
   const start = page * rowsPerPage;
   const rows = [columns, ...records.slice(start, start + rowsPerPage)];
   let stream = '0.13 0.13 0.14 rg\n' + cellText(title, margin, 555, {bold: true, size: 21});
   let top = 534;
   for (const [index, row] of rows.entries()) {
    const bottom = top - rowHeight;
    if (index === 0) stream += `0.95 0.94 0.98 rg ${margin} ${bottom} ${tableWidth} ${rowHeight} re f\n`;
    stream += `0.88 G 0.5 w ${margin} ${bottom} m ${pageWidth - margin} ${bottom} l S\n0.13 0.13 0.14 rg\n`;
    let x = margin;
    for (const [column, value] of row.entries()) {
     const width = columnWidths[column];
     stream += cellText(value, x + 7, bottom + 7, {bold: index === 0, width: width - 14});
     x += width;
    }
    top = bottom;
   }
   stream += '0.42 G 0.42 g\n' + cellText(`${page + 1} / ${pageCount}`, margin, 27, {size: 9});
   const pageId = objects.length + 1;
   pages.push(`${pageId} 0 R`);
   objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageId + 1} 0 R >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}endstream`
   );
  }

  objects[1] = `<< /Type /Pages /Count ${pageCount} /Kids [${pages.join(' ')}] >>`;
  let documentText = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
   const offset = documentText.length;
   documentText += `${index + 1} 0 obj\n${object}\nendobj\n`;
   return String(offset).padStart(10, '0') + ' 00000 n \n';
  });
  const xref = documentText.length;
  documentText += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}`;
  documentText += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([documentText], {type: 'application/pdf'});
 }

 function crc32(bytes) {
  let crc = -1;
  for (const byte of bytes) {
   crc ^= byte;
   for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ -1) >>> 0;
 }

 function docxArchive(files) {
  const entries = [];
  const directory = [];
  let position = 0;
  let directorySize = 0;
  for (const [path, content] of Object.entries(files)) {
   const name = encoder.encode(path);
   const bytes = encoder.encode(content);
   const checksum = crc32(bytes);

   // Store the small XML parts without compression.
   const entry = new DataView(new ArrayBuffer(30));
   entry.setUint32(0, 0x04034b50, true);
   entry.setUint16(4, 20, true);
   entry.setUint16(12, 33, true);
   entry.setUint32(14, checksum, true);
   entry.setUint32(18, bytes.length, true);
   entry.setUint32(22, bytes.length, true);
   entry.setUint16(26, name.length, true);
   entries.push(entry.buffer, name, bytes);

   const file = new DataView(new ArrayBuffer(46));
   file.setUint32(0, 0x02014b50, true);
   file.setUint16(4, 20, true);
   file.setUint16(6, 20, true);
   file.setUint16(14, 33, true);
   file.setUint32(16, checksum, true);
   file.setUint32(20, bytes.length, true);
   file.setUint32(24, bytes.length, true);
   file.setUint16(28, name.length, true);
   file.setUint32(42, position, true);
   directory.push(file.buffer, name);
   directorySize += file.byteLength + name.length;
   position += entry.byteLength + name.length + bytes.length;
  }

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, directory.length / 2, true);
  end.setUint16(10, directory.length / 2, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, position, true);
  return new Blob([...entries, ...directory, end.buffer], {
   type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  });
 }

 function docx(columns, records) {
  const xml = value => String(value).replace(/[&<>]/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[character]));
  const grid = columnWidths.map(width => `<w:gridCol w:w="${width * 20}"/>`).join('');
  const borders = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
   .map(edge => `<w:${edge} w:val="single" w:sz="4" w:color="E0DDE7"/>`).join('');
  const rows = [columns, ...records].map((row, index) => {
   const header = index === 0;
   const cells = row.map((value, column) => `<w:tc><w:tcPr>
    <w:tcW w:w="${columnWidths[column] * 20}" w:type="dxa"/>${header ? '<w:shd w:fill="F3F0FA"/>' : ''}
   </w:tcPr><w:p><w:r>${header ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${xml(value)}</w:t></w:r></w:p></w:tc>`);
   return `<w:tr><w:trPr><w:cantSplit/>${header ? '<w:tblHeader/>' : ''}</w:trPr>${cells.join('')}</w:tr>`;
  }).join('');

  return docxArchive({
   '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?>
    <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
     <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
     <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
    </Types>`,
   '_rels/.rels': `<?xml version="1.0" encoding="UTF-8"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
     <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
    </Relationships>`,
   'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
     <w:p><w:r><w:rPr><w:b/><w:sz w:val="36"/></w:rPr><w:t>${title}</w:t></w:r></w:p>
     <w:tbl><w:tblPr><w:tblBorders>${borders}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>
      <w:tblGrid>${grid}</w:tblGrid>${rows}</w:tbl>
     <w:sectPr><w:pgSz w:w="15840" w:h="12240" w:orient="landscape"/>
      <w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720" w:header="360" w:footer="360" w:gutter="0"/>
     </w:sectPr>
    </w:body></w:document>`
  });
 }

 function letter(mark){
  const lines=['Trademark authorization letter','Example only. Review before use.',
   'Trademark: '+(mark?.name||'________________________'),
   'Trademark owner: '+(mark?.owner||'________________________'),
   'Website: '+(mark?.site||'________________________'),
   'Authorized representative: ________________________',
   'I authorize the representative named above to submit trademark infringement complaints for the listed trademark on my behalf.',
   'Territorial scope of authorization: ________________________',
   'Effective dates: ________________________',
   'Name and title: ________________________','Signature: ________________________','Date: ________________________'];
  const paragraphs=lines.map((line,i)=>`<w:p><w:r>${i?'':'<w:rPr><w:b/><w:sz w:val="36"/></w:rPr>'}<w:t>${esc(line)}</w:t></w:r></w:p>`).join('');
  return docxArchive({
   '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
   'word/document.xml':`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}</w:body></w:document>`
  });
 }
 return {csv, pdf, docx, letter};
})();
