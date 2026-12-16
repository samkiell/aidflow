import mongoose from 'mongoose';
import { buildDemoFixtures, demoMongoUri } from '../lib/demo-fixtures';
import { CampaignModel } from '../models/Campaign';
import { ContributionModel } from '../models/Contribution';
import { OrganizationModel } from '../models/Organization';

async function main() {
  const uri = demoMongoUri(process.env);
  const { organization, campaign, contributions } = buildDemoFixtures();
  const options = { upsert: true, runValidators: true };

  try {
    await mongoose.connect(uri, { directConnection: true, serverSelectionTimeoutMS: 3_000 });
    await OrganizationModel.replaceOne(
      { _id: organization._id, contactEmail: organization.contactEmail },
      organization,
      options,
    );
    await CampaignModel.replaceOne(
      { _id: campaign._id, isDemo: true },
      campaign,
      options,
    );
    for (const contribution of contributions) {
      await ContributionModel.replaceOne(
        { _id: contribution._id, transactionHash: contribution.transactionHash, ledger: 0 },
        contribution,
        options,
      );
    }
    console.log('Seeded 1 demo organization, 1 demo campaign, and 2 synthetic contributions.');
    console.log('No Stellar requests were made. These sample transactions are not on-chain.');
    console.log('Open http://localhost:3000/api/campaigns after starting the dev server.');
    console.log(`Sample ledger: http://localhost:3000/api/contributions?campaignId=${campaign._id}`);
  } catch {
    // Avoid printing live connection details or environment contents.
    throw new Error('Demo seed failed. Check that the local MongoDB server is running and rerun the command.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Demo seed failed.');
  process.exitCode = 1;
});
