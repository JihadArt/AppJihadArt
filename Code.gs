/**
 * PROGRAM JIHAD PJ PEMUDA PERSIS GG LAKSANA
 * BACKEND GOOGLE APPS SCRIPT
 *
 * Struktur final:
 * Users   : Username | Password | Nama | Role | Email | Jabatan | Status | NPA | Alamat | Pendidikan | WhatsApp | Pekerjaan | Foto
 * Program : Tanggal | Bulan | Program | Jabatan | Status | Catatan | Tanggal Selesai
 *
 * Role:
 * Admin   = kelola semua
 * PIC     = kelola program sesuai Jabatan-nya
 * Anggota = melihat data/program dan hanya boleh mengubah profil sendiri
 *
 * Tidak memakai ID User / ID Jabatan.
 */

const CONFIG = {
  USER_SHEET: 'Users',
  PROGRAM_SHEET: 'Program',
  USER_COLUMN_COUNT: 13,
  // Struktur profil anggota menyatu di Users (H:M).

  // Program: A:G
  COL_TANGGAL: 1,
  COL_BULAN: 2,
  COL_PROGRAM: 3,
  COL_JABATAN: 4,
  COL_STATUS: 5,
  COL_CATATAN: 6,
  COL_TANGGAL_SELESAI: 7,

  // Alias lama agar fungsi/frontend lama tetap kompatibel.
  COL_PIC: 4,

  REMINDER_HARI: 1,

  // Users: A:M
  USER_USERNAME_COLUMN: 1,
  USER_PASSWORD_COLUMN: 2,
  USER_NAMA_COLUMN: 3,
  USER_ROLE_COLUMN: 4,
  USER_EMAIL_COLUMN: 5,
  USER_JABATAN_COLUMN: 6,
  USER_STATUS_COLUMN: 7,
  USER_NPA_COLUMN: 8,
  USER_ALAMAT_COLUMN: 9,
  USER_PENDIDIKAN_COLUMN: 10,
  USER_WHATSAPP_COLUMN: 11,
  USER_PEKERJAAN_COLUMN: 12,
  USER_FOTO_COLUMN: 13
};

const ANGGOTA_PHOTO_FOLDER = 'Foto Anggota';


/* ================================================================
 * WEB APP
 * ================================================================ */
function doGet() {
  return HtmlService
    .createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Program Jihad PJ Pemuda Persis GG Laksana')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}




/* ================================================================
 * API UNTUK PWA GITHUB
 * Frontend eksternal tidak memakai google.script.run.
 * Request dikirim via POST ke hidden iframe; hasil dikirim balik
 * ke parent window dengan postMessage.
 * ================================================================ */
function doPost(e) {
  var requestId = '';
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    requestId = String(params.requestId || '');
    var action = String(params.action || '').trim();
    var payloadText = String(params.payload || '{}');
    var payload = JSON.parse(payloadText || '{}');
    var result = apiDispatch_(action, payload);
    return apiPostMessageHtml_({ requestId: requestId, success: true, data: result });
  } catch (err) {
    return apiPostMessageHtml_({
      requestId: requestId,
      success: false,
      error: String(err && err.message ? err.message : err)
    });
  }
}

