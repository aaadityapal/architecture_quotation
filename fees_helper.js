
// ================= HELPER FUNCTIONS =================
function numberToWords(n) {
    if (n < 0) return false;
    const single_digit = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const double_digit = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const below_hundred = ['Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    if (n === 0) return 'Zero';

    function translate(n) {
        let word = "";
        if (n < 10) {
            word = single_digit[n] + ' ';
        } else if (n < 20) {
            word = double_digit[n - 10] + ' ';
        } else if (n < 100) {
            let rem = translate(n % 10);
            word = below_hundred[(n - n % 10) / 10 - 2] + ' ' + rem;
        } else if (n < 1000) {
            word = single_digit[Math.trunc(n / 100)] + ' Hundred ' + translate(n % 100);
        } else if (n < 1000000) {
            word = translate(parseInt(n / 1000)).trim() + ' Thousand ' + translate(n % 1000);
        } else {
            word = translate(parseInt(n / 1000000)).trim() + ' Million ' + translate(n % 1000000);
        }
        return word;
    }
    return translate(n).trim();
}

function updateFeesPreview() {
    // 1. Get Price
    const totalText = document.getElementById('summary-total').textContent || '0';
    const priceNum = parseInt(totalText.replace(/[^0-9]/g, '')) || 0;
    const priceFormatted = priceNum.toLocaleString('en-IN');
    const priceWords = numberToWords(priceNum);

    // 2. Get Plan Name
    const planSelect = document.getElementById('plan-select');
    let planName = "less than or equal to 2500 Sq.Ft.";

    if (planSelect && planSelect.selectedIndex >= 0) {
        const selectedText = planSelect.options[planSelect.selectedIndex].text;
        const lowerText = selectedText.toLowerCase();

        if (lowerText.includes("upto")) {
            const match = lowerText.match(/upto\s+(\d+)/);
            if (match) {
                planName = `less than or equal to ${match[1]} Sq.Ft.`;
            }
        } else if (lowerText.includes("between")) {
            const match = selectedText.match(/Between\s+(.+)/i);
            if (match) planName = match[1];
        }
    }

    // 3. Construct HTML
    const feesContent = document.getElementById('fees-content');
    if (feesContent) {
        feesContent.innerHTML = `
                    <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                        <div style="min-width: 25px;">1.</div>
                        <div style="font-weight: 700;">Consultancy fees shall be charged over the above-mentioned design area ${planName} @ Rs. ${priceFormatted}/- (Rupees ${priceWords} Only).</div>
                    </div>
                    <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                        <div style="min-width: 25px;">2.</div>
                        <div>GST shall be applicable as per Govt. Norms excluded in Consultancy Fees.</div>
                    </div>
                    <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                        <div style="min-width: 25px;">3.</div>
                        <div>Kindly Refer to the Accounts Detail:-</div>
                    </div>
                    <div style="margin-left: 25px; margin-top: 4px;">
                        <table style="border: none; width: auto;">
                            <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Account Holder Name:</td><td>Prabhat Arya</td></tr>
                            <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Account Number:</td><td>03101614505</td></tr>
                            <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">IFSC Code:</td><td>ICIC0000031</td></tr>
                            <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Bank Name:</td><td>ICICI Bank, Sector 18Noida, Branch.</td></tr>
                            <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">GPay Number:</td><td>9958600397</td></tr>
                        </table>
                    </div>
                `;
    }
}
