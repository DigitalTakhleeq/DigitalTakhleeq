/* The one place for the backend address: the Google Apps Script web app URL (it ends in /exec).
   Booking requests and visitor stats use it. */
window.DT_API = 'https://script.google.com/macros/s/AKfycbxf_zjj0hUGzRPgvQzOe1-cZl8Ov_xsoZ64bkiJI4x3_VIioYmk4QZ0oj6_Ntsr29d1/exec';

(function () {
  var form = document.getElementById('booking');
  if (!form || !window.DT_API) return;
  form.dataset.endpoint = window.DT_API;
})();