function apiPostMessageHtml_(message) {
  // Respons API sengaja berupa HTML kecil, bukan JSON langsung.
  // Ini dipakai PWA GitHub Pages melalui hidden iframe agar tidak
  // tergantung pada CORS ContentService.
  var json = JSON.stringify(message)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

  var html = '<!doctype html><html><head><meta charset="UTF-8"></head><body>' +
    '<script>(function(){' +
    'var m=' + json + ';' +
    'function send(){try{' +
    'window.parent.postMessage({type:"PROGRAM_JIHAD_API",payload:m},"*");' +
    'if(window.top && window.top!==window.parent){window.top.postMessage({type:"PROGRAM_JIHAD_API",payload:m},"*");}' +
    '}catch(e){}}' +
    'send();setTimeout(send,50);setTimeout(send,250);' +
    '})();</script>' +
    '</body></html>';

  return HtmlService.createHtmlOutput(html)
    .setTitle('Program Jihad API')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function apiDispatch_(action, p) {
  p = p || {};
  switch (action) {
    case 'login':
      return login(p.username, p.password);
    case 'logout':
      return logout(p.sessionToken);
    case 'profile':
      return getMyProfile(p.sessionToken);
    case 'updateProfile':
      return updateMyProfile(p.sessionToken, p.data || {});
    case 'changePassword':
      return changePassword(p.username, p.oldPassword, p.newPassword, p.sessionToken);
    case 'bulan':
      return getBulan(p.sessionToken);
    case 'program':
      return getProgramPublic(p.bulan || '', {
        username: p.username,
        sessionToken: p.sessionToken
      });
    case 'timeline':
      return getTimelinePrograms(p.startDate, p.endDate, {
        username: p.username,
        sessionToken: p.sessionToken
      });
    case 'reportPrograms':
      return getReportPrograms(p.sessionToken);
    case 'reportProgramKerja':
      return getReportProgramKerja(p.sessionToken);
    case 'reportProgramDetail':
      return getReportProgramKerjaDetail(p.programName, p.sessionToken);
    case 'reportPIC':
      return getReportPIC(p.sessionToken);
    case 'updateProgram':
      return updateProgram(p.bulan, p.rowNumber, p.username, p.role, p.catatan, p.sessionToken);
    case 'anggota':
      return getDataAnggota(p.sessionToken);
    case 'saveAnggota':
      return saveDataAnggota(p.data || {}, p.photo || null, p.sessionToken);
    case 'updatePhoto':
      return updateAnggotaPhoto(p.sheetRow, p.photo, p.sessionToken);
    case 'reminderMember':
      return kirimReminderAnggota(p.bulan, p.rowNumber, p.username, p.sessionToken);
    default:
      throw new Error('Action API tidak dikenal: ' + action);
  }
}

function logout(sessionToken) {
  var token = String(sessionToken || '').trim();
  if (token) CacheService.getScriptCache().remove('ANGGOTA_SESSION_' + token);
  return { success: true };
}

function updateMyProfile(sessionToken, data) {
  var username = requireAnggotaLogin(sessionToken);
  var user = findUser(username);
  if (!user) throw new Error('User tidak ditemukan.');
  data = data || {};

  var nama = String(data.nama == null ? user.nama : data.nama).trim();
  var email = String(data.email == null ? user.email : data.email).trim();
  var jabatan = String(data.jabatan == null ? user.jabatan : data.jabatan).trim();
  var alamat = String(data.alamat == null ? user.alamat : data.alamat).trim();
  var pendidikan = String(data.pendidikan == null ? user.pendidikan : data.pendidikan).trim();
  var whatsapp = String(data.whatsapp == null ? user.whatsapp : data.whatsapp).trim();
  var pekerjaan = String(data.pekerjaan == null ? user.pekerjaan : data.pekerjaan).trim();

  if (!nama) throw new Error('Nama wajib diisi.');

  var row = getUserRowByUsername_(username);
  if (!row) throw new Error('Baris user tidak ditemukan.');
  var sheet = getUsersSheet_();

  sheet.getRange(row, CONFIG.USER_NAMA_COLUMN).setValue(nama);
  sheet.getRange(row, CONFIG.USER_EMAIL_COLUMN).setValue(email);
  sheet.getRange(row, CONFIG.USER_JABATAN_COLUMN).setValue(jabatan);
  sheet.getRange(row, CONFIG.USER_ALAMAT_COLUMN, 1, 4).setValues([[
    alamat, pendidikan, whatsapp, pekerjaan
  ]]);

  var fresh = findUser(username);
  return {
    success: true,
    username: fresh.username,
    nama: fresh.nama,
    npa: fresh.npa || '',
    alamat: fresh.alamat || '',
    pendidikan: fresh.pendidikan || '',
    whatsapp: fresh.whatsapp || '',
    pekerjaan: fresh.pekerjaan || '',
    jabatan: fresh.jabatan || '',
    email: fresh.email || '',
    foto: fresh.foto || '',
    role: fresh.role || '',
    status: fresh.status || ''
  };
}


/* ================================================================
 * SETUP SHEET
 * Aman dijalankan berulang kali: tidak menghapus data lama.
 * ================================================================ */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const users = getOrCreateSheet_(ss, CONFIG.USER_SHEET);
  ensureHeaders_(users, ['Username', 'Password', 'Nama', 'Role', 'Email', 'Jabatan', 'Status', 'NPA', 'Alamat', 'Pendidikan', 'WhatsApp', 'Pekerjaan', 'Foto']);

  const program = getOrCreateSheet_(ss, CONFIG.PROGRAM_SHEET);
  ensureHeaders_(program, ['Tanggal', 'Bulan', 'Program', 'Jabatan', 'Status', 'Catatan', 'Tanggal Selesai']);

  // Migrasi data Anggota lama ke Users jika sheet lama masih ada.
  migrateAnggotaToUsers_();

  return {
    success: true,
    message: 'Sheet Users, Program, dan Anggota siap digunakan.'
  };
}

function getOrCreateSheet_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function ensureHeaders_(sheet, headers) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return;
  }

  const current = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  const needs = headers.some(function(h, i) {
    return String(current[i] || '').trim() !== h;
  });

  if (needs) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
}


/* ================================================================
 * BULAN PROGRAM
 * Dropdown frontend tetap dipertahankan, tetapi sumbernya sekarang
 * adalah kolom Bulan di sheet Program.
 * ================================================================ */
function getBulan(sessionToken) {
  const user = resolveSessionUser_({ username: getSessionUsername_(sessionToken), sessionToken: sessionToken });
  const sheet = getProgramSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, CONFIG.COL_BULAN, lastRow - 1, 1).getDisplayValues();
  const seen = {};
  const result = [];

  values.forEach(function(row) {
    const bulan = String(row[0] || '').trim();
    if (!bulan) return;
    const key = normalize(bulan);
    if (!seen[key]) {
      seen[key] = true;
      result.push(bulan);
    }
  });

  const order = {
    januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
    juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12
  };

  result.sort(function(a, b) {
    const aa = order[normalize(a)] || 99;
    const bb = order[normalize(b)] || 99;
    return aa !== bb ? aa - bb : a.localeCompare(b, 'id');
  });

  return result;
}


/* ================================================================
 * USER / LOGIN
 * ================================================================ */
function login(username, password) {
  username = String(username || '').trim();
  password = String(password || '');

  if (!username || !password) {
    return { success: false, message: 'Username dan password wajib diisi.' };
  }

  const user = findUserWithPassword_(username);
  if (!user || user.password !== password) {
    return { success: false, message: 'Username atau password salah.' };
  }

  if (user.status && normalize(user.status) === 'nonaktif') {
    return { success: false, message: 'Akun ini berstatus Nonaktif.' };
  }

  if (normalize(user.role) === 'pic' && !isUniqueActivePicForJabatan_(user.jabatan, user.username)) {
    return { success: false, message: 'Jabatan ini memiliki lebih dari satu PIC aktif. Hubungi Admin untuk memperbaiki data PIC.' };
  }

  const sessionToken = Utilities.getUuid() + '-' + Utilities.getUuid();
  CacheService.getScriptCache().put(
    'ANGGOTA_SESSION_' + sessionToken,
    user.username,
    21600
  );

  return {
    success: true,
    username: user.username,
    nama: user.nama,
    role: user.role,
    email: user.email,
    jabatan: user.jabatan,
    status: user.status,
    sessionToken: sessionToken
  };
}

function findUser(username) {
  const user = findUserWithPassword_(username);
  if (!user) return null;
  delete user.password;
  return user;
}

