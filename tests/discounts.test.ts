import { describe, expect, it, jest } from '@jest/globals';
import { createTokenSvcClient } from '../src/client/client.js';
import {
  DiscountScopeTypeENUM,
  DiscountTypeENUM,
  OrgDiscountStatusENUM,
} from '../src/types/enums.js';

function makeMockFetch(body: unknown = { items: [], nextCursor: null }, status = 200) {
  // A new Response for each call, because a body can be read only once.
  return jest.fn<typeof fetch>().mockImplementation(async () =>
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

describe('TokenSvcClient.discounts', () => {
  it('calls all admin and org discount endpoints with proper auth and paths', async () => {
    const fetchMock = makeMockFetch({ id: 'd-1' });
    const client = createTokenSvcClient({
      baseUrl: 'http://tok.local',
      adminKey: 'adm-secret',
      apiKey: 'tok_live_org_key',
      fetch: fetchMock,
    });

    await client.discounts.list({ isActive: true });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/discounts?isActive=true',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.list();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/discounts',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.get('d/1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/discounts/d%2F1',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.create({
      code: 'PARTNER_20',
      name: 'Partner 20%',
      discountType: DiscountTypeENUM.PERCENTAGE,
      percentBps: 2000,
      scopeType: DiscountScopeTypeENUM.FEATURE_TAG,
      scopeTargets: { featureKeys: ['doc_ai'] },
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/discounts',
      expect.objectContaining({ method: 'POST' }),
    );

    await client.discounts.update('d-1', { isActive: false });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/discounts/d-1',
      expect.objectContaining({ method: 'PATCH' }),
    );

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await client.discounts.delete('d-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/discounts/d-1',
      expect.objectContaining({ method: 'DELETE' }),
    );

    await client.discounts.listForOrg('org-1', { status: OrgDiscountStatusENUM.ACTIVE });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discounts?status=ACTIVE',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.listForOrg('org-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discounts',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.listOrgOwn();
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/discounts',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.assignToOrg('org-1', { templateCode: 'PARTNER_20' });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discounts',
      expect.objectContaining({ method: 'POST' }),
    );

    await client.discounts.updateForOrg('org-1', 'od-1', { status: OrgDiscountStatusENUM.PAUSED });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discounts/od-1',
      expect.objectContaining({ method: 'PATCH' }),
    );

    await client.discounts.revokeForOrg('org-1', 'od-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discounts/od-1/revoke',
      expect.objectContaining({ method: 'POST', body: '{}' }),
    );

    await client.discounts.listApplications('org-1');
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discount-applications',
      expect.objectContaining({ method: 'GET' }),
    );

    await client.discounts.previewForOrg('org-1', {
      from: '2026-12-01T00:00:00.000Z',
      to: '2027-01-01T00:00:00.000Z',
      candidateDiscounts: [{ templateCode: 'PARTNER_20' }],
    });
    expect(fetchMock).toHaveBeenLastCalledWith(
      'http://tok.local/v1/admin/organizations/org-1/discounts/preview',
      expect.objectContaining({ method: 'POST' }),
    );
  });
});
