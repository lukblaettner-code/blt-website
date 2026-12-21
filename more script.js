// =====================================================
// DROPDOWN-MENÜ "More"
// =====================================================
function toggleDropdown() {
    const menu = document.getElementById('moreDropdown');
    menu.classList.toggle('offen');
    arrow.classList.toggle('gedreht');
}

// schließt das Dropdown, wenn irgendwo anders geklickt wird
document.addEventListener('click', function (e) {
    const wrapper = document.querySelector('.dropdown-wrapper');
    const menu = document.getElementById('moreDropdown');
    if (wrapper && !wrapper.contains(e.target)) {
        menu.classList.remove('offen');
    }
});