function findUserWithPassword_(username) {
  username = String(username || '').trim();
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;

  const values = sheet.getRange(2, 1, lastRow - 1, CONFIG.USER_COLUMN_COUNT).getDisplayValues();
  for (let i = 0; i < values.length; i++) {
    const row = values[i];
    if (String(row[0] || '').trim() === username) {
      return {
        username: String(row[0] || '').trim(),
        password: String(row[1] || ''),
        nama: String(row[2] || '').trim(),
        role: String(row[3] || '').trim(),
        email: String(row[4] || '').trim(),
        jabatan: String(row[5] || '').trim(),
        status: String(row[6] || '').trim(),
        npa: String(row[7] || '').trim(),
        alamat: String(row[8] || '').trim(),
        pendidikan: String(row[9] || '').trim(),
        whatsapp: String(row[10] || '').trim(),
        pekerjaan: String(row[11] || '').trim(),
        foto: String(row[12] || '').trim()
      };
    }
  }
  return null;
}

function getUsersForReminder() {
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  return sheet.getRange(2, 1, lastRow - 1, 7).getDisplayValues()
    .map(function(row) {
      return {
        username: String(row[0] || '').trim(),
        nama: String(row[2] || '').trim(),
        role: String(row[3] || '').trim(),
        email: String(row[4] || '').trim(),
        jabatan: String(row[5] || '').trim(),
        status: String(row[6] || '').trim()
      };
    })
    .filter(function(user) {
      return normalize(user.role) === 'pic' && user.email && normalize(user.status) !== 'nonaktif';
    });
}

function getUsersForMemberReminder() {
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  return sheet.getRange(2, 1, lastRow - 1, 7).getDisplayValues()
    .map(function(row) {
      return {
        username: String(row[0] || '').trim(),
        nama: String(row[2] || '').trim(),
        role: String(row[3] || '').trim(),
        email: String(row[4] || '').trim(),
        jabatan: String(row[5] || '').trim(),
        status: String(row[6] || '').trim()
      };
    })
    .filter(function(user) {
      return user.nama && user.email && normalize(user.status) !== 'nonaktif';
    });
}

function getUsersSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.USER_SHEET);
  if (!sheet) throw new Error('Sheet Users tidak ditemukan. Jalankan setupSheets().');
  return sheet;
}

function getProgramSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.PROGRAM_SHEET);
  if (!sheet) throw new Error('Sheet Program tidak ditemukan. Jalankan setupSheets().');
  return sheet;
}



/* ================================================================
 * PROGRAM ACCESS
 * ================================================================ */
function getUserMode(user) {
  if (!user) return 'PUBLIC';
  const role = normalize(user.role);
  if (role === 'admin') return 'ADMIN';
  if (role === 'pic') return 'PIC';
  return 'ANGGOTA';
}

function getSessionUsername_(sessionToken) {
  const token = String(sessionToken || '').trim();
  if (!token) throw new Error('Login diperlukan.');
  const username = CacheService.getScriptCache().get('ANGGOTA_SESSION_' + token);
  if (!username) throw new Error('Sesi login sudah berakhir. Silakan login kembali.');
  return username;
}

function resolveSessionUser_(clientUser) {
  if (!clientUser) throw new Error('Login diperlukan.');

  const username = String(clientUser.username || '').trim();
  const token = String(clientUser.sessionToken || '').trim();
  if (!username || !token) {
    throw new Error('Sesi login tidak valid. Silakan login kembali.');
  }

  const cachedUsername = CacheService.getScriptCache().get('ANGGOTA_SESSION_' + token);
  if (!cachedUsername || cachedUsername !== username) {
    throw new Error('Sesi login sudah berakhir. Silakan login kembali.');
  }

  const user = findUser(username);
  if (!user) throw new Error('User tidak ditemukan.');
  if (normalize(user.status) === 'nonaktif') throw new Error('Akun ini berstatus Nonaktif.');
  return user;
}

function userCanAccessProgram_(user, jabatan) {
  // Semua anggota yang sudah login dapat melihat seluruh program.
  // Pembatasan Jabatan hanya diterapkan pada aksi pengelolaan/update,
  // bukan pada visibilitas dashboard, timeline, atau laporan.
  return true;
}

function isUniqueActivePicForJabatan_(jabatan, usernameToIgnore) {
  const target = normalize(jabatan);
  if (!target) return false;

  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return true;

  const rows = sheet.getRange(2, 1, lastRow - 1, 7).getDisplayValues();
  let count = 0;
  rows.forEach(function(row) {
    const username = String(row[0] || '').trim();
    const role = normalize(row[3]);
    const userJabatan = normalize(row[5]);
    const status = normalize(row[6]);
    if (username === String(usernameToIgnore || '').trim()) return;
    if (role === 'pic' && userJabatan === target && status !== 'nonaktif') count++;
  });
  return count === 0;
}

function getProgramPublic(bulan, user) {
  user = resolveSessionUser_(user);
  const mode = getUserMode(user);
  const all = getProgramsFromSheet(getProgramSheet_(), mode, user);

  if (!bulan) return all;
  const target = normalize(bulan);
  return all.filter(function(item) {
    return normalize(item.bulan) === target;
  });
}

function getProgramsFromSheet(sheet, modeUser, user) {
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const range = sheet.getRange(2, 1, lastRow - 1, 7);
  const values = range.getDisplayValues();
  const rawValues = range.getValues();
  const result = [];

  values.forEach(function(row, index) {
    const rawTanggal = rawValues[index][CONFIG.COL_TANGGAL - 1];
    const tanggal = String(row[CONFIG.COL_TANGGAL - 1] || '').trim();
    const tanggalDate = parseSpreadsheetDate(rawTanggal) || parseSpreadsheetDate(tanggal);
    const tanggalKey = tanggalDate
      ? Utilities.formatDate(tanggalDate, Session.getScriptTimeZone(), 'yyyy-MM-dd')
      : '';

    const bulan = String(row[CONFIG.COL_BULAN - 1] || '').trim();
    const program = String(row[CONFIG.COL_PROGRAM - 1] || '').trim();
    const jabatan = String(row[CONFIG.COL_JABATAN - 1] || '').trim();
    const status = String(row[CONFIG.COL_STATUS - 1] || 'Belum').trim() || 'Belum';
    const catatan = String(row[CONFIG.COL_CATATAN - 1] || '').trim();
    const tanggalSelesai = String(row[CONFIG.COL_TANGGAL_SELESAI - 1] || '').trim();

    if (!program && !tanggal && !jabatan) return;
    if (!userCanAccessProgram_(user, jabatan)) return;

    result.push({
      tanggal: tanggal,
      tanggalKey: tanggalKey,
      bulan: bulan,
      program: program,
      jabatan: jabatan,
      // Alias pic dipertahankan agar frontend lama tidak rusak.
      pic: jabatan,
      status: status,
      catatan: catatan,
      tanggalSelesai: tanggalSelesai,
      row: index + 2,
      sheetName: CONFIG.PROGRAM_SHEET
    });
  });

  result.sort(function(a, b) {
    const da = parseClientDate(a.tanggalKey || a.tanggal);
    const db = parseClientDate(b.tanggalKey || b.tanggal);
    return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
  });

  return result;
}


