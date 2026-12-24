# Natural BioLab checkout

The three $7 buttons submit a form directly to the server. PayPal handles payment details. The order is for one digital item at US$7 with no shipping. PayPal decides whether to show guest debit or credit card payment.

## Edit the order summary

Open /checkout to preview the black and gold summary. It also appears on cancellation or when PayPal is unavailable. Change the fields at the top of lib/checkout-page.mjs, or use these optional Vercel environment variables and redeploy.

| Setting | What it changes |
| --- | --- |
| CHECKOUT_FLOW | Set to review to show the summary before PayPal. Leave unset for direct checkout. |
| CHECKOUT_HEADING | Order summary heading |
| CHECKOUT_NOTE | Line below the heading |
| CHECKOUT_BUTTON | Text on the summary button |
| CHECKOUT_ACCENT | Six-digit hex color with leading #. Choose a light color for dark text. |
| PAYPAL_BRAND_NAME | Brand requested on the PayPal screen, subject to PayPal account settings |
| PAYPAL_ITEM_NAME | Item name sent to PayPal |

## Production

Keep PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET together in Vercel Production, from one Live REST app. Keep PDF_DOWNLOAD_URL private in Vercel and use a valid HTTPS link. The URL is disclosed to customers after payment and can be shared by recipients. Use a protected delivery service for expiring access. Never put credentials or the download URL in the repository.

Use the production domain for the PayPal return and cancel URLs in lib/paypal.mjs. If the site moves domains, update those URLs. For previews use sandbox credentials and PAYPAL_MODE set to sandbox. Preview deployments refuse live payment requests.

Run npm test for simulated order, redirect and capture checks. No payment is made by the tests. If /checkout?error=auth appears, check the Live credential pair and redeploy. Payment failures log only the processing stage, error code, status and PayPal debug identifier. Avoid asking a buyer to pay twice. Verify the order in PayPal before resolving a download problem.
