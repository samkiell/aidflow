import { createHash } from 'node:crypto';
import { StrKey } from '@stellar/stellar-sdk';
import { Types } from 'mongoose';

const testnetHorizon = 'https://horizon-testnet.stellar.org';
const demoDatabase = /^mongodb:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/aidflow_demo$/;

/** Fail closed before opening a database connection. */
export function demoMongoUri(env: Readonly<Record<string, string | undefined>>): string {
  if ((env.NODE_ENV && !['development', 'test'].includes(env.NODE_ENV))
      || env.VERCEL_ENV === 'production') {
    throw new Error('Demo data can only be seeded in local development or test.');
  }
  if (env.STELLAR_NETWORK !== 'testnet'
      || (env.STELLAR_HORIZON_URL
        && env.STELLAR_HORIZON_URL.replace(/\/$/, '') !== testnetHorizon)) {
    throw new Error('Demo data requires STELLAR_NETWORK=testnet and the default testnet Horizon.');
  }
  const uri = env.MONGODB_URI ?? '';
  const match = demoDatabase.exec(uri);
  if (!match || match[0] !== uri || Number(match[1]) > 65_535) {
    throw new Error('Set MONGODB_URI to mongodb://127.0.0.1:<port>/aidflow_demo with no URI options.');
  }
  return uri;
}

function fixtureHash(label: string) {
  return createHash('sha256').update(`aidflow:local-demo:v1:${label}`);
}

function fixtureId(label: string) {
  return new Types.ObjectId(fixtureHash(label).digest('hex').slice(0, 24));
}

// These are synthetic public identifiers, not keys from funded Stellar accounts.
function fixturePublicKey(label: string) {
  return StrKey.encodeEd25519PublicKey(fixtureHash(label).digest());
}

function invalidDemoDestination() {
  const key = fixturePublicKey('destination');
  // Flip one Base32 checksum character. The model stores the string, but
  // Stellar rejects it as a destination even if it is copied manually.
  return key.slice(0, -1) + (key.endsWith('A') ? 'B' : 'A');
}

export function buildDemoFixtures(now = new Date()) {
  const organization = {
    _id: fixtureId('organization'),
    name: '[DEMO] Example Aid Organization',
    contactEmail: 'aidflow-demo@example.invalid',
    description: 'Fictional organization for local testnet demonstrations only.',
    status: 'verified' as const,
  };

  const campaign = {
    _id: fixtureId('campaign'),
    title: '[DEMO] School Supplies',
    description: 'Synthetic testnet sample. These records are not on-chain. Do not send funds.',
    organizationId: organization._id,
    organizationName: organization.name,
    goalAmount: '100.0000000',
    destinationPublicKey: invalidDemoDestination(),
    asset: 'native',
    network: 'testnet' as const,
    status: 'published' as const,
    isDemo: true,
    endsAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
  };

  const contributions = ['12.5000000', '20.0000000'].map((amount, index) => ({
    _id: fixtureId(`contribution-${index}`),
    campaignId: campaign._id,
    transactionHash: fixtureHash(`transaction-${index}`).digest('hex'),
    donorPublicKey: fixturePublicKey(`donor-${index}`),
    amount,
    asset: campaign.asset,
    network: campaign.network,
    ledger: 0, // Synthetic: no matching Stellar ledger or transaction exists.
    verifiedAt: new Date(now.getTime() - (index + 1) * 60_000),
  }));

  return { organization, campaign, contributions };
}