/* ================================================================
 * TIMELINE
 * ================================================================ */
function getTimelinePrograms(startDate, endDate, user) {
  user = resolveSessionUser_(user);
  if (!startDate || !endDate) return [];

  const start = parseClientDate(startDate);
  const end = parseClientDate(endDate);
  if (!start || !end) throw new Error('Tanggal timeline tidak valid.');

  start.setHours(0, 0, 0, 0);
  end.setHours(23, 59, 59, 999);

  return getProgramsFromSheet(getProgramSheet_(), getUserMode(user), user).filter(function(item) {
    const date = item.tanggalKey ? parseClientDate(item.tanggalKey) : parseSpreadsheetDate(item.tanggal);
    if (!date) return false;
    date.setHours(0, 0, 0, 0);
    return date >= start && date <= end;
  });
}


/* ================================================================
 * UPDATE PROGRAM
 * Frontend lama tetap boleh mengirim bulan; sekarang bulan hanya
 * dipakai sebagai informasi, sumber data selalu sheet Program.
 * ================================================================ */
function updateProgram(bulan, rowNumber, username, role, catatan, sessionToken) {
  username = String(username || '').trim();
  const sessionUser = resolveSessionUser_({ username: username, sessionToken: sessionToken });
  catatan = String(catatan || '').trim();

  const user = sessionUser;
  const userRole = normalize(user.role);
  if (userRole !== 'pic' && userRole !== 'admin') {
    throw new Error('Role user tidak memiliki izin update program.');
  }

  const sheet = getProgramSheet_();
  const row = Number(rowNumber);
  if (!Number.isInteger(row) || row < 2 || row > sheet.getLastRow()) {
    throw new Error('Nomor baris program tidak valid.');
  }

  const program = String(sheet.getRange(row, CONFIG.COL_PROGRAM).getDisplayValue() || '').trim();
  const jabatan = String(sheet.getRange(row, CONFIG.COL_JABATAN).getDisplayValue() || '').trim();
  if (!program) throw new Error('Nama program kosong.');

  if (userRole === 'pic' && normalize(user.jabatan) !== normalize(jabatan)) {
    throw new Error('Anda hanya dapat mengupdate program sesuai Jabatan Anda.');
  }

  const sekarang = new Date();
  sheet.getRange(row, CONFIG.COL_STATUS).setValue('Selesai');
  sheet.getRange(row, CONFIG.COL_CATATAN).setValue(catatan);
  sheet.getRange(row, CONFIG.COL_TANGGAL_SELESAI).setValue(sekarang).setNumberFormat('dd/MM/yyyy HH:mm');

  return {
    success: true,
    message: 'Program berhasil ditandai selesai.',
    program: program,
    jabatan: jabatan,
    tanggalSelesai: sekarang
  };
}


/* ================================================================
 * PASSWORD
 * ================================================================ */
function changePassword(username, oldPassword, newPassword, sessionToken) {
  username = String(username || '').trim();
  const sessionUser = resolveSessionUser_({ username: username, sessionToken: sessionToken });
  oldPassword = String(oldPassword || '');
  newPassword = String(newPassword || '');

  if (!username) throw new Error('Username tidak ditemukan.');
  if (normalize(sessionUser.username) !== normalize(username)) throw new Error('Sesi login tidak sesuai dengan user.');
  if (!oldPassword) throw new Error('Password lama wajib diisi.');
  if (!newPassword) throw new Error('Password baru wajib diisi.');
  if (newPassword.length < 6) throw new Error('Password baru minimal 6 karakter.');
  if (oldPassword === newPassword) throw new Error('Password baru harus berbeda dari password lama.');

  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) throw new Error('Belum ada data user.');

  const values = sheet.getRange(2, 1, lastRow - 1, 7).getDisplayValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === username) {
      if (String(values[i][1] || '') !== oldPassword) throw new Error('Password lama salah.');
      sheet.getRange(i + 2, CONFIG.USER_PASSWORD_COLUMN).setValue(newPassword);
      return { success: true, message: 'Password berhasil diubah.' };
    }
  }

  throw new Error('User tidak ditemukan.');
}


/* ================================================================
 * REPORT
 * ================================================================ */
function getReportPrograms(sessionToken) {
  const user = resolveSessionUser_({ username: getSessionUsername_(sessionToken), sessionToken: sessionToken });
  const programs = getProgramsFromSheet(getProgramSheet_(), getUserMode(user), user);
  const grouped = {};
  const result = [];

  programs.forEach(function(item) {
    const bulan = item.bulan || '-';
    const key = normalize(bulan);
    if (!grouped[key]) grouped[key] = { bulan: bulan, total: 0, selesai: 0, belum: 0 };
    grouped[key].total++;
    if (normalize(item.status) === 'selesai') grouped[key].selesai++; else grouped[key].belum++;
  });

  Object.keys(grouped).forEach(function(key) {
    const item = grouped[key];
    result.push({
      bulan: item.bulan,
      total: item.total,
      selesai: item.selesai,
      belum: item.belum,
      persentase: item.total ? Math.round(item.selesai / item.total * 100) : 0
    });
  });

  result.sort(function(a, b) { return a.bulan.localeCompare(b.bulan, 'id'); });
  return result;
}

