# Local setup for WSL Ubuntu

Work inside the Linux filesystem to avoid file locks when Next.js rebuilds in a synced Windows folder. Use the existing feature branch. Configure only development accounts and databases.

## 1. Prepare the tools

Use Node.js 24 with npm, a running Docker or Finch engine and the AWS CLI with the Amplify Gen 3 commands. Follow [Amplify local development](https://docs.aws.amazon.com/amplify/latest/userguide/backend-local.html) and [local runtimes](https://docs.aws.amazon.com/amplify/latest/userguide/backend-local-runtimes.html). Check that `aws amplifygen3 help` works. The older Amplify CLI commands are incompatible.

```sh
node --version
npm ci
cp .env.example dashboard/.env.local
sudo apt update
sudo apt install postgresql postgresql-client
sudo service postgresql start
```

## 2. Create the study database

This application uses a separate PostgreSQL database for study and billing records. The Amplify backend owns authentication. Keep the study database outside the public Amplify data API.

On a fresh local PostgreSQL cluster, create a dedicated database and an unprivileged runtime login. Set the password at the interactive prompt.

```sh
sudo -u postgres createdb keypalace_dev
sudo -u postgres createuser --no-superuser --no-createdb --no-createrole --pwprompt keypalace_runtime
sudo -u postgres psql -d keypalace_dev
```

In psql set a development owner password with `\password postgres` if password authentication is needed. Exit with `\q`. Use the owner connection only for migration. Enter a URL such as `postgresql://postgres:<encoded-password>@localhost:5432/keypalace_dev` when prompted.

```sh
read -rsp 'Development migration URL ' MIGRATION_DATABASE_URL
MIGRATION_DATABASE_URL="$MIGRATION_DATABASE_URL" npm run db:migrate
unset MIGRATION_DATABASE_URL
sudo -u postgres psql -d keypalace_dev -c 'GRANT keypalace_app TO keypalace_runtime'
```

Set `DATABASE_URL` in `dashboard/.env.local` to the runtime connection. Percent-encode the username and password. Never use the owner login in the app. The initial migration requires permission to create roles, a schema and the migration ledger. Prefer separate clusters for environments because PostgreSQL roles are cluster-wide. The versioned files in `database/migrations` use the application runner, independently of the root-level migrations convention for Amplify.

The runner serializes migrations under an advisory lock. Successful filenames go in `public.keypalace_migrations` in the same transaction. Append a new numbered SQL file for each subsequent change. Do not edit an applied migration. For remote databases use a trusted root certificate and `sslmode=verify-full`. Test rollback and restore on a separate copy.

## 3. Start authentication

Run `aws amplifygen3 local run` from the project root with the checked-in `amplify.jsonc`. Use the local backend endpoint and publishable key in `dashboard/.env.local`. Keep the local site and the local backend on the same hostname. Add the exact development origin to the local auth configuration if required by your local runtime. Keep localhost out of deployed trusted origins.

| Name | Purpose |
| --- | --- |
| APP_ORIGIN | Exact site origin, for example `http://localhost:3000`, with no trailing slash |
| AMPLIFY_BACKEND_URL | Public endpoint without a trailing slash or `/auth` |
| AMPLIFY_BACKEND_PUBLISHABLE_KEY | Public key for that same environment |
| DATABASE_URL | Runtime connection for the study database |
| KEYPALACE_SECRET_ARN | Optional per-environment AWS secret. Takes precedence over individual database and payment variables |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET | Test credentials and a distinct webhook secret. Leave unset until testing payments |
| SUPPORT_EMAIL | Verified support address for the contact page |
| SENTRY_DSN | Optional server-only failure reporting |

Only the public backend URL and publishable key are forwarded to both frontend builds. The other values belong to the server. No AI provider credentials belong in an environment file. Rebuild after public settings change.

### Google

In [Google OAuth setup for Gen 3](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-social.html), register `<backend-url>/auth/callback/google` for each environment. Add the following property inside the existing `backend.auth` object, replacing the public client ID. Provide the secret through the local backend environment during development, or as a BACKEND-scoped secret for AWS. Keep the email and session settings in the same block. Google buttons require this setup.

```json
{
  "socialProviders": {
    "google": {
      "clientId": "REPLACE_WITH_PUBLIC_GOOGLE_CLIENT_ID",
      "clientSecret": "${env:GOOGLE_CLIENT_SECRET}"
    }
  }
}
```

Leave the app root available for OAuth return handling. The client uses cookie-backed session storage and the server checks the current verified user through the SDK. See the [server-side auth guide](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-server-side.html) and [auth configuration](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-config.html).

## 4. Run the site

```sh
npm run dev
```

Register a development account, open the verification link in the local Mailpit inbox, then sign in. First authenticated API use creates the profile, preferences, Free plan and one empty palace. Use HTTPS for AI generation, including local development. Use a trusted local HTTPS reverse proxy and set APP_ORIGIN to that exact URL. The proxy must forward the original protocol and discard any client-supplied forwarding headers.

## 5. Test

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:web
npm run test:browser
npm run build:amplify
```

Run these builds sequentially. Use Chrome or point `CHROME_PATH` at a compatible Chromium browser installed in the same OS. The web tests use port 3082 and the Windows build was tested with Edge. Run them with a clean unconfigured local auth environment. The browser regression suite exercises the device edition. CI also runs `tests/postgres.test.mjs` against a disposable PostgreSQL 17 database named `keypalace_ci` on 127.0.0.1 after two migration runs. It creates test data. Never target a user database.
