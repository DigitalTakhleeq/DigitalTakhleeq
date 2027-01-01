/* The one place for the backend address: the Google Apps Script web app URL (it ends in /exec).
   Booking, free call times, visitor stats and the dashboard all use it. */
window.DT_API = 'https://script.google.com/macros/s/AKfycbyLlY55JPhfyoBXqvD_5YoQ83PYBLKTOriWZ37yQJbUZpbTnNmPB8wnHEL7v2v3SDV0Hw/exec';

(function () {
  var form = document.getElementById('booking');
  if (!form || !window.DT_API) return;
  form.dataset.endpoint = window.DT_API;
  form.dataset.availability = window.DT_API;
})();
