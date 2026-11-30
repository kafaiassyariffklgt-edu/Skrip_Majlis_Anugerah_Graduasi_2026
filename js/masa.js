/* Masa dan tarikh kongsi - sentiasa 12 jam AM/PM dan hari/bulan/tahun.
   Dimuatkan sebelum skrip lain supaya semua halaman guna format yang sama. */
(function () {
  'use strict';

  var HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
  var BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];

  function pad(n) { return String(n).padStart(2, '0'); }
  function asDate(value) {
    var d = value instanceof Date ? value : new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function time12(value) {
    var d = asDate(value || new Date());
    if (!d) return '';
    var h = d.getHours();
    var suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    return h + ':' + pad(d.getMinutes()) + ' ' + suffix;
  }

  function dateShort(value) {
    var d = asDate(value || new Date());
    if (!d) return '';
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function dateLong(value) {
    var d = asDate(value || new Date());
    if (!d) return '';
    return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  }

  function hari(value) {
    var d = asDate(value || new Date());
    return d ? HARI[d.getDay()] : '';
  }

  /* Tajuk lalai perbualan baharu: 11:30 PM Isnin 30/11/2026 */
  function title(value) {
    var d = asDate(value || new Date());
    if (!d) return '';
    return time12(d) + ' ' + HARI[d.getDay()] + ' ' + dateShort(d);
  }

  function stamp(value) {
    var d = asDate(value || new Date());
    if (!d) return '';
    return time12(d) + ' · ' + HARI[d.getDay()] + ' ' + dateShort(d);
  }

  window.Masa = {
    time12: time12,
    dateShort: dateShort,
    dateLong: dateLong,
    hari: hari,
    title: title,
    stamp: stamp,
    HARI: HARI,
    BULAN: BULAN
  };
})();
