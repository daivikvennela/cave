// js/garageNav.js
document.addEventListener('DOMContentLoaded', function() {
  const navBtn = document.getElementById('garageNavBtn');
  if (navBtn) {
    navBtn.addEventListener('click', function() {
      window.location.href = '/garage.html';
    });
  }
}); 