
function copyPermanentAddress() {
    const checkbox = document.getElementById('copy-addr-checkbox');
    const permAddr = document.getElementById('input-perm-addr');
    const siteAddr = document.getElementById('input-site-addr');

    if (checkbox.checked) {
        siteAddr.value = permAddr.value;
        siteAddr.readOnly = true; // Optional: prevent editing while checked
    } else {
        siteAddr.value = '';
        siteAddr.readOnly = false;
    }
    updatePreview();
}

// Add event listener to Permanent Address input to update Site Address if checkbox is checked
if (document.getElementById('input-perm-addr')) {
    document.getElementById('input-perm-addr').addEventListener('input', function () {
        const checkbox = document.getElementById('copy-addr-checkbox');
        if (checkbox && checkbox.checked) {
            const siteAddr = document.getElementById('input-site-addr');
            siteAddr.value = this.value;
            updatePreview();
        }
    });
}
