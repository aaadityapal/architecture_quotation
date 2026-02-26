<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Architect Design Package - Architectural Plans</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', sans-serif;
            background-color: #ffffff;
            color: #1a1a1a;
            line-height: 1.6;
        }

        .container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 20px;
        }

        .product-header {
            margin-bottom: 30px;
            padding-bottom: 20px;
            border-bottom: 1px solid #e5e5e5;
        }

        .product-header h1 {
            font-size: 13px;
            font-weight: 400;
            color: #666;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            cursor: pointer;
        }

        .product-header h1:hover {
            color: #1a1a1a;
        }

        .main-content {
            display: grid;
            grid-template-columns: 320px 1fr 420px;
            gap: 40px;
        }

        .left-section {
            padding: 0;
        }

        .middle-section {
            padding: 0;
            max-height: 100vh;
            overflow-y: auto;
            padding-right: 15px;
        }

        .middle-section::-webkit-scrollbar {
            width: 0;
            background: transparent;
        }

        .middle-section {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }

        .right-section {
            padding: 0;
            max-height: 100vh;
            overflow-y: auto;
            padding-right: 15px;
        }

        .right-section::-webkit-scrollbar {
            width: 0;
            background: transparent;
        }

        .right-section {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }

        .product-image-container {
            width: 100%;
            background: #1a1a1a;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 350px;
        }

        .product-image-container img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .left-badge {
            background: #1a1a1a;
            color: white;
            padding: 20px;
            text-align: center;
            margin-bottom: 20px;
        }

        .left-badge .badge-title {
            font-size: 28px;
            font-weight: 700;
            letter-spacing: -1px;
            margin-bottom: 8px;
            line-height: 1.2;
        }

        .left-badge .badge-subtitle {
            font-size: 10px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            opacity: 0.85;
            line-height: 1.4;
        }

        .left-badge .badge-price {
            background: #e74c3c;
            color: white;
            padding: 10px;
            margin-top: 12px;
            font-size: 20px;
            font-weight: 700;
        }

        .left-details {
            font-size: 11px;
            line-height: 1.6;
            color: #666;
            padding: 0;
        }

        .left-details h4 {
            font-size: 10px;
            font-weight: 600;
            text-transform: uppercase;
            margin-bottom: 10px;
            color: #1a1a1a;
            letter-spacing: 0.5px;
        }

        .left-details ul {
            margin-left: 15px;
            margin-bottom: 12px;
        }

        .left-details li {
            margin-bottom: 4px;
        }

        .left-details p {
            margin-bottom: 8px;
            line-height: 1.5;
        }

        .middle-section h1 {
            font-size: 42px;
            font-weight: 700;
            margin-bottom: 20px;
            color: #e74c3c;
            line-height: 1.2;
        }

        .product-description {
            background: transparent;
            padding: 0;
            margin-bottom: 30px;
            border: none;
        }

        .product-description h3 {
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 10px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #1a1a1a;
        }

        .product-description p {
            font-size: 15px;
            color: #666;
            line-height: 1.7;
        }

        .collapsible {
            cursor: pointer;
            padding: 15px 0;
            background: transparent;
            border: none;
            width: 100%;
            text-align: left;
            font-weight: 400;
            font-size: 14px;
            border-bottom: 1px solid #e5e5e5;
            display: flex;
            justify-content: space-between;
            align-items: center;
            transition: opacity 0.2s ease;
            color: #1a1a1a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .collapsible:hover {
            opacity: 0.7;
        }

        .collapsible span:last-child {
            font-size: 10px;
            margin-left: 8px;
        }

        .collapsible-content {
            display: none;
            padding: 12px 0;
            background: transparent;
            border-left: none;
            margin-bottom: 0;
            line-height: 1.7;
            color: #666;
            font-size: 13px;
        }

        .collapsible-content.show {
            display: block;
        }

        .collapsible-content ul {
            margin-left: 20px;
            margin-top: 10px;
        }

        .collapsible-content li {
            margin-bottom: 6px;
        }

        .price {
            font-size: 32px;
            font-weight: 600;
            margin-bottom: 30px;
            color: #1a1a1a;
        }

        .section-title {
            font-size: 14px;
            font-weight: 600;
            margin: 25px 0 15px 0;
            color: #1a1a1a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .option-group {
            margin-bottom: 25px;
        }

        .option-label {
            display: flex;
            align-items: flex-start;
            padding: 10px 0;
            cursor: pointer;
            transition: opacity 0.2s ease;
            border-bottom: 1px solid #f0f0f0;
        }

        .option-label:hover {
            opacity: 0.7;
        }

        .option-label input[type="radio"],
        .option-label input[type="checkbox"] {
            margin-right: 10px;
            margin-top: 2px;
            cursor: pointer;
            width: 16px;
            height: 16px;
            flex-shrink: 0;
        }

        .option-text {
            flex-grow: 1;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
        }

        .option-name {
            font-weight: 400;
            color: #1a1a1a;
            font-size: 15px;
        }

        .option-price {
            color: #999;
            font-weight: 400;
            font-size: 12px;
            white-space: nowrap;
        }

        .checkbox-group {
            display: flex;
            flex-direction: column;
            gap: 0;
        }

        .checkbox-item {
            display: flex;
            align-items: flex-start;
            padding: 10px 0;
            border-bottom: 1px solid #f0f0f0;
        }

        .checkbox-item input[type="checkbox"] {
            margin-right: 10px;
            margin-top: 2px;
            width: 16px;
            height: 16px;
            cursor: pointer;
            flex-shrink: 0;
        }

        .checkbox-item label {
            cursor: pointer;
            flex-grow: 1;
            font-size: 15px;
            font-weight: 400;
            color: #1a1a1a;
        }

        .add-to-cart-btn {
            width: 100%;
            padding: 13px;
            background: #1a1a1a;
            color: white;
            border: none;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: opacity 0.2s ease;
            letter-spacing: 0.5px;
            text-transform: uppercase;
            margin-top: 20px;
        }

        .add-to-cart-btn:hover {
            opacity: 0.8;
        }

        .in-stock {
            background: transparent;
            color: #1a1a1a;
            padding: 10px 0;
            border-bottom: 1px solid #f0f0f0;
            text-align: left;
            font-weight: 400;
            margin: 20px 0;
            font-size: 13px;
        }

        .total-price {
            background: transparent;
            padding: 15px 0;
            margin-top: 20px;
            font-size: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-top: 1px solid #e5e5e5;
            border-bottom: 1px solid #e5e5e5;
        }

        .total-price-label {
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #1a1a1a;
        }

        .total-price-value {
            color: #1a1a1a;
            font-weight: 600;
            font-size: 18px;
        }

        @media (max-width: 1024px) {
            .main-content {
                grid-template-columns: 1fr;
                gap: 40px;
            }

            .middle-section {
                max-height: none;
                overflow-y: visible;
                padding-right: 0;
            }

            .right-section {
                max-height: none;
                overflow-y: visible;
                padding-right: 0;
            }

            .middle-section h1 {
                font-size: 26px;
            }
        }

        @media (max-width: 768px) {
            .container {
                padding: 15px;
            }

            .main-content {
                grid-template-columns: 1fr;
                gap: 30px;
            }

            .product-header h1 {
                font-size: 12px;
            }

            .middle-section h1 {
                font-size: 22px;
            }

            .price {
                font-size: 24px;
            }

            .product-header {
                margin-bottom: 20px;
                padding-bottom: 15px;
            }
        }
    </style>