function getReportProgramKerja(sessionToken) {
  const user = resolveSessionUser_({ username: getSessionUsername_(sessionToken), sessionToken: sessionToken });
  const programs = getProgramsFromSheet(getProgramSheet_(), getUserMode(user), user);
  const grouped = {};
  let totalSemuaProgram = 0;

  programs.forEach(function(item) {
    const key = normalize(item.program);
    if (!grouped[key]) grouped[key] = { program: item.program, total: 0, selesai: 0, belum: 0 };
    grouped[key].total++;
    totalSemuaProgram++;
    if (normalize(item.status) === 'selesai') grouped[key].selesai++; else grouped[key].belum++;
  });

  return Object.keys(grouped).map(function(key) {
    const item = grouped[key];
    return {
      program: item.program,
      total: item.total,
      selesai: item.selesai,
      belum: item.belum,
      persentaseFrekuensi: totalSemuaProgram ? Math.round(item.total / totalSemuaProgram * 100) : 0,
      persentaseSelesai: item.total ? Math.round(item.selesai / item.total * 100) : 0
    };
  }).sort(function(a, b) {
    if (b.total !== a.total) return b.total - a.total;
    return a.program.localeCompare(b.program, 'id');
  });
}

function getReportProgramKerjaDetail(programName, sessionToken) {
  getSessionUsername_(sessionToken);
  const target = normalize(programName);
  if (!target) return [];

  return getProgramsFromSheet(getProgramSheet_(), 'ADMIN', null)
    .filter(function(item) { return normalize(item.program) === target; })
    .sort(function(a, b) {
      const da = parseClientDate(a.tanggalKey || a.tanggal);
      const db = parseClientDate(b.tanggalKey || b.tanggal);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });
}

function getReportPIC(sessionToken) {
  const user = resolveSessionUser_({ username: getSessionUsername_(sessionToken), sessionToken: sessionToken });
  const programs = getProgramsFromSheet(getProgramSheet_(), getUserMode(user), user);
  const grouped = {};

  programs.forEach(function(item) {
    const jabatan = item.jabatan || 'Tanpa Jabatan';
    const key = normalize(jabatan);
    if (!grouped[key]) grouped[key] = { jabatan: jabatan, pic: jabatan, total: 0, selesai: 0, belum: 0 };
    grouped[key].total++;
    if (normalize(item.status) === 'selesai') grouped[key].selesai++; else grouped[key].belum++;
  });

  return Object.keys(grouped).map(function(key) {
    const item = grouped[key];
    return {
      jabatan: item.jabatan,
      pic: item.pic, // kompatibilitas frontend lama
      total: item.total,
      selesai: item.selesai,
      belum: item.belum,
      persentase: item.total ? Math.round(item.selesai / item.total * 100) : 0
    };
  }).sort(function(a, b) {
    return a.jabatan.localeCompare(b.jabatan, 'id');
  });
}


/* ================================================================
 * REMINDER OTOMATIS H-1 KE PIC BERDASARKAN JABATAN
 * ================================================================ */
function kirimReminderProgram() {
  const users = getUsersForReminder();
  if (!users.length) {
    Logger.log('Tidak ada user PIC aktif dengan email.');
    return;
  }

  const sheet = getProgramSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const timezone = Session.getScriptTimeZone();
  const sekarang = new Date();
  const besok = new Date(sekarang);
  besok.setDate(besok.getDate() + CONFIG.REMINDER_HARI);
  besok.setHours(0, 0, 0, 0);

  const tanggalBesokKey = Utilities.formatDate(besok, timezone, 'yyyy-MM-dd');
  const tanggalTampil = Utilities.formatDate(besok, timezone, 'dd/MM/yyyy');
  const namaHari = getNamaHariIndonesia(besok);
  const values = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  const props = PropertiesService.getScriptProperties();

  values.forEach(function(row, index) {
    const program = String(row[CONFIG.COL_PROGRAM - 1] || '').trim();
    const jabatan = String(row[CONFIG.COL_JABATAN - 1] || '').trim();
    const status = normalize(row[CONFIG.COL_STATUS - 1]);
    if (!program || !jabatan || status === 'selesai') return;

    const tanggal = parseSpreadsheetDate(row[CONFIG.COL_TANGGAL - 1]);
    if (!tanggal) return;
    tanggal.setHours(0, 0, 0, 0);

    const tanggalKey = Utilities.formatDate(tanggal, timezone, 'yyyy-MM-dd');
    if (tanggalKey !== tanggalBesokKey) return;

    const user = users.find(function(item) {
      return normalize(item.jabatan) === normalize(jabatan);
    });
    if (!user || !user.email) return;

    const reminderKey = 'REMINDER_Program_' + (index + 2) + '_' + tanggalBesokKey;
    if (props.getProperty(reminderKey) === 'SENT') return;

    try {
      kirimEmailReminder(user, program, tanggalTampil, namaHari, jabatan);
      props.setProperty(reminderKey, 'SENT');
    } catch (error) {
      Logger.log('Gagal mengirim reminder: ' + error.message);
    }
  });
}

function kirimEmailReminder(user, program, tanggal, hari, jabatan) {
  MailApp.sendEmail({
    to: user.email,
    subject: '🔔 Reminder Program - ' + program,
    body:
      'Halo ' + user.nama + ',\n\n' +
      'Ini adalah pengingat bahwa ada program yang akan dilaksanakan besok.\n\n' +
      'PROGRAM\n--------------------------------\n' + program + '\n\n' +
      'TANGGAL\n--------------------------------\n' + hari + ', ' + tanggal + '\n\n' +
      'JABATAN\n--------------------------------\n' + jabatan + '\n\n' +
      'STATUS\n--------------------------------\nBelum Selesai\n\n' +
      'Silakan persiapkan program sesuai jadwal.\n\n' +
      'Program Jihad PJ Pemuda Persis GG Laksana\n\n' +
      'Email ini dikirim secara otomatis oleh sistem.'
  });
}


/* ================================================================
 * REMINDER MANUAL KE ANGGOTA
 * Admin dan PIC boleh mengirim.
 * PIC hanya untuk Jabatan yang menjadi tanggung jawabnya.
 * ================================================================ */
