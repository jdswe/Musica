// Se ejecuta antes de pintar para evitar un destello del tema equivocado.
// La apariencia es una preferencia de este dispositivo (localStorage), no parte del progreso.
(function () {
  var t = 'system';
  try { t = localStorage.getItem('music:appearance') || 'system'; } catch (e) { /* almacenamiento bloqueado */ }
  document.documentElement.dataset.theme = t;
})();
