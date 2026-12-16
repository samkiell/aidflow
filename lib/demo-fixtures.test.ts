import { StrKey } from '@stellar/stellar-sdk';
import { describe, expect, it } from 'vitest';
import { CampaignModel } from '../models/Campaign';
import { ContributionModel } from '../models/Contribution';
import { OrganizationModel } from '../models/Organization';
import { buildDemoFixtures, demoMongoUri } from './demo-fixtures';

const safeEnv = {
  NODE_ENV: 'development',
  STELLAR_NETWORK: 'testnet',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/aidflow_demo',
};

describe('local demo seed guard', () => {
  it('allows the dedicated loopback database and testnet', () => {
    expect(demoMongoUri(safeEnv)).toBe(safeEnv.MONGODB_URI);
  });

  it.each([
    { NODE_ENV: 'production' },
    { VERCEL_ENV: 'production' },
    { STELLAR_NETWORK: 'public' },
    { STELLAR_NETWORK: undefined },
    { STELLAR_HORIZON_URL: 'https://horizon.stellar.org' },
    { MONGODB_URI: 'mongodb://127.0.0.1:27017/aidflow' },
    { MONGODB_URI: 'mongodb+srv://example.invalid/aidflow_demo' },
    { MONGODB_URI: 'mongodb://example.invalid:27017/aidflow_demo' },
    { MONGODB_URI: 'mongodb://127.0.0.1:27017/aidflow_demo?replicaSet=remote' },
    { MONGODB_URI: 'mongodb://127.0.0.1:70000/aidflow_demo' },
  ])('rejects unsafe configuration %j', (override) => {
    expect(() => demoMongoUri({ ...safeEnv, ...override })).toThrow();
  });
});

describe('demo fixtures', () => {
  it('are valid, clearly synthetic and linked to a published testnet campaign', () => {
    const now = new Date('2030-01-01T00:00:00Z');
    const { organization, campaign, contributions } = buildDemoFixtures(now);
    expect(new OrganizationModel(organization).validateSync()).toBeUndefined();
    expect(new CampaignModel(campaign).validateSync()).toBeUndefined();
    expect(organization.name).toMatch(/^\[DEMO\]/);
    expect(campaign.title).toMatch(/^\[DEMO\]/);
    expect(String(campaign.organizationId)).toBe(String(organization._id));
    expect(campaign).toMatchObject({ status: 'published', network: 'testnet', isDemo: true });
    expect(campaign.endsAt.getTime()).toBeGreaterThan(now.getTime());
    expect(StrKey.isValidEd25519PublicKey(campaign.destinationPublicKey)).toBe(false);
    expect(new Set(contributions.map((row) => row.transactionHash)).size).toBe(2);

    for (const row of contributions) {
      expect(new ContributionModel(row).validateSync()).toBeUndefined();
      expect(row).toMatchObject({ network: 'testnet', ledger: 0 });
      expect(String(row.campaignId)).toBe(String(campaign._id));
      expect(StrKey.isValidEd25519PublicKey(row.donorPublicKey)).toBe(true);
    }
  });

  it('uses stable record IDs across reruns', () => {
    const first = buildDemoFixtures(new Date('2030-01-01'));
    const second = buildDemoFixtures(new Date('2030-01-02'));
    expect(first.organization._id).toEqual(second.organization._id);
    expect(first.campaign._id).toEqual(second.campaign._id);
    expect(first.contributions.map((row) => [row._id, row.transactionHash]))
      .toEqual(second.contributions.map((row) => [row._id, row.transactionHash]));
  });
});
