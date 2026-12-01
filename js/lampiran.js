/* Pembaca lampiran kongsi: gambar, PDF, DOCX, JSON dan teks.
   Fail dihantar sebagai base64 ke pelayan; pelayan mengekstrak teks atau
   menghantar gambar kepada model. Tiada fail disimpan oleh pelayar. */
(function () {
  'use strict';

  var MAX = 9 * 1024 * 1024;
  var IMAGE = /^image\/(png|jpeg|webp|gif)$/i;
  var MIME = {
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.webp': 'image/webp', '.gif': 'image/gif',
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.json': 'application/json', '.txt': 'text/plain', '.md': 'text/markdown',
    '.csv': 'text/csv', '.log': 'text/plain'
  };
  var OK = Object.keys(MIME);

  function suffix(name) {
    var m = /(\.[a-z0-9]+)$/i.exec(String(name || ''));
    return m ? m[1].toLowerCase() : '';
  }
  function icon(name, mime) {
    mime = String(mime || '');
    if (IMAGE.test(mime)) return '▣';
    if (mime === 'application/pdf') return 'PDF';
    if (/wordprocessingml|msword/.test(mime)) return 'DOC';
    if (mime === 'application/json') return 'JSON';
    if (/csv/.test(mime)) return 'CSV';
    return 'TXT';
  }
  function size(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  }
  function supported(file) {
    var ext = suffix(file && file.name);
    return !!MIME[ext];
  }
  function read(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('Tiada fail dipilih.'));
      var ext = suffix(file.name);
      var mime = MIME[ext] || file.type || '';
      if (!MIME[ext]) return reject(new Error('Jenis fail tidak disokong: ' + (file.name || 'fail') + '. Guna gambar, PDF, DOCX, JSON, TXT, MD atau CSV.'));
      if (file.size > MAX) return reject(new Error('Fail terlalu besar (maksimum 9 MB): ' + file.name));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Fail tidak dapat dibaca: ' + file.name)); };
      reader.onload = function () {
        var raw = String(reader.result || '');
        var data = raw.indexOf(',') >= 0 ? raw.slice(raw.indexOf(',') + 1) : raw;
        resolve({ nama: String(file.name || 'lampiran').slice(0, 160), mime: mime, saiz: file.size, data: data });
      };
      reader.readAsDataURL(file);
    });
  }

  window.Lampiran = {
    max: MAX,
    extensions: OK,
    accept: OK.join(','),
    icon: icon,
    size: size,
    supported: supported,
    read: read
  };
})();
