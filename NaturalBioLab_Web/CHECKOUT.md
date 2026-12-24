# Natural BioLab checkout

All three purchase links open /checkout in a new tab. PayPal's official JavaScript SDK shows available methods and securely hosts the payment fields. Guest debit or credit card access depends on PayPal eligibility. If the SDK cannot load, the fallback opens PayPal checkout. The server charges US$7 for one digital item with no shipping. The US$32 sale discount is already included.

## Edit the checkout

Change the defaults in lib/checkout-page.mjs or set these optional Vercel environment variables and redeploy. Email is optional. When provided, it and the selected country go to PayPal for the order. The site does not send email or store a customer database.

| Setting | What it changes |
| --- | --- |
| CHECKOUT_HEADING | Heading above the country selector |
| CHECKOUT_NOTE | Text under the total |
| CHECKOUT_BUTTON | Hosted checkout fallback button text |
| CHECKOUT_ACCENT | Six-digit hex color for links and input focus |
| PAYPAL_BRAND_NAME | Brand requested on the PayPal screen, subject to PayPal account settings |
| PAYPAL_ITEM_NAME | Item name sent to PayPal |

## Production

Keep PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET together in Vercel Production, from one Live REST app. Keep PDF_DOWNLOAD_URL private in Vercel and use a valid HTTPS link. The URL is disclosed to customers after payment and can be shared by recipients. Use a protected delivery service for expiring access. Never put credentials or the download URL in the repository.

Use the production domain for the PayPal return and cancel URLs in lib/paypal.mjs. If the site moves domains, update those URLs. For previews use sandbox credentials and PAYPAL_MODE set to sandbox. Preview deployments refuse live payment requests.

Run npm test for simulated order, redirect and capture checks. No payment is made by the tests. If /checkout?error=auth appears, check the Live credential pair and redeploy. Payment failures log only the processing stage, error code, status and PayPal debug identifier. Avoid asking a buyer to pay twice. Verify the order in PayPal before resolving a download problem.

## Permanent test deployment

The separate Vercel project natural-biolab-testing tracks the same main branch and NaturalBioLab_Web directory. Keep PAYPAL_MODE set to sandbox in this project. It never needs live credentials or PDF_DOWNLOAD_URL. Do not set PAYPAL_MODE to sandbox in the production store.

On the test checkout use the three simulation links to preview success, decline and cancellation with no payment details. Success downloads a dummy PDF. For PayPal UI testing, use only sandbox buyer accounts or test cards. The shared sandbox SDK client (sb) uses browser-side test orders and cannot verify a live purchase or deliver the paid book. For end-to-end tests with your own sandbox merchant and the server order endpoints, set PAYPAL_SANDBOX_CLIENT_ID and PAYPAL_SANDBOX_CLIENT_SECRET together in the testing project and redeploy it once. No live credentials are read in sandbox mode.