function kirimReminderAnggota(bulan, rowNumber, username, sessionToken) {
  const user = resolveSessionUser_({ username: username, sessionToken: sessionToken });
  if (!user) throw new Error('User tidak ditemukan.');

  const role = normalize(user.role);
  if (role !== 'admin' && role !== 'pic') {
    throw new Error('Anda tidak memiliki izin mengirim reminder.');
  }

  const sheet = getProgramSheet_();
  const row = Number(rowNumber);
  if (!Number.isInteger(row) || row < 2 || row > sheet.getLastRow()) {
    throw new Error('Program tidak ditemukan.');
  }

  const program = String(sheet.getRange(row, CONFIG.COL_PROGRAM).getDisplayValue() || '').trim();
  const jabatan = String(sheet.getRange(row, CONFIG.COL_JABATAN).getDisplayValue() || '').trim();
  const status = normalize(sheet.getRange(row, CONFIG.COL_STATUS).getDisplayValue());
  const tanggal = sheet.getRange(row, CONFIG.COL_TANGGAL).getValue();

  if (!program) throw new Error('Nama program kosong.');
  if (status === 'selesai') throw new Error('Program ini sudah selesai.');
  if (role === 'pic' && normalize(user.jabatan) !== normalize(jabatan)) {
    throw new Error('Anda hanya dapat mengingatkan anggota untuk Jabatan Anda.');
  }

  const recipients = getUsersForMemberReminder();
  const tanggalTampil = tanggal ? Utilities.formatDate(parseSpreadsheetDate(tanggal) || new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy') : '-';
  const namaHari = tanggal ? getNamaHariIndonesia(parseSpreadsheetDate(tanggal) || new Date()) : '';

  let jumlah = 0;
  recipients.forEach(function(recipient) {
    try {
      MailApp.sendEmail({
        to: recipient.email,
        subject: '🔔 Reminder Program - ' + program,
        body:
          'Halo ' + recipient.nama + ',\n\n' +
          'Ini adalah reminder program organisasi.\n\n' +
          'PROGRAM\n--------------------------------\n' + program + '\n\n' +
          'TANGGAL\n--------------------------------\n' + namaHari + ', ' + tanggalTampil + '\n\n' +
          'JABATAN\n--------------------------------\n' + jabatan + '\n\n' +
          'Silakan memperhatikan jadwal program tersebut.\n\n' +
          'Program Jihad PJ Pemuda Persis GG Laksana\n\n' +
          'Email ini dikirim secara otomatis oleh sistem.'
      });
      jumlah++;
    } catch (e) {
      Logger.log('Gagal reminder ke ' + recipient.email + ': ' + e.message);
    }
  });

  return { success: true, jumlah: jumlah };
}


/* ================================================================
 * DATA ANGGOTA — TERGABUNG DI SHEET USERS
 * H:M = NPA | Alamat | Pendidikan | WhatsApp | Pekerjaan | Foto
 * ================================================================ */
function getUserRowByUsername_(username) {
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const values = sheet.getRange(2, 1, lastRow - 1, CONFIG.USER_COLUMN_COUNT).getDisplayValues();
  const target = String(username || '').trim();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === target) return i + 2;
  }
  return null;
}

function saveDataAnggota(data, photo, sessionToken) {
  const username = requireAnggotaLogin(sessionToken);
  const user = findUser(username);
  if (!user) throw new Error('User tidak ditemukan.');

  data = data || {};
  const role = normalize(user.role);
  const requestedRow = Number(data.sheetRow || 0);
  const sheet = getUsersSheet_();
  let rowNumber = getUserRowByUsername_(username);

  // Admin + tanpa sheetRow = membuat akun/user baru.
  if (role === 'admin' && requestedRow < 2) {
    const newUsername = String(data.username || '').trim();
    const newPassword = String(data.password || '');
    const newNama = String(data.nama || '').trim();
    if (!newUsername) throw new Error('Username wajib diisi untuk anggota baru.');
    if (!newPassword || newPassword.length < 6) throw new Error('Password awal minimal 6 karakter.');
    if (!newNama) throw new Error('Nama Lengkap wajib diisi.');
    if (findUser(newUsername)) throw new Error('Username sudah digunakan.');

    const newRole = String(data.role || 'Anggota').trim() || 'Anggota';
    const newJabatan = String(data.jabatan || '').trim();
    const newStatus = String(data.status || 'Aktif').trim() || 'Aktif';
    if (normalize(newRole) === 'pic') {
      if (!newJabatan) throw new Error('Jabatan wajib diisi untuk akun PIC.');
      if (normalize(newStatus) !== 'nonaktif' && !isUniqueActivePicForJabatan_(newJabatan, '')) {
        throw new Error('Jabatan ' + newJabatan + ' sudah memiliki PIC aktif. Nonaktifkan atau ubah PIC sebelumnya terlebih dahulu.');
      }
    }

    let fotoUrl = '';
    if (photo && photo.base64) fotoUrl = uploadAnggotaPhoto(photo);
    sheet.appendRow([
      newUsername,
      newPassword,
      newNama,
      newRole,
      String(data.email || '').trim(),
      newJabatan,
      newStatus,
      String(data.npa || '').trim(),
      String(data.alamat || '').trim(),
      String(data.pendidikan || '').trim(),
      String(data.whatsapp || '').trim(),
      String(data.pekerjaan || '').trim(),
      fotoUrl
    ]);
    return { success: true, mode: 'create', row: sheet.getLastRow(), foto: fotoUrl };
  }

  if (role === 'admin' && requestedRow >= 2) rowNumber = requestedRow;
  if (!rowNumber) throw new Error('Data user tidak ditemukan.');
  if (rowNumber > sheet.getLastRow()) throw new Error('Data user tidak ditemukan.');
  if (role !== 'admin' && rowNumber !== getUserRowByUsername_(username)) {
    throw new Error('Anda hanya dapat mengubah profil sendiri.');
  }

  let fotoUrl = String(sheet.getRange(rowNumber, CONFIG.USER_FOTO_COLUMN).getDisplayValue() || '').trim();
  if (photo && photo.base64) {
    fotoUrl = uploadAnggotaPhoto(photo);
    trashOldAnggotaPhoto_(String(sheet.getRange(rowNumber, CONFIG.USER_FOTO_COLUMN).getDisplayValue() || '').trim());
  }

  // NPA tidak boleh diubah dari Profile Saya / oleh user non-Admin.
  // Hanya Admin yang boleh mengubah NPA melalui Data Anggota.
  const existingNpa = String(sheet.getRange(rowNumber, CONFIG.USER_NPA_COLUMN).getDisplayValue() || '').trim();
  const npaValue = role === 'admin' ? String(data.npa || '').trim() : existingNpa;
  sheet.getRange(rowNumber, CONFIG.USER_NPA_COLUMN, 1, 6).setValues([[
    npaValue,
    String(data.alamat || '').trim(),
    String(data.pendidikan || '').trim(),
    String(data.whatsapp || '').trim(),
    String(data.pekerjaan || '').trim(),
    fotoUrl
  ]]);

  return { success: true, mode: 'update', row: rowNumber, foto: fotoUrl };
}
function updateAnggotaPhoto(sheetRow, photo, sessionToken) {
  const username = requireAnggotaLogin(sessionToken);
  const user = findUser(username);
  if (!user) throw new Error('User tidak ditemukan.');
  if (!photo || !photo.base64) throw new Error('Foto belum dipilih.');

  const ownRow = getUserRowByUsername_(username);
  let rowNumber = Number(sheetRow);

  // Jika sheetRow tidak dikirim, berarti user sedang mengganti foto profilnya sendiri.
  if (!Number.isInteger(rowNumber) || rowNumber < 2) {
    rowNumber = ownRow;
  }

  if (!rowNumber || rowNumber > getUsersSheet_().getLastRow()) {
    throw new Error('Data anggota tidak ditemukan. Silakan refresh.');
  }
  if (normalize(user.role) !== 'admin' && rowNumber !== ownRow) {
    throw new Error('Anda hanya dapat mengubah foto profil sendiri.');
  }

  const sheet = getUsersSheet_();
  const oldUrl = String(sheet.getRange(rowNumber, CONFIG.USER_FOTO_COLUMN).getDisplayValue() || '').trim();
  const newUrl = uploadAnggotaPhoto(photo);
  sheet.getRange(rowNumber, CONFIG.USER_FOTO_COLUMN).setValue(newUrl);
  trashOldAnggotaPhoto_(oldUrl);
  return { success: true, foto: newUrl, row: rowNumber };
}

