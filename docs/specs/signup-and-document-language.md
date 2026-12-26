# Signup and document language

## Goal and scope
Match English, Korean and Japanese signup validation and the HTML language to the current locale. Preserve the existing default redirect, language switcher, form rules and authentication behavior. Exclude account creation, database changes and OAuth changes.

## Completion criteria and tests
- Run npm run lint and npm run build. Request the root and check the default redirect.
- Open /en, /ko and /ja. Inspect the original HTML language and switch among all three languages in the browser. The document language must follow the locale.
- At mobile widths, visit login, signup and sample screens for each locale. Verify the current document language and check that login and signup reject empty fields.
- Check signup messages for missing email, malformed email, short passwords, missing letters, missing digits, missing confirmation and mismatched confirmation. Use the site language even when the browser language differs.
- Run the NARU Labs post-deploy browser suite with writes blocked. Use only invalid values and never submit the shared demo account.
