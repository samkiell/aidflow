import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const db = vi.hoisted(() => ({
  connect: vi.fn(),
  rateLimit: vi.fn(),
  organizations: vi.fn(),
  distinct: vi.fn(),
  campaigns: vi.fn(),
  count: vi.fn(),
  select: vi.fn(),
  sort: vi.fn(),
  skip: vi.fn(),
  limit: vi.fn(),
  lean: vi.fn(),
}));

vi.mock('@/lib/mongodb', () => ({ connectMongo: db.connect }));
vi.mock('@/lib/rate-limit', () => ({
  consumeRateLimit: db.rateLimit,
  getRequestIdentity: () => 'campaign-test',
}));
vi.mock('@/models/Organization', () => ({ OrganizationModel: { find: db.organizations } }));
vi.mock('@/models/Campaign', () => ({
  CampaignModel: { find: db.campaigns, countDocuments: db.count },
}));

function discover(query = '') {
  return GET(new NextRequest(`http://localhost/api/campaigns${query}`));
}

const now = new Date('2030-05-01T12:00:00Z');
const organizationId = '507f1f77bcf86cd799439011';

describe('GET /api/campaigns', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
    db.connect.mockResolvedValue(undefined);
    db.rateLimit.mockResolvedValue(true);
    db.organizations.mockReturnValue({ distinct: db.distinct });
    db.distinct.mockResolvedValue([organizationId]);
    db.campaigns.mockReturnValue({ select: db.select });
    db.select.mockReturnValue({ sort: db.sort });
    db.sort.mockReturnValue({ skip: db.skip });
    db.skip.mockReturnValue({ limit: db.limit });
    db.limit.mockReturnValue({ lean: db.lean });
    db.lean.mockResolvedValue([]);
    db.count.mockResolvedValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('defaults to the first page of 20', async () => {
    const response = await discover();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
    expect(db.skip).toHaveBeenCalledWith(0);
    expect(db.limit).toHaveBeenCalledWith(20);
  });

  it.each([
    ['?page=0', 'page'],
    ['?page=100001', 'page'],
    ['?page=1.5', 'page'],
    ['?page=not-a-number', 'page'],
    ['?limit=0', 'limit'],
    ['?limit=51', 'limit'],
    ['?limit=1.5', 'limit'],
    ['?limit=not-a-number', 'limit'],
  ])('rejects %s before querying MongoDB', async (query, field) => {
    const response = await discover(query);
    expect(response.status).toBe(400);
    expect((await response.json()).issues.fieldErrors[field]).toEqual([expect.any(String)]);
    expect(db.connect).not.toHaveBeenCalled();
    expect(db.campaigns).not.toHaveBeenCalled();
  });

  it.each([
    [1, 1, 0],
    [100_000, 50, 4_999_950],
  ])('accepts page %i and limit %i at their boundaries', async (page, limit, offset) => {
    const response = await discover(`?page=${page}&limit=${limit}`);
    expect(response.status).toBe(200);
    expect(db.skip).toHaveBeenCalledWith(offset);
    expect(db.limit).toHaveBeenCalledWith(limit);
  });

  it('uses stable ordering for equal timestamps and reports total pages', async () => {
    const data = [{ _id: '507f1f77bcf86cd799439012', title: 'Campus supplies' }];
    db.lean.mockResolvedValue(data);
    db.count.mockResolvedValue(7);

    const response = await discover('?page=2&limit=3');
    expect(await response.json()).toEqual({
      data,
      pagination: { page: 2, limit: 3, total: 7, totalPages: 3 },
    });
    // MongoDB applies sort keys in insertion order; createdAt is the primary key.
    expect(Object.entries(db.sort.mock.calls[0][0])).toEqual([['createdAt', -1], ['_id', -1]]);
    expect(db.skip).toHaveBeenCalledWith(3);
    expect(db.limit).toHaveBeenCalledWith(3);
  });

  it('only queries published campaigns ending strictly after now from verified organizations', async () => {
    const response = await discover();
    expect(response.status).toBe(200);
    expect(db.organizations).toHaveBeenCalledWith({ status: 'verified' });
    expect(db.distinct).toHaveBeenCalledWith('_id');
    const publicFilter = {
      status: 'published',
      endsAt: { $gt: now },
      organizationId: { $in: [organizationId] },
    };
    expect(db.campaigns).toHaveBeenCalledWith(publicFilter);
    expect(db.count).toHaveBeenCalledWith(publicFilter);
  });

  it('keeps both queries restricted when there are no verified organizations', async () => {
    db.distinct.mockResolvedValue([]);

    const response = await discover();
    expect(response.status).toBe(200);
    const restriction = expect.objectContaining({ organizationId: { $in: [] } });
    expect(db.campaigns).toHaveBeenCalledWith(restriction);
    expect(db.count).toHaveBeenCalledWith(restriction);
    expect((await response.json()).data).toEqual([]);
  });
});
