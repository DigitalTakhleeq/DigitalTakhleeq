/* The one place for the backend address: the Google Apps Script web app URL (it ends in /exec).
   Booking requests and visitor stats use it. */
window.DT_API = '';

(function () {
  var form = document.getElementById('booking');
  if (!form || !window.DT_API) return;
  form.dataset.endpoint = window.DT_API;
})();