function getOrCreateAnggotaPhotoFolder() {
  const folders = DriveApp.getFoldersByName(ANGGOTA_PHOTO_FOLDER);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(ANGGOTA_PHOTO_FOLDER);
}

function uploadAnggotaPhoto(photo) {
  if (!photo || !photo.base64) throw new Error('Foto belum dipilih.');
  const folder = getOrCreateAnggotaPhotoFolder();
  const bytes = Utilities.base64Decode(String(photo.base64));
  const mime = String(photo.mimeType || 'image/jpeg');
  const blob = Utilities.newBlob(bytes, mime, String(photo.fileName || photo.name || ('anggota_' + Date.now() + '.jpg')));
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(file.getId()) + '&sz=w1200';
}

function trashOldAnggotaPhoto_(oldUrl) {
  try {
    const match = String(oldUrl || '').match(/[?&]id=([^&]+)/);
    if (!match || !match[1]) return;
    const file = DriveApp.getFileById(decodeURIComponent(match[1]));
    const folder = getOrCreateAnggotaPhotoFolder();
    const parents = file.getParents();
    while (parents.hasNext()) {
      if (parents.next().getId() === folder.getId()) { file.setTrashed(true); break; }
    }
  } catch (e) {}
}

function requireAnggotaLogin(sessionToken) {
  return getSessionUsername_(sessionToken);
}

function getDataAnggotaPublic() {
  throw new Error('Login diperlukan untuk melihat Data Anggota.');
}

function getMyProfile(sessionToken) {
  const username = requireAnggotaLogin(sessionToken);
  const user = findUser(username);
  if (!user) throw new Error('User tidak ditemukan.');
  return {
    found: true,
    row: getUserRowByUsername_(username),
    username: user.username,
    nama: user.nama || '',
    npa: user.npa || '',
    alamat: user.alamat || '',
    pendidikan: user.pendidikan || '',
    whatsapp: user.whatsapp || '',
    pekerjaan: user.pekerjaan || '',
    jabatan: user.jabatan || '',
    email: user.email || '',
    foto: user.foto || '',
    role: user.role || '',
    status: user.status || ''
  };
}

function getDataAnggota(sessionToken) {
  requireAnggotaLogin(sessionToken);
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  const headers = ['Nama', 'NPA', 'Alamat', 'Pendidikan', 'WhatsApp', 'Pekerjaan', 'Jabatan', 'Foto'];
  if (lastRow < 2) return { headers: headers, rows: [] };
  const values = sheet.getRange(2, 1, lastRow - 1, CONFIG.USER_COLUMN_COUNT).getDisplayValues();
  const rows = values.map(function(row, index) {
    return [row[2] || '', row[7] || '', row[8] || '', row[9] || '', row[10] || '', row[11] || '', row[5] || '', row[12] || '', index + 2];
  }).filter(function(row) { return String(row[0] || '').trim() !== ''; });
  return { headers: headers, rows: rows };
}

function migrateAnggotaToUsers_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const oldSheet = ss.getSheetByName('Anggota');
  if (!oldSheet || oldSheet.getLastRow() < 2) return { migrated: 0, skipped: 0 };
  const users = getUsersSheet_();
  const old = oldSheet.getRange(2, 1, oldSheet.getLastRow() - 1, 8).getDisplayValues();
  let migrated = 0, skipped = 0;
  old.forEach(function(row) {
    const nama = String(row[0] || '').trim();
    if (!nama) return;
    const usersLast = users.getLastRow();
    const vals = usersLast >= 2 ? users.getRange(2, 1, usersLast - 1, CONFIG.USER_COLUMN_COUNT).getDisplayValues() : [];
    let target = -1;
    for (let i = 0; i < vals.length; i++) {
      if (normalize(vals[i][2]) === normalize(nama)) { target = i + 2; break; }
    }
    if (target < 0) { skipped++; return; }
    const current = users.getRange(target, 1, 1, CONFIG.USER_COLUMN_COUNT).getDisplayValues()[0];
    const profile = [row[1], row[2], row[3], row[4], row[5], row[7]];
    const merged = profile.map(function(v, i) { return String(v || '').trim() || current[7 + i] || ''; });
    users.getRange(target, CONFIG.USER_NPA_COLUMN, 1, 6).setValues([merged]);
    migrated++;
  });
  return { migrated: migrated, skipped: skipped };
}


