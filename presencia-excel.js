/* Inserta las firmas como imágenes vinculadas a sus celdas del XLSX. */
function downloadPresenceWorkbook(workbook, sheets) {
  const xlsxBytes = new Uint8Array(XLSX.write(workbook, {type: 'array', bookType: 'xlsx'}));
  const zip = XLSX.CFB.read(xlsxBytes, {type: 'array'});
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const spreadsheetNS = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
  const drawingNS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const officeRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const packageRel = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const read = path => decoder.decode(XLSX.CFB.find(zip, `/${path}`).content);
  const write = (path, xml) => {
    const content = encoder.encode(xml);
    const file = XLSX.CFB.find(zip, `/${path}`);
    if (file) {
      file.content = content;
      file.size = content.length;
    } else {
      XLSX.CFB.utils.cfb_add(zip, path, content);
    }
  };
  const relationships = items =>
    `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${packageRel}">${items.join('')}</Relationships>`;
  const relation = (id, type, target) =>
    `<Relationship Id="${id}" Type="${officeRel}/${type}" Target="${target}"/>`;
  const contentTypes = [];

  for (const [sheetIndex, images] of sheets.entries()) {
    if (!images.length) continue;
    const sheet = sheetIndex + 1;
    const drawings = [];
    const imageRelationships = [];
    for (const [imageIndex, image] of images.entries()) {
      const id = imageIndex + 1;
      const filename = `firma-${sheet}-${id}.png`;
      const bytes = Uint8Array.from(atob(image.data.split(',')[1]), char => char.charCodeAt(0));
      XLSX.CFB.utils.cfb_add(zip, `xl/media/${filename}`, bytes);
      imageRelationships.push(relation(`rId${id}`, 'image', `../media/${filename}`));
      drawings.push(`<xdr:oneCellAnchor>
<xdr:from><xdr:col>${image.column}</xdr:col><xdr:colOff>28575</xdr:colOff><xdr:row>${image.row}</xdr:row><xdr:rowOff>28575</xdr:rowOff></xdr:from>
<xdr:ext cx="1143000" cy="333375"/>
<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="Firma ${id}"/><xdr:cNvPicPr/></xdr:nvPicPr>
<xdr:blipFill><a:blip r:embed="rId${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>
<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1143000" cy="333375"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>
<xdr:clientData/></xdr:oneCellAnchor>`);
    }
    const filename = `drawing${sheet}.xml`;
    write(`xl/drawings/${filename}`,
      `<?xml version="1.0" encoding="UTF-8"?><xdr:wsDr xmlns:xdr="${spreadsheetNS}" xmlns:a="${drawingNS}" xmlns:r="${officeRel}">${drawings.join('')}</xdr:wsDr>`);
    write(`xl/drawings/_rels/${filename}.rels`, relationships(imageRelationships));
    write(`xl/worksheets/_rels/sheet${sheet}.xml.rels`, relationships([relation('rId1', 'drawing', `../drawings/${filename}`)]));
    const sheetPath = `xl/worksheets/sheet${sheet}.xml`;
    write(sheetPath, read(sheetPath).replace('</worksheet>', `<drawing xmlns:r="${officeRel}" r:id="rId1"/></worksheet>`));
    contentTypes.push(`<Override PartName="/xl/drawings/${filename}" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
  }

  if (contentTypes.length) {
    const path = '[Content_Types].xml';
    const xml = read(path);
    const png = /Extension="png"/i.test(xml) ? '' : '<Default Extension="png" ContentType="image/png"/>';
    write(path, xml.replace('</Types>', png + contentTypes.join('') + '</Types>'));
  }
  const bytes = XLSX.CFB.write(zip, {type: 'array', fileType: 'zip', compression: true});
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const download = document.createElement('a');
  download.href = url;
  download.download = 'Presencia_Fuenlabrada.xlsx';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
