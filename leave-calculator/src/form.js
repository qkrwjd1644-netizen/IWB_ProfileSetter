// 휴무신청서 엑셀 양식(assets/template.xlsx)에 값을 채워 넣는다.
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const TEMPLATE = path.join(__dirname, '..', 'assets', 'template.xlsx');
const KINDS = ['연차', '반차', '교육', '훈련', '대체', '경조'];
const pad = n => String(n).padStart(2, '0');

function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) throw new Error('날짜 형식이 올바르지 않습니다: ' + s);
  return { y: +m[1], m: +m[2], d: +m[3] };
}

/**
 * @param {object} info
 *   applyDate  'YYYY-MM-DD'  신청일자
 *   dept, name               작성부서, 신청자(직급 이름)
 *   period                   기간 (문자열)
 *   reason, dest, note, proof 사유, 행선지, 비고, 증빙서류
 *   kinds                    근태구분 체크 목록 (예: ['연차', '반차'])
 * @returns {Promise<Buffer>} xlsx 파일 내용
 */
async function buildForm(info) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(fs.readFileSync(TEMPLATE));
  const ws = wb.worksheets[0];
  const a = parseDate(info.applyDate);

  ws.getCell('F10').value = info.dept || null;
  ws.getCell('F12').value = new Date(Date.UTC(a.y, a.m - 1, a.d));
  ws.getCell('F14').value = info.name || null;
  ws.getCell('F16').value = info.period || null;
  ws.getCell('F19').value = info.reason || null;
  ws.getCell('F22').value = info.dest || null;
  ws.getCell('F25').value = info.note || null;
  ws.getCell('F28').value = info.proof || null;
  ws.getCell('O47').value = `${a.y}년   ${pad(a.m)}월   ${pad(a.d)}일`;
  const checked = new Set(info.kinds || []);
  ws.getCell('F55').value = '해당항목에 체크하세요\n\n ' +
    KINDS.map(k => k + '(' + (checked.has(k) ? '  0  ' : '    ') + ')').join(',  ');

  return Buffer.from(await wb.xlsx.writeBuffer());
}

module.exports = { buildForm, KINDS };