/* ================================================================
 * MIGRASI SHEET BULAN LAMA -> Program
 *
 * Tidak menghapus sheet lama.
 * Kolom lama diasumsikan:
 * A Tanggal | B Bulan/opsional | C Program | D PIC/Nama lama
 * E Status | F Catatan | G Tanggal Selesai
 *
 * D lama dicocokkan ke Users.Nama, lalu diambil Users.Jabatan.
 * Jika tidak ditemukan, nilai D lama dipakai sebagai Jabatan sementara.
 * Jalankan setelah Users berisi Jabatan.
 * ================================================================ */
function migrateOldMonthSheetsToProgram() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const target = getProgramSheet_();
  const targetLastRow = target.getLastRow();
  const existingKeys = {};

  if (targetLastRow >= 2) {
    const existing = target.getRange(2, 1, targetLastRow - 1, 7).getDisplayValues();
    existing.forEach(function(row) {
      const key = programDedupKey_(row[0], row[1], row[2], row[3], row[5]);
      existingKeys[key] = true;
    });
  }

  const users = getAllUsers_();
  const oldSheets = ss.getSheets().filter(function(sheet) {
    const name = normalize(sheet.getName());
    return name !== normalize(CONFIG.USER_SHEET) &&
      name !== normalize(CONFIG.PROGRAM_SHEET) &&
      name !== normalize('Anggota');
  });

  const rowsToAppend = [];
  let scanned = 0;
  let migrated = 0;
  let skipped = 0;

  oldSheets.forEach(function(sheet) {
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    const lastCol = Math.max(sheet.getLastColumn(), 7);
    const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();

    values.forEach(function(row) {
      const program = String(row[2] || '').trim();
      if (!program) return;
      scanned++;

      const tanggal = row[0];
      const bulan = String(row[1] || sheet.getName()).trim() || sheet.getName();
      const picLama = String(row[3] || '').trim();
      const status = String(row[4] || 'Belum').trim() || 'Belum';
      const catatan = String(row[5] || '').trim();
      const tanggalSelesai = row[6] || '';

      const user = users.find(function(u) { return normalize(u.nama) === normalize(picLama); });
      const jabatan = user && user.jabatan ? user.jabatan : picLama;
      const key = programDedupKey_(tanggal, bulan, program, jabatan, catatan);

      if (existingKeys[key]) {
        skipped++;
        return;
      }

      existingKeys[key] = true;
      rowsToAppend.push([tanggal, bulan, program, jabatan, status, catatan, tanggalSelesai]);
      migrated++;
    });
  });

  if (rowsToAppend.length) {
    target.getRange(target.getLastRow() + 1, 1, rowsToAppend.length, 7).setValues(rowsToAppend);
  }

  return {
    success: true,
    scanned: scanned,
    migrated: migrated,
    skipped: skipped,
    message: 'Migrasi selesai. Sheet bulan lama TIDAK dihapus.'
  };
}

function getAllUsers_() {
  const sheet = getUsersSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, CONFIG.USER_COLUMN_COUNT).getDisplayValues().map(function(row) {
    return {
      username: String(row[0] || '').trim(),
      nama: String(row[2] || '').trim(),
      role: String(row[3] || '').trim(),
      email: String(row[4] || '').trim(),
      jabatan: String(row[5] || '').trim(),
      status: String(row[6] || '').trim(),
      npa: String(row[7] || '').trim(),
      alamat: String(row[8] || '').trim(),
      pendidikan: String(row[9] || '').trim(),
      whatsapp: String(row[10] || '').trim(),
      pekerjaan: String(row[11] || '').trim(),
      foto: String(row[12] || '').trim()
    };
  });
}

function programDedupKey_(tanggal, bulan, program, jabatan, catatan) {
  const d = parseSpreadsheetDate(tanggal);
  const tanggalKey = d
    ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd')
    : normalize(tanggal);
  return [tanggalKey, normalize(bulan), normalize(program), normalize(jabatan), normalize(catatan)].join('|');
}


/* ================================================================
 * DATE / UTILITY
 * ================================================================ */
function getNamaHariIndonesia(date) {
  return ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][date.getDay()];
}

function parseClientDate(value) {
  if (!value) return null;
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return isNaN(value.getTime()) ? null : new Date(value.getTime());
  }

  const text = String(value).trim();
  if (!text) return null;

  let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (match) return safeDate_(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  match = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (match) return safeDate_(Number(match[3]), Number(match[2]) - 1, Number(match[1]));

  const months = {
    januari: 0, jan: 0, februari: 1, feb: 1, maret: 2, mar: 2,
    april: 3, apr: 3, mei: 4, juni: 5, jun: 5, juli: 6, jul: 6,
    agustus: 7, agu: 7, september: 8, sep: 8, oktober: 9, okt: 9,
    november: 10, nov: 10, desember: 11, des: 11
  };

  match = text.toLowerCase().replace(/^(minggu|senin|selasa|rabu|kamis|jumat|sabtu)\s*,?\s+/, '')
    .match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
  if (match && Object.prototype.hasOwnProperty.call(months, match[2])) {
    return safeDate_(Number(match[3]), months[match[2]], Number(match[1]));
  }

  const date = new Date(text);
  return isNaN(date.getTime()) ? null : date;
}

function parseSpreadsheetDate(value) {
  if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
  if (typeof value === 'number') {
    // Google Sheets serial date.
    const date = new Date(Math.round((value - 25569) * 86400 * 1000));
    return isNaN(date.getTime()) ? null : date;
  }
  return parseClientDate(value);
}

function safeDate_(year, month, day) {
  const date = new Date(year, month, day);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date;
}

function normalize(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}