</head>

<body>
    <div class="container">
        <div class="product-header">
            <h1>← Back to catalog</h1>
        </div>

        <div class="main-content">
            <!-- Left Section -->
            <div class="left-section">
                <!-- Product Image -->
                <div class="product-image-container">
                    <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=400&h=500&fit=crop"
                        alt="Architect Design Package">
                </div>
            </div>

            <!-- Middle Section -->
            <div class="middle-section">
                <h1>Architect Design Package: upto 500 Sq.Ft. Projects.</h1>

                <div class="product-description">
                    <h3>Product Details</h3>
                    <p>Get House plan as per your site Measurements for Area upto 500 Sq.Ft. Projects. Our expert
                        architects will create detailed floor plans tailored to your specific requirements and site
                        conditions.</p>
                </div>

                <!-- Info Sections -->
                <button class="collapsible active" onclick="toggleCollapsible(this)">
                    <span>Read More</span>
                    <span>▼</span>
                </button>
                <div class="collapsible-content show">
                    <strong>What's Included:</strong>
                    <ul style="margin-left: 20px; margin-top: 10px;">
                        <li>Customized floor plans</li>
                        <li>Detailed architectural drawings</li>
                        <li>2D and 3D visualization</li>
                        <li>Material specifications</li>
                        <li>Foundation plans</li>
                        <li>Structural details</li>
                    </ul>
                </div>

                <button class="collapsible" onclick="toggleCollapsible(this)">
                    <span>Payment Stages</span>
                    <span>▼</span>
                </button>
                <div class="collapsible-content">
                    <strong>Payment Structure:</strong>
                    <ul style="margin-left: 20px; margin-top: 10px;">
                        <li>50% advance at the time of order</li>
                        <li>50% balance after design completion</li>
                        <li>Flexible payment options available</li>
                        <li>Multiple payment methods accepted</li>
                    </ul>
                </div>

                <button class="collapsible" onclick="toggleCollapsible(this)">
                    <span>Refund Policy</span>
                    <span>▼</span>
                </button>
                <div class="collapsible-content">
                    <strong>Our Refund Policy:</strong>
                    <p style="margin-top: 10px;">Full refund within 7 days if you're not satisfied with the initial
                        design concept. After design approval, refunds are subject to cancellation charges as per
                        agreement.</p>
                </div>

                <button class="collapsible" onclick="toggleCollapsible(this)">
                    <span>Shipping policy</span>
                    <span>▼</span>
                </button>
                <div class="collapsible-content">
                    <strong>Delivery Method:</strong>
                    <ul style="margin-left: 20px; margin-top: 10px;">
                        <li>Digital delivery via email (within 2-3 business days)</li>
                        <li>High-resolution PDF files</li>
                        <li>Editable CAD files available</li>
                        <li>Printed hardcopy available at additional cost</li>
                        <li>Cloud storage link for easy access</li>
                    </ul>
                </div>
            </div>

            <!-- Right Section -->
            <div class="right-section">
                <div class="price" id="dynamicPrice">₹7,499.00</div>

                <!-- Extra Floor Options -->
                <div class="option-group">
                    <h3 class="section-title">Extra Floor to be Added:</h3>
                    <label class="option-label">
                        <input type="radio" name="floor" value="none" checked>
                        <span class="option-text">
                            <span class="option-name">None</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="floor" value="1">
                        <span class="option-text">
                            <span class="option-name">1</span>
                            <span class="option-price">(+₹6,000.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="floor" value="2">
                        <span class="option-text">
                            <span class="option-name">2</span>
                            <span class="option-price">(+₹12,000.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="floor" value="3">
                        <span class="option-text">
                            <span class="option-name">3</span>
                            <span class="option-price">(+₹18,000.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="floor" value="4">
                        <span class="option-text">
                            <span class="option-name">4</span>
                            <span class="option-price">(+₹24,000.00)</span>
                        </span>
                    </label>
                </div>

                <!-- Elevation Design Options -->
                <div class="option-group">
                    <h3 class="section-title">Add Elevation Design:</h3>
                    <div class="checkbox-group">
                        <div class="checkbox-item">
                            <input type="checkbox" id="front" name="elevation" value="front">
                            <label for="front">Front (+₹5,500.00)</label>
                        </div>
                        <div class="checkbox-item">
                            <input type="checkbox" id="rear" name="elevation" value="rear">
                            <label for="rear">Rear (+₹5,500.00)</label>
                        </div>
                        <div class="checkbox-item">
                            <input type="checkbox" id="side1" name="elevation" value="side1">
                            <label for="side1">Side 1 (+₹5,500.00)</label>
                        </div>
                        <div class="checkbox-item">
                            <input type="checkbox" id="side2" name="elevation" value="side2">
                            <label for="side2">Side 2 (+₹5,500.00)</label>
                        </div>
                    </div>
                </div>

                <!-- Vastu Incorporation Options -->
                <div class="option-group">
                    <h3 class="section-title">Vastu Incorporation:</h3>
                    <label class="option-label">
                        <input type="radio" name="vastu" value="none" checked>
                        <span class="option-text">
                            <span class="option-name">Not Required</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="vastu" value="basic">
                        <span class="option-text">
                            <span class="option-name">Vastu</span>
                            <span class="option-price">(+₹1,250.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="vastu" value="scientific">
                        <span class="option-text">
                            <span class="option-name">Scientific Vastu</span>
                            <span class="option-price">(+₹12,000.00)</span>
                        </span>
                    </label>
                </div>

                <!-- Extra Site Visits -->
                <div class="option-group">
                    <h3 class="section-title">Extra Site Visits:</h3>
                    <label class="option-label">
                        <input type="radio" name="visits" value="none" checked>
                        <span class="option-text">
                            <span class="option-name">None</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="visits" value="5">
                        <span class="option-text">
                            <span class="option-name">5 Site Visits</span>
                            <span class="option-price">(+₹8,250.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="visits" value="10">
                        <span class="option-text">
                            <span class="option-name">10 Site Visits</span>
                            <span class="option-price">(+₹16,000.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="visits" value="15">
                        <span class="option-text">
                            <span class="option-name">15 Site Visits</span>
                            <span class="option-price">(+₹23,250.00)</span>
                        </span>
                    </label>
                    <label class="option-label">
                        <input type="radio" name="visits" value="20">
                        <span class="option-text">
                            <span class="option-name">20 Site Visits</span>
                            <span class="option-price">(+₹30,000.00)</span>
                        </span>
                    </label>
                </div>

                <div class="in-stock">✓ In Stock</div>

                <button class="add-to-cart-btn" onclick="addToCart()">Add to Bag</button>
            </div>
        </div>
    </div>

    <script>
        // Price configuration
        const priceConfig = {
            base: 7499,
            floor: {
                'none': 0,
                '1': 6000,
                '2': 12000,
                '3': 18000,
                '4': 24000
            },
            elevation: {
                'front': 5500,
                'rear': 5500,
                'side1': 5500,
                'side2': 5500
            },
            vastu: {
                'none': 0,
                'basic': 1250,
                'scientific': 12000
            },
            visits: {
                'none': 0,
                '5': 8250,
                '10': 16000,
                '15': 23250,
                '20': 30000
            }
        };

        // Function to calculate total price
        function calculatePrice() {
            let total = priceConfig.base;

            // Add floor price
            const floorValue = document.querySelector('input[name="floor"]:checked').value;
            total += priceConfig.floor[floorValue] || 0;

            // Add elevation prices
            const elevations = document.querySelectorAll('input[name="elevation"]:checked');
            elevations.forEach(elev => {
                total += priceConfig.elevation[elev.value] || 0;
            });

            // Add vastu price
            const vastuValue = document.querySelector('input[name="vastu"]:checked').value;
            total += priceConfig.vastu[vastuValue] || 0;

            // Add visits price
            const visitsValue = document.querySelector('input[name="visits"]:checked').value;
            total += priceConfig.visits[visitsValue] || 0;

            return total;
        }

        // Function to update total price display
        function updatePrice() {
            const total = calculatePrice();
            document.getElementById('dynamicPrice').textContent = '₹' + total.toLocaleString('en-IN');
        }

        // Add event listeners to all price-affecting inputs
        document.querySelectorAll('input[name="floor"], input[name="elevation"], input[name="vastu"], input[name="visits"]').forEach(input => {
            input.addEventListener('change', updatePrice);
        });

        // Function to toggle collapsible sections
        function toggleCollapsible(button) {
            button.classList.toggle('active');
            const content = button.nextElementSibling;
            content.classList.toggle('show');
        }

        // Function to add to cart
        function addToCart() {
            const options = {
                floor: document.querySelector('input[name="floor"]:checked').value,
                elevations: Array.from(document.querySelectorAll('input[name="elevation"]:checked')).map(e => e.value),
                vastu: document.querySelector('input[name="vastu"]:checked').value,
                visits: document.querySelector('input[name="visits"]:checked').value,
                totalPrice: calculatePrice()
            };

            console.log('Added to cart:', options);
            alert(`Product added to cart!\n\nTotal: ₹${options.totalPrice.toLocaleString('en-IN')}`);
        }
    </script>
</body>

</html>