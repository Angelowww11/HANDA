import { getApps, initializeApp, type Credential } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Firestore } from '@google-cloud/firestore';
import { IdentityPoolClient } from 'google-auth-library';
import { getVercelOidcToken } from '@vercel/oidc';

function identity() {
  const number = process.env.GCP_PROJECT_NUMBER;
  const email = process.env.GCP_SERVICE_ACCOUNT_EMAIL;
  const pool = process.env.GCP_WORKLOAD_IDENTITY_POOL_ID;
  const provider = process.env.GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID;
  if (!number || !email || !pool || !provider)
    throw Error('The private brief service is not configured.');
  const client = new IdentityPoolClient({
    type: 'external_account',
    audience: `//iam.googleapis.com/projects/${number}/locations/global/workloadIdentityPools/${pool}/providers/${provider}`,
    subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: 'https://sts.googleapis.com/v1/token',
    service_account_impersonation_url: `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${email}:generateAccessToken`,
    subject_token_supplier: { getSubjectToken: () => getVercelOidcToken() },
  });
  client.scopes = ['https://www.googleapis.com/auth/cloud-platform'];
  const credential: Credential = {
    async getAccessToken() {
      const value = await client.getAccessToken();
      if (!value.token) throw Error('The private brief service cannot connect.');
      return {
        access_token: value.token,
        expires_in: Math.max(
          1,
          Math.floor(
            ((client.credentials.expiry_date ?? Date.now() + 300_000) - Date.now()) / 1000,
          ),
        ),
      };
    },
  };
  return { client, credential };
}
let services: { db: Firestore; auth: ReturnType<typeof getAuth> } | undefined;
export function firebaseServices() {
  if (services) return services;
  const { client, credential } = identity();
  const app =
    getApps()[0] ?? initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID, credential });
  services = {
    db: new Firestore({
      projectId: process.env.FIREBASE_PROJECT_ID,
      authClient: client,
      preferRest: true,
    }),
    auth: getAuth(app),
  };
  return services;
}
